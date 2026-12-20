/**
 * @file src/commands/cekip.js
 * @command cekip
 * @category Misc
 * @description Check server IP address
 * @usage .cekip
 * @aliases ip, myip
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "cekip",
  aliases: ["ip", "myip"],
  category: "Misc",
  description: "Check server IP address",
  usage: ".cekip",

  async execute({ sock, m }) {
    try {
      const axios = require("axios");
      const res = await axios.get("https://api.ipify.org?format=json");
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: `🌐 Server IP: ${res.data.ip}`,
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: `❌ ${e.message}`,
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
