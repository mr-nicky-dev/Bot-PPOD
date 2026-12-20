/**
 * @file src/commands/ceksaldo.js
 * @command ceksaldo
 * @category Owner
 * @description Cek saldo utama + QRIS merchant (owner only)
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp, jsonFormat } = require("../lib/helper");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "ceksaldo",
  aliases: [],
  owner: true,
  category: "Owner",
  description: "Cek saldo utama + QRIS merchant (owner only)",

  async execute({ sock, m, args }) {
    if (!global.paymentApi?.apiKey) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "API Key payment belum diatur di settings.js"),
        footer: global.footer,
        quoted: m,
      });
    }

    try {
      const client = new OrderkuotaClient();
      const result = await client.checkBalance();

      if (!result.success) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", result.message),
          footer: global.footer,
          quoted: m,
        });
      }

      const msg =
        "乂  *S A L D O   M E R C H A N T*\n\n" +
        "◦ *Saldo Utama* : " + fmtRp(result.mainBalance) + "\n" +
        "◦ *Saldo QRIS*  : " + fmtRp(result.qrisBalance) + "\n" +
        "◦ *Nama QRIS*   : " + (result.qrisName || "-") + "\n\n" +
        "> " + (global.footer || "");

      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: msg,
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      await sendIA(sock, m.from, [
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