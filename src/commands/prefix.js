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
