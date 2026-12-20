/**
 * @file src/commands/batal_deposit.js
 * @command bataldepo
 * @category PPOB
 * @description Cancel pending deposit
 * @aliases batalkandeposit
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");
const lock = require("../lib/lock");

module.exports = {
  name: "bataldepo",
  aliases: ["batalkandeposit"],
  category: "PPOB",
  description: "Cancel pending deposit",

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

    if (users.deposit === null) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Anda tidak memiliki tagihan deposit yang tertunda."),
        footer: global.footer,
        quoted: m,
      });
    }

    if (!lock.acquire(m.sender)) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: texted("bold", "Ada transaksi lain yang sedang diproses. Silakan tunggu beberapa saat."),
        footer: global.footer,
        quoted: m,
      });
    }

    try {
      const paymentId = users.deposit.payment_id || users.deposit.id;
      const nominal = users.deposit.nominal || users.deposit.total;

      // Cancel the payment at the gateway first, so user can't pay after cancel
      const okc = new OrderkuotaClient();
      const result = await okc.cancelPayment(paymentId);

      if (users.deposit.msg?.key) {
        await sock.sendMessage(m.from, { delete: users.deposit.msg.key }).catch(() => {});
      }

      // Mark as cancelled so the checker won't process it
      users.deposit.status = "cancelled";
      users.deposit = null;

      const cancelNote = result.success ? "" : "\n\n_Payment gateway tidak merespon, tapi deposit sudah dibatalkan di sisi bot._";

      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", `Tiket deposit senilai Rp${Number(nominal).toLocaleString("id-ID")} berhasil dibatalkan. Anda sekarang dapat melakukan request deposit baru.`) + cancelNote,
        footer: global.footer,
        quoted: m,
      });
    } finally {
      lock.release(m.sender);
    }
  },
};
