/**
 * @file src/commands/resellerpkg.js
 * @command resellerpkg
 * @category Owner
 * @description Manage reseller packages
 * @usage .resellerpkg list\n.resellerpkg add <name> <price> <days>\n.resellerpkg del <index>
 * @aliases rpkg
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "resellerpkg",
  aliases: ["rpkg"],
  category: "Owner",
  description: "Manage reseller packages",
  usage: ".resellerpkg list\n.resellerpkg add <name> <price> <days>\n.resellerpkg del <index>",
  owner: true,

  async execute({ sock, m, args }) {
    const pkgs = global.reseller_config?.packages || [];

    if (!args.length || args[0] === "list") {
      if (!pkgs.length) return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "No packages defined.",
        footer: global.footer,
        quoted: m,
      });
      let text = "─── *RESELLER PACKAGES* ───\n\n";
      pkgs.forEach((p, i) => {
        text += `${i + 1}. ${p.name} — Rp${p.price.toLocaleString("id-ID")} (${p.duration} days)\n`;
      });
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text,
        footer: global.footer,
        quoted: m,
      });
    }

    if (args[0] === "add") {
      const name = args.slice(1, -2).join(" ") || "Paket";
      const price = parseInt(args[args.length - 2]);
      const duration = parseInt(args[args.length - 1]);
      if (!price || !duration) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".menu owner"),
        ], {
          text: "Usage: .resellerpkg add <name> <price> <days>",
          footer: global.footer,
          quoted: m,
        });
      }
      pkgs.push({ name, price, duration });
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `✅ Package "${name}" added (Rp${price.toLocaleString("id-ID")}, ${duration} days).`,
        footer: global.footer,
        quoted: m,
      });
    }

    if (args[0] === "del") {
      const idx = parseInt(args[1]) - 1;
      if (isNaN(idx) || !pkgs[idx]) return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "Invalid index.",
        footer: global.footer,
        quoted: m,
      });
      const removed = pkgs.splice(idx, 1)[0];
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `✅ Package "${removed.name}" removed.`,
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
