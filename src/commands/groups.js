/**
 * @file src/commands/groups.js
 * @command groups
 * @category Misc
 * @description List all groups bot is in
 * @usage .groups
 * @aliases listgroup, grouplist
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "groups",
  aliases: ["listgroup", "grouplist"],
  category: "Misc",
  description: "List all groups bot is in",
  usage: ".groups",

  async execute({ sock, m }) {
    const chats = Object.values(await sock.groupFetchAllParticipating());
    let text = `─── *GROUPS (${chats.length})* ───\n\n`;
    chats.forEach((g, i) => {
      text += `${i + 1}. ${g.subject}\n  ID: ${g.id}\n  Members: ${g.participants?.length || 0}\n`;
    });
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
