/**
 * @file src/lib/helper.js
 * @module helper
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
require("../../settings");

function runtime(seconds) {
  seconds = Number(seconds);
  const d = Math.floor(seconds / (3600 * 24));
  const h = Math.floor((seconds % (3600 * 24)) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const dDisplay = d > 0 ? d + "d " : "";
  const hDisplay = h > 0 ? h + "h " : "";
  const mDisplay = m > 0 ? m + "m " : "";
  const sDisplay = s > 0 ? s + "s" : "";
  return dDisplay + hDisplay + mDisplay + sDisplay;
}

function isOwner(senderNumber = "", msg = null) {
  const candidates = [senderNumber];
  if (msg && typeof msg === "object") {
    candidates.push(msg.sender, msg.from, msg.key?.remoteJidAlt, msg.key?.participant, msg.key?.remoteJid);
  }
  const owners = []
    .concat(global.nomorOwner || [], global.owner || [], global.lidOwner || [])
    .map((v) => String(v).replace(/[^0-9]/g, ""))
    .filter(Boolean);
  return candidates
    .filter(Boolean)
    .map((v) => String(v).replace(/[^0-9]/g, ""))
    .some((n) => owners.includes(n));
}

function parseMessage(text) {
  if (!text || typeof text !== "string") return null;

  // Check multiprefix array first, then fallback to global.prefix
  const prefixes = global.db?.setting?.prefix || [global.prefix || "."];
  const prefixArr = Array.isArray(prefixes) ? prefixes : [prefixes];

  let matchedPrefix = null;
  for (const p of prefixArr) {
    if (text.startsWith(p)) {
      matchedPrefix = p;
      break;
    }
  }

  if (!matchedPrefix) return null;

  const body = text.slice(matchedPrefix.length).trim();
  if (!body) return null;

  const parts = body.split(/\s+/);
  const command = parts[0]?.toLowerCase();
  const args = parts.slice(1);
  return { command, args, body };
}

function extractNumber(jid) {
  if (!jid) return "";
  return jid.replace(/[^0-9]/g, "").replace(/^62/, "0");
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Selamat Pagi";
  if (h < 15) return "Selamat Siang";
  if (h < 19) return "Selamat Sore";
  return "Selamat Malam";
}

function getBaileysVersion() {
  try {
    const pkg = require("../../package.json");
    const ver = pkg.dependencies["@ms-nicky/baileys"] || "";
    return ver.replace(/[\^~]/g, "");
  } catch { return ""; }
}

function texted(style, text) {
  if (style === "bold") return "*" + text + "*";
  if (style === "italic") return "_" + text + "_";
  if (style === "mono") return "```" + text + "```";
  return text;
}

function fmtRp(n) {
  return "Rp" + Number(n || 0).toLocaleString("id-ID");
}

function greetingWIB() {
  const h = parseInt(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta", hour: "2-digit", hour12: false }));
  if (h >= 3 && h < 11) return "Selamat Pagi";
  if (h >= 11 && h < 15) return "Selamat Siang";
  if (h >= 15 && h < 18) return "Selamat Sore";
  return "Selamat Malam";
}

function isToday(timestamp) {
  if (!timestamp) return false;
  const now = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const then = new Date(timestamp).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  return now === then;
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString("id-ID");
}

function example(isPrefix, command, args) {
  return "*Example* : " + isPrefix + command + " " + args;
}

function sanitize(str) {
  if (!str || typeof str !== "string") return "";
  return str.replace(/[*_`~>]/g, "").substring(0, 500);
}

function jsonFormat(obj) {
  if (obj instanceof Error) {
    return JSON.stringify({ error: obj.message }, null, 2);
  }
  return JSON.stringify(obj, null, 2);
}

function ucword(str) {
  return (str + "").replace(/^(.)|\s+(.)/g, ($1) => $1.toUpperCase());
}

function toDate(ms) {
  if (!ms) return "-";
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  let result = "";
  if (days > 0) result += days + "d ";
  if (hours > 0) result += hours + "h ";
  if (minutes > 0) result += minutes + "m ";
  if (seconds > 0) result += seconds + "s";
  return result.trim() || "0s";
}

function toTime(ms) {
  if (!ms) return "-";
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  let result = "";
  if (hours > 0) result += hours + "h ";
  if (minutes > 0) result += minutes + "m ";
  if (seconds > 0) result += seconds + "s";
  return result.trim() || "0s";
}

function timeReverse(ms) {
  if (!ms || ms <= 0) return "-";
  return toTime(ms);
}

function arrayJoin(arr) {
  if (!arr || !arr.length) return "";
  if (arr.length === 1) return arr[0];
  return arr.slice(0, -1).join(", ") + " and " + arr[arr.length - 1];
}

function jidCleaner(jid) {
  let number = jid?.replace(/\D/g, "") || "";
  if (!number.startsWith("62")) number = "62" + number;
  return number;
}

function normalizeDestination(dest) {
  return dest?.replace(/\D/g, "") || "";
}

function isUrl(url) {
  try {
    new URL(url);
    return true;
  } catch { return false; }
}

function formatSize(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(1) + " " + units[i];
}

async function notifyOwners(sock, text) {
  try {
    const owners = global.nomorOwner;
    if (!owners) return;
    const jids = Array.isArray(owners) ? owners : [owners];
    for (const owner of jids) {
      const jid = owner.includes("@") ? owner : owner + "@s.whatsapp.net";
      await sock.sendMessage(jid, { text }).catch(() => {});
    }
  } catch {}
}

module.exports = {
  runtime, isOwner, parseMessage, extractNumber, greeting, getBaileysVersion,
  texted, fmtRp, greetingWIB, isToday, formatNumber, example, jsonFormat, sanitize,
  ucword, toDate, toTime, timeReverse, arrayJoin, jidCleaner,
  normalizeDestination, isUrl, formatSize, notifyOwners,
};