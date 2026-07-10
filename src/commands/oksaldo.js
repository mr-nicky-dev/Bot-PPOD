require("../../settings");
const { texted, fmtRp, jsonFormat } = require("../lib/helper");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");

module.exports = {
  name: "oksaldo",
  category: "Owner",
  description: "Cek saldo utama akun OrderKuota (owner only)",

  async execute({ sock, m, args }) {
    const ownerJid = global.nomorOwner + "@s.whatsapp.net";
    if (m.sender !== ownerJid) {
      return sock.sendMessage(m.from, { text: texted("bold", global.status.owner) }, { quoted: m });
    }

    if (!global.paymentApi?.apiKey) {
      return sock.sendMessage(m.from, { text: texted("bold", "API Key payment belum diatur") }, { quoted: m });
    }

    try {
      const client = new OrderkuotaClient();
      const result = await client.checkBalance();

      if (!result.success) {
        return sock.sendMessage(m.from, { text: texted("bold", result.message) }, { quoted: m });
      }

      const msg =
        "乂  *S A L D O   U T A M A*\n\n" +
        "◦ *Saldo Utama* : " + fmtRp(result.mainBalance) + "\n\n" +
        "> " + (global.footer || "");

      await sock.sendMessage(m.from, { text: msg }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }
  },
};