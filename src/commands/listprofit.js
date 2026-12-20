/**
 * @file src/commands/listprofit.js
 * @command listprofit
 * @category Owner
 * @description Lihat profit seluruh reseller
 * @aliases profitall
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "listprofit",
  aliases: ["profitall"],
  owner: true,
  category: "Owner",
  description: "Lihat profit seluruh reseller",

  async execute({ sock, m, args }) {
    const users = global.db?.users || [];
    const resellers = users.filter(u => u.reseller && (u.profit_balance || 0) > 0);

    if (resellers.length === 0) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: texted("bold", "Belum ada reseller dengan saldo profit."),
        footer: global.footer,
        quoted: m,
      });
    }

    // Sort by profit_balance descending
    resellers.sort((a, b) => (b.profit_balance || 0) - (a.profit_balance || 0));

    let txt = `乂  *L I S T   P R O F I T   R E S E L L E R*\n\n`;
    let totalProfit = 0;
    resellers.forEach((u, i) => {
      const number = u.jid.split("@")[0];
      const bal = u.profit_balance || 0;
      totalProfit += bal;
      txt += `${i + 1}. *${number}* — ${fmtRp(bal)}\n`;
    });
    txt += `\n*Total Profit* : ${fmtRp(totalProfit)}`;
    txt += `\n*Jumlah Reseller* : ${resellers.length}`;
    txt += `\n\n> ${global.footer || ""}`;

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
    ], {
      text: txt,
      footer: global.footer,
      quoted: m,
    });
  },
};
