/**
 * @file src/commands/q.js
 * @command q
 * @category Misc
 * @description Get quote/quoted message text
 * @usage .q (reply to a message)
 * @aliases quoted, quotes
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "q",
  aliases: ["quoted", "quotes"],
  category: "Misc",
  description: "Get quote/quoted message text",
  usage: ".q (reply to a message)",

  async execute({ sock, m }) {
    if (!m.quoted) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: "Reply to a message.",
      footer: global.footer,
      quoted: m,
    });
    const q = m.quoted;
    const text = q.text || q.caption || "No text content";
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: `📩 *Quoted Message*\n\n${text}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
