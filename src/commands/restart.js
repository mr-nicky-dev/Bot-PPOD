/**
 * @file src/commands/restart.js
 * @command restart
 * @category Owner
 * @description Restart the bot
 * @usage .restart
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "restart",
  category: "Owner",
  description: "Restart the bot",
  usage: ".restart",
  owner: true,

  async execute({ sock, m }) {
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
    ], {
      text: "🔄 Restarting...",
      footer: global.footer,
      quoted: m,
    });
    process.exit(0);
  },
};
