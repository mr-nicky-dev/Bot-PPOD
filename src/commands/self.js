/**
 * @file src/commands/self.js
 * @command self
 * @category Owner
 * @description Toggle self mode (bot only replies to owner)
 * @usage .self on/off
 * @aliases selfmode
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "self",
  aliases: ["selfmode"],
  category: "Owner",
  description: "Toggle self mode (bot only replies to owner)",
  usage: ".self on/off",
  owner: true,

  async execute({ sock, m, args }) {
    const setting = global.db.setting;
    if (!args.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `Self mode: ${setting.self ? "✅ ON" : "❌ OFF"}`,
      footer: global.footer,
      quoted: m,
    });

    const val = args[0] === "on" || args[0] === "1" || args[0] === "true";
    setting.self = val;
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ Self mode ${val ? "enabled" : "disabled"}.`,
      footer: global.footer,
      quoted: m,
    });
  },
};
