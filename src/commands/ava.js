/**
 * @file src/commands/ava.js
 * @command ava
 * @category Misc
 * @description Get user's profile picture
 * @usage .ava @user or reply
 * @aliases avatar, pp, profile, fotoprofil
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "ava",
  aliases: ["avatar", "pp", "profile", "fotoprofil"],
  category: "Misc",
  description: "Get user's profile picture",
  usage: ".ava @user or reply",

  async execute({ sock, m }) {
    const target = m.mentions?.[0] || m.quoted?.sender || m.sender;

    try {
      const ppUrl = await sock.profilePictureUrl(target, "image");
      await sock.sendMessage(m.from, {
        image: { url: ppUrl },
        caption: `Profile picture of @${target.split("@")[0]}`,
        mentions: [target],
      });
    } catch {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: "No profile picture found.",
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
