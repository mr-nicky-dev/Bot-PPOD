/**
 * @file src/commands/setcover.js
 * @command setcover
 * @category Owner
 * @description Change menu cover image
 * @usage .setcover <url> or reply to image
 * @aliases setmenu_cover, setthumb
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { isUrl } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setcover",
  aliases: ["setmenu_cover", "setthumb"],
  category: "Owner",
  description: "Change menu cover image",
  usage: ".setcover <url> or reply to image",
  owner: true,

  async execute({ sock, m, args }) {
    let url = args[0];

    if (!url && m.quoted?.message?.imageMessage) {
      const mm = m.quoted.message.imageMessage;
      if (mm.url) url = mm.url;
    }

    if (!url) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Usage: ${global.prefix}setcover <url>\nOr reply to an image.`,
        footer: global.footer,
        quoted: m,
      });
    }

    if (!isUrl(url)) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "Invalid URL.",
        footer: global.footer,
        quoted: m,
      });
    }

    global.db.setting.cover = url;
    global.MenuFoto = url;
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "✅ Menu cover updated.",
      footer: global.footer,
      quoted: m,
    });
  },
};
