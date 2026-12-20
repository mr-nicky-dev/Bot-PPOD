/**
 * @file src/commands/delpremium.js
 * @command delpremium
 * @category Owner
 * @description Remove premium status from user
 * @usage .delpremium <number>
 * @aliases removepremium, hapuspremium
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "delpremium",
  aliases: ["removepremium", "hapuspremium"],
  category: "Owner",
  description: "Remove premium status from user",
  usage: ".delpremium <number>",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `Usage: ${global.prefix}delpremium <number>`,
      footer: global.footer,
      quoted: m,
    });

    const number = args[0].replace(/[^0-9]/g, "");
    const jid = `${number}@s.whatsapp.net`;
    const user = global.db.users.find(u => u.jid === jid);

    if (!user) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `User @${number} not found in database.`,
      footer: global.footer,
      quoted: m,
    });

    user.premium = false;
    user.expired = 0;

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ Premium removed from @${number}.`,
      footer: global.footer,
      quoted: m,
    });
  },
};
