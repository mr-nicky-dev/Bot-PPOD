/**
 * @file src/commands/setslotjb.js
 * @command setslotjb
 * @category Owner
 * @description Set jadibot limit for a reseller: .setslotjb 628xxx 5
 * @aliases setlimitjb
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setslotjb",
  aliases: ["setlimitjb"],
  owner: true,
  category: "Owner",
  description: "Set jadibot limit for a reseller: .setslotjb 628xxx 5",

  async execute({ sock, m, args }) {
    if (args.length < 2) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: `Gunakan: ${global.prefix}setslotjb <nomor> <limit>\nContoh: ${global.prefix}setslotjb 628123456 5`,
        footer: global.footer,
        quoted: m,
      });
    }

    const targetNumber = args[0].replace(/\D/g, "");
    const limit = parseInt(args[1]);

    if (!targetNumber || targetNumber.length < 5) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", "Nomor tidak valid."),
        footer: global.footer,
        quoted: m,
      });
    }

    if (isNaN(limit) || limit < 0) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", "Limit harus angka minimal 0."),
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

    const oldLimit = user.jadibot_limit ?? 1;
    user.jadibot_limit = limit;

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
    ], {
      text: `✅ *Slot Jadibot Diubah*\n\n◦ *User* : ${targetNumber}\n◦ *Limit Lama* : ${oldLimit}\n◦ *Limit Baru* : ${limit}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
