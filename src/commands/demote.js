require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "demote",
  category: "Group",
  description: "Demote admin to member",
  usage: ".demote @user",
  admin: true,

  async execute({ sock, m }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });
    const target = m.mentions?.[0] || m.quoted?.sender;
    if (!target) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Tag someone to demote.", footer: global.footer, quoted: m });

    try {
      await sock.groupParticipantsUpdate(m.from, [target], "demote");
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `❌ Failed: ${e.message}`, footer: global.footer, quoted: m });
    }
  },
};
