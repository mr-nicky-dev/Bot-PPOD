#!/usr/bin/env node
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

function diagnose(errorText) {
  const message = String(errorText || "").toLowerCase();
  if (message.includes("bad-request") && (message.includes("assertsessions") || message.includes("relaymessage"))) {
    return {
      category: "Baileys send/session error",
      finding: "Permintaan gagal ketika Baileys memeriksa session Signal penerima sebelum relayMessage. Log belum membuktikan apakah session penerima tidak ada, identitas JID/LID tidak cocok, atau server menolak payload.",
      next_steps: [
        "Coba kirim pesan teks biasa ke chat yang sama untuk membedakan error session dari payload interactiveMessage.",
        "Jika teks biasa berhasil, uji command .menu tanpa interactive buttons atau gambar untuk mengisolasi payload native-flow.",
        "Jika teks biasa juga gagal, periksa JID penerima dan session perangkat tertaut; pertahankan folder session sebelum melakukan reset.",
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
}));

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
