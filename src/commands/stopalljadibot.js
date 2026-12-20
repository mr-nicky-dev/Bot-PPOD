/**
 * @file src/commands/stopalljadibot.js
 * @command stopalljadibot
 * @category Owner
 * @description Stop all jadibot instances
 * @aliases stopalljb
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");
const path = require("path");
const fs = require("fs");

module.exports = {
  name: "stopalljadibot",
  aliases: ["stopalljb"],
  owner: true,
  category: "Owner",
  description: "Stop all jadibot instances",

  async execute({ sock, m, args }) {
    const mgr = global.jadibotManager;
    if (!mgr) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: texted("bold", "Jadibot manager belum tersedia."),
        footer: global.footer,
        quoted: m,
      });
    }

    const bots = mgr.list();
    if (bots.length === 0) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: texted("bold", "Tidak ada jadibot aktif."),
        footer: global.footer,
        quoted: m,
      });
    }

    const count = bots.length;
    mgr.stopAll();

    // Send notification to each owner
    for (const bot of bots) {
      if (bot.ownerJid) {
        try {
          await sock.sendMessage(bot.ownerJid, {
            text: `⚠️ *Jadibot ${bot.number} dihentikan oleh owner.*`,
          }).catch(() => {});
        } catch (_) {}
      }
    }

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
    ], {
      text: `✅ *${count} jadibot berhasil dihentikan.*\nSemua session tetap tersimpan.`,
      footer: global.footer,
      quoted: m,
    });
  },
};
