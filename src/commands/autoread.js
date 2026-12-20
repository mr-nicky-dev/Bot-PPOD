/**
 * @file src/commands/autoread.js
 * @command autoread
 * @category Owner
 * @description Toggle auto-read messages
 * @usage .autoread on/off
 * @aliases autoreadmsg
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "autoread",
  aliases: ["autoreadmsg"],
  category: "Owner",
  description: "Toggle auto-read messages",
  usage: ".autoread on/off",
  owner: true,

  async execute({ sock, m, args }) {
    const setting = global.db.setting;
    if (!args.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `Auto-read: ${setting.autoread ? "✅ ON" : "❌ OFF"}`,
      footer: global.footer,
      quoted: m,
    });

    const val = args[0] === "on" || args[0] === "1" || args[0] === "true";
    setting.autoread = val;
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ Auto-read ${val ? "enabled" : "disabled"}.`,
      footer: global.footer,
      quoted: m,
    });
  },
};
