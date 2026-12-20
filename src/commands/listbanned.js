/**
 * @file src/commands/listbanned.js
 * @command listbanned
 * @category Owner
 * @description List all banned users
 * @usage .listbanned
 * @aliases bannedlist, listban
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "listbanned",
  aliases: ["bannedlist", "listban"],
  category: "Owner",
  description: "List all banned users",
  usage: ".listbanned",
  owner: true,

  async execute({ sock, m }) {
    const banned = global.db.users.filter(u => u.banned);
    if (!banned.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "No banned users.",
      footer: global.footer,
      quoted: m,
    });

    let text = `─── *BANNED USERS (${banned.length})* ───\n\n`;
    banned.forEach((u, i) => {
      text += `${i + 1}. @${u.jid.split("@")[0]}\n  Name: ${u.name || "-"}\n`;
    });
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text,
      footer: global.footer,
      mentions: banned.map(u => u.jid),
      quoted: m,
    });
  },
};
