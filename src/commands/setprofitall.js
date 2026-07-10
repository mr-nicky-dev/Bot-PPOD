require("../../settings");
const { texted, jsonFormat } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");

module.exports = {
  name: "setprofitall",
  category: "Reseller",
  description: "Set profit for all products",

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

      if (!users.profit) users.profit = {};
      const allCfg = users.profit.all;

      if (!text) {
        let txt = `乂  *P R O F I T   S E M U A   P R O D U K*\n\n`;
        if (allCfg) {
          txt += `Profit semua produk: ${allCfg.type === "percent" ? allCfg.value + "%" : "Rp" + Number(allCfg.value).toLocaleString("id-ID")}\n`;
        } else {
          txt += `Belum ada pengaturan profit global.\n`;
        }
        txt += `\nProfit per-produk (via .setprofit) akan diutamakan.\n\nCara pakai:\n${global.prefix}setprofitall 200\n${global.prefix}setprofitall 5%\n${global.prefix}setprofitall off\n\n> ${global.footer || ""}`;
        return sock.sendMessage(m.from, { text: txt }, { quoted: m });
      }

      const valueStr = text.trim();

      if (valueStr.toLowerCase() === "off") {
        delete users.profit.all;
        return sock.sendMessage(m.from, { text: texted("bold", "Profit semua produk dihapus.") }, { quoted: m });
      }

      if (valueStr.endsWith("%")) {
        const val = parseFloat(valueStr);
        if (isNaN(val) || val <= 0) {
          return sock.sendMessage(m.from, { text: texted("bold", "Persentase tidak valid.") }, { quoted: m });
        }
        if (val > 100) {
          return sock.sendMessage(m.from, { text: texted("bold", "Profit maksimal 100%.") }, { quoted: m });
        }
        users.profit.all = { type: "percent", value: val };
        sock.sendMessage(m.from, { text: `✅ Profit semua produk: ${val}%` }, { quoted: m });
      } else {
        const val = parseInt(valueStr);
        if (isNaN(val) || val < 0) {
          return sock.sendMessage(m.from, { text: texted("bold", "Nominal tidak valid.") }, { quoted: m });
        }
        users.profit.all = { type: "nominal", value: val };
        sock.sendMessage(m.from, { text: `✅ Profit semua produk: Rp${val.toLocaleString("id-ID")}` }, { quoted: m });
      }
    } catch (e) {
      sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }
  },
};
