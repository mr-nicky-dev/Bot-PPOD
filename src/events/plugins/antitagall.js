/**
 * @file src/events/plugins/antitagall.js
 * @event antitagall
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
const log = require("../../lib/logger");

module.exports = {
  name: "antitagall",
  async execute({ sock, m, group }) {
    if (!m.text) return;
    if (!global.db.setting.antitagall && !group.antitagall) return;

    const tagAllRegex = /@everyone|@all|@全体/i;
    if (!tagAllRegex.test(m.text)) return;

    try {
      const groupMetadata = await sock.groupMetadata(m.from);
      const isAdmin = groupMetadata.participants
        .filter(p => p.admin)
        .some(p => p.id === m.sender);
      if (isAdmin) return;

      await sock.sendMessage(m.from, { text: `⚠️ *Anti-TagAll*: Mass mention detected!`, mentions: [m.sender] });
      await sock.sendMessage(m.from, { delete: m.key });
    } catch (e) {
      log.error(`antitagall failed: ${e.message}`);
    }
  },
};
