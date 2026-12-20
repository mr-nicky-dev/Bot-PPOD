/**
 * @file src/commands/promote.js
 * @command promote
 * @category Group
 * @description Promote member to admin
 * @usage .promote @user
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "promote",
  category: "Group",
  description: "Promote member to admin",
  usage: ".promote @user",
  admin: true,

  async execute({ sock, m }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });
    const target = m.mentions?.[0] || m.quoted?.sender;
    if (!target) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Tag someone to promote.", footer: global.footer, quoted: m });

    try {
      await sock.groupParticipantsUpdate(m.from, [target], "promote");
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `❌ Failed: ${e.message}`, footer: global.footer, quoted: m });
    }
  },
};
