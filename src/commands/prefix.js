/**
 * @file src/commands/prefix.js
 * @command prefix
 * @category Owner
 * @description Set bot prefix
 * @usage .prefix <new_prefix>
 * @aliases setprefix
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "prefix",
  aliases: ["setprefix"],
  category: "Owner",
  description: "Set bot prefix",
  usage: ".prefix <new_prefix>",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Current prefix: ${global.prefix}`,
        footer: global.footer,
        quoted: m,
      });
    }
    const newPrefix = args[0];
    global.db.setting.prefix = newPrefix;
    global.prefix = newPrefix;
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ Prefix changed to "${newPrefix}"`,
      footer: global.footer,
      quoted: m,
    });
  },
};
