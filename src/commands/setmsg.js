/**
 * @file src/commands/setmsg.js
 * @command setmsg
 * @category Owner
 * @description Change menu message template
 * @usage .setmsg <text>\nUse +tag, +name, +greeting, +db, +module, +version
 * @aliases setmenu_msg
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setmsg",
  aliases: ["setmenu_msg"],
  category: "Owner",
  description: "Change menu message template",
  usage: ".setmsg <text>\nUse +tag, +name, +greeting, +db, +module, +version",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Current message:\n${global.db?.setting?.msg || global.MenuMsg}\n\nUsage: ${global.prefix}setmsg <new template>`,
        footer: global.footer,
        quoted: m,
      });
    }

    const msg = args.join(" ");
    global.db.setting.msg = msg;
    global.MenuMsg = msg;
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "✅ Menu message updated.",
      footer: global.footer,
      quoted: m,
    });
  },
};
