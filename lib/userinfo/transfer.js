export const run = {
  usage: ["transfer", "tf"],
  use: "nomor jumlah",
  category: "ppob",
  async: async (
    m,
    { client, isPrefix, command, args, Utils, users },
  ) => {
    try {
      if (args.length < 2)
        return client.reply(
          m.chat,
          Utils.example(isPrefix, command, "6281234567890 50000"),
          m,
        );

      const rawTarget = args[0];
      const amount = parseInt(args[1]?.replace(/[^0-9]/g, ""), 10);

      // Validasi jumlah
      if (!amount || amount < 1000)
        return client.reply(
          m.chat,
          Utils.texted("bold", "🚩 Minimal transfer Rp1.000."),
          m,
        );

      // Normalisasi nomor tujuan
      let targetNumber = rawTarget.replace(/\D/g, "");
      if (!targetNumber.startsWith("62")) targetNumber = "62" + targetNumber;
      const targetJid = targetNumber + "@s.whatsapp.net";

      // Tidak bisa ke diri sendiri
      if (targetJid === m.sender)
        return client.reply(
          m.chat,
          Utils.texted("bold", "🚩 Tidak bisa transfer ke diri sendiri."),
          m,
        );

      // Cek target terdaftar
      const targetUser = global.db.users.find((u) => u.jid === targetJid);
      if (!targetUser)
        return client.reply(
          m.chat,
          Utils.texted(
            "bold",
            `🚩 Nomor ${targetNumber} belum terdaftar di bot.`,
          ),
          m,
        );

      // Cek saldo pengirim
      if (users.balance < amount)
        return client.reply(
          m.chat,
          `🚩 Saldo tidak cukup!\n\nTransfer: ${Utils.fmtRp(amount)}\nSaldo Anda: ${Utils.fmtRp(users.balance)}`,
          m,
        );

      // Eksekusi transfer
      users.balance -= amount;
      targetUser.balance += amount;

      const senderName = m.pushName || m.sender.replace(/@.+/, "");
      const targetName = targetUser.name || targetNumber;

      // Kirim konfirmasi ke pengirim
      const confirmMsg =
        `乂  *T R A N S F E R   B E R H A S I L*\n\n` +
        `◦ *Penerima* : ${targetName} (${targetNumber})\n` +
        `◦ *Jumlah*   : ${Utils.fmtRp(amount)}\n` +
        `◦ *Saldo*    : ${Utils.fmtRp(users.balance)}\n\n` +
        `> ${global.footer || ""}`;

      client.reply(m.chat, confirmMsg, m);

      // Kirim notifikasi ke penerima
      const notifMsg =
        `乂  *T R A N S F E R   M A S U K*\n\n` +
        `◦ *Dari*   : ${senderName}\n` +
        `◦ *Jumlah* : ${Utils.fmtRp(amount)}\n` +
        `◦ *Saldo*  : ${Utils.fmtRp(targetUser.balance)}\n\n` +
        `> ${global.footer || ""}`;

      client.sendMessage(targetJid, { text: notifMsg });

      // Log ke grup
      if (global.log_group) {
        const logMsg =
          `乂  *L O G   T R A N S F E R*\n\n` +
          `◦ *Pengirim*  : ${senderName}\n` +
          `◦ *Penerima*  : ${targetName} (${targetNumber})\n` +
          `◦ *Jumlah*    : ${Utils.fmtRp(amount)}\n` +
          `◦ *Waktu*     : ${new Date().toLocaleString("id-ID")} WIB\n\n` +
          `> ${global.footer || ""}`;
        client.sendMessage(global.log_group, { text: logMsg }).catch(() => {});
      }
    } catch (e) {
      client.reply(m.chat, Utils.jsonFormat(e), m);
    }
  },
  error: false,
};
