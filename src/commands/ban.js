/**
 * @file src/commands/ban.js
 * @command ban
 * @category Owner
 * @description Ban a user
 * @usage .ban @user or reply
 * @aliases banned
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");
const { getModel } = require("../lib/schema");

module.exports = {
  name: "ban",
  aliases: ["banned"],
  category: "Owner",
  description: "Ban a user",
  usage: ".ban @user or reply",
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

    let user = global.db.users.find(u => u.jid === target);
    if (!user) {
      const name = m.quoted?.pushName || target.split("@")[0];
      user = { jid: target, name, ...getModel(require("../lib/schema").models.users) };
      global.db.users.push(user);
    }

    user.banned = true;
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ @${target.split("@")[0]} has been banned.`,
      footer: global.footer,
      mentions: [target],
      quoted: m,
    });
  },
};
