/**
 * @file src/commands/setwelcome.js
 * @command setwelcome
 * @category Group
 * @description Set welcome text for new members
 * @usage .setwelcome <text>\nUse +tag for mention
 * @aliases settextwelcome
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setwelcome",
  aliases: ["settextwelcome"],
  category: "Group",
  description: "Set welcome text for new members",
  usage: ".setwelcome <text>\nUse +tag for mention",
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
    ], { text: `Current: ${group?.text_welcome || "(default)"}`, footer: global.footer, quoted: m });
    group.text_welcome = args.join(" ");
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "✅ Welcome text updated.", footer: global.footer, quoted: m });
  },
};
