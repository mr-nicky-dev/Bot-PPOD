require("../../settings");
const { texted, fmtRp, example, jsonFormat } = require("../lib/helper");

module.exports = {
  name: "transfer",
  aliases: ["tf"],
  category: "PPOB",
  description: "Transfer balance to another user",

  async execute({ sock, m, args }) {
    try {
      if (args.length < 2) {
        return sock.sendMessage(m.from, { text: example(global.prefix, "transfer", "6281234567890 50000") }, { quoted: m });
      }

      const users = global.db.users.find(v => v.jid === m.sender);
      if (!users) return sock.sendMessage(m.from, { text: "User not found." }, { quoted: m });

      const rawTarget = args[0];
      const amount = parseInt(args[1]?.replace(/[^0-9]/g, ""), 10);

      if (!amount || amount < 1000) {
        return sock.sendMessage(m.from, { text: texted("bold", "Minimal transfer Rp1.000.") }, { quoted: m });
      }

      let targetNumber = rawTarget.replace(/\D/g, "");
      if (!targetNumber.startsWith("62")) targetNumber = "62" + targetNumber;
      const targetJid = targetNumber + "@s.whatsapp.net";

      if (targetJid === m.sender) {
        return sock.sendMessage(m.from, { text: texted("bold", "Tidak bisa transfer ke diri sendiri.") }, { quoted: m });
      }

      const targetUser = global.db.users.find((u) => u.jid === targetJid);
      if (!targetUser) {
        return sock.sendMessage(m.from, { text: texted("bold", `Nomor ${targetNumber} belum terdaftar di bot.`) }, { quoted: m });
      }

      if (users.balance < amount) {
        return sock.sendMessage(m.from, { text: `Saldo tidak cukup!\n\nTransfer: ${fmtRp(amount)}\nSaldo Anda: ${fmtRp(users.balance)}` }, { quoted: m });
      }

      users.balance -= amount;
      targetUser.balance += amount;

      const senderName = m.pushName || m.sender.replace(/@.+/, "");
      const targetName = targetUser.name || targetNumber;

      const confirmMsg =
        `乂  *T R A N S F E R   B E R H A S I L*\n\n` +
        `◦ *Penerima* : ${targetName} (${targetNumber})\n` +
        `◦ *Jumlah*   : ${fmtRp(amount)}\n` +
        `◦ *Saldo*    : ${fmtRp(users.balance)}\n\n` +
        `> ${global.footer || ""}`;

      sock.sendMessage(m.from, { text: confirmMsg }, { quoted: m });

      const notifMsg =
        `乂  *T R A N S F E R   M A S U K*\n\n` +
        `◦ *Dari*   : ${senderName}\n` +
        `◦ *Jumlah* : ${fmtRp(amount)}\n` +
        `◦ *Saldo*  : ${fmtRp(targetUser.balance)}\n\n` +
        `> ${global.footer || ""}`;

      sock.sendMessage(targetJid, { text: notifMsg });

      if (global.log_group) {
        const logMsg =
          `乂  *L O G   T R A N S F E R*\n\n` +
          `◦ *Pengirim*  : ${senderName}\n` +
          `◦ *Penerima*  : ${targetName} (${targetNumber})\n` +
          `◦ *Jumlah*    : ${fmtRp(amount)}\n` +
          `◦ *Waktu*     : ${new Date().toLocaleString("id-ID")} WIB\n\n` +
          `> ${global.footer || ""}`;
        sock.sendMessage(global.log_group, { text: logMsg }).catch(() => {});
      }
    } catch (e) {
      sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }
  },
};
