/**
 * @file src/commands/addsaldo.js
 * @command addsaldo
 * @category Owner
 * @description Add balance to a user
 * @usage .addsaldo <number> <amount>
 * @aliases addbalance, tambahsaldo
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");
const { getModel } = require("../lib/schema");

module.exports = {
  name: "addsaldo",
  aliases: ["addbalance", "tambahsaldo"],
  category: "Owner",
  description: "Add balance to a user",
  usage: ".addsaldo <number> <amount>",
  owner: true,

  async execute({ sock, m, args }) {
    if (args.length < 2) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Usage: ${global.prefix}addsaldo <number> <amount>\nExample: ${global.prefix}addsaldo 6285649689059 10000`,
        footer: global.footer,
        quoted: m,
      });
    }

    const number = args[0].replace(/[^0-9]/g, "");
    const amount = parseInt(args[1].replace(/[^0-9]/g, ""), 10);

    if (!amount || amount < 1) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "Amount must be a positive number.",
        footer: global.footer,
        quoted: m,
      });
    }

    const jid = `${number}@s.whatsapp.net`;
    let user = global.db.users.find((u) => u.jid === jid);

    if (!user) {
      user = { jid, ...getModel(require("../lib/schema").models.users) };
      global.db.users.push(user);
    }

    user.balance = (user.balance || 0) + amount;

    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ Successfully added Rp${amount.toLocaleString("id-ID")} to @${number}\n\nNew balance: Rp${user.balance.toLocaleString("id-ID")}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
