require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "restart",
  category: "Owner",
  description: "Restart the bot",
  usage: ".restart",
  owner: true,

  async execute({ sock, m }) {
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
    ], {
      text: "🔄 Restarting...",
      footer: global.footer,
      quoted: m,
    });
    process.exit(0);
  },
};
