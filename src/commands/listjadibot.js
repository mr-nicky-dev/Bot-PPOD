/**
 * @file src/commands/listjadibot.js
 * @command listjadibot
 * @category Jadibot
 * @description List your jadibot instances
 * @aliases listjb
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "listjadibot",
  aliases: ["listjb"],
  category: "Jadibot",
  description: "List your jadibot instances",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);
    const isOwner = m.sender === global.nomorOwner + "@s.whatsapp.net";

    // Owner mode: show all bots system-wide
    if (isOwner && (args[0] === "all" || args[0] === "--all")) {
      const mgr = global.jadibotManager;
      if (!mgr || mgr.list().length === 0) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
        ], {
          text: texted("bold", "Tidak ada jadibot aktif di seluruh sistem."),
          footer: global.footer,
          quoted: m,
        });
      }

      const allBots = mgr.list();
      let txt = `乂  *L I S T   J A D I B O T   (SISTEM)*\n\n`;
      txt += `Total: *${allBots.length}*\n\n`;
      allBots.forEach((b, i) => {
        const icon = b.status === "connected" ? "🟢" : "🔴";
        const ownerNum = b.ownerNumber || "?";
        txt += `${i + 1}. ${icon} *${b.number}*\n`;
        txt += `   Status: ${b.status}\n`;
        txt += `   Owner: ${ownerNum}\n\n`;
      });
      txt += `> ${global.footer || ""}`;

      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: txt,
        footer: global.footer,
        quoted: m,
      });
    }

    // Reseller mode: show own bots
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
    if (!bots.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Kamu belum memiliki jadibot. Gunakan `jadibot` untuk membuat."),
        footer: global.footer,
        quoted: m,
      });
    }

    let txt = `乂  *L I S T   J A D I B O T*\n\n`;
    txt += `Limit: *${users.jadibot_limit ?? 1}*\n`;
    txt += `Terpakai: *${bots.length}*\n\n`;
    bots.forEach((b, i) => {
      const isOnline = global.jadibotManager?.isOnline(b.number);
      const icon = isOnline ? "🟢" : "🔴";
      const status = isOnline ? "Online" : "Offline";
      const started = b.startedAt ? new Date(b.startedAt).toLocaleString("id-ID") : "-";
      txt += `${i + 1}. ${icon} *${b.number}*\n`;
      txt += `   Status: ${status}\n`;
      txt += `   Dibuat: ${started}\n\n`;
    });
    txt += `> ${global.footer || ""}`;

    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: txt,
      footer: global.footer,
      quoted: m,
    });
  },
};
