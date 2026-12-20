/**
 * @file src/commands/setmenu.js
 * @command setmenu
 * @category Owner
 * @description Change menu display style (1-6)
 * @usage .setmenu <1-6>
 * @aliases menustyle
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setmenu",
  aliases: ["menustyle"],
  category: "Owner",
  description: "Change menu display style (1-6)",
  usage: ".setmenu <1-6>",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Current style: ${global.db?.setting?.style || 6}\n\nUsage: ${global.prefix}setmenu <1-6>\n\n1-3: Text with preview link\n4: Two-level text\n5: Single_select categories\n6: Enhanced single_select (default)`,
        footer: global.footer,
        quoted: m,
      });
    }

    const style = parseInt(args[0]);
    if (style < 1 || style > 6) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "Style must be between 1 and 6.",
        footer: global.footer,
        quoted: m,
      });
    }

    global.db.setting.style = style;
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ Menu style changed to ${style}.`,
      footer: global.footer,
      quoted: m,
    });
  },
};
