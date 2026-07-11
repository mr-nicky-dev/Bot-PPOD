/**
 * Per-user lock to prevent race conditions on balance mutations.
 * 
 * Usage:
 *   const lock = require("./lock");
 *   if (!lock.acquire(m.sender)) {
 *     return sock.sendMessage(... "Ada transaksi lain yang sedang diproses, tunggu sebentar.");
 *   }
 *   try {
 *     // ... balance operations ...
 *   } finally {
 *     lock.release(m.sender);
 *   }
 */
const locks = new Map();

function acquire(userJid) {
  if (!userJid) return false;
  if (locks.get(userJid)) return false;
  locks.set(userJid, true);
  return true;
}

function release(userJid) {
  if (!userJid) return;
  locks.delete(userJid);
}

module.exports = { acquire, release };
