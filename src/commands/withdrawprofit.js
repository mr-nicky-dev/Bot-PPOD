/**
 * @file src/commands/withdrawprofit.js
 * @command withdrawprofit
 * @category Reseller
 * @description Tarik profit ke saldo utama
 * @aliases wdprofit, tarikprofit
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");
const lock = require("../lib/lock");

module.exports = {
  name: "withdrawprofit",
  aliases: ["wdprofit", "tarikprofit"],
  category: "Reseller",
  description: "Tarik profit ke saldo utama",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);
    const text = args.join(" ");

    if (!users.reseller) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("🔄 Reseller", ".reseller"),
      ], {
        text: texted("bold", "Fitur ini hanya untuk reseller."),
        footer: global.footer,
        quoted: m,
      });
    }

    if (users.reseller_expires_at > 0 && Date.now() >= users.reseller_expires_at) {
      users.reseller = false;
      users.reseller_activated_at = 0;
      users.reseller_expires_at = 0;
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: texted("bold", "Status reseller sudah expired."),
        footer: global.footer,
        quoted: m,
      });
    }

    const balance = users.profit_balance || 0;

    if (!text) {
      return sendIA(sock, m.from, [
        quickReply("💰 Profit", `${global.prefix}profit`),
      ], {
        text: `乂  *W I T H D R A W   P R O F I T*\n\nSaldo profit: ${fmtRp(balance)}\n\nGunakan: ${global.prefix}withdrawprofit <nominal>\nContoh: ${global.prefix}withdrawprofit 50000`,
        footer: global.footer,
        quoted: m,
      });
    }

    const nominal = parseInt(text.replace(/[^0-9]/g, ""), 10);
    if (!nominal || nominal < 100) {
      return sendIA(sock, m.from, [
        quickReply("💰 Profit", `${global.prefix}profit`),
      ], {
        text: texted("bold", "Nominal tidak valid. Minimal Rp100."),
        footer: global.footer,
        quoted: m,
      });
    }

    if (nominal > balance) {
      return sendIA(sock, m.from, [
        quickReply("💰 Profit", `${global.prefix}profit`),
      ], {
        text: texted("bold", `Saldo profit tidak mencukupi.\nSaldo profit: ${fmtRp(balance)}\nDiminta: ${fmtRp(nominal)}`),
        footer: global.footer,
        quoted: m,
      });
    }

    if (!lock.acquire(m.sender)) {
      return sendIA(sock, m.from, [
        quickReply("💰 Profit", `${global.prefix}profit`),
      ], {
        text: texted("bold", "Ada transaksi lain yang sedang diproses. Silakan tunggu beberapa saat."),
        footer: global.footer,
        quoted: m,
      });
    }

    try {
      users.profit_balance = (users.profit_balance || 0) - nominal;
      users.balance = (users.balance || 0) + nominal;

      // Log the withdrawal
      if (global.db?.transaction) {
        global.db.transaction.push({
          ref_id: "WDP" + Date.now(),
          jid: m.sender,
          kode_produk: "PROFIT_WITHDRAW",
          nama_produk: "Withdraw Profit",
          tujuan: m.sender,
          harga_jual: nominal,
          harga_modal: 0,
          type: "WITHDRAW",
          status: "success",
          sn: "",
          created_at: Date.now(),
          updated_at: Date.now(),
        });
      }

      sendIA(sock, m.from, [
        quickReply("💰 Profit", `${global.prefix}profit`),
        quickReply("📋 Saldo", `${global.prefix}cek`),
      ], {
        text: `✅ *Withdraw Profit Berhasil!*\n\n◦ *Nominal* : ${fmtRp(nominal)}\n◦ *Sisa Profit* : ${fmtRp(users.profit_balance)}\n◦ *Saldo Utama* : ${fmtRp(users.balance)}`,
        footer: global.footer,
        quoted: m,
      });
    } finally {
      lock.release(m.sender);
    }
  },
};
