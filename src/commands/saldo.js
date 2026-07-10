require("../../settings");
const { texted, fmtRp } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");

module.exports = {
  name: "saldo",
  category: "PPOB",
  description: "Cek saldo akun Anda",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);
    const txt =
      "乂  *S A L D O   A N D A*\n\n" +
      "◦ *Saldo* : " + fmtRp(users.balance) + "\n\n" +
      "> " + (global.footer || "");

    await sock.sendMessage(m.from, { text: txt }, { quoted: m });
  },
};
