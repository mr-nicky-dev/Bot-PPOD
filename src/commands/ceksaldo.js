require("../../settings");
const { texted, fmtRp, jsonFormat } = require("../lib/helper");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");

module.exports = {
  name: "ceksaldo",
  aliases: [],
  category: "Owner",
  description: "Cek saldo utama + QRIS merchant (owner only)",

  async execute({ sock, m, args }) {
    const ownerJid = global.nomorOwner + "@s.whatsapp.net";
    if (m.sender !== ownerJid) {
      return sock.sendMessage(m.from, { text: texted("bold", global.status.owner) }, { quoted: m });
    }

    if (!global.paymentApi?.apiKey) {
      return sock.sendMessage(m.from, { text: texted("bold", "API Key payment belum diatur di settings.js") }, { quoted: m });
    }

    try {
      const client = new OrderkuotaClient();
      const result = await client.checkBalance();

      if (!result.success) {
        return sock.sendMessage(m.from, { text: texted("bold", result.message) }, { quoted: m });
      }

      const msg =
        "乂  *S A L D O   M E R C H A N T*\n\n" +
        "◦ *Saldo Utama* : " + fmtRp(result.mainBalance) + "\n" +
        "◦ *Saldo QRIS*  : " + fmtRp(result.qrisBalance) + "\n" +
        "◦ *Nama QRIS*   : " + (result.qrisName || "-") + "\n\n" +
        "> " + (global.footer || "");

      await sock.sendMessage(m.from, { text: msg }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }
  },
};