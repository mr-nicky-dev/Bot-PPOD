/**
 * @file src/commands/help.js
 * @command help-reseller
 * @category General
 * @description Show help for reseller, owner, or jadibot
 * @aliases menu-reseller, menu-owner, menu-jadibot, help-owner, help-jadibot
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "help-reseller",
  aliases: ["menu-reseller", "menu-owner", "menu-jadibot", "help-owner", "help-jadibot"],
  category: "General",
  description: "Show help for reseller, owner, or jadibot",

  async execute({ sock, m, args, commandHandler }) {
    const prefix = global.prefix;
    const cmd = (args[0] || "").toLowerCase().replace("menu-", "").replace("help-", "");

    const helpTexts = {
      reseller: {
        title: "R E S E L L E R",
        cmds: [
          [".reseller", "Menu & status reseller"],
          [".buyreseller", "Beli paket reseller"],
          [".setprofit", "Atur profit per kategori"],
          [".shopjb / .shopjadibot", "Beli slot jadibot"],
          [".jadibot", "Buat jadibot (reseller only)"],
        ],
      },
      owner: {
        title: "O W N E R",
        cmds: [
          [".withdraw", "Tarik saldo QRIS ke utama"],
          [".setpajak", "Atur pajak global"],
          [".setpajakid <kode>", "Atur pajak per produk"],
          [".addreseller <nomor>", "Tambah reseller"],
          [".delreseller <nomor>", "Hapus reseller"],
          [".listreseller", "Daftar reseller"],
          [".resellerpkg", "Kelola paket reseller"],
          [".addsaldo / .minsaldo", "Tambah/kurang saldo"],
        ],
      },
      jadibot: {
        title: "J A D I B O T",
        cmds: [
          [".jadibot", "Buat bot baru (reseller)"],
          [".shopjb <no>", "Beli slot jadibot"],
          [".stopjadibot", "Hentikan jadibot"],
          [".listjadibot", "Lihat jadibot aktif"],
        ],
      },
    };

    const data = helpTexts[cmd];
    if (!data) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: texted("bold", "Tersedia: reseller, owner, jadibot"),
        footer: global.footer,
        quoted: m,
      });
    }

    let txt = `乂  *${data.title}*\n\n`;
    data.cmds.forEach(([c, d]) => {
      txt += `◦ *${c}*${d ? ` — ${d}` : ""}\n`;
    });
    txt += `\n> ${global.footer || ""}`;
    sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: txt,
      footer: global.footer,
      quoted: m,
    });
  },
};
