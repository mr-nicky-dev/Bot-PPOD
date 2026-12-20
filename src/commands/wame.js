/**
 * @file src/commands/wame.js
 * @command wame
 * @category Misc
 * @description Get WhatsApp contact link
 * @usage .wame [number]
 * @aliases contact, wa
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "wame",
  aliases: ["contact", "wa"],
  category: "Misc",
  description: "Get WhatsApp contact link",
  usage: ".wame [number]",

  async execute({ sock, m, args }) {
    const number = args[0] ? args[0].replace(/[^0-9]/g, "") : m.sender.split("@")[0];
    const link = `wa.me/${number}`;
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: `📱 Contact link: https://${link}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
