/**
 * @file src/commands/listreseller.js
 * @command listreseller
 * @category Owner
 * @description List all active resellers
 * @usage .listreseller
 * @aliases resellerlist
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "listreseller",
  aliases: ["resellerlist"],
  category: "Owner",
  description: "List all active resellers",
  usage: ".listreseller",
  owner: true,

  async execute({ sock, m }) {
    const resellers = global.db.users.filter((u) => u.reseller);
    if (!resellers.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "No active resellers.",
        footer: global.footer,
        quoted: m,
      });
    }

    let text = `─── *RESELLER LIST* ───\n\n`;
    for (const r of resellers) {
      const name = r.name || r.jid.split("@")[0];
      const expires = r.reseller_expires_at
        ? r.reseller_expires_at > Date.now()
          ? new Date(r.reseller_expires_at).toLocaleDateString("id-ID")
          : "EXPIRED"
        : "Permanent";
      const profit = Number(r.profit_balance || 0).toLocaleString("id-ID");
      text += `◦ ${name}\n  Exp: ${expires} | Profit: Rp${profit}\n`;
    }

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text,
      footer: global.footer,
      quoted: m,
    });
  },
};
