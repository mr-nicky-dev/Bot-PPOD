require("../../settings");
const { fork } = require("child_process");
const path = require("path");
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

    if (global.jadibotProcesses?.has(number)) {
      return sock.sendMessage(m.from, { text: texted("bold", `Jadibot untuk nomor ${number} sudah aktif.`) }, { quoted: m });
    }

    const sessionDir = path.join(process.cwd(), 'sessions', 'jadibot', number);
    const childPath = path.join(process.cwd(), 'jadibot-child.js');
    const child = fork(childPath);
    const pairingCode = 'JADIBOT';

    sock.sendMessage(m.from, { text: `⏳ Memulai jadibot untuk *${number}*...` }, { quoted: m });

    let entry;
    if (global.wireJadibotChild) {
      entry = global.wireJadibotChild(child, number, sessionDir, pairingCode);
      entry.ownerJid = m.sender;
      entry.user = users;
    }

    let paired = false;

    child.on('message', (msg) => {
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
        if (entry) entry.status = 'awaiting_pair';

      } else if (msg.type === 'connected') {
        sock.sendMessage(m.from, { text: `✅ *Jadibot Terhubung!*\n\nNomor: *${number}*\nBot siap digunakan.` }, { quoted: m });
        if (entry) {
          entry.status = 'connected';
          entry.jid = `${number}@s.whatsapp.net`;
        }
        if (!users.jadibot_bots.some(b => b.number === number)) {
          users.jadibot_bots.push({ number, status: 'connected', startedAt: Date.now() });
        }

      } else if (msg.type === 'reusing_session') {
        if (!paired) {
          sock.sendMessage(m.from, { text: `⏳ Menggunakan sesi tersimpan untuk *${number}*...\nMenunggu koneksi...` }, { quoted: m });
          if (entry) entry.status = 'reconnecting';
        }

      } else if (msg.type === 'disconnected') {
        sock.sendMessage(m.from, { text: `⚠️ *Jadibot Terputus*\n\nNomor: *${number}*\nAlasan: ${msg.reason}\n\nGunakan ${global.prefix}jadibot ${number} untuk menghubungkan ulang.` }, { quoted: m });
        if (entry) entry.status = 'disconnected';
        const bot = users.jadibot_bots?.find(b => b.number === number);
        if (bot) bot.status = 'disconnected';

      } else if (msg.type === 'pairing_error') {
        sock.sendMessage(m.from, { text: `❌ *Gagal:* ${msg.error}` }, { quoted: m });
        child.kill();

      } else if (msg.type === 'fatal_error') {
        sock.sendMessage(m.from, { text: `❌ *Error:* ${msg.error}` }, { quoted: m });
      }
    });

    child.on('exit', (code) => {
      if (code !== 0) {
        const msg = !paired
          ? `❌ *Gagal memulai jadibot ${number}* (kode: ${code})`
          : `⚠️ *Jadibot ${number} berhenti* (kode: ${code})`;
        sock.sendMessage(m.from, { text: msg }, { quoted: m });
      }
    });
  },
};
