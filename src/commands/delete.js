/**
 * @file src/commands/delete.js
 * @command delete
 * @category Group
 * @description Delete bot's message
 * @usage .delete (reply to a bot message)
 * @aliases del, unsend
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "delete",
  aliases: ["del", "unsend"],
  category: "Group",
  description: "Delete bot's message",
  usage: ".delete (reply to a bot message)",

  async execute({ sock, m }) {
    if (!m.quoted) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Reply to a message to delete.", footer: global.footer, quoted: m });
    if (!m.quoted.key?.fromMe) return;

    try {
      await sock.sendMessage(m.from, { delete: m.quoted.key });
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `❌ ${e.message}`, footer: global.footer, quoted: m });
    }
  },
};
