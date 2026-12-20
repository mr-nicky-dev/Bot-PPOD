/**
 * @file src/commands/translate.js
 * @command translate
 * @category Misc
 * @description Translate text to Indonesian
 * @usage .translate <text> or reply to a message
 * @aliases tr, tl
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "translate",
  aliases: ["tr", "tl"],
  category: "Misc",
  description: "Translate text to Indonesian",
  usage: ".translate <text> or reply to a message",

  async execute({ sock, m, args }) {
    let text = args.join(" ");
    if (!text && m.quoted?.text) text = m.quoted.text;
    if (!text) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: "Usage: .translate <text>",
      footer: global.footer,
      quoted: m,
    });

    try {
      const axios = require("axios");
      const res = await axios.get(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=id&dt=t&q=${encodeURIComponent(text)}`);
      const result = res.data[0][0][0];
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: `🌐 *Translation*\n\n${result}`,
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: `❌ Translation failed: ${e.message}`,
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
