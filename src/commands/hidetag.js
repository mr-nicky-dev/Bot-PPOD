/**
 * @file src/commands/hidetag.js
 * @command hidetag
 * @category Group
 * @description Send a message with invisible mention to all
 * @usage .hidetag <text>
 * @aliases ht
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "hidetag",
  aliases: ["ht"],
  category: "Group",
  description: "Send a message with invisible mention to all",
  usage: ".hidetag <text>",
  admin: true,

  async execute({ sock, m, args }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });

    const groupMetadata = await sock.groupMetadata(m.from);
    const mentions = groupMetadata.participants.map(p => p.id);
    const text = args.length ? args.join(" ") : "";

    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text, mentions, footer: global.footer });
  },
};
