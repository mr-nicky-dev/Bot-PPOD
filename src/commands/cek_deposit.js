/**
 * @file src/commands/cek_deposit.js
 * @command cekdepo
 * @category PPOB
 * @description Check deposit payment status
 * @aliases cekdeposit
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, jsonFormat } = require("../lib/helper");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "cekdepo",
  aliases: ["cekdeposit"],
  category: "PPOB",
  description: "Check deposit payment status",

  async execute({ sock, m, args }) {
    const users = global.db.users.find(v => v.jid === m.sender);
    if (!users) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: "User not found.",
      footer: global.footer,
      quoted: m,
    });

    if (!users.deposit) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Anda tidak memiliki tagihan deposit yang tertunda."),
        footer: global.footer,
        quoted: m,
      });
    }

    if (!global?.paymentApi?.apiKey) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Sistem pembayaran belum dikonfigurasi."),
        footer: global.footer,
        quoted: m,
      });
    }

    const okc = new OrderkuotaClient();
    try {
      const res = await okc.checkPayment(users.deposit.payment_id);
      if (!res.success || !res.payment) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", "Gagal mengecek status pembayaran."),
          footer: global.footer,
          quoted: m,
        });
      }
      const status = res.payment.status;
      let txt = `乂  *C E K   D E P O S I T*\n\n`;
      txt += `◦ *ID Bayar* : ${users.deposit.payment_id}\n`;
      txt += `◦ *Nominal* : Rp${Number(users.deposit.nominal).toLocaleString("id-ID")}\n`;
      txt += `◦ *Status* : ${status === "succeed" ? "Sukses" : status === "pending" ? "Pending" : status}\n`;
      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: txt,
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Error: " + e.message),
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
