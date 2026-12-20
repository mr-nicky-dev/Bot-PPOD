/**
 * @file src/commands/ping.js
 * @command ping
 * @category Misc
 * @description Check bot response speed
 * @usage .ping
 * @aliases p
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "ping",
  aliases: ["p"],
  category: "Misc",
  description: "Check bot response speed",
  usage: ".ping",

  async execute({ sock, m }) {
    const start = Date.now();
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: "Pong!",
      footer: global.footer,
      quoted: m,
    });
  },
};
