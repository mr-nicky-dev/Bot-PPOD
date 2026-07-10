require("../../settings");
const { texted, jsonFormat } = require("../lib/helper");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");

module.exports = {
  name: "cekdepo",
  aliases: ["cekdeposit"],
  category: "PPOB",
  description: "Check deposit payment status",

  async execute({ sock, m, args }) {
    const users = global.db.users.find(v => v.jid === m.sender);
    if (!users) return sock.sendMessage(m.from, { text: "User not found." }, { quoted: m });

    if (!users.deposit) {
      return sock.sendMessage(m.from, { text: texted("bold", "Anda tidak memiliki tagihan deposit yang tertunda.") }, { quoted: m });
    }

    if (!global?.paymentApi?.apiKey) {
      return sock.sendMessage(m.from, { text: texted("bold", "Sistem pembayaran belum dikonfigurasi.") }, { quoted: m });
    }

    const okc = new OrderkuotaClient();
    try {
      const res = await okc.checkPayment(users.deposit.payment_id);
      if (!res.success || !res.payment) {
        return sock.sendMessage(m.from, { text: texted("bold", "Gagal mengecek status pembayaran.") }, { quoted: m });
      }
      const status = res.payment.status;
      let txt = `乂  *C E K   D E P O S I T*\n\n`;
      txt += `◦ *ID Bayar* : ${users.deposit.payment_id}\n`;
      txt += `◦ *Nominal* : Rp${Number(users.deposit.nominal).toLocaleString("id-ID")}\n`;
      txt += `◦ *Status* : ${status === "succeed" ? "Sukses" : status === "pending" ? "Pending" : status}\n`;
      sock.sendMessage(m.from, { text: txt }, { quoted: m });
    } catch (e) {
      sock.sendMessage(m.from, { text: texted("bold", "Error: " + e.message) }, { quoted: m });
    }
  },
};
