/**
 * @file src/commands/runtime.js
 * @command runtime
 * @category Misc
 * @description Show bot runtime
 * @usage .runtime
 * @aliases rt, up, uptime
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { runtime } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "runtime",
  aliases: ["rt", "up", "uptime"],
  category: "Misc",
  description: "Show bot runtime",
  usage: ".runtime",

  async execute({ sock, m }) {
    const rt = runtime(process.uptime());
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: `🤖 Bot Runtime: ${rt}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
