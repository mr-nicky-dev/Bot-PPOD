/**
 * @file src/commands/addpremium.js
 * @command addpremium
 * @category Owner
 * @description Add premium status to user
 * @usage .addpremium <number> [days]\n0 days = permanent
 * @aliases addprem
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");
const { getModel } = require("../lib/schema");

module.exports = {
  name: "addpremium",
  aliases: ["addprem"],
  category: "Owner",
  description: "Add premium status to user",
  usage: ".addpremium <number> [days]\n0 days = permanent",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `Usage: ${global.prefix}addpremium <number> [days]`,
      footer: global.footer,
      quoted: m,
    });

    const number = args[0].replace(/[^0-9]/g, "");
    const days = parseInt(args[1]) || 0;
    const jid = `${number}@s.whatsapp.net`;
    let user = global.db.users.find(u => u.jid === jid);

    if (!user) {
      user = { jid, ...getModel(require("../lib/schema").models.users) };
      global.db.users.push(user);
    }

    user.premium = true;
    user.expired = days > 0 ? Date.now() + days * 86400000 : 0;

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ @${number} is now premium${days > 0 ? ` for ${days} days` : " (permanent)"}.`,
      footer: global.footer,
      quoted: m,
    });
  },
};
