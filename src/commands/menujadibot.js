/**
 * @file src/commands/menujadibot.js
 * @command menujadibot
 * @category Jadibot
 * @description Menu khusus reseller untuk mengelola jadibot & profit
 * @aliases menu-jadibot, jadibotmenu, jbmenu
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "menujadibot",
  aliases: ["menu-jadibot", "jadibotmenu", "jbmenu"],
  category: "Jadibot",
  description: "Menu khusus reseller untuk mengelola jadibot & profit",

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

    const active = (users.jadibot_bots || []).filter(b => b.status === 'connected' || b.status === 'starting').length;
    const limit = users.jadibot_limit ?? 1;
    const profitBalance = users.profit_balance || 0;

    const txt =
      `乂  *M E N U   J A D I B O T*\n\n` +
      `*Status*\n` +
      `◦ Bot Aktif : ${active}/${limit}\n` +
      `◦ Saldo Profit : ${fmtRp(profitBalance)}\n\n` +
      `*Commands*\n` +
      `◦ ${global.prefix}jadibot — Buat bot baru\n` +
      `◦ ${global.prefix}stopjadibot — Hentikan bot\n` +
      `◦ ${global.prefix}listjadibot — Lihat bot aktif\n` +
      `◦ ${global.prefix}statusjb — Status lengkap\n` +
      `◦ ${global.prefix}shopjb — Beli slot tambahan\n\n` +
      `*Profit*\n` +
      `◦ ${global.prefix}setprofit <kode> <nominal/%> — Atur profit per produk\n` +
      `◦ ${global.prefix}setprofitall <nominal/%> — Atur profit semua produk\n` +
      `◦ ${global.prefix}profit — Lihat saldo & daftar profit\n` +
      `◦ ${global.prefix}withdrawprofit <nominal> — Tarik profit\n\n` +
      `*Lainnya*\n` +
      `◦ ${global.prefix}harga <produk> — Cek harga\n` +
      `◦ ${global.prefix}product — Katalog produk\n` +
      `◦ ${global.prefix}history — Riwayat transaksi\n\n` +
      `> ${global.footer || ""}`;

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
