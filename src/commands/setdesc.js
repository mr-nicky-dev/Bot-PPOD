require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setdesc",
  aliases: ["setdesk", "setdescgc"],
  category: "Group",
  description: "Change group description",
  usage: ".setdesc <new description>",
  admin: true,

  async execute({ sock, m, args }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });
    if (!args.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Usage: .setdesc <text>", footer: global.footer, quoted: m });
    await sock.groupUpdateDescription(m.from, args.join(" "));
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "✅ Group description updated.", footer: global.footer, quoted: m });
  },
};
