/**
 * @file src/commands/transfer.js
 * @command transfer
 * @category PPOB
 * @description Transfer balance to another user
 * @aliases tf
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp, example, jsonFormat, sanitize } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");
const lock = require("../lib/lock");

module.exports = {
  name: "transfer",
  aliases: ["tf"],
  category: "PPOB",
  description: "Transfer balance to another user",

  async execute({ sock, m, args }) {
    try {
      if (args.length < 2) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: example(global.prefix, "transfer", "6281234567890 50000"),
          footer: global.footer,
          quoted: m,
        });
      }

      const users = global.db.users.find(v => v.jid === m.sender);
      if (!users) return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: "User not found.",
        footer: global.footer,
        quoted: m,
      });

      const rawTarget = args[0];
      const amount = parseInt(args[1]?.replace(/[^0-9]/g, ""), 10);

      if (!amount || amount < 1000) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", "Minimal transfer Rp1.000."),
          footer: global.footer,
          quoted: m,
        });
      }

      let targetNumber = rawTarget.replace(/\D/g, "");
      if (!targetNumber.startsWith("62")) targetNumber = "62" + targetNumber;
      const targetJid = targetNumber + "@s.whatsapp.net";

      if (targetJid === m.sender) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", "Tidak bisa transfer ke diri sendiri."),
          footer: global.footer,
          quoted: m,
        });
      }

      const targetUser = global.db.users.find((u) => u.jid === targetJid);
      if (!targetUser) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", `Nomor ${targetNumber} belum terdaftar di bot.`),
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
        if (users.balance < amount) {
          return sendIA(sock, m.from, [
            quickReply("📋 Menu", ".menu"),
            quickReply("👤 Owner", ".owner"),
          ], {
            text: `Saldo tidak cukup!\n\nTransfer: ${fmtRp(amount)}\nSaldo Anda: ${fmtRp(users.balance)}`,
            footer: global.footer,
            quoted: m,
          });
        }

        users.balance -= amount;
        targetUser.balance += amount;

        const senderName = sanitize(m.pushName) || m.sender.replace(/@.+/, "");
        const targetName = sanitize(targetUser.name) || targetNumber;

        const confirmMsg =
          `乂  *T R A N S F E R   B E R H A S I L*\n\n` +
          `◦ *Penerima* : ${targetName} (${targetNumber})\n` +
          `◦ *Jumlah*   : ${fmtRp(amount)}\n` +
          `◦ *Saldo*    : ${fmtRp(users.balance)}\n\n` +
          `> ${global.footer || ""}`;

        sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: confirmMsg,
          footer: global.footer,
          quoted: m,
        });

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
      } finally {
        lock.release(m.sender);
      }
    } catch (e) {
      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: jsonFormat(e),
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
