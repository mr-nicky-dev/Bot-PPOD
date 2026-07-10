require("../settings");

const path = require("path");
const pino = require("pino");
const chalk = require("chalk");

// ── Validasi Konfigurasi ──────────────────────────────────
(function validateSettings() {
  const errors = [];

  if (!global.owner || global.owner.trim() === "") {
    errors.push({ field: "global.owner", reason: "Nama owner tidak boleh kosong." });
  }

  if (!global.nomorOwner || !/^\d+$/.test(global.nomorOwner)) {
    errors.push({
      field: "global.nomorOwner",
      reason: '"' + global.nomorOwner + '" tidak valid. Gunakan format internasional tanpa tanda +.',
    });
  }

  if (!global.bot || !/^\d+$/.test(global.bot)) {
    errors.push({
      field: "global.bot",
      reason: '"' + global.bot + '" tidak valid. Gunakan format internasional tanpa tanda +.',
    });
  }

  if (!global.prefix || global.prefix.trim() === "") {
    errors.push({ field: "global.prefix", reason: "Prefix tidak boleh kosong." });
  }

  if (!global.namaBot || global.namaBot.trim() === "") {
    errors.push({ field: "global.namaBot", reason: "Nama bot tidak boleh kosong." });
  }

  if (typeof global.modekonek !== "boolean") {
    errors.push({
      field: "global.modekonek",
      reason: "Harus bernilai true atau false.",
    });
  }

  if (global.modekonek === true) {
    const pairing = global.pairing || "";

    if (pairing !== "") {
      const cleaned = pairing.trim().toUpperCase();

      if (cleaned.length !== 8) {
        errors.push({
          field: "global.pairing",
          reason: "Pairing Code harus tepat 8 karakter. \"" + cleaned + "\" memiliki " + cleaned.length + " karakter.",
        });
      }

      if (!/^[A-Z0-9]+$/.test(cleaned)) {
        errors.push({
          field: "global.pairing",
          reason: "Pairing Code hanya boleh berisi huruf A-Z dan angka 0-9 (tanpa spasi atau simbol).",
        });
      }
    }
  }

  if (global.MenuFoto && global.MenuFoto.trim() !== "") {
    try {
      new URL(global.MenuFoto);
    } catch (_) {
      errors.push({
        field: "global.MenuFoto",
        reason: '"' + global.MenuFoto + '" bukan URL yang valid.',
      });
    }
  }

  try {
    Intl.DateTimeFormat(undefined, { timeZone: global.timezone });
  } catch (_) {
    errors.push({ field: "global.timezone", reason: '"' + global.timezone + '" tidak valid.' });
  }

  const validDbTypes = ["json", "mongodb", "postgresql", "mysql"];
  if (!validDbTypes.includes(global.tipeDatabase)) {
    errors.push({
      field: "global.tipeDatabase",
      reason: '"' + global.tipeDatabase + '" tidak valid. Gunakan: ' + validDbTypes.join(", "),
    });
  }

  const validLogLevels = ["trace", "debug", "info", "warn", "error", "fatal"];
  if (!validLogLevels.includes(global.logLevel)) {
    errors.push({
      field: "global.logLevel",
      reason: '"' + global.logLevel + '" tidak valid. Gunakan: ' + validLogLevels.join(", "),
    });
  }

  if (!global.sessionDir || global.sessionDir.trim() === "") {
    errors.push({ field: "global.sessionDir", reason: "Session directory tidak boleh kosong." });
  }

  if (errors.length > 0) {
    console.log("");
    console.log("  [ERROR]");
    console.log("");
    console.log("  Konfigurasi settings.js tidak valid.");
    console.log("");

    for (const err of errors) {
      console.log("  Field:");
      console.log("    " + err.field);
      console.log("  Penyebab:");
      console.log("    " + err.reason);
      console.log("");
    }

    process.exit(1);
  }
})();
const {
  makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  initAuthCreds,
} = require("@ms-nicky/baileys");
const log = require("./lib/logger");
const { FileWatcher } = require("./lib/watcher");
const { initSchema } = require("./lib/schema");
const OrderkuotaChecker = require("./lib/orderkuota/orderkuota-checker");
const ProductUpdater = require("./lib/orderkuota/orderkuota-product-updater");
const Notifier = require("./lib/notifier");
const OrderkuotaClient = require("./lib/orderkuota/orderkuota");
const Database = require("./database/database");
const CommandHandler = require("./handlers/commandHandler");
const EventLoader = require("./events/eventLoader");

const commandsDir = path.join(__dirname, "commands");
const eventsDir = path.join(__dirname, "events");
const sessionDir = path.resolve(global.sessionDir);

let sock = null;
let commandHandler = null;
let db = null;
let saveCreds = null;
let isStarting = false;
let isFirstStart = true;

async function startBot() {
  if (isStarting) {
    log.info("Bot is already starting, skipping...");
    return;
  }
  isStarting = true;

  try {
    if (isFirstStart) {
      console.clear();
      isFirstStart = false;
    }

    // ── Prepare Pairing Code ───────────────────────────────────
    let pairingCode = "";
    if (global.modekonek) {
      pairingCode = (global.pairing || "").trim().toUpperCase();
      if (!pairingCode) {
        pairingCode = generateRandomCode();
      }
    }

    // ── Startup Banner ────────────────────────────────────────
    const modeText = global.modekonek ? "PAIRING CODE" : "QR CODE";
    const bannerText = "WHATSAPP BOT - " + modeText;
    const padded = bannerText.padStart(Math.floor((43 + bannerText.length) / 2)).padEnd(43);
    console.log("");
    console.log(chalk.cyan("  ╔═══════════════════════════════════════════╗"));
    console.log(chalk.cyan("  ║ ") + chalk.white(padded) + chalk.cyan(" ║"));
    console.log(chalk.cyan("  ╚═══════════════════════════════════════════╝"));
    console.log("");

    // ── Database ──────────────────────────────────────────────
    if (db) {
      await db.close().catch(() => {});
    }
    db = new Database();
    const dbConnected = await db.connect();

    // ── Schema Init ───────────────────────────────────────────
    await initSchema(db);

    // ── Commands ──────────────────────────────────────────────
    commandHandler = new CommandHandler();
    commandHandler.loadCommands(commandsDir);

    // ── File Watcher (hot-reload) ─────────────────────────────
    const watcher = new FileWatcher();
    watcher.addDir(commandsDir);
    watcher.start((filePath) => {
      const rel = path.relative(__dirname, filePath);
      commandHandler.reloadCommands(commandsDir);
      log.info(`\x1b[33m[HOT RELOAD]\x1b[0m ${rel}`);
    });

    // ── Events ────────────────────────────────────────────────
    const eventLoader = new EventLoader(eventsDir);
    const events = eventLoader.load();

    // ── Baileys ───────────────────────────────────────────────
    let waVersion;
    if (global.versiWa) {
      waVersion = global.versiWa.split(".").map(Number);
      log.info("WhatsApp Web version: " + global.versiWa + " (custom)");
    } else {
      const { version, isLatest } = await fetchLatestBaileysVersion();
      waVersion = version;
      log.info("WhatsApp Web version: " + version.join(".") + " (latest: " + isLatest + ")");
    }

    const { state, saveCreds: saveCredsFn } = await useMultiFileAuthState(
      sessionDir
    );
    saveCreds = saveCredsFn;

    // Reset stale session: if creds has 'me' but not registered,
    // it means previous pairing failed with stale keys
    if (!state.creds?.registered && state.creds?.me) {
      log.info("Stale session detected. Resetting credentials for fresh pairing...");
      Object.assign(state.creds, initAuthCreds());
      await saveCreds();
    }

    sock = makeWASocket({
      version: waVersion,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, log),
      },
      printQRInTerminal: !global.modekonek,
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

    // ── Attach Events ─────────────────────────────────────────
    const context = {
      sock,
      commandHandler,
      saveCreds,
      restart: startBot,
      db,
    };

    for (const event of events) {
      sock.ev.on(event.name, async (...args) => {
        try {
          let params = { ...context };

          if (event.name === "connection.update") {
            params.update = args[0];
          } else if (event.name === "messages.upsert") {
            params.messages = args[0];
          } else if (
            event.name === "group-participants.update" ||
            event.name === "groups.update"
          ) {
            params.update = args[0];
          } else if (event.name === "contacts.update") {
            params.updates = args[0];
          } else if (event.name === "creds.update") {
            params.update = args[0];
          }

          await event.execute(params);
        } catch (err) {
          log.error(`Event "${event.name}" error: ${err.message}`);
        }
      });
    }

    // ── Wrap relayMessage to log outgoing messages ────────────
    const origRelay = sock.relayMessage.bind(sock);
    sock.relayMessage = async (jid, message, opts) => {
      const msgType = message ? Object.keys(message)[0] : "?";
      log.info(`[OUT] to=${jid} type=${msgType} id=${opts?.messageId || "?"}`);
      return origRelay(jid, message, opts);
    };

    // ── Auth ──────────────────────────────────────────────────
    if (!state.creds?.registered) {
      if (global.modekonek) {
        log.info("Session not found. Requesting pairing code...");

        let code = await sock.requestPairingCode(global.bot, pairingCode);
        code = code?.match(/.{1,4}/g)?.join("-") || code;

        const pairTitle = "PAIRING CODE";
        const pairTitlePad = pairTitle.padStart(Math.floor((43 + pairTitle.length) / 2)).padEnd(43);
        const codePad = code.padStart(Math.floor((43 + code.length) / 2)).padEnd(43);
        const emptyLine = "".padEnd(43);

        console.log("");
        console.log(chalk.yellow("  ╔═══════════════════════════════════════════╗"));
        console.log(chalk.yellow("  ║ ") + chalk.white.bold(pairTitlePad) + chalk.yellow(" ║"));
        console.log(chalk.yellow("  ║ ") + chalk.yellow(emptyLine) + chalk.yellow(" ║"));
        console.log(chalk.yellow("  ║ ") + chalk.cyan.bold(codePad) + chalk.yellow(" ║"));
        console.log(chalk.yellow("  ║ ") + chalk.yellow(emptyLine) + chalk.yellow(" ║"));
        console.log(chalk.yellow("  ╚═══════════════════════════════════════════╝")
        );
        console.log("");
        log.info("Open WhatsApp > 3 dots > Linked Devices > Link a Device");
        log.info(
          "Tap 'Link with phone number instead' and enter the code above"
        );
      } else {
        log.info("Session not found. Scan QR code to login...");
      }
    }

    // ── Startup Info ──────────────────────────────────────────
    const sysTitle = "SYSTEM INFORMATION";
    const sysTitlePad = sysTitle.padStart(Math.floor((43 + sysTitle.length) / 2)).padEnd(43);

    console.log("");
    console.log(chalk.cyan("  ╔═══════════════════════════════════════════╗"));
    console.log(chalk.cyan("  ║ ") + chalk.white(sysTitlePad) + chalk.cyan(" ║"));
    console.log(chalk.cyan("  ╚═══════════════════════════════════════════╝"));

    const info = [
      ["Bot Name", global.namaBot],
      ["Version", global.versi],
      ["Node.js", process.version],
      ["Prefix", global.prefix],
      ["Owner", global.nomorOwner],
      ["Mode", global.modekonek ? "Pairing Code" : "QR Code"],
      ["Pairing Code", global.modekonek ? pairingCode : "-"],
      ["Commands", String(commandHandler.commands.size)],
      ["Events", String(events.length)],
      [
        "Database",
        `${global.tipeDatabase} (${dbConnected ? "Connected" : "Failed"})`,
      ],
      ["Status", "Ready"],
    ];

    for (const [label, value] of info) {
      console.log(
        `  ${chalk.cyan("║")} ${chalk.white(label.padEnd(16))}: ${chalk.greenBright(value)}`
      );
    }

    console.log(
      chalk.cyan("  ╚═══════════════════════════════════════════╝")
    );
    console.log("");

    // ── Background Services ──────────────────────────────────
    const checker = new OrderkuotaChecker(sock);
    checker.start();
    log.info("Payment checker started");

    const productUpdater = new ProductUpdater(sock);
    productUpdater.start();
    log.info("Product updater started");

    const notifier = new Notifier(sock);
    notifier.start(60);
    log.info("Notifier started");

    global.OrderkuotaClient = OrderkuotaClient;

    isStarting = false;
    return sock;
  } catch (err) {
    isStarting = false;
    log.fatal(`Failed to start bot: ${err.message}`);
    if (err.message === "Connection Closed") {
      // connection.update handler will reconnect via restart
      return;
    }
    log.info("Restarting in 10 seconds...");
    setTimeout(startBot, 10000);
  }
}

function generateRandomCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

startBot();

process.on("SIGUSR2", () => {
  log.info("Hot reload triggered...");
  if (commandHandler) {
    commandHandler.reloadCommands(commandsDir);
  }
});

process.on("SIGINT", async () => {
  log.info("Shutting down...");
  if (db) await db.close();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  log.info("Shutting down...");
  if (db) await db.close();
  process.exit(0);
});

process.on("uncaughtException", (err) => {
  const msg = err?.message || "";
  if (msg.includes("Bad MAC") || msg.includes("decrypt")) return;
  log.error(`Uncaught exception: ${msg}\n${err?.stack || ""}`);
});

process.on("unhandledRejection", (err) => {
  const msg = err?.message || "";
  if (msg.includes("Bad MAC") || msg.includes("decrypt")) return;
  log.error(`Unhandled rejection: ${msg}\n${err?.stack || ""}`);
});

module.exports = { sock, commandHandler, db, startBot };
