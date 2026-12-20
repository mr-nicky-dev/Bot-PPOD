/**
 * @file src/commands/kick.js
 * @command kick
 * @category Group
 * @description Kick member from group
 * @usage .kick @user or reply to message
 * @aliases remove, keluarkan
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "kick",
  aliases: ["remove", "keluarkan"],
  category: "Group",
  description: "Kick member from group",
  usage: ".kick @user or reply to message",
  admin: true,

  async execute({ sock, m, args }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });

    let target = m.mentions?.[0] || m.quoted?.sender;
    if (!target && args.length) {
      const num = args[0].replace(/[^0-9]/g, "");
      target = num + "@s.whatsapp.net";
    }
    if (!target) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Tag or reply to the person you want to kick.", footer: global.footer, quoted: m });

    try {
      await sock.groupParticipantsUpdate(m.from, [target], "remove");
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `❌ Failed: ${e.message}`, footer: global.footer, quoted: m });
    }
  },
};
