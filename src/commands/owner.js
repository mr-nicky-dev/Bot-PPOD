/**
 * @file src/commands/owner.js
 * @command owner
 * @category Misc
 * @description Show bot owner info
 * @usage .owner
 * @aliases creator, botowner
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "owner",
  aliases: ["creator", "botowner"],
  category: "Misc",
  description: "Show bot owner info",
  usage: ".owner",

  async execute({ sock, m }) {
    const owner = global.nomorOwner;
    const number = owner.replace(/[^0-9]/g, "");
    const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:Owner Bot\nTEL;type=CELL;type=VOICE;waid=${number}:+${number}\nEND:VCARD`;

    await sock.sendMessage(m.from, {
      contacts: {
        displayName: "Owner Bot",
        contacts: [{ vcard }],
      },
    });
    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: "👤 Owner contact above",
      footer: global.footer,
      quoted: m,
    });
  },
};
