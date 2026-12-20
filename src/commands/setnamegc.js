/**
 * @file src/commands/setnamegc.js
 * @command setnamegc
 * @category Group
 * @description Change group name
 * @usage .setnamegc <new name>
 * @aliases setname, setsubject
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setnamegc",
  aliases: ["setname", "setsubject"],
  category: "Group",
  description: "Change group name",
  usage: ".setnamegc <new name>",
  admin: true,

  async execute({ sock, m, args }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });
    if (!args.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Usage: .setnamegc <new name>", footer: global.footer, quoted: m });
    await sock.groupUpdateSubject(m.from, args.join(" "));
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "✅ Group name updated.", footer: global.footer, quoted: m });
  },
};
