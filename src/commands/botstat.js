/**
 * @file src/commands/botstat.js
 * @command botstat
 * @category Misc
 * @description Show bot statistics
 * @usage .botstat
 * @aliases statusbot, botstatus
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "botstat",
  aliases: ["statusbot", "botstatus"],
  category: "Misc",
  description: "Show bot statistics",
  usage: ".botstat",

  async execute({ sock, m }) {
    const users = global.db.users.length;
    const groups = global.db.groups.length;
    const transactions = global.db.transaction.length;
    const resellers = global.db.users.filter(u => u.reseller).length;
    const banned = global.db.users.filter(u => u.banned).length;
    const premium = global.db.users.filter(u => u.premium).length;

    const text = `📊 *Bot Statistics*\n\n👤 *Users:* ${users}\n👥 *Groups:* ${groups}\n📝 *Transactions:* ${transactions}\n💼 *Resellers:* ${resellers}\n🚫 *Banned:* ${banned}\n⭐ *Premium:* ${premium}`;
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text,
      footer: global.footer,
      quoted: m,
    });
  },
};
