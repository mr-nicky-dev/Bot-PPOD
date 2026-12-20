/**
 * @file src/commands/listpremium.js
 * @command listpremium
 * @category Owner
 * @description List all premium users
 * @usage .listpremium
 * @aliases premiumlist, listprem
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "listpremium",
  aliases: ["premiumlist", "listprem"],
  category: "Owner",
  description: "List all premium users",
  usage: ".listpremium",
  owner: true,

  async execute({ sock, m }) {
    const prem = global.db.users.filter(u => u.premium && (!u.expired || u.expired > Date.now()));
    if (!prem.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "No premium users.",
      footer: global.footer,
      quoted: m,
    });

    let text = `─── *PREMIUM USERS (${prem.length})* ───\n\n`;
    prem.forEach((u, i) => {
      const expires = u.expired ? new Date(u.expired).toLocaleDateString("id-ID") : "Permanent";
      text += `${i + 1}. @${u.jid.split("@")[0]}\n  Exp: ${expires}\n`;
    });
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text,
      footer: global.footer,
      mentions: prem.map(u => u.jid),
      quoted: m,
    });
  },
};
