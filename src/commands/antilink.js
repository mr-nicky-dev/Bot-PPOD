/**
 * @file src/commands/antilink.js
 * @command antilink
 * @category Group
 * @description Toggle anti-link protection
 * @usage .antilink on/off
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "antilink",
  category: "Group",
  description: "Toggle anti-link protection",
  usage: ".antilink on/off",
  admin: true,

  async execute({ sock, m, args }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });
    const group = global.db.groups.find(g => g.jid === m.from);
    if (!args.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: `Anti-link: ${group.antilink ? "✅ ON" : "❌ OFF"}`, footer: global.footer, quoted: m });

    const val = args[0] === "on" || args[0] === "1" || args[0] === "true";
    group.antilink = val;
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: `✅ Anti-link ${val ? "enabled" : "disabled"}.`, footer: global.footer, quoted: m });
  },
};
