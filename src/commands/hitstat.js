/**
 * @file src/commands/hitstat.js
 * @command hitstat
 * @category Misc
 * @description Show your command usage stats
 * @usage .hitstat
 * @aliases stats, statistik
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "hitstat",
  aliases: ["stats", "statistik"],
  category: "Misc",
  description: "Show your command usage stats",
  usage: ".hitstat",

  async execute({ sock, m }) {
    const user = global.db.users.find(u => u.jid === m.sender);
    if (!user) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: "User not found.",
      footer: global.footer,
      quoted: m,
    });
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: `📊 *Your Stats*\n\nName: ${user.name || "-"}\nBalance: Rp${(user.balance || 0).toLocaleString("id-ID")}\nCommands Used: ${user.hit || 0}\nLimit: ${user.limit || 0}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
