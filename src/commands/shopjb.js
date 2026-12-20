/**
 * @file src/commands/shopjb.js
 * @command shopjb
 * @category Jadibot
 * @description Buy additional jadibot slots
 * @aliases shopjadibot
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, jsonFormat } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const lock = require("../lib/lock");

module.exports = {
  name: "shopjb",
  aliases: ["shopjadibot"],
  category: "Jadibot",
  description: "Buy additional jadibot slots",

  async execute({ sock, m, args }) {
    try {
      const users = ensureUser(m);

      if (!users.reseller) {
        return sock.sendMessage(m.from, { text: texted("bold", "Fitur ini hanya untuk reseller.") }, { quoted: m });
      }

      const slots = global.reseller_config?.jadibot_slots || [
        { name: "+1 Slot", price: 15000, slots: 1 },
        { name: "+2 Slot", price: 25000, slots: 2 },
        { name: "+5 Slot", price: 50000, slots: 5 },
      ];

      if (!args[0]) {
        let txt = `乂  *S H O P   J A D I B O T*\n\n`;
        txt += `Limit jadibot kamu: *${users.jadibot_limit ?? 1}* bot\n`;
        txt += `Terpakai: *${(users.jadibot_bots || []).length}*\n\n`;
        txt += `📦 *Paket Tambahan Slot:*\n`;
        slots.forEach((s, i) => {
          txt += `${i + 1}. *${s.name}* — Rp${Number(s.price).toLocaleString("id-ID")}\n`;
        });
        txt += `\nKetik: ${global.prefix}shopjb <nomor_paket>\n> ${global.footer || ""}`;

        const rows = slots.map((s, i) => ({
          title: `${s.name} — Rp${Number(s.price).toLocaleString("id-ID")}`,
          description: `Tambah ${s.slots} slot jadibot`,
          id: `${global.prefix}shopjb ${i}`,
        }));
        const buttons = [{
          name: "single_select",
          buttonParamsJson: JSON.stringify({
            title: "Pilih Paket",
            sections: [{ title: "Slot Jadibot", rows }],
          }),
        }];
        return await sock.sendMessage(m.from, {
          interactiveMessage: {
            title: txt,
            footer: global.footer || "",
            buttons,
          },
        }, { quoted: m });
      }

      const idx = parseInt(args[0]);
      if (isNaN(idx) || !slots[idx]) {
        return sock.sendMessage(m.from, { text: texted("bold", "Paket tidak valid.") }, { quoted: m });
      }

      const pkg = slots[idx];

      if (!lock.acquire(m.sender)) {
        return sock.sendMessage(m.from, {
          text: texted("bold", "Ada transaksi lain yang sedang diproses. Silakan tunggu beberapa saat."),
        }, { quoted: m });
      }

      try {
        if (users.balance < pkg.price) {
          return sock.sendMessage(m.from, {
            text: `Saldo tidak cukup.\n\nHarga: Rp${pkg.price.toLocaleString("id-ID")}\nSaldo: Rp${users.balance.toLocaleString("id-ID")}\nDeposit: ${global.prefix}deposit`,
          }, { quoted: m });
        }

        users.balance -= pkg.price;
        users.jadibot_limit = (users.jadibot_limit ?? 1) + pkg.slots;

        sock.sendMessage(m.from, {
          text: `✅ *Slot Jadibot Bertambah!*\n\n◦ *Paket* : ${pkg.name}\n◦ *Slot* : +${pkg.slots}\n◦ *Total Limit* : ${users.jadibot_limit}\n◦ *Sisa Saldo* : Rp${users.balance.toLocaleString("id-ID")}\n\n> ${global.footer || ""}`,
        }, { quoted: m });
      } finally {
        lock.release(m.sender);
      }
    } catch (e) {
      sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }
  },
};
