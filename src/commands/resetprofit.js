/**
 * @file src/commands/resetprofit.js
 * @command resetprofit
 * @category Owner
 * @description Reset profit balance reseller: .resetprofit 628xxx
 * @aliases clearprofit, hapusprofit
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "resetprofit",
  aliases: ["clearprofit", "hapusprofit"],
  owner: true,
  category: "Owner",
  description: "Reset profit balance reseller: .resetprofit 628xxx",

  async execute({ sock, m, args }) {
    if (!args[0]) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: `Gunakan: ${global.prefix}resetprofit <nomor>\nContoh: ${global.prefix}resetprofit 628123456`,
        footer: global.footer,
        quoted: m,
      });
    }

    const targetNumber = args[0].replace(/\D/g, "");
    const targetJid = targetNumber + "@s.whatsapp.net";
    const user = global.db.users.find(u => u.jid === targetJid);

    if (!user) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", `User ${targetNumber} tidak ditemukan.`),
        footer: global.footer,
        quoted: m,
      });
    }

    const oldBalance = user.profit_balance || 0;
    user.profit_balance = 0;
    user.profit = { products: {} };

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
    ], {
      text: `✅ *Profit Reseller Direset*\n\n◦ *User* : ${targetNumber}\n◦ *Saldo Profit Dihapus* : ${fmtRp(oldBalance)}\n◦ *Semua pengaturan profit dihapus.*`,
      footer: global.footer,
      quoted: m,
    });

    try {
      await sock.sendMessage(targetJid, {
        text: `⚠️ *Saldo profit kamu telah direset oleh owner.*\nHubungi owner untuk detail lebih lanjut.`,
      }).catch(() => {});
    } catch (_) {}
  },
};
