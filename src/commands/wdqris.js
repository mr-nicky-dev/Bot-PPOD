/**
 * @file src/commands/wdqris.js
 * @command wdqris
 * @category Owner
 * @description Tarik saldo QRIS ke saldo utama merchant (owner only)
 * @aliases withdrawqris
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp, example, jsonFormat } = require("../lib/helper");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "wdqris",
  aliases: ["withdrawqris"],
  owner: true,
  category: "Owner",
  description: "Tarik saldo QRIS ke saldo utama merchant (owner only)",

  async execute({ sock, m, args }) {
    if (!global.paymentApi?.apiKey) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "API Key payment belum diatur"),
        footer: global.footer,
        quoted: m,
      });
    }

    if (!args[0]) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: example(global.prefix, "wdqris", "50000"),
        footer: global.footer,
        quoted: m,
      });
    }

    const amount = parseInt(args[0].replace(/[^0-9]/g, ""), 10);
    if (!amount || amount < 1000) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Minimal withdraw QRIS Rp1.000."),
        footer: global.footer,
        quoted: m,
      });
    }

    try {
      const client = new OrderkuotaClient();

      const balance = await client.checkBalance();
      if (!balance.success) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", "Gagal cek saldo QRIS: " + balance.message),
          footer: global.footer,
          quoted: m,
        });
      }

      if (balance.qrisBalance < amount) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: "Saldo QRIS tidak cukup!\n\nDiminta: " + fmtRp(amount) + "\nSaldo QRIS: " + fmtRp(balance.qrisBalance),
          footer: global.footer,
          quoted: m,
        });
      }

      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: "⏳ Memproses withdraw QRIS " + fmtRp(amount) + "...",
        footer: global.footer,
        quoted: m,
      });

      const result = await client.withdrawQris(amount);

      if (!result.success) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", "Gagal: " + result.message),
          footer: global.footer,
          quoted: m,
        });
      }

      const msg =
        "✅ *Withdraw QRIS Berhasil*\n\n" +
        "◦ *Jumlah* : " + fmtRp(amount) + "\n" +
        "◦ *Status* : Berhasil dipindahkan ke saldo utama\n\n" +
        "> " + (global.footer || "");

      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: msg,
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: jsonFormat(e),
        footer: global.footer,
        quoted: m,
      });
    }
  },
};