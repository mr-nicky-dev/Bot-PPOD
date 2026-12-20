/**
 * @file src/commands/setleft.js
 * @command setleft
 * @category Group
 * @description Set goodbye text for leaving members
 * @usage .setleft <text>
 * @aliases settextleft, setgoodbye
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setleft",
  aliases: ["settextleft", "setgoodbye"],
  category: "Group",
  description: "Set goodbye text for leaving members",
  usage: ".setleft <text>",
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
    ], { text: `Current: ${group?.text_left || "(default)"}`, footer: global.footer, quoted: m });
    group.text_left = args.join(" ");
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "✅ Goodbye text updated.", footer: global.footer, quoted: m });
  },
};
