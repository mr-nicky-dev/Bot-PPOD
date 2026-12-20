/**
 * @file src/commands/add.js
 * @command add
 * @category Group
 * @description Add member to group
 * @usage .add <number>
 * @aliases tambah
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "add",
  aliases: ["tambah"],
  category: "Group",
  description: "Add member to group",
  usage: ".add <number>",
  admin: true,

  async execute({ sock, m, args }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });
    if (!args.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: `Usage: ${global.prefix}add <number>`, footer: global.footer, quoted: m });

    const number = args[0].replace(/[^0-9]/g, "");
    const jid = number + "@s.whatsapp.net";

    try {
      await sock.groupParticipantsUpdate(m.from, [jid], "add");
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `❌ Failed: ${e.message}`, footer: global.footer, quoted: m });
    }
  },
};
