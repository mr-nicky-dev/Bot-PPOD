/**
 * @file src/commands/product.js
 * @command product
 * @category PPOB
 * @description Show available products
 * @aliases product
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, formatNumber, isUrl } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { ensureFreshProducts } = require("../lib/orderkuota/orderkuota-product-updater");

module.exports = {
  name: "product",
  aliases: ["product"],
  category: "PPOB",
  description: "Show available products",

  async execute({ sock, m, args }) {
    ensureFreshProducts(); // background refresh if stale

    if (!global.db.setting.product) {
      return sock.sendMessage(m.from, { text: texted("bold", "Fitur ini tidak tersedia. Hubungi Owner untuk bertanya.") }, { quoted: m });
    }

    const merge = {
      "DOMPET DIGITAL": ["DOMPET DIGITAL", "NOMINAL BEBAS"],
    };

    const reverseMerge = {};
    for (const [target, sources] of Object.entries(merge)) {
      sources.forEach((src) => {
        reverseMerge[src] = target;
      });
    }

    const data = global.db.setting.product;
    const result = data.reduce((acc, item) => {
      let { kategori, produk } = item;
      if (reverseMerge[kategori]) {
        kategori = reverseMerge[kategori];
      }
      if (!acc[kategori]) {
        acc[kategori] = {};
      }
      if (!acc[kategori][produk]) {
        acc[kategori][produk] = [];
      }
      acc[kategori][produk].push(item);
      return acc;
    }, {});

    const text = args.join(" ");

    if (!text) {
      const buttons = [];
      const blacklist = [
        "TAGIHAN",
        "TAGIHAN PBB",
        "PASCABAYAR",
        "AIR PDAM",
        "FINANCE",
        "BULK CASHBACK",
      ];
      const alias = {
        DIGITAL: "GAME/STREAMING",
      };

      Object.entries(result)
        .filter(([kategori]) => !blacklist.includes(kategori))
        .forEach(([kategori, produk]) => {
          buttons.push({
            name: "single_select",
            buttonParamsJson: JSON.stringify({
              title: alias[kategori] || kategori,
              sections: [
                {
                  title: "Produk",
                  rows: Object.entries(produk)
                    .sort((a, b) => a[0].localeCompare(b[0]))
                    .map(([produk, item]) => ({
                      title: produk,
                      description: `Total produk : ${item.length}`,
                      id: `${global.prefix} product ${produk}`,
                    })),
                },
              ],
            }),
          });
        });

      const cover = global.db.setting.cover;
      const msg = {
        interactiveMessage: {
          title: "Silahkan pilih kategori",
          footer: global.footer,
          buttons,
        },
      };
      if (cover) {
        msg.interactiveMessage.image = isUrl(cover) ? { url: cover } : Buffer.from(cover, "base64");
      }
      return await sock.sendMessage(m.from, msg, { quoted: m });
    }

    const produk = text;
    const varian = data.filter((item) => item.produk === produk);
    if (varian.length === 0) {
      return sock.sendMessage(m.from, { text: texted("bold", "Produk tidak ditemukan.") }, { quoted: m });
    }

    varian.sort((a, b) => a.harga - b.harga);
    const rows = varian.map((item) => ({
      title: `${item.keterangan}`,
      description: `Status : ${item.status === "1" ? "Tersedia" : "Gangguan"} - Rp${formatNumber(global.calculateAdditional(item.harga_jual, global.getPajakConfig(ensureUser(m), item)).total)}`,
      id: `${global.prefix}buy ${item.kode}`,
    }));

    const buttons = [
      {
        name: "single_select",
        buttonParamsJson: JSON.stringify({
          title: "varian",
          sections: [
            {
              title: `Varian produk ${produk}`,
              rows,
            },
          ],
        }),
      },
    ];

    return await sock.sendMessage(m.from, {
      interactiveMessage: {
        title: "Silahkan pilih varian",
        footer: global.footer,
        buttons,
      },
    }, { quoted: m });
  },
};
