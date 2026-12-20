/**
 * @file src/events/plugins/antivirtex.js
 * @event antivirtex
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
const log = require("../../lib/logger");

module.exports = {
  name: "antivirtex",
  async execute({ sock, m, group }) {
    if (!group.antivirtex || !m.text) return;

    if (m.text.length < 5000) return;

    try {
      const groupMetadata = await sock.groupMetadata(m.from);
      const isAdmin = groupMetadata.participants
        .filter(p => p.admin)
        .some(p => p.id === m.sender);
      if (isAdmin) return;

      await sock.sendMessage(m.from, { text: `⚠️ *Anti-Virtex*: Long message detected, deleting.`, mentions: [m.sender] });
      await sock.sendMessage(m.from, { delete: m.key });
    } catch (e) {
      log.error(`antivirtex failed: ${e.message}`);
    }
  },
};
