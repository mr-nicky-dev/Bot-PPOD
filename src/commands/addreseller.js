/**
 * @file src/commands/addreseller.js
 * @command addreseller
 * @category Owner
 * @description Activate reseller for a user
 * @usage .addreseller <number> [days]
 * @aliases addresel
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");
const { getModel } = require("../lib/schema");

module.exports = {
  name: "addreseller",
  aliases: ["addresel"],
  category: "Owner",
  description: "Activate reseller for a user",
  usage: ".addreseller <number> [days]",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Usage: ${global.prefix}addreseller <number> [days]\n0 days = permanent`,
        footer: global.footer,
        quoted: m,
      });
    }

    const number = args[0].replace(/[^0-9]/g, "");
    const days = parseInt(args[1]) || 0;
    const jid = `${number}@s.whatsapp.net`;
    let user = global.db.users.find((u) => u.jid === jid);

    if (!user) {
      user = { jid, ...getModel(require("../lib/schema").models.users) };
      global.db.users.push(user);
    }

    user.reseller = true;
    user.reseller_activated_at = Date.now();
    user.reseller_expires_at = days > 0 ? Date.now() + days * 86400000 : 0;

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ @${number} is now a reseller${days > 0 ? ` for ${days} days` : " (permanent)"}.`,
      footer: global.footer,
      quoted: m,
    });
  },
};
