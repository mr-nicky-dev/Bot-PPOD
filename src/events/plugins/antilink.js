/**
 * @file src/events/plugins/antilink.js
 * @event antilink
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
const log = require("../../lib/logger");

module.exports = {
  name: "antilink",
  async execute({ sock, m, group }) {
    if (!group.antilink || !m.text) return;

    const linkRegex = /https?:\/\/[^\s]+|chat\.whatsapp\.com\/[^\s]+/i;
    if (!linkRegex.test(m.text)) return;

    try {
      const groupMetadata = await sock.groupMetadata(m.from);
      const isAdmin = groupMetadata.participants
        .filter(p => p.admin)
        .some(p => p.id === m.sender);
      if (isAdmin) return;

      await sock.sendMessage(m.from, { text: `⚠️ *Anti-Link*: @${m.sender.split("@")[0]} links are not allowed!`, mentions: [m.sender] });
      await sock.sendMessage(m.from, { delete: m.key });
    } catch (e) {
      log.error(`antilink kick failed: ${e.message}`);
    }
  },
};
