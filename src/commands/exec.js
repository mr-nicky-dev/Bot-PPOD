/**
 * @file src/commands/exec.js
 * @command exec
 * @category Owner
 * @description Execute JavaScript code
 * @usage .exec <code>
 * @aliases >, =>, eval
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "exec",
  aliases: [">", "=>", "eval"],
  category: "Owner",
  description: "Execute JavaScript code",
  usage: ".exec <code>",
  owner: true,

  async execute({ sock, m, args }) {
    const code = args.join(" ");
    if (!code) return;

    try {
      let result = await eval(`(async () => { ${code} })()`);
      if (typeof result !== "string") result = JSON.stringify(result, null, 2);
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `📤 *Output:*\n\n${result}`,
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `❌ *Error:*\n\n${e.message}`,
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
