/**
 * @file src/commands/backup.js
 * @command backup
 * @category Owner
 * @description Backup database
 * @usage .backup
 * @aliases dbbackup
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const fs = require("fs");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "backup",
  aliases: ["dbbackup"],
  category: "Owner",
  description: "Backup database",
  usage: ".backup",
  owner: true,

  async execute({ sock, m }) {
    try {
      const data = JSON.stringify(global.db, null, 2);
      const path = `./backup-${Date.now()}.json`;
      fs.writeFileSync(path, data, "utf-8");
      await sock.sendMessage(m.from, {
        document: fs.readFileSync(path),
        mimetype: "application/json",
        fileName: `backup-${new Date().toISOString().slice(0, 10)}.json`,
        caption: "✅ Database backup",
      });
      fs.unlinkSync(path);
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `❌ Backup failed: ${e.message}`,
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
