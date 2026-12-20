/**
 * @file src/commands/setmenu_func.js
 * @command setmenu_func
 * @category Owner
 * @description Set custom footer text for menu
 * @usage .setmenu_func <text>
 * @aliases menufunc, setmenuf
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setmenu_func",
  aliases: ["menufunc", "setmenuf"],
  category: "Owner",
  description: "Set custom footer text for menu",
  usage: ".setmenu_func <text>",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Current footer: ${global.db?.setting?.menu_footer || "empty"}`,
        footer: global.footer,
        quoted: m,
      });
    }
    global.db.setting.menu_footer = args.join(" ");
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "✅ Menu footer updated.",
      footer: global.footer,
      quoted: m,
    });
  },
};
