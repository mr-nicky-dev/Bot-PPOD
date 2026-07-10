require("../../settings");
const { texted, jsonFormat } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");

module.exports = {
  name: "setprofit",
  category: "Reseller",
  description: "Set profit per product",

  async execute({ sock, m, args }) {
    try {
      const users = ensureUser(m);
      const text = args.join(" ");

      if (!users.reseller) {
        return sock.sendMessage(m.from, { text: texted("bold", "Fitur ini hanya untuk reseller.") }, { quoted: m });
      }

      if (users.reseller_expires_at > 0 && Date.now() >= users.reseller_expires_at) {
        users.reseller = false;
        users.reseller_activated_at = 0;
        users.reseller_expires_at = 0;
        return sock.sendMessage(m.from, { text: texted("bold", "Status reseller sudah expired.") }, { quoted: m });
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
        txt += `\nCara pakai:\n${global.prefix}setprofit FF5 200\n${global.prefix}setprofit XL50 5%\n${global.prefix}setprofit FF5 off\n${global.prefix}setprofitall <kategori> <value> untuk semua produk dalam kategori\n\n> ${global.footer || ""}`;
        return sock.sendMessage(m.from, { text: txt }, { quoted: m });
      }

      const parts = text.trim().split(/\s+/);
      const kode = parts[0].toUpperCase();
      const valueStr = parts.slice(1).join(" ");

      const product = products.find((p) => p.kode === kode);
      if (!product) {
        return sock.sendMessage(m.from, { text: texted("bold", `Produk ${kode} tidak ditemukan.`) }, { quoted: m });
      }

      if (!users.profit) users.profit = {};
      if (!users.profit.products) users.profit.products = {};

      if (valueStr.toLowerCase() === "off") {
        delete users.profit.products[kode];
        return sock.sendMessage(m.from, { text: texted("bold", `Profit untuk ${kode} (${product.keterangan}) dihapus.`) }, { quoted: m });
      }

      if (valueStr.endsWith("%")) {
        const val = parseFloat(valueStr);
        if (isNaN(val) || val <= 0) {
          return sock.sendMessage(m.from, { text: texted("bold", "Persentase tidak valid.") }, { quoted: m });
        }
        if (val > 100) {
          return sock.sendMessage(m.from, { text: texted("bold", "Profit maksimal 100%.") }, { quoted: m });
        }
        users.profit.products[kode] = { type: "percent", value: val };
        sock.sendMessage(m.from, { text: `✅ Profit *${kode}* (${product.keterangan}): ${val}%` }, { quoted: m });
      } else {
        const val = parseInt(valueStr);
        if (isNaN(val) || val < 0) {
          return sock.sendMessage(m.from, { text: texted("bold", "Nominal tidak valid.") }, { quoted: m });
        }
        users.profit.products[kode] = { type: "nominal", value: val };
        sock.sendMessage(m.from, { text: `✅ Profit *${kode}* (${product.keterangan}): Rp${val.toLocaleString("id-ID")}` }, { quoted: m });
      }
    } catch (e) {
      sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }
  },
};
