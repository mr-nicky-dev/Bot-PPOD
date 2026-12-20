/**
 * @file src/commands/stopjadibot.js
 * @command stopjadibot
 * @category Jadibot
 * @description Stop a jadibot instance
 * @aliases stopjb
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "stopjadibot",
  aliases: ["stopjb"],
  category: "Jadibot",
  description: "Stop a jadibot instance",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);
    const text = args.join(" ");

    if (!users.reseller) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Fitur ini hanya untuk reseller."),
        footer: global.footer,
        quoted: m,
      });
    }

    const bots = users.jadibot_bots || [];
    const active = bots.filter(b => b.status === 'connected' || b.status === 'starting');

    if (!active.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Tidak ada jadibot aktif."),
        footer: global.footer,
        quoted: m,
      });
    }

    if (!text) {
      let txt = `乂  *S T O P   J A D I B O T*\n\nDaftar bot aktif:\n`;
      active.forEach((b, i) => {
        const running = global.jadibotManager?.isOnline(b.number) ? "🟢" : "🔴";
        txt += `${i + 1}. ${running} *${b.number}*\n`;
      });
      txt += `\nKetik: ${global.prefix}stopjadibot <nomor>\n> ${global.footer || ""}`;
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: txt,
        footer: global.footer,
        quoted: m,
      });
    }

    const number = text.replace(/\D/g, "");
    const bot = active.find(b => b.number === number);
    if (!bot) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Bot dengan nomor tersebut tidak ditemukan."),
        footer: global.footer,
        quoted: m,
      });
    }

    if (global.jadibotManager) {
      global.jadibotManager.stop(number);
    }

    users.jadibot_bots = bots.filter(b => b.number !== number);

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: `✅ *Jadibot ${number} dihentikan.*`,
      footer: global.footer,
      quoted: m,
    });
  },
};
