/**
 * @file src/commands/jadibot.js
 * @command jadibot
 * @category Jadibot
 * @description Create a sub-bot (reseller only)
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");

module.exports = {
  name: "jadibot",
  category: "Jadibot",
  description: "Create a sub-bot (reseller only)",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);
    const text = args.join(" ");

    if (!users.reseller) {
      return sock.sendMessage(m.from, { text: texted("bold", "Fitur ini hanya tersedia untuk reseller.") }, { quoted: m });
    }

    if (users.reseller_expires_at > 0 && Date.now() >= users.reseller_expires_at) {
      users.reseller = false;
      users.reseller_activated_at = 0;
      users.reseller_expires_at = 0;
      return sock.sendMessage(m.from, { text: texted("bold", "Status reseller sudah expired.") }, { quoted: m });
    }

    const limit = users.jadibot_limit ?? 1;
    const active = users.jadibot_bots || [];
    if (active.filter(b => b.status === 'connected' || b.status === 'starting').length >= limit) {
      return sock.sendMessage(m.from, { text: texted("bold", `Limit jadibot telah tercapai (${limit}). Hentikan bot lain atau beli slot tambahan di ${global.prefix}shopjb.`) }, { quoted: m });
    }

    if (!text) {
      return sock.sendMessage(m.from, { text: `乂  *J A D I B O T*\n\nMasukkan nomor WhatsApp yang akan dijadikan bot.\n\nContoh: ${global.prefix}jadibot 6281234567890\n\nLimit kamu: ${active.length}/${limit}\n\n> ${global.footer || ""}` }, { quoted: m });
    }

    const number = text.replace(/\D/g, "");
    if (!number.startsWith("62") || number.length < 10) {
      return sock.sendMessage(m.from, { text: texted("bold", "Nomor tidak valid. Gunakan format 62xxx.") }, { quoted: m });
    }

    if (!global.jadibotManager) {
      return sock.sendMessage(m.from, { text: texted("bold", "Jadibot manager belum siap.") }, { quoted: m });
    }

    if (global.jadibotManager.get(number)) {
      return sock.sendMessage(m.from, { text: texted("bold", `Jadibot untuk nomor ${number} sudah aktif.`) }, { quoted: m });
    }

    const pairingCode = global.pairing || 'BOTCLONE';

    sock.sendMessage(m.from, { text: `⏳ Memulai jadibot untuk *${number}*...` }, { quoted: m });

    // Track in user's bot list
    if (!users.jadibot_bots.some(b => b.number === number)) {
      users.jadibot_bots.push({ number, status: 'starting', startedAt: Date.now() });
    }

    let paired = false;

    const instance = await global.jadibotManager.create(number, m.sender, pairingCode);

    // Wire up user-facing notifications
    instance.onEvent = (msg) => {
      if (msg.type === 'pairing_code') {
        paired = true;
        const txt = `🔑 *Pairing Code Jadibot*\n\n`
          + `Nomor: *${number}*\n`
          + `Kode: *${msg.code}*\n\n`
          + `Buka WhatsApp > Ketuk titik tiga > Perangkat Tertaut > Hubungkan Perangkat\n`
          + `Masukkan kode di atas.\n\n`
          + `⏳ Kode berlaku 5 menit.`;
        const buttons = [
          { name: "cta_copy", buttonParamsJson: JSON.stringify({ display_text: "📋 Copy Kode", copy_code: msg.code }) },
          { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "❌ Batal", id: `${global.prefix}stopjadibot ${number}` }) },
        ];
        sock.sendMessage(m.from, {
          interactiveMessage: {
            title: txt,
            footer: global.footer || "",
            buttons,
          },
        }).catch(() => {});
        instance.status = 'awaiting_pair';
        updateBotStatus('awaiting_pair');

      } else if (msg.type === 'connected') {
        sock.sendMessage(m.from, { text: `✅ *Jadibot Terhubung!*\n\nNomor: *${number}*\nBot siap digunakan.` }, { quoted: m });
        instance.status = 'connected';
        updateBotStatus('connected');

      } else if (msg.type === 'reusing_session') {
        if (!paired) {
          sock.sendMessage(m.from, { text: `⏳ Menggunakan sesi tersimpan untuk *${number}*...\nMenunggu koneksi...` }, { quoted: m });
          instance.status = 'reconnecting';
          updateBotStatus('reconnecting');
        }

      } else if (msg.type === 'disconnected') {
        sock.sendMessage(m.from, { text: `⚠️ *Jadibot Terputus*\n\nNomor: *${number}*\nAlasan: ${msg.reason}\n\nGunakan ${global.prefix}jadibot ${number} untuk menghubungkan ulang.` }, { quoted: m });
        instance.status = 'disconnected';
        updateBotStatus('disconnected');

      } else if (msg.type === 'pairing_error') {
        sock.sendMessage(m.from, { text: `❌ *Gagal:* ${msg.error}` }, { quoted: m });
        global.jadibotManager.stop(number);

      } else if (msg.type === 'fatal_error') {
        sock.sendMessage(m.from, { text: `❌ *Error:* ${msg.error}` }, { quoted: m });
      }
    };

    function updateBotStatus(status) {
      const bot = users.jadibot_bots?.find(b => b.number === number);
      if (bot) bot.status = status;
    }
  },
};
