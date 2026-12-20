/**
 * @file src/commands/setppgroup.js
 * @command setppgroup
 * @category Group
 * @description Set group profile picture (reply to image)
 * @usage .setppgroup (reply to image)
 * @aliases setppgc
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setppgroup",
  aliases: ["setppgc"],
  category: "Group",
  description: "Set group profile picture (reply to image)",
  usage: ".setppgroup (reply to image)",
  admin: true,

  async execute({ sock, m }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });
    const quoted = m.quoted;
    if (!quoted?.message?.imageMessage) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: "Reply to an image.", footer: global.footer, quoted: m });
    }

    try {
      const buffer = await sock.downloadMediaMessage(quoted.message);
      await sock.updateProfilePicture(m.from, buffer);
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: "✅ Group picture updated.", footer: global.footer, quoted: m });
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `❌ ${e.message}`, footer: global.footer, quoted: m });
    }
  },
};
