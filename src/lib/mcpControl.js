/**
 * @file src/lib/mcpControl.js
 * @module mcpControl
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { resolveSelfJid, sendRealMenu } = require("./selfMenu");

const tokenPath = path.resolve(__dirname, "../../session/mcp-control.token");
const host = "127.0.0.1";
const port = Number(process.env.BOT_MCP_PORT || 33131);
let activeSocket = null;
let server = null;
let token = null;
const jidAliases = new Map();
let commandMap = new Map();
let commandHandlerRef = null;

function rememberMessageJids(key) {
  const primary = key?.remoteJid;
  const alternate = key?.remoteJidAlt;
  if (!primary || !alternate || primary.endsWith("@g.us") || alternate.endsWith("@g.us")) return;
  const lid = primary.endsWith("@lid") ? primary : alternate.endsWith("@lid") ? alternate : null;
  if (lid) {
    jidAliases.set(primary, lid);
    jidAliases.set(alternate, lid);
  }
}

function loadOrCreateToken() {
  fs.mkdirSync(path.dirname(tokenPath), { recursive: true });
  try {
    token = fs.readFileSync(tokenPath, "utf8").trim();
  } catch {
    token = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(tokenPath, token, { mode: 0o600, flag: "wx" });
  }
  try { fs.chmodSync(tokenPath, 0o600); } catch (_) {}
}

function sendJson(res, status, body) {
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": data.length,
    "cache-control": "no-store",
  });
  res.end(data);
}

function readBody(req, maxBytes = 16384) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch { reject(new Error("invalid JSON body")); }
    });
    req.on("error", reject);
  });
}

function isAuthorized(req) {
  const header = req.headers.authorization || "";
  const received = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = Buffer.from(received);
  const b = Buffer.from(token || "");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

function isWhatsAppJid(jid) {
  return /^(?:\d{5,20}@(s\.whatsapp\.net|g\.us)|\d{5,25}@lid)$/.test(jid);
}

function normalizeJid(requestedJid) {
  const jid = typeof requestedJid === "string" ? requestedJid.trim() : "";
  return jidAliases.get(jid) || jid;
}

async function buildMediaContent(body) {
  const type = typeof body.type === "string" ? body.type.trim().toLowerCase() : "";
  const allowed = new Set(["image", "video", "audio", "document", "sticker"]);
  if (!allowed.has(type)) {
    throw new Error("type must be one of: image, video, audio, document, sticker");
  }

  const media = typeof body.media === "string" ? body.media.trim() : "";
  if (!media) throw new Error("media is required (URL or local file path)");

  let source;
  if (/^https?:\/\//i.test(media)) {
    source = { url: media };
  } else {
    const resolved = path.resolve(media);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      throw new Error("media file not found: " + resolved);
    }
    source = fs.readFileSync(resolved);
  }

  const caption = typeof body.caption === "string" ? body.caption.slice(0, 4096) : "";
  const mimetype = typeof body.mimetype === "string" && body.mimetype.trim() ? body.mimetype.trim() : undefined;
  const fileName = typeof body.fileName === "string" && body.fileName.trim() ? body.fileName.trim().slice(0, 255) : undefined;

  if (type === "image") return { image: source, caption: caption || undefined, mimetype };
  if (type === "video") return { video: source, caption: caption || undefined, mimetype, gifPlayback: body.gifPlayback === true };
  if (type === "audio") return { audio: source, mimetype: mimetype || "audio/mpeg", ptt: body.ptt === true };
  if (type === "sticker") return { sticker: source, mimetype: mimetype || "image/webp" };
  return { document: source, caption: caption || undefined, mimetype: mimetype || "application/octet-stream", fileName: fileName || "file" };
}

function requireConnected(res) {
  if (!activeSocket?.user?.id || !activeSocket?.ws?.isOpen) {
    sendJson(res, 503, { error: "WhatsApp socket is not connected" });
    return false;
  }
  return true;
}

async function handle(req, res) {
  if (!isAuthorized(req)) return sendJson(res, 401, { error: "unauthorized" });
  if (req.method === "GET" && req.url === "/status") {
    return sendJson(res, 200, { connected: Boolean(activeSocket?.user?.id), ready: Boolean(activeSocket?.ws?.isOpen) });
  }
  if (req.method === "POST" && req.url === "/send") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }

    const requestedJid = typeof body.jid === "string" ? body.jid.trim() : "";
    const jid = jidAliases.get(requestedJid) || requestedJid;
    const text = typeof body.text === "string" ? body.text : "";
    if (!/^(?:\d{5,20}@(s\.whatsapp\.net|g\.us)|\d{5,25}@lid)$/.test(jid)) {
      return sendJson(res, 400, { error: "jid must be a WhatsApp user, group, or LID JID" });
    }
    if (!text.trim() || text.length > 4096) {
      return sendJson(res, 400, { error: "text must contain 1–4096 characters" });
    }
    if (!activeSocket?.user?.id || !activeSocket?.ws?.isOpen) {
      return sendJson(res, 503, { error: "WhatsApp socket is not connected" });
    }

    try {
      const sent = await activeSocket.sendMessage(jid, { text });
      return sendJson(res, 200, { ok: true, messageId: sent?.key?.id || null });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "send failed" });
    }
  }
  if (req.method === "POST" && req.url === "/send-self") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const text = typeof body.text === "string" ? body.text : "";
    if (!text.trim() || text.length > 4096) {
      return sendJson(res, 400, { error: "text must contain 1–4096 characters" });
    }
    const jid = resolveSelfJid(activeSocket?.authState?.creds, activeSocket?.user);
    if (!jid) return sendJson(res, 503, { error: "cannot resolve the bot's own WhatsApp JID" });
    if (!activeSocket?.user?.id || !activeSocket?.ws?.isOpen) {
      return sendJson(res, 503, { error: "WhatsApp socket is not connected" });
    }
    try {
      const sent = await activeSocket.sendMessage(jid, { text });
      return sendJson(res, 200, { ok: true, messageId: sent?.key?.id || null, target: "self" });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "self-send failed" });
    }
  }
  if (req.method === "POST" && req.url === "/send-self-menu") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const jid = resolveSelfJid(activeSocket?.authState?.creds, activeSocket?.user);
    if (!jid) return sendJson(res, 503, { error: "cannot resolve the bot's own WhatsApp JID" });
    if (!requireConnected(res)) return;
    if (!(commandMap instanceof Map) || !commandMap.get("menu")?.execute) {
      return sendJson(res, 503, { error: "command registry is not ready" });
    }
    const displayName = typeof body.title === "string" && body.title.trim()
      ? body.title.slice(0, 80)
      : "Self Menu Test";
    try {
      const sent = await sendRealMenu(activeSocket, commandMap, jid, displayName);
      return sendJson(res, 200, {
        ok: true,
        target: "self",
        menu: "src/commands/menu.js",
        messageId: sent?.key?.id || null,
      });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "self menu send failed" });
    }
  }
  if (req.method === "POST" && req.url === "/send-media") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }

    const jid = normalizeJid(body.jid);
    if (!isWhatsAppJid(jid)) {
      return sendJson(res, 400, { error: "jid must be a WhatsApp user, group, or LID JID" });
    }
    if (!requireConnected(res)) return;

    let content;
    try { content = await buildMediaContent(body); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }

    try {
      const sent = await activeSocket.sendMessage(jid, content);
      return sendJson(res, 200, { ok: true, messageId: sent?.key?.id || null, type: body.type });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "media send failed" });
    }
  }
  if (req.method === "POST" && req.url === "/send-self-media") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }

    const jid = resolveSelfJid(activeSocket?.authState?.creds, activeSocket?.user);
    if (!jid) return sendJson(res, 503, { error: "cannot resolve the bot's own WhatsApp JID" });
    if (!requireConnected(res)) return;

    let content;
    try { content = await buildMediaContent(body); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }

    try {
      const sent = await activeSocket.sendMessage(jid, content);
      return sendJson(res, 200, { ok: true, messageId: sent?.key?.id || null, target: "self", type: body.type });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "self media send failed" });
    }
  }
  if (req.method === "GET" && req.url === "/profile") {
    const me = activeSocket?.authState?.creds?.me || {};
    return sendJson(res, 200, {
      connected: Boolean(activeSocket?.user?.id),
      id: activeSocket?.user?.id || me.id || null,
      lid: me.lid || null,
      name: activeSocket?.user?.name || me.name || null,
    });
  }
  if (req.method === "GET" && req.url === "/commands") {
    const list = [];
    const seen = new Set();
    for (const cmd of commandMap.values()) {
      if (!cmd?.name || seen.has(cmd.name)) continue;
      seen.add(cmd.name);
      list.push({
        name: cmd.name,
        aliases: Array.isArray(cmd.aliases) ? cmd.aliases : [],
        category: cmd.category || "General",
        description: cmd.description || "",
        owner: Boolean(cmd.owner),
        group: Boolean(cmd.group),
      });
    }
    list.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    return sendJson(res, 200, { count: list.length, commands: list });
  }
  if (req.method === "GET" && req.url === "/groups") {
    if (!requireConnected(res)) return;
    try {
      const groups = await activeSocket.groupFetchAllParticipating();
      const list = Object.values(groups || {}).map((g) => ({
        id: g.id,
        subject: g.subject || "",
        size: Array.isArray(g.participants) ? g.participants.length : 0,
      })).sort((a, b) => a.subject.localeCompare(b.subject));
      return sendJson(res, 200, { count: list.length, groups: list });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "failed to fetch groups" });
    }
  }
  if (req.method === "POST" && req.url === "/send-location") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const jid = normalizeJid(body.jid);
    if (!isWhatsAppJid(jid)) return sendJson(res, 400, { error: "invalid jid" });
    if (!requireConnected(res)) return;
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return sendJson(res, 400, { error: "latitude and longitude are required numbers" });
    }
    try {
      const sent = await activeSocket.sendMessage(jid, {
        location: { degreesLatitude: latitude, degreesLongitude: longitude, name: body.name || undefined, address: body.address || undefined },
      });
      return sendJson(res, 200, { ok: true, messageId: sent?.key?.id || null });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "location send failed" });
    }
  }
  if (req.method === "POST" && req.url === "/send-contact") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const jid = normalizeJid(body.jid);
    if (!isWhatsAppJid(jid)) return sendJson(res, 400, { error: "invalid jid" });
    if (!requireConnected(res)) return;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.replace(/[^\d+]/g, "") : "";
    if (!name || !phone) return sendJson(res, 400, { error: "name and phone are required" });
    const vcard = "BEGIN:VCARD\nVERSION:3.0\nFN:" + name + "\nTEL;type=CELL;type=VOICE;waid=" + phone.replace(/\D/g, "") + ":" + phone + "\nEND:VCARD";
    try {
      const sent = await activeSocket.sendMessage(jid, { contacts: { displayName: name, contacts: [{ vcard }] } });
      return sendJson(res, 200, { ok: true, messageId: sent?.key?.id || null });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "contact send failed" });
    }
  }
  if (req.method === "POST" && req.url === "/send-reaction") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const jid = normalizeJid(body.jid);
    if (!isWhatsAppJid(jid)) return sendJson(res, 400, { error: "invalid jid" });
    if (!requireConnected(res)) return;
    const key = body.key && typeof body.key === "object" ? body.key : null;
    const text = typeof body.emoji === "string" ? body.emoji : "";
    if (!key?.id) return sendJson(res, 400, { error: "key.id is required (message key to react to)" });
    try {
      const sent = await activeSocket.sendMessage(jid, { react: { text, key } });
      return sendJson(res, 200, { ok: true, messageId: sent?.key?.id || null });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "reaction send failed" });
    }
  }
  if (req.method === "POST" && req.url === "/presence") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const jid = normalizeJid(body.jid);
    if (!isWhatsAppJid(jid)) return sendJson(res, 400, { error: "invalid jid" });
    if (!requireConnected(res)) return;
    const presence = typeof body.presence === "string" ? body.presence : "";
    const allowed = new Set(["unavailable", "available", "composing", "recording", "paused"]);
    if (!allowed.has(presence)) return sendJson(res, 400, { error: "presence must be one of: unavailable, available, composing, recording, paused" });
    try {
      await activeSocket.sendPresenceUpdate(presence, jid);
      return sendJson(res, 200, { ok: true, presence, jid });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "presence update failed" });
    }
  }
  if (req.method === "POST" && req.url === "/send-poll") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const jid = normalizeJid(body.jid);
    if (!isWhatsAppJid(jid)) return sendJson(res, 400, { error: "invalid jid" });
    if (!requireConnected(res)) return;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const values = Array.isArray(body.values) ? body.values.filter((v) => typeof v === "string" && v.trim()).slice(0, 12) : [];
    if (!name || values.length < 2) return sendJson(res, 400, { error: "name and at least 2 values are required" });
    try {
      const sent = await activeSocket.sendMessage(jid, { poll: { name, values, selectableCount: Number(body.selectableCount) || 1 } });
      return sendJson(res, 200, { ok: true, messageId: sent?.key?.id || null });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "poll send failed" });
    }
  }
  if (req.method === "GET" && req.url?.startsWith("/group-metadata")) {
    if (!requireConnected(res)) return;
    const url = new URL(req.url, "http://127.0.0.1");
    const jid = normalizeJid(url.searchParams.get("jid") || "");
    if (!jid.endsWith("@g.us")) return sendJson(res, 400, { error: "jid must be a group JID" });
    try {
      const meta = await activeSocket.groupMetadata(jid);
      return sendJson(res, 200, {
        id: meta.id,
        subject: meta.subject,
        owner: meta.owner || null,
        size: Array.isArray(meta.participants) ? meta.participants.length : 0,
        participants: (meta.participants || []).map((p) => ({ id: p.id, admin: p.admin || null })),
        desc: meta.desc?.toString?.() || meta.desc || "",
      });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "failed to fetch group metadata" });
    }
  }
  if (req.method === "GET" && req.url?.startsWith("/profile-picture")) {
    if (!requireConnected(res)) return;
    const url = new URL(req.url, "http://127.0.0.1");
    const jid = normalizeJid(url.searchParams.get("jid") || "");
    if (!isWhatsAppJid(jid)) return sendJson(res, 400, { error: "invalid jid" });
    try {
      const profilePictureUrl = await activeSocket.profilePictureUrl(jid, "image").catch(() => null);
      return sendJson(res, 200, { jid, profilePictureUrl });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "failed to fetch profile picture" });
    }
  }
  if (req.method === "POST" && req.url === "/send-raw") {
    let body;
    try { body = await readBody(req, 65536); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const jid = normalizeJid(body.jid);
    if (!isWhatsAppJid(jid)) return sendJson(res, 400, { error: "invalid jid" });
    if (!requireConnected(res)) return;
    const message = body.message;
    const options = body.options && typeof body.options === "object" ? body.options : {};
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      return sendJson(res, 400, { error: "message object is required" });
    }
    try {
      const sent = await activeSocket.sendMessage(jid, message, options);
      return sendJson(res, 200, { ok: true, messageId: sent?.key?.id || null });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "raw send failed" });
    }
  }
  if (req.method === "POST" && req.url === "/simulate-command") {
    let body;
    try { body = await readBody(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    if (!requireConnected(res)) return;
    if (!commandHandlerRef || typeof commandHandlerRef.handle !== "function") {
      return sendJson(res, 503, { error: "command handler is not ready" });
    }
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) return sendJson(res, 400, { error: "text is required" });

    const from = normalizeJid(body.from) || resolveSelfJid(activeSocket?.authState?.creds, activeSocket?.user);
    if (!from || !isWhatsAppJid(from)) return sendJson(res, 400, { error: "from must be a valid JID or omitted for self" });
    const sender = normalizeJid(body.sender) || from;
    const pushName = typeof body.pushName === "string" && body.pushName.trim() ? body.pushName.trim().slice(0, 80) : "MCP";
    const isGroup = from.endsWith("@g.us");
    const prefix = (global.prefix || ".")[0] || ".";
    const isCommand = text.startsWith(prefix);
    const withoutPrefix = isCommand ? text.slice(prefix.length).trim() : text;
    const [commandName, ...args] = withoutPrefix.split(/\s+/);

    const m = {
      key: { remoteJid: from, fromMe: false, id: "MCP" + Date.now() },
      from,
      sender: isGroup ? sender : from,
      pushName,
      body: text,
      text,
      isGroup,
      isBaileys: false,
      type: "conversation",
      message: { conversation: text },
      mentionedJid: [],
      quoted: null,
      reply: async (t) => activeSocket.sendMessage(from, { text: String(t) }),
    };
    if (isCommand) {
      m.command = (commandName || "").toLowerCase();
      m.args = args;
      m.prefix = prefix;
    }

    try {
      await commandHandlerRef.handle(activeSocket, m);
      return sendJson(res, 200, { ok: true, simulated: true, command: m.command || null, from });
    } catch (error) {
      return sendJson(res, 502, { error: error?.message || "simulate command failed" });
    }
  }
  return sendJson(res, 404, { error: "not found" });
}

function attach(sock, log, commands, commandHandler) {
  activeSocket = sock;
  if (commands instanceof Map) commandMap = commands;
  if (commandHandler && typeof commandHandler.handle === "function") commandHandlerRef = commandHandler;
  if (server) return;
  try { loadOrCreateToken(); }
  catch (error) {
    log?.warn(`MCP control token unavailable: ${error.message}`);
    return;
  }

  server = http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      log?.error(`MCP control request failed: ${error.message}`);
      if (!res.headersSent) sendJson(res, 500, { error: "internal error" });
    });
  });
  server.on("error", (error) => {
    log?.warn(`MCP control server unavailable: ${error.message}`);
  });
  server.listen(port, host, () => log?.info(`MCP control ready at http://${host}:${port}`));
}

module.exports = { attach, rememberMessageJids };
