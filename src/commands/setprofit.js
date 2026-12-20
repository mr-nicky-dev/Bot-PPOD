/**
 * @file src/commands/setprofit.js
 * @command setprofit
 * @category Reseller
 * @description Set profit per product
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, jsonFormat } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setprofit",
  category: "Reseller",
  description: "Set profit per product",

  async execute({ sock, m, args }) {
    try {
      const users = ensureUser(m);
      const text = args.join(" ");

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

      const products = global.db?.setting?.product || [];
      const profits = users.profit || {};
      const prodProfits = profits.products || {};

      if (!text) {
        let txt = `乂  *P R O F I T   P E R   P R O D U K*\n\n`;
        const keys = Object.keys(prodProfits);
        if (keys.length === 0) {
          txt += `Belum ada pengaturan profit per produk.\n`;
        } else {
          keys.forEach((k) => {
            const p = prodProfits[k];
            const label = products.find((x) => x.kode === k);
            txt += `• *${k}* (${label ? label.keterangan : "?"}): ${p.type === "percent" ? p.value + "%" : "Rp" + Number(p.value).toLocaleString("id-ID")}\n`;
          });
        }
        txt += `\nCara pakai:\n${global.prefix}setprofit FF5 200\n${global.prefix}setprofit XL50 5%\n${global.prefix}setprofit FF5 off\n${global.prefix}setprofitall <kategori> <value> untuk semua produk dalam kategori`;
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("🔄 Reseller", ".reseller"),
        ], {
          text: txt,
          footer: global.footer,
          quoted: m,
        });
      }

      const parts = text.trim().split(/\s+/);
      const kode = parts[0].toUpperCase();
      const valueStr = parts.slice(1).join(" ");

      const product = products.find((p) => p.kode === kode);
      if (!product) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
        ], {
          text: texted("bold", `Produk ${kode} tidak ditemukan.`),
          footer: global.footer,
          quoted: m,
        });
      }

      if (!users.profit) users.profit = {};
      if (!users.profit.products) users.profit.products = {};

      if (valueStr.toLowerCase() === "off") {
        delete users.profit.products[kode];
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("🔄 Reseller", ".reseller"),
        ], {
          text: texted("bold", `Profit untuk ${kode} (${product.keterangan}) dihapus.`),
          footer: global.footer,
          quoted: m,
        });
      }

      if (valueStr.endsWith("%")) {
        const val = parseFloat(valueStr);
        if (isNaN(val) || val <= 0) {
          return sendIA(sock, m.from, [
            quickReply("📋 Menu", ".menu"),
          ], {
            text: texted("bold", "Persentase tidak valid."),
            footer: global.footer,
            quoted: m,
          });
        }
        if (val > 100) {
          return sendIA(sock, m.from, [
            quickReply("📋 Menu", ".menu"),
          ], {
            text: texted("bold", "Profit maksimal 100%."),
            footer: global.footer,
            quoted: m,
          });
        }
        users.profit.products[kode] = { type: "percent", value: val };
        sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("🔄 Reseller", ".reseller"),
        ], {
          text: `✅ Profit *${kode}* (${product.keterangan}): ${val}%`,
          footer: global.footer,
          quoted: m,
        });
      } else {
        const val = parseInt(valueStr);
        if (isNaN(val) || val < 0) {
          return sendIA(sock, m.from, [
            quickReply("📋 Menu", ".menu"),
          ], {
            text: texted("bold", "Nominal tidak valid."),
            footer: global.footer,
            quoted: m,
          });
        }
        users.profit.products[kode] = { type: "nominal", value: val };
        sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("🔄 Reseller", ".reseller"),
        ], {
          text: `✅ Profit *${kode}* (${product.keterangan}): Rp${val.toLocaleString("id-ID")}`,
          footer: global.footer,
          quoted: m,
        });
      }
    } catch (e) {
      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: jsonFormat(e),
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
