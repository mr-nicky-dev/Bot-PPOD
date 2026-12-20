/**
 * @file src/commands/harga.js
 * @command harga
 * @category PPOB
 * @description Search product prices
 * @aliases price, cari
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp, example, jsonFormat } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { ensureFreshProducts } = require("../lib/orderkuota/orderkuota-product-updater");

module.exports = {
  name: "harga",
  aliases: ["price", "cari"],
  category: "PPOB",
  description: "Search product prices",

  async execute({ sock, m, args }) {
    ensureFreshProducts(); // background refresh if stale
    try {
      const text = args.join(" ");
      if (!text) {
        return sock.sendMessage(m.from, { text: example(global.prefix, "harga", "mlbb") }, { quoted: m });
      }

      const products = global.db.setting.product || [];
      if (!products.length) {
        return sock.sendMessage(m.from, { text: texted("bold", "Produk tidak tersedia.") }, { quoted: m });
      }

      const keyword = text.toLowerCase();
      const results = products
        .filter(
          (p) =>
            p.status === "1" &&
            (p.keterangan?.toLowerCase().includes(keyword) ||
              p.kategori?.toLowerCase().includes(keyword) ||
              p.kode?.toLowerCase().includes(keyword)),
        )
        .sort((a, b) => a.harga_jual - b.harga_jual)
        .slice(0, 15);

      if (!results.length) {
        return sock.sendMessage(m.from, { text: texted("bold", `Tidak ditemukan produk dengan kata kunci "${text}".`) }, { quoted: m });
      }

      const rows = results.map((p) => ({
        title: `${p.keterangan}`,
        description: `${fmtRp(global.calculateAdditional(p.harga_jual, global.getPajakConfig(ensureUser(m), p)).total)} • Kode: ${p.kode}`,
        id: `${global.prefix}buy ${p.kode}`,
      }));

      const buttons = [
        {
          name: "single_select",
          buttonParamsJson: JSON.stringify({
            title: "Pilih Produk",
            sections: [
              {
                title: `Hasil pencarian "${text}"`,
                rows,
              },
            ],
          }),
        },
      ];

      return await sock.sendMessage(m.from, {
        interactiveMessage: {
          title: `Ditemukan *${results.length}* produk untuk *"${text}*.\nPilih produk di bawah untuk langsung membeli.`,
          footer: global.footer,
          buttons,
        },
      }, { quoted: m });
    } catch (e) {
      sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }

  },
};
