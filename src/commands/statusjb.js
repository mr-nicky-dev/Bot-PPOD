/**
 * @file src/commands/statusjb.js
 * @command statusjb
 * @category Jadibot
 * @description Status lengkap jadibot & profit
 * @aliases statusjadibot, jbstatus
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "statusjb",
  aliases: ["statusjadibot", "jbstatus"],
  category: "Jadibot",
  description: "Status lengkap jadibot & profit",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);

    if (!users.reseller) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("🔄 Reseller", ".reseller"),
      ], {
        text: texted("bold", "Fitur ini hanya untuk reseller."),
        footer: global.footer,
        quoted: m,
      });
    }

    const bots = users.jadibot_bots || [];
    const limit = users.jadibot_limit ?? 1;
    const active = bots.filter(b => b.status === 'connected' || b.status === 'starting').length;
    const profitBalance = users.profit_balance || 0;
    const expiresAt = users.reseller_expires_at;
    const expiresText = expiresAt > 0
      ? new Date(expiresAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })
      : "Seumur hidup";

    // Count total sales (transactions where this reseller's jadibot was used)
    let totalSales = 0;
    try {
      const myBots = global.jadibotManager?.getByOwner(m.sender) || [];
      const myNumbers = myBots.map(b => b.number);
      if (myNumbers.length > 0 && global.db?.transaction) {
        totalSales = global.db.transaction.filter(t => {
          // Match by checking if the transaction was made through reseller's bot
          // This is approximate — we look at the jid and see if it's one of the bot numbers
          // Actually, we need a better tracking mechanism. For now, show all user transactions
          return t.jid === m.sender;
        }).length;
      }
    } catch (_) {}

    let txt = `乂  *S T A T U S   J A D I B O T*\n\n`;
    txt += `*Akun*\n`;
    txt += `◦ Status : ${users.reseller ? "✅ Reseller" : "Regular"}\n`;
    txt += `◦ Expired : ${expiresText}\n\n`;
    txt += `*Slot*\n`;
    txt += `◦ Limit : ${limit}\n`;
    txt += `◦ Terpakai : ${active}\n`;
    txt += `◦ Sisa : ${limit - active}\n\n`;
    txt += `*Profit*\n`;
    txt += `◦ Saldo Profit : ${fmtRp(profitBalance)}\n\n`;

    if (bots.length > 0) {
      txt += `*Bot Aktif*\n`;
      bots.forEach((b, i) => {
        const isOnline = global.jadibotManager?.isOnline(b.number);
        txt += `${i + 1}. ${isOnline ? "🟢" : "🔴"} *${b.number}* — ${b.status}\n`;
      });
      txt += `\n`;
    }

    txt += `> ${global.footer || ""}`;

    sendIA(sock, m.from, [
      quickReply("🤖 Jadibot", `${global.prefix}jadibot`),
      quickReply("💰 Profit", `${global.prefix}profit`),
      quickReply("📋 Menu", ".menu"),
    ], {
      text: txt,
      footer: global.footer,
      quoted: m,
    });
  },
};
