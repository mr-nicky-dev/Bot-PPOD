/**
 * @file src/commands/delslotjb.js
 * @command delslotjb
 * @category Owner
 * @description Remove jadibot slots from a reseller: .delslotjb 628xxx 1
 * @aliases kurangislotjb, hapusslotjb
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "delslotjb",
  aliases: ["kurangislotjb", "hapusslotjb"],
  owner: true,
  category: "Owner",
  description: "Remove jadibot slots from a reseller: .delslotjb 628xxx 1",

  async execute({ sock, m, args }) {
    if (args.length < 2) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: `Gunakan: ${global.prefix}delslotjb <nomor> <jumlah>\nContoh: ${global.prefix}delslotjb 628123456 1`,
        footer: global.footer,
        quoted: m,
      });
    }

    const targetNumber = args[0].replace(/\D/g, "");
    const amount = parseInt(args[1]);

    if (!targetNumber || targetNumber.length < 5) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", "Nomor tidak valid."),
        footer: global.footer,
        quoted: m,
      });
    }

    if (isNaN(amount) || amount < 1) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", "Jumlah minimal 1."),
        footer: global.footer,
        quoted: m,
      });
    }

    const targetJid = targetNumber + "@s.whatsapp.net";
    const user = global.db.users.find(u => u.jid === targetJid);
    if (!user) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", `User ${targetNumber} tidak ditemukan.`),
        footer: global.footer,
        quoted: m,
      });
    }

    const current = user.jadibot_limit ?? 1;
    if (current - amount < 1) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", `Tidak bisa kurangi. Limit minimal 1. Limit saat ini: ${current}`),
        footer: global.footer,
        quoted: m,
      });
    }

    user.jadibot_limit = current - amount;

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
    ], {
      text: `✅ *Slot Jadibot Dikurangi*\n\n◦ *User* : ${targetNumber}\n◦ *Dikurangi* : -${amount}\n◦ *Total Limit* : ${user.jadibot_limit}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
