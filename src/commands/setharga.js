/**
 * @file src/commands/setharga.js
 * @command setharga
 * @category Owner
 * @description Update product price list from API (margin tiers + custom products applied)
 * @usage .setharga
 * @aliases setprice, updateharga, syncproduct
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setharga",
  aliases: ["setprice", "updateharga", "syncproduct"],
  category: "Owner",
  description: "Update product price list from API (margin tiers + custom products applied)",
  usage: ".setharga",
  owner: true,

  async execute({ sock, m }) {
    try {
      const { ProductUpdater } = require("../lib/orderkuota/orderkuota-product-updater");
      const updater = new ProductUpdater(sock);

      await sendIA(sock, m.from, [], {
        text: "⏳ *Menyinkronkan data produk...*",
        footer: global.footer,
        quoted: m,
      });

      await updater.updateProducts(false);

      const count = global.db?.setting?.product?.length || 0;
      const lastUpdate = global.db?.setting?.product_last_updated;
      const timeStr = lastUpdate ? new Date(lastUpdate).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "-";

      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
        quickReply("🛒 Product", ".product"),
      ], {
        text: `✅ *Sinkronasi Produk Berhasil*\n\n◦ *Total Produk* : ${count.toLocaleString("id-ID")}\n◦ *Terakhir Update* : ${timeStr}\n\nHarga jual dihitung dengan margin tiers + pajak otomatis.`,
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `❌ Gagal: ${e.message}`,
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
