/**
 * @file src/commands/delreseller.js
 * @command delreseller
 * @category Owner
 * @description Remove reseller status from a user
 * @usage .delreseller <number>
 * @aliases removereseller, hapusreseller
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "delreseller",
  aliases: ["removereseller", "hapusreseller"],
  category: "Owner",
  description: "Remove reseller status from a user",
  usage: ".delreseller <number>",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Usage: ${global.prefix}delreseller <number>`,
        footer: global.footer,
        quoted: m,
      });
    }

    const number = args[0].replace(/[^0-9]/g, "");
    const jid = `${number}@s.whatsapp.net`;
    const user = global.db.users.find((u) => u.jid === jid);

    if (!user) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `User @${number} not found in database.`,
        footer: global.footer,
        quoted: m,
      });
    }

    user.reseller = false;
    user.reseller_activated_at = 0;
    user.reseller_expires_at = 0;

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ Reseller status removed from @${number}.`,
      footer: global.footer,
      quoted: m,
    });
  },
};
