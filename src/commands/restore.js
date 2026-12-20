/**
 * @file src/commands/restore.js
 * @command restore
 * @category Owner
 * @description Restore database from backup file
 * @usage .restore (reply to .json backup)
 * @aliases dbrestore
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const fs = require("fs");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "restore",
  aliases: ["dbrestore"],
  category: "Owner",
  description: "Restore database from backup file",
  usage: ".restore (reply to .json backup)",
  owner: true,

  async execute({ sock, m }) {
    const quoted = m.quoted;
    if (!quoted?.message?.documentMessage) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "Reply to a backup JSON file.",
        footer: global.footer,
        quoted: m,
      });
    }
    try {
      const buffer = await sock.downloadMediaMessage(quoted.message);
      const data = JSON.parse(buffer.toString());
      Object.assign(global.db, data);
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "✅ Database restored.",
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `❌ Restore failed: ${e.message}`,
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
