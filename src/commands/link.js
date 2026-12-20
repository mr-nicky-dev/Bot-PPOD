/**
 * @file src/commands/link.js
 * @command link
 * @category Group
 * @description Get group invite link
 * @usage .link
 * @aliases linkgc, gclink
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "link",
  aliases: ["linkgc", "gclink"],
  category: "Group",
  description: "Get group invite link",
  usage: ".link",
  admin: true,

  async execute({ sock, m }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });
    try {
      const code = await sock.groupInviteCode(m.from);
      const link = `https://chat.whatsapp.com/${code}`;
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `🔗 Group link:\n${link}`, footer: global.footer, quoted: m });
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `❌ ${e.message}`, footer: global.footer, quoted: m });
    }
  },
};
