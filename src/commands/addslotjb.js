/**
 * @file src/commands/addslotjb.js
 * @command addslotjb
 * @category Owner
 * @description Add jadibot slots for a reseller: .addslotjb 628xxx 2
 * @aliases tambahslotjb
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "addslotjb",
  aliases: ["tambahslotjb"],
  owner: true,
  category: "Owner",
  description: "Add jadibot slots for a reseller: .addslotjb 628xxx 2",

  async execute({ sock, m, args }) {
    if (args.length < 2) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: `Gunakan: ${global.prefix}addslotjb <nomor> <jumlah>\nContoh: ${global.prefix}addslotjb 628123456 2`,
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

    user.jadibot_limit = (user.jadibot_limit ?? 1) + amount;

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
    ], {
      text: `✅ *Slot Jadibot Bertambah*\n\n◦ *User* : ${targetNumber}\n◦ *Ditambah* : +${amount}\n◦ *Total Limit* : ${user.jadibot_limit}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
