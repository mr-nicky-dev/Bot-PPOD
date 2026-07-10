require("../../settings");
const { texted } = require("../lib/helper");

module.exports = {
  name: "bataldepo",
  aliases: ["batalkandeposit"],
  category: "PPOB",
  description: "Cancel pending deposit",

  async execute({ sock, m, args }) {
    const users = global.db.users.find(v => v.jid === m.sender);
    if (!users) return sock.sendMessage(m.from, { text: "User not found." }, { quoted: m });

    if (users.deposit === null) {
      return sock.sendMessage(m.from, { text: texted("bold", "Anda tidak memiliki tagihan deposit yang tertunda.") }, { quoted: m });
    }

    const nominal = users.deposit.nominal || users.deposit.total;

    if (users.deposit.msg?.key) {
      await sock.sendMessage(m.from, { delete: users.deposit.msg.key });
    }

    users.deposit = null;

    sock.sendMessage(m.from, { text: texted("bold", `Tiket deposit senilai Rp${Number(nominal).toLocaleString("id-ID")} berhasil dibatalkan. Anda sekarang dapat melakukan request deposit baru.`) }, { quoted: m });
  },
};
