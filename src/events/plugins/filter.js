/**
 * @file src/events/plugins/filter.js
 * @event filter
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
const log = require("../../lib/logger");

module.exports = {
  name: "filter",
  async execute({ sock, m, group }) {
    if (!group.filter || !m.text) return;
    if (!global.db.setting.toxic || !global.db.setting.toxic.length) return;

    const toxicWords = global.db.setting.toxic;
    const msgLower = m.text.toLowerCase();

    for (const word of toxicWords) {
      if (msgLower.includes(word.toLowerCase())) {
        try {
          await sock.sendMessage(m.from, { text: `⚠️ *Filter*: Inappropriate word detected.`, mentions: [m.sender] });
          await sock.sendMessage(m.from, { delete: m.key });
        } catch (e) {
          log.error(`filter failed: ${e.message}`);
        }
        break;
      }
    }
  },
};
