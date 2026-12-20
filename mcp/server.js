#!/usr/bin/env node
/**
 * @file mcp/server.js
 * @description Komponen MCP/control; jaga stdout MCP tetap protokol dan jangan log secret/token.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFileSync } = require("child_process");
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");

const root = path.resolve(__dirname, "..");
const logFile = path.join(root, "logs", "bot.log");
const controlTokenFile = path.join(root, "session", "mcp-control.token");
const controlPort = Number(process.env.BOT_MCP_PORT || 33131);
const server = new McpServer({
  name: "bot-ppod-tools",
  version: "1.0.0",
});

function result(value) {
  return { content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] };
}

function redact(text) {
  return String(text)
    .replace(/\b\d{8,16}@(s\.whatsapp\.net|lid)\b/g, "[NOMOR]@$1")
    .replace(/(api[_-]?key|password|secret|token)(\s*[=:]\s*)[^\s,;]+/gi, "$1$2[REDACTED]");
}

function readLogLines() {
  if (!fs.existsSync(logFile)) return [];
  const stat = fs.statSync(logFile);
  const start = Math.max(0, stat.size - 2 * 1024 * 1024);
  const fd = fs.openSync(logFile, "r");
  try {
    const buffer = Buffer.alloc(stat.size - start);
    fs.readSync(fd, buffer, 0, buffer.length, start);
    return buffer.toString("utf8").split(/\r?\n/).filter(Boolean);
  } finally {
    fs.closeSync(fd);
  }
}

function botProcesses() {
  if (process.platform === "win32") return [];
  try {
    const output = execFileSync("ps", ["-eo", "pid=,args="], { encoding: "utf8" });
    return output.split(/\r?\n/).map((line) => {
      const match = line.trim().match(/^(\d+)\s+(.+)$/);
      return match && /(?:node|npm)(?:\s|$).*?(?:src\/index\.js|npm start)/.test(match[2])
        ? { pid: Number(match[1]), command: match[2] }
        : null;
    }).filter(Boolean);
  } catch {
    return [];
  }
}

function readConfig() {
  const file = path.join(root, "settings.js");
  if (!fs.existsSync(file)) return { exists: false, text: "" };
  return { exists: true, text: fs.readFileSync(file, "utf8") };
}

async function callBotControl(route, method = "GET", body) {
  if (!fs.existsSync(controlTokenFile)) throw new Error("Bot MCP control token belum ada; jalankan bot dulu.");
  const token = fs.readFileSync(controlTokenFile, "utf8").trim();
  const response = await fetch(`http://127.0.0.1:${controlPort}${route}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Bot control returned HTTP ${response.status}`);
  return data;
}

function diagnose(errorText) {
  const message = String(errorText || "").toLowerCase();
  if (message.includes("bad-request") && (message.includes("assertsessions") || message.includes("relaymessage"))) {
    return {
      category: "Baileys send/session error",
      finding: "Baileys gagal saat mengambil pre-key/session Signal penerima sebelum relayMessage. Jika pengiriman teks biasa juga gagal, payload interactive menu bukan penyebab utama. Periksa pasangan JID PN/LID yang terlihat pada log masuk.",
      next_steps: [
        "Periksa field alt pada log [IN]; bila WhatsApp memberi pasangan @lid, balasan private diarahkan melalui LID.",
        "MCP menyimpan alias PN/LID saat menerima pesan dan memakai LID untuk pengiriman ke alias yang sudah terlihat.",
        "Jika pengiriman masih gagal tanpa pasangan LID, periksa session Signal dan detail stanza dari Baileys; pertahankan folder session sebelum reset.",
      ],
      source_files: ["src/lib/ia.js", "src/commands/menu.js"],
    };
  }
  if (message.includes("405") || message.includes("connection failure")) {
    return {
      category: "WhatsApp Web handshake rejected",
      finding: "Server menolak handshake Baileys. Revisi WA Web yang digunakan bisa kedaluwarsa; pairing code yang tercetak tidak berarti pairing berhasil.",
      next_steps: ["Gunakan revisi WA Web terkini yang valid untuk Baileys.", "Hentikan retry loop sebelum mencoba revisi lain.", "Jangan hapus session terdaftar kecuali WhatsApp benar-benar meminta re-pair."],
    };
  }
  return { category: "Unclassified", finding: "Tidak ada aturan diagnosis khusus untuk error ini.", next_steps: ["Ambil log lengkap di sekitar error dan lihat stack trace pertama dari kode proyek."] };
}

server.registerTool("bot_status", {
  title: "Bot process status",
  description: "Check whether the WhatsApp bot Node process is running and whether its log file exists.",
  inputSchema: {},
}, async () => result({
  running: botProcesses(),
  log_file: logFile,
  log_exists: fs.existsSync(logFile),
  node: process.version,
  platform: `${os.platform()} ${os.release()}`,
  whatsapp: await callBotControl("/status").catch((error) => ({ available: false, reason: error.message })),
}));

server.registerTool("whatsapp_status", {
  title: "WhatsApp socket status",
  description: "Check whether the live bot socket is connected to WhatsApp.",
  inputSchema: {},
}, async () => {
  try { return result(await callBotControl("/status")); }
  catch (error) { return result({ available: false, error: error.message }); }
});

server.registerTool("send_whatsapp_message", {
  title: "Send WhatsApp message",
  description: "Send a plain text message through the running Bot PPOD socket. Outbound message action; only use when the user authorized the recipient and text.",
  inputSchema: {
    jid: z.string().min(1).max(80).describe("WhatsApp JID, e.g. 6281234567890@s.whatsapp.net"),
    text: z.string().min(1).max(4096).describe("Message text to send"),
  },
}, async ({ jid, text }) => {
  try { return result(await callBotControl("/send", "POST", { jid, text })); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("send_self_message", {
  title: "Send WhatsApp self-test",
  description: "Send a plain text test message to the bot account's own WhatsApp chat using the running socket.",
  inputSchema: {
    text: z.string().min(1).max(4096).describe("Test message text"),
  },
}, async ({ text }) => {
  try { return result(await callBotControl("/send-self", "POST", { text })); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("send_self_menu_test", {
  title: "Send the real menu to the bot's own chat",
  description: "Render the full .menu card from src/commands/menu.js in the bot's own chat using the live command registry; title is used as the display name in the menu greeting.",
  inputSchema: {
    title: z.string().min(1).max(80).default("Self Menu Test"),
  },
}, async ({ title }) => {
  try { return result(await callBotControl("/send-self-menu", "POST", { title })); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("send_whatsapp_media", {
  title: "Send WhatsApp media",
  description: "Send image/video/audio/document/sticker through the running Bot PPOD socket. media can be an http(s) URL or a local file path on this machine. Outbound action; only use when the user authorized the recipient and content.",
  inputSchema: {
    jid: z.string().min(1).max(80).describe("WhatsApp JID, e.g. 6281234567890@s.whatsapp.net or a group/LID JID"),
    type: z.enum(["image", "video", "audio", "document", "sticker"]).describe("Media type"),
    media: z.string().min(1).max(1000).describe("HTTP(S) URL or local file path"),
    caption: z.string().max(4096).optional().describe("Caption (image/video/document)"),
    mimetype: z.string().max(120).optional().describe("Optional MIME type override"),
    fileName: z.string().max(255).optional().describe("Document file name"),
    ptt: z.boolean().optional().describe("Send audio as voice note"),
    gifPlayback: z.boolean().optional().describe("Send video as GIF"),
  },
}, async (input) => {
  try { return result(await callBotControl("/send-media", "POST", input)); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("send_self_media", {
  title: "Send WhatsApp self media test",
  description: "Send image/video/audio/document/sticker to the bot account's own WhatsApp chat using the running socket. media can be an http(s) URL or a local file path on this machine.",
  inputSchema: {
    type: z.enum(["image", "video", "audio", "document", "sticker"]).describe("Media type"),
    media: z.string().min(1).max(1000).describe("HTTP(S) URL or local file path"),
    caption: z.string().max(4096).optional().describe("Caption (image/video/document)"),
    mimetype: z.string().max(120).optional().describe("Optional MIME type override"),
    fileName: z.string().max(255).optional().describe("Document file name"),
    ptt: z.boolean().optional().describe("Send audio as voice note"),
    gifPlayback: z.boolean().optional().describe("Send video as GIF"),
  },
}, async (input) => {
  try { return result(await callBotControl("/send-self-media", "POST", input)); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("bot_profile", {
  title: "Bot WhatsApp profile",
  description: "Get the running bot's WhatsApp identity (id/lid/name) from the active socket.",
  inputSchema: {},
}, async () => {
  try { return result(await callBotControl("/profile")); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("list_commands", {
  title: "List bot commands",
  description: "List commands loaded by the running bot (name, category, description, owner/group flags).",
  inputSchema: {},
}, async () => {
  try { return result(await callBotControl("/commands")); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("list_groups", {
  title: "List joined WhatsApp groups",
  description: "List groups the running bot is participating in (id, subject, participant count).",
  inputSchema: {},
}, async () => {
  try { return result(await callBotControl("/groups")); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("send_whatsapp_location", {
  title: "Send WhatsApp location",
  description: "Send a location message through the running bot socket. Outbound action; only use with authorized recipient/content.",
  inputSchema: {
    jid: z.string().min(1).max(80),
    latitude: z.number(),
    longitude: z.number(),
    name: z.string().max(200).optional(),
    address: z.string().max(300).optional(),
  },
}, async (input) => {
  try { return result(await callBotControl("/send-location", "POST", input)); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("send_whatsapp_contact", {
  title: "Send WhatsApp contact",
  description: "Send a contact card (vCard) through the running bot socket. Outbound action; only use with authorized recipient/content.",
  inputSchema: {
    jid: z.string().min(1).max(80),
    name: z.string().min(1).max(120),
    phone: z.string().min(3).max(30).describe("Phone number, digits/+ allowed"),
  },
}, async (input) => {
  try { return result(await callBotControl("/send-contact", "POST", input)); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("send_whatsapp_reaction", {
  title: "Send WhatsApp reaction",
  description: "React to a message. Requires the target message key.id (and key.remoteJid/fromMe/participant as needed). Outbound action.",
  inputSchema: {
    jid: z.string().min(1).max(80),
    emoji: z.string().max(32).describe("Emoji reaction; empty string removes reaction"),
    key: z.object({
      id: z.string().min(1),
      remoteJid: z.string().optional(),
      fromMe: z.boolean().optional(),
      participant: z.string().optional(),
    }),
  },
}, async (input) => {
  try { return result(await callBotControl("/send-reaction", "POST", input)); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("set_whatsapp_presence", {
  title: "Set WhatsApp presence",
  description: "Update presence for a chat (typing/recording/available/etc). Outbound action.",
  inputSchema: {
    jid: z.string().min(1).max(80),
    presence: z.enum(["unavailable", "available", "composing", "recording", "paused"]),
  },
}, async (input) => {
  try { return result(await callBotControl("/presence", "POST", input)); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("send_whatsapp_poll", {
  title: "Send WhatsApp poll",
  description: "Send a poll message through the running bot socket. Outbound action; only use with authorized recipient/content.",
  inputSchema: {
    jid: z.string().min(1).max(80),
    name: z.string().min(1).max(300),
    values: z.array(z.string().min(1).max(100)).min(2).max(12),
    selectableCount: z.number().int().min(1).max(12).optional(),
  },
}, async (input) => {
  try { return result(await callBotControl("/send-poll", "POST", input)); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("get_group_metadata", {
  title: "Get WhatsApp group metadata",
  description: "Fetch metadata for a group JID (subject, owner, participants).",
  inputSchema: { jid: z.string().min(1).max(80).describe("Group JID ending with @g.us") },
}, async ({ jid }) => {
  try { return result(await callBotControl("/group-metadata?jid=" + encodeURIComponent(jid))); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("get_profile_picture", {
  title: "Get WhatsApp profile picture",
  description: "Fetch profile picture URL for a WhatsApp JID.",
  inputSchema: { jid: z.string().min(1).max(80) },
}, async ({ jid }) => {
  try { return result(await callBotControl("/profile-picture?jid=" + encodeURIComponent(jid))); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("send_whatsapp_raw", {
  title: "Send raw WhatsApp message payload",
  description: "Send a raw Baileys message content object to a JID through the running socket. Powerful/advanced; outbound action. Only use with authorized recipient/content.",
  inputSchema: {
    jid: z.string().min(1).max(80),
    message: z.record(z.any()).describe("Baileys message content object, e.g. { text: 'hi' }"),
    options: z.record(z.any()).optional(),
  },
}, async (input) => {
  try { return result(await callBotControl("/send-raw", "POST", input)); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("simulate_command", {
  title: "Simulate bot command",
  description: "Simulate an incoming command/message through the running bot's command handler (useful for testing). Default sender is the bot's own chat. Outbound side effects may occur.",
  inputSchema: {
    text: z.string().min(1).max(4096).describe("Command text, e.g. .menu or .ping"),
    from: z.string().max(80).optional().describe("Source JID; defaults to bot self chat"),
    sender: z.string().max(80).optional().describe("Sender JID for group simulation"),
    pushName: z.string().max(80).optional(),
  },
}, async (input) => {
  try { return result(await callBotControl("/simulate-command", "POST", input)); }
  catch (error) { return result({ ok: false, error: error.message }); }
});

server.registerTool("get_logs", {
  title: "Read bot logs",
  description: "Read recent persisted bot logs. Phone JIDs and common secret values are redacted.",
  inputSchema: {
    lines: z.number().int().min(1).max(500).default(100).describe("Number of recent lines"),
    level: z.enum(["all", "error", "warn", "info", "in"]).default("all").describe("Optional log level filter"),
  },
}, async ({ lines, level }) => {
  let output = readLogLines();
  if (level !== "all") {
    const marker = level === "in" ? "[IN]" : `[${level.toUpperCase()}]`;
    output = output.filter((line) => line.includes(marker));
  }
  return result(output.slice(-lines).map(redact).join("\n") || "Belum ada log yang cocok.");
});

server.registerTool("recent_errors", {
  title: "Recent bot errors",
  description: "Show recent ERROR/FATAL entries and nearby stack trace lines from the bot log.",
  inputSchema: { count: z.number().int().min(1).max(30).default(10) },
}, async ({ count }) => {
  const all = readLogLines();
  const matches = [];
  for (let i = 0; i < all.length; i++) {
    if (/\[(ERROR|FATAL)\]/.test(all[i])) matches.push(all.slice(i, Math.min(i + 12, all.length)).join("\n"));
  }
  return result(matches.slice(-count).map(redact).join("\n\n---\n\n") || "Belum ada error tersimpan.");
});

server.registerTool("diagnose_error", {
  title: "Diagnose bot error",
  description: "Classify a pasted bot error and suggest focused next checks.",
  inputSchema: { error: z.string().min(1).max(12000) },
}, async ({ error }) => result(diagnose(error)));

server.registerTool("validate_config", {
  title: "Validate bot configuration",
  description: "Check settings.js for missing files and common placeholder or format problems without returning secret values.",
  inputSchema: {},
}, async () => {
  const config = readConfig();
  if (!config.exists) return result({ ok: false, issues: ["settings.js tidak ditemukan di root project."] });
  const text = config.text;
  const issues = [];
  const value = (name) => {
    const match = text.match(new RegExp(`global\\.${name}\\s*=\\s*([\\s\\S]*?)(?:\\n|$)`));
    return match ? match[1].trim() : null;
  };
  if (!value("nomorOwner")) issues.push("global.nomorOwner tidak ditemukan.");
  if (!value("bot")) issues.push("global.bot tidak ditemukan.");
  const bot = value("bot");
  if (bot && /x{3,}/i.test(bot)) issues.push("global.bot masih terlihat seperti nomor contoh.");
  const pairing = value("pairing");
  if (pairing && !/^"[A-Z0-9]{1,8}"$/i.test(pairing)) issues.push("global.pairing harus string 1–8 karakter A-Z/0-9.");
  const waVersion = value("versiWa");
  if (waVersion && !/^"\d+\.\d+\.\d+"$/.test(waVersion)) issues.push("global.versiWa bukan versi semver tiga angka.");
  if (/YOUR_|user:password|example\.com/i.test(text)) issues.push("Ada nilai konfigurasi contoh (credential/URL) yang perlu diganti sebelum fitur terkait digunakan.");
  return result({ ok: issues.length === 0, issues, checks: ["settings.js ada", "format pairing/version", "nilai contoh"] });
});

server.registerTool("check_dependencies", {
  title: "Check project dependencies",
  description: "Check installed versions of the bot runtime and MCP dependencies.",
  inputSchema: {},
}, async () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const names = ["@ms-nicky/baileys", "@modelcontextprotocol/sdk", "zod", "canvas"];
  const dependencies = {};
  for (const name of names) {
    try { dependencies[name] = require(path.join(root, "node_modules", name, "package.json")).version; }
    catch { dependencies[name] = "not installed"; }
  }
  return result({ node: process.version, declared: packageJson.dependencies, installed: dependencies });
});

server.registerTool("search_project", {
  title: "Search bot source",
  description: "Find source lines mentioning a keyword or error identifier in src/ and mcp/.",
  inputSchema: {
    query: z.string().min(2).max(100).describe("Plain text search string"),
    limit: z.number().int().min(1).max(50).default(20),
  },
}, async ({ query, limit }) => {
  const matches = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (/\.(js|json|md)$/.test(entry.name)) {
        const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
        lines.forEach((line, index) => {
          if (line.toLowerCase().includes(query.toLowerCase())) {
            matches.push(`${path.relative(root, file)}:${index + 1}: ${line.trim()}`);
          }
        });
      }
    }
  };
  for (const dir of [path.join(root, "src"), path.join(root, "mcp")]) {
    if (fs.existsSync(dir)) walk(dir);
  }
  return result(matches.slice(0, limit).map(redact).join("\n") || "Tidak ada hasil.");
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  process.stderr.write(`MCP server failed: ${error.stack || error.message}\n`);
  process.exitCode = 1;
});
