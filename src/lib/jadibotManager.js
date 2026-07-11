/**
 * JadibotManager — multi-socket in-process jadibot manager.
 *
 * Each jadibot creates its own Baileys socket in the same process,
 * sharing the command handler, event loader, database, and memory.
 * No child_process.fork() overhead.
 */
const path = require("path");
const fs = require("fs");
const pino = require("pino");
const log = require("./logger");

class JadibotManager {
  constructor(commandHandler, events, db) {
    this.commandHandler = commandHandler;
    this.events = events;
    this.db = db;
    this.bots = new Map();
  }

  /**
   * Start a jadibot instance.
   * @param {string} number  - Phone number (62xxx)
   * @param {string} ownerJid - JID of the reseller who owns this bot
   * @param {string} pairingCode - Pairing code string (default "BOTCLONE")
   * @returns {BotInstance}
   */
  async create(number, ownerJid, pairingCode = "BOTCLONE") {
    if (this.bots.has(number)) {
      throw new Error(`Jadibot ${number} already exists`);
    }

    const sessionDir = path.join(process.cwd(), "session", "jadibot", number);
    const instance = new BotInstance(
      number,
      sessionDir,
      ownerJid,
      pairingCode,
      this.commandHandler,
      this.events,
      this.db,
    );

    this.bots.set(number, instance);
    await instance.start();
    return instance;
  }

  /**
   * Stop a jadibot instance and remove it from the map.
   */
  stop(number) {
    const bot = this.bots.get(number);
    if (!bot) return false;
    bot.stop();
    this.bots.delete(number);
    return true;
  }

  /**
   * Stop all jadibot instances.
   */
  stopAll() {
    for (const bot of this.bots.values()) bot.stop();
    this.bots.clear();
  }

  /**
   * Get a bot instance by number.
   */
  get(number) {
    return this.bots.get(number);
  }

  /**
   * Check if a bot exists and is connected.
   */
  isOnline(number) {
    const bot = this.bots.get(number);
    return bot?.status === "connected";
  }

  /**
   * Find a bot instance by its socket reference.
   */
  findBySock(sock) {
    for (const bot of this.bots.values()) {
      if (bot.sock === sock) return bot;
    }
    return null;
  }

  /**
   * List all active bot instances.
   */
  list() {
    return Array.from(this.bots.entries()).map(([number, bot]) => ({
      number,
      status: bot.status,
      jid: bot.jid,
      ownerJid: bot.ownerJid,
      ownerNumber: bot.ownerJid?.split("@")[0] || null,
    }));
  }

  /**
   * Get all bot instances owned by a specific owner JID.
   */
  getByOwner(ownerJid) {
    return Array.from(this.bots.values()).filter(b => b.ownerJid === ownerJid);
  }
}

class BotInstance {
  constructor(number, sessionDir, ownerJid, pairingCode, commandHandler, events, db) {
    this.number = number;
    this.sessionDir = sessionDir;
    this.ownerJid = ownerJid;
    this.pairingCode = pairingCode;
    this.commandHandler = commandHandler;
    this.events = events;
    this.db = db;

    this.sock = null;
    this.saveCreds = null;
    this.clearCreds = null;
    this.jid = null;
    this.status = "starting";
    this.stopping = false;
    this._startGuard = false;
  }

  async start() {
    if (this._startGuard) return;
    this._startGuard = true;
    this.stopping = false;

    try {
      const {
        makeWASocket,
        useMultiFileAuthState,
        fetchLatestBaileysVersion,
        makeCacheableSignalKeyStore,
        initAuthCreds,
      } = require("@ms-nicky/baileys");
      if (!fs.existsSync(this.sessionDir)) {
        fs.mkdirSync(this.sessionDir, { recursive: true });
      }

      let waVersion;
      if (global.versiWa) {
        waVersion = global.versiWa.split(".").map(Number);
      } else {
        const { version } = await fetchLatestBaileysVersion();
        waVersion = version;
      }

      const auth = await useMultiFileAuthState(this.sessionDir);
      const state = auth.state;
      this.saveCreds = auth.saveCreds;
      this.jid = state.creds?.me?.id || null;

      if (!state.creds?.registered && state.creds?.me) {
        Object.assign(state.creds, initAuthCreds());
        await this.saveCreds();
        this.jid = state.creds?.me?.id || null;
      }

      this.sock = makeWASocket({
        version: waVersion,
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, log),
        },
        printQRInTerminal: false,
        logger: pino({ level: "silent" }),
        browser: [global.device, global.browser, global.deviceVersion],
        generateHighQualityLinkPreview: true,
        syncFullHistory: false,
        markOnlineOnConnect: true,
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 30000,
        keepAliveIntervalMs: 25000,
        emitOwnEvents: true,
      });

      // Own connection handler (status tracking + notify owner)
      this.sock.ev.on("connection.update", (update) => {
        this._onConnectionUpdate(update);
      });

      // Request pairing code if not registered
      if (!state.creds?.registered) {
        try {
          const code = await this.sock.requestPairingCode(this.number, this.pairingCode);
          const formatted = code?.match(/.{1,4}/g)?.join("-") || code;
          this.status = "awaiting_pair";
          this._emit("pairing_code", { code: formatted });
        } catch (e) {
          this._emit("pairing_error", { error: e.message });
        }
      } else {
        this._emit("reusing_session");
      }

      // Attach all loaded events
      const ctx = {
        sock: this.sock,
        commandHandler: this.commandHandler,
        saveCreds: this.saveCreds,
        restart: () => this.reconnect(),
      };

      for (const event of this.events) {
        this.sock.ev.on(event.name, async (...args) => {
          try {
            const params = { ...ctx };
            if (event.name === "connection.update") params.update = args[0];
            else if (event.name === "messages.upsert") params.messages = args[0];
            else if (event.name === "group-participants.update" || event.name === "groups.update") params.update = args[0];
            else if (event.name === "contacts.update") params.updates = args[0];
            else if (event.name === "creds.update") params.update = args[0];
            await event.execute(params);
          } catch (err) {
            log.error(`[Jadibot ${this.number}] Event "${event.name}": ${err.message}`);
          }
        });
      }

      // Creds save listener
      this.sock.ev.on("creds.update", async () => {
        if (this.saveCreds) await this.saveCreds();
      });
    } catch (e) {
      log.error(`[Jadibot ${this.number}] Start error: ${e.message}`);
      this._emit("fatal_error", { error: e.message });
    } finally {
      this._startGuard = false;
    }
  }

  async reconnect() {
    try { this.sock?.end(undefined); } catch (_) {}
    try { this.sock?.ws?.close(); } catch (_) {}
    this.sock = null;
    await this.start();
  }

  stop() {
    this.stopping = true;
    try { this.sock?.end(undefined); } catch (_) {}
    try { this.sock?.ws?.close(); } catch (_) {}
    this.sock = null;
    this.saveCreds = null;
    this.status = "stopped";
  }

  // ── Internal ──

  _onConnectionUpdate({ connection, lastDisconnect }) {
    if (connection === "open") {
      this.status = "connected";
      this._emit("connected");
    } else if (connection === "close") {
      const statusCode = lastDisconnect?.error?.output?.statusCode;

      if (statusCode === 440) {
        this.status = "disconnected";
        this._emit("disconnected", { reason: "Connection Replaced (another device)" });
        this.stop();
        return;
      }

      this.status = "disconnected";
      const reason = statusCode === 401
        ? "Session Expired"
        : statusCode === 403
          ? "Blocked"
          : `Disconnected (${statusCode || "?"})`;

      this._emit("disconnected", { reason });

      // Auto-reconnect for non-fatal errors
      if (!this.stopping) {
        setTimeout(() => {
          if (!this.stopping) this.reconnect();
        }, 5000);
      }
    }
  }

  _emit(type, data = {}) {
    if (this.onEvent) this.onEvent({ type, ...data, number: this.number });
  }
}

module.exports = JadibotManager;
