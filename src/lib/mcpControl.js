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
  return sendJson(res, 404, { error: "not found" });
}

function attach(sock, log, commands) {
  activeSocket = sock;
  if (commands instanceof Map) commandMap = commands;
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
