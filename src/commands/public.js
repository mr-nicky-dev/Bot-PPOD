require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "public",
  category: "Owner",
  description: "Switch to public mode (replies to everyone)",
  usage: ".public",
  owner: true,

  async execute({ sock, m }) {
    global.db.setting.self = false;
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "✅ Public mode enabled.",
      footer: global.footer,
      quoted: m,
    });
  },
};
