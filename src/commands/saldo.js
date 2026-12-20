/**
 * @file src/commands/saldo.js
 * @command saldo
 * @category PPOB
 * @description Cek saldo akun Anda
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "saldo",
  category: "PPOB",
  description: "Cek saldo akun Anda",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);
    const txt =
      "乂  *S A L D O   A N D A*\n\n" +
      "◦ *Saldo* : " + fmtRp(users.balance) + "\n\n" +
      "> " + (global.footer || "");

    await sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: txt,
      footer: global.footer,
      quoted: m,
    });
  },
};
