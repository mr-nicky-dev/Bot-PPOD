/**
 * @file src/commands/server.js
 * @command server
 * @category Misc
 * @description Show server information
 * @usage .server
 * @aliases statserver
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const os = require("os");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "server",
  aliases: ["statserver"],
  category: "Misc",
  description: "Show server information",
  usage: ".server",

  async execute({ sock, m }) {
    const uptime = Math.floor(os.uptime());
    const d = Math.floor(uptime / 86400);
    const h = Math.floor((uptime % 86400) / 3600);
    const memUsed = (os.totalmem() - os.freemem()) / 1024 / 1024;
    const memTotal = os.totalmem() / 1024 / 1024;

    const text = `🖥 *Server Info*\n\nOS: ${os.type()} ${os.release()}\nHost: ${os.hostname()}\nUptime: ${d}d ${h}h\nRAM: ${memUsed.toFixed(0)}MB / ${memTotal.toFixed(0)}MB\nCPU: ${os.cpus()[0].model}`;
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
