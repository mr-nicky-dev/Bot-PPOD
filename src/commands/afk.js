require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "afk",
  category: "Misc",
  description: "Set AFK (away from keyboard)",
  usage: ".afk [reason]",

  async execute({ sock, m, args }) {
    const user = global.db.users.find(u => u.jid === m.sender);
    if (!user) return;

    user.afk = Date.now();
    user.afkReason = args.join(" ") || "No reason";
    user.afkObj = { from: m.from };

    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: `💤 AFK enabled.\nReason: ${user.afkReason}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
