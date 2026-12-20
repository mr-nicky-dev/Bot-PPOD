/**
 * @file src/commands/setpp.js
 * @command setpp
 * @category Owner
 * @description Set bot profile picture
 * @usage .setpp (reply to image)
 * @aliases setppbot
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setpp",
  aliases: ["setppbot"],
  category: "Owner",
  description: "Set bot profile picture",
  usage: ".setpp (reply to image)",
  owner: true,

  async execute({ sock, m }) {
    const quoted = m.quoted;
    if (!quoted?.message?.imageMessage) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "Reply to an image with .setpp",
        footer: global.footer,
        quoted: m,
      });
    }

    try {
      const buffer = await sock.downloadMediaMessage(quoted.message);
      await sock.updateProfilePicture(m.from === m.sender ? m.sender : m.from, buffer);
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "✅ Profile picture updated.",
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `❌ ${e.message}`,
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
