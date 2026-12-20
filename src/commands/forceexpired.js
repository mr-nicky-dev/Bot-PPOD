/**
 * @file src/commands/forceexpired.js
 * @command forceexpired
 * @category Owner
 * @description Force expire a reseller: .forceexpired 628xxx
 * @aliases expiredreseller
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");
const path = require("path");
const fs = require("fs");

module.exports = {
  name: "forceexpired",
  aliases: ["expiredreseller"],
  owner: true,
  category: "Owner",
  description: "Force expire a reseller: .forceexpired 628xxx",

  async execute({ sock, m, args }) {
    if (!args[0]) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: `Gunakan: ${global.prefix}forceexpired <nomor>\nContoh: ${global.prefix}forceexpired 628123456`,
        footer: global.footer,
        quoted: m,
      });
    }

    const targetNumber = args[0].replace(/\D/g, "");
    const targetJid = targetNumber + "@s.whatsapp.net";
    const user = global.db.users.find(u => u.jid === targetJid);

    if (!user) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", `User ${targetNumber} tidak ditemukan.`),
        footer: global.footer,
        quoted: m,
      });
    }

    if (!user.reseller) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", `User ${targetNumber} bukan reseller.`),
        footer: global.footer,
        quoted: m,
      });
    }

    // Stop all jadibots owned by this user
    if (global.jadibotManager) {
      const bots = global.jadibotManager.getByOwner(targetJid);
      for (const bot of bots) {
        const dir = path.join(process.cwd(), "session", "jadibot", bot.number);
        global.jadibotManager.stop(bot.number);
        try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
      }
    }

    // Clear reseller status
    user.reseller = false;
    user.reseller_activated_at = 0;
    user.reseller_expires_at = 0;
    user.jadibot_bots = [];

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
    ], {
      text: `✅ *Reseller ${targetNumber} di-expire paksa.*\n\nStatus: Regular\nSemua jadibot dihentikan.\nSession jadibot dihapus.`,
      footer: global.footer,
      quoted: m,
    });

    try {
      await sock.sendMessage(targetJid, {
        text: `⚠️ *Status reseller kamu telah dihapus oleh owner.*\nHubungi owner untuk informasi lebih lanjut.`,
      }).catch(() => {});
    } catch (_) {}
  },
};
