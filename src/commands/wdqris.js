require("../../settings");
const { texted, fmtRp, example, jsonFormat } = require("../lib/helper");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");

module.exports = {
  name: "wdqris",
  aliases: ["withdrawqris"],
  category: "Owner",
  description: "Tarik saldo QRIS ke saldo utama merchant (owner only)",

  async execute({ sock, m, args }) {
    const ownerJid = global.nomorOwner + "@s.whatsapp.net";
    if (m.sender !== ownerJid) {
      return sock.sendMessage(m.from, { text: texted("bold", global.status.owner) }, { quoted: m });
    }

    if (!global.paymentApi?.apiKey) {
      return sock.sendMessage(m.from, { text: texted("bold", "API Key payment belum diatur") }, { quoted: m });
    }

    if (!args[0]) {
      return sock.sendMessage(m.from, { text: example(global.prefix, "wdqris", "50000") }, { quoted: m });
    }

    const amount = parseInt(args[0].replace(/[^0-9]/g, ""), 10);
    if (!amount || amount < 1000) {
      return sock.sendMessage(m.from, { text: texted("bold", "Minimal withdraw QRIS Rp1.000.") }, { quoted: m });
    }

    try {
      const client = new OrderkuotaClient();

      const balance = await client.checkBalance();
      if (!balance.success) {
        return sock.sendMessage(m.from, { text: texted("bold", "Gagal cek saldo QRIS: " + balance.message) }, { quoted: m });
      }

      if (balance.qrisBalance < amount) {
        return sock.sendMessage(m.from, {
          text: "Saldo QRIS tidak cukup!\n\nDiminta: " + fmtRp(amount) + "\nSaldo QRIS: " + fmtRp(balance.qrisBalance),
        }, { quoted: m });
      }

      sock.sendMessage(m.from, { text: "⏳ Memproses withdraw QRIS " + fmtRp(amount) + "..." }, { quoted: m });

      const result = await client.withdrawQris(amount);

      if (!result.success) {
        return sock.sendMessage(m.from, { text: texted("bold", "Gagal: " + result.message) }, { quoted: m });
      }

      const msg =
        "✅ *Withdraw QRIS Berhasil*\n\n" +
        "◦ *Jumlah* : " + fmtRp(amount) + "\n" +
        "◦ *Status* : Berhasil dipindahkan ke saldo utama\n\n" +
        "> " + (global.footer || "");

      sock.sendMessage(m.from, { text: msg }, { quoted: m });
    } catch (e) {
      sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }
  },
};