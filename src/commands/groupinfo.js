/**
 * @file src/commands/groupinfo.js
 * @command groupinfo
 * @category Group
 * @description Show group information
 * @usage .groupinfo
 * @aliases infogroup, gcinfo
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "groupinfo",
  aliases: ["infogroup", "gcinfo"],
  category: "Group",
  description: "Show group information",
  usage: ".groupinfo",

  async execute({ sock, m }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });

    const meta = await sock.groupMetadata(m.from);
    const group = global.db.groups.find(g => g.jid === m.from) || {};
    const admins = meta.participants.filter(p => p.admin).length;
    const total = meta.participants.length;

    const text = `📋 *Group Info*\n\nName: ${meta.subject}\nID: ${meta.id}\nMembers: ${total}\nAdmins: ${admins}\nCreated: ${new Date(meta.creation).toLocaleDateString("id-ID")}\nMute: ${group.mute ? "✅" : "❌"}\nAnti-Link: ${group.antilink ? "✅" : "❌"}`;
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text, footer: global.footer, quoted: m });
  },
};
