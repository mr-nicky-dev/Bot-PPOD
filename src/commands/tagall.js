/**
 * @file src/commands/tagall.js
 * @command tagall
 * @category Group
 * @description Mention all group members
 * @usage .tagall [message]
 * @aliases mentionall, everyone
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "tagall",
  aliases: ["mentionall", "everyone"],
  category: "Group",
  description: "Mention all group members",
  usage: ".tagall [message]",
  admin: true,

  async execute({ sock, m, args }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });

    const groupMetadata = await sock.groupMetadata(m.from);
    const participants = groupMetadata.participants;
    const mentions = participants.map(p => p.id);
    const text = args.length ? args.join(" ") : "Hello everyone!";

    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: `╔═══《 *TAG ALL* 》═══╗\n\n${text}\n\n╚══════════════════╝`, mentions, footer: global.footer });
  },
};
