/**
 * @file src/commands/broadcast.js
 * @command broadcast
 * @category Owner
 * @description Broadcast message to all users
 * @usage .broadcast <text>
 * @aliases bc, blast
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "broadcast",
  aliases: ["bc", "blast"],
  category: "Owner",
  description: "Broadcast message to all users",
  usage: ".broadcast <text>",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      return sock.sendMessage(m.from, { text: `Usage: ${global.prefix}broadcast <message>` });
    }

    const text = args.join(" ");
    const users = global.db?.users || [];
    let sent = 0;
    let failed = 0;

    await sock.sendMessage(m.from, { text: `📡 Broadcasting to ${users.length} users...` });

    for (const user of users) {
      try {
        await sock.sendMessage(user.jid, {
          text: `📢 *Broadcast*\n\n${text}\n\n> ${global.namaBot}`,
        });
        sent++;
      } catch {
        failed++;
      }
      // Delay biar gak kena spam limit
      await new Promise((r) => setTimeout(r, 500));
    }

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ Broadcast selesai\nSent: ${sent}\nFailed: ${failed}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
