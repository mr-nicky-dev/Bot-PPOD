/**
 * @file src/commands/profit.js
 * @command profit
 * @category Reseller
 * @description Lihat profit & saldo profit
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "profit",
  category: "Reseller",
  description: "Lihat profit & saldo profit",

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

    if (users.reseller_expires_at > 0 && Date.now() >= users.reseller_expires_at) {
      users.reseller = false;
      users.reseller_activated_at = 0;
      users.reseller_expires_at = 0;
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: texted("bold", "Status reseller sudah expired."),
        footer: global.footer,
        quoted: m,
      });
    }

    const profits = users.profit || {};
    const prodProfits = profits.products || {};
    const allCfg = profits.all;
    const balance = users.profit_balance || 0;

    let txt = `乂  *P R O F I T*\n\n`;
    txt += `◦ *Saldo Profit* : ${fmtRp(balance)}\n\n`;

    if (allCfg) {
      txt += `*Global (semua produk)*\n`;
      txt += `  ${allCfg.type === "percent" ? allCfg.value + "%" : fmtRp(allCfg.value)}\n\n`;
    }

    const keys = Object.keys(prodProfits);
    if (keys.length > 0) {
      txt += `*Per Produk*\n`;
      const products = global.db?.setting?.product || [];
      keys.forEach((k) => {
        const p = prodProfits[k];
        const label = products.find((x) => x.kode === k);
        txt += `• *${k}* (${label ? label.keterangan : "?"}): ${p.type === "percent" ? p.value + "%" : fmtRp(p.value)}\n`;
      });
      txt += `\n`;
    }

    if (keys.length === 0 && !allCfg) {
      txt += `Belum ada pengaturan profit.\n`;
      txt += `Gunakan ${global.prefix}setprofit <kode> <nominal/persen>\n`;
      txt += `atau ${global.prefix}setprofitall <nominal/persen>\n\n`;
    }

    txt += `${global.prefix}withdrawprofit <nominal> untuk tarik profit ke saldo utama.\n`;
    txt += `> ${global.footer || ""}`;

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("💰 Withdraw", `${global.prefix}withdrawprofit`),
    ], {
      text: txt,
      footer: global.footer,
      quoted: m,
    });
  },
};
