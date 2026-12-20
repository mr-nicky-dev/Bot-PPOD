/**
 * @file src/events/plugins/afk.js
 * @event afk
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
const log = require("../../lib/logger");

module.exports = {
  name: "afk",
  async execute({ sock, m, user }) {
    // If sender is AFK, remove AFK status when they send a message
    if (user.afk > 0 && user.afk !== -1) {
      const afkDuration = Date.now() - user.afk;
      const mins = Math.floor(afkDuration / 60000);
      const secs = Math.floor((afkDuration % 60000) / 1000);
      user.afk = -1;
      user.afkReason = "";
      user.afkObj = {};
      return sock.sendMessage(m.from, { text: `👋 Welcome back @${m.sender.split("@")[0]}, you were AFK for ${mins > 0 ? mins + "m " : ""}${secs}s.` });
    }

    // Check if message mentions an AFK user
    if (!m.mentions || !m.mentions.length) return;

    for (const mention of m.mentions) {
      const target = global.db.users.find(u => u.jid === mention && u.afk > 0 && u.afk !== -1);
      if (target) {
        const afkDuration = Date.now() - target.afk;
        const mins = Math.floor(afkDuration / 60000);
        const secs = Math.floor((afkDuration % 60000) / 1000);
        const reason = target.afkReason || "No reason";
        await sock.sendMessage(m.from, {
          text: `💤 @${target.jid.split("@")[0]} is AFK (${mins > 0 ? mins + "m " : ""}${secs}s)\nReason: ${reason}`,
          mentions: [target.jid],
        });
      }
    }
  },
};
