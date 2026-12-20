/**
 * @file src/commands/setlink.js
 * @command setlink
 * @category Owner
 * @description Set group link for menu
 * @usage .setlink <url>
 * @aliases setlinkgc, setlinkgroup, setgclink
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { isUrl } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setlink",
  aliases: ["setlinkgc", "setlinkgroup", "setgclink"],
  category: "Owner",
  description: "Set group link for menu",
  usage: ".setlink <url>",
  owner: true,

  async execute({ sock, m, args }) {
    const link = args[0];
    if (!link || !isUrl(link)) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Usage: ${global.prefix}setlink <url>`,
        footer: global.footer,
        quoted: m,
      });
    }
    global.db.setting.gclink = link;
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "✅ Group link updated.",
      footer: global.footer,
      quoted: m,
    });
  },
};
