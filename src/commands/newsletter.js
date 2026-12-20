/**
 * @file src/commands/newsletter.js
 * @command newsletter
 * @category Misc
 * @description Follow bot's newsletter
 * @usage .newsletter
 * @aliases follow, news
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "newsletter",
  aliases: ["follow", "news"],
  category: "Misc",
  description: "Follow bot's newsletter",
  usage: ".newsletter",

  async execute({ sock, m }) {
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: "📬 *Newsletter*\n\nFollow our channel for updates!\nComing soon.",
      footer: global.footer,
      quoted: m,
    });
  },
};
