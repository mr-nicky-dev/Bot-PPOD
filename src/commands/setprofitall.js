/**
 * @file src/commands/setprofitall.js
 * @command setprofitall
 * @category Reseller
 * @description Set profit for all products
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, jsonFormat } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setprofitall",
  category: "Reseller",
  description: "Set profit for all products",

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

      if (!users.profit) users.profit = {};
      const allCfg = users.profit.all;

      if (!text) {
        let txt = `乂  *P R O F I T   S E M U A   P R O D U K*\n\n`;
        if (allCfg) {
          txt += `Profit semua produk: ${allCfg.type === "percent" ? allCfg.value + "%" : "Rp" + Number(allCfg.value).toLocaleString("id-ID")}\n`;
        } else {
          txt += `Belum ada pengaturan profit global.\n`;
        }
        txt += `\nProfit per-produk (via .setprofit) akan diutamakan.\n\nCara pakai:\n${global.prefix}setprofitall 200\n${global.prefix}setprofitall 5%\n${global.prefix}setprofitall off`;
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("🔄 Reseller", ".reseller"),
        ], {
          text: txt,
          footer: global.footer,
          quoted: m,
        });
      }

      const valueStr = text.trim();

      if (valueStr.toLowerCase() === "off") {
        delete users.profit.all;
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("🔄 Reseller", ".reseller"),
        ], {
          text: texted("bold", "Profit semua produk dihapus."),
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
        users.profit.all = { type: "percent", value: val };
        sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("🔄 Reseller", ".reseller"),
        ], {
          text: `✅ Profit semua produk: ${val}%`,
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
        users.profit.all = { type: "nominal", value: val };
        sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("🔄 Reseller", ".reseller"),
        ], {
          text: `✅ Profit semua produk: Rp${val.toLocaleString("id-ID")}`,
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
