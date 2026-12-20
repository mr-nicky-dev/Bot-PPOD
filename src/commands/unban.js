/**
 * @file src/commands/unban.js
 * @command unban
 * @category Owner
 * @description Unban a user
 * @usage .unban @user
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "unban",
  category: "Owner",
  description: "Unban a user",
  usage: ".unban @user",
  owner: true,

  async execute({ sock, m }) {
    const target = m.mentions?.[0] || m.quoted?.sender;
    if (!target) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "Tag or reply to someone.",
      footer: global.footer,
      quoted: m,
    });

    const user = global.db.users.find(u => u.jid === target);
    if (!user) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "User not found.",
      footer: global.footer,
      quoted: m,
    });

    user.banned = false;
    user.ban_temporary = 0;
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ @${target.split("@")[0]} has been unbanned.`,
      footer: global.footer,
      mentions: [target],
      quoted: m,
    });
  },
};
