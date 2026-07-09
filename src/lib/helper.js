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

/** Cek apakah sender adalah owner */
function isOwner(senderNumber) {
  const number = senderNumber.replace(/[^0-9]/g, "");
  return global.nomorOwner === number;
}

function parseMessage(text) {
  if (!text || typeof text !== "string") return null;

  const prefix = global.prefix;
  if (!text.startsWith(prefix)) return null;

  const body = text.slice(prefix.length).trim();
  const parts = body.split(/\s+/);
  const command = parts[0]?.toLowerCase();
  const args = parts.slice(1);

  return { command, args, body };
}

function extractNumber(jid) {
  if (!jid) return "";
  return jid.replace(/[^0-9]/g, "").replace(/^62/, "0");
}

module.exports = { runtime, isOwner, parseMessage, extractNumber };
