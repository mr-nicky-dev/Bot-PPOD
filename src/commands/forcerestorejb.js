/**
 * @file src/commands/forcerestorejb.js
 * @command forcerestorejb
 * @category Owner
 * @description Restore jadibot session: .forcerestorejb 628xxx
 * @aliases restorejb, restorejadibot
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");
const path = require("path");
const fs = require("fs");

module.exports = {
  name: "forcerestorejb",
  aliases: ["restorejb", "restorejadibot"],
  owner: true,
  category: "Owner",
  description: "Restore jadibot session: .forcerestorejb 628xxx",

  async execute({ sock, m, args }) {
    if (!args[0]) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: `Gunakan: ${global.prefix}forcerestorejb <nomor>\nContoh: ${global.prefix}forcerestorejb 628123456`,
        footer: global.footer,
        quoted: m,
      });
    }

    const targetNumber = args[0].replace(/\D/g, "");
    const sessionDir = path.join(process.cwd(), "session", "jadibot", targetNumber);
    const credsPath = path.join(sessionDir, "creds.json");

    if (!fs.existsSync(credsPath)) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", `Tidak ada session untuk ${targetNumber}.\nGunakan .jadibot ${targetNumber} untuk membuat baru.`),
        footer: global.footer,
        quoted: m,
      });
    }

    if (!global.jadibotManager) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", "Jadibot manager belum siap."),
        footer: global.footer,
        quoted: m,
      });
    }

    if (global.jadibotManager.get(targetNumber)) {
      // Already running — just restart it
      global.jadibotManager.stop(targetNumber);
    }

    // Find the owner of this session from database
    const ownerUser = (global.db?.users || []).find(u =>
      (u.jadibot_bots || []).some(b => b.number === targetNumber),
    );

    if (!ownerUser) {
      return sendIA(sock, m.from, [], {
        text: texted("bold", `Tidak ditemukan pemilik untuk bot ${targetNumber}.\nSession ada tapi tidak ada user yang mengklaim.`),
        footer: global.footer,
        quoted: m,
      });
    }

    try {
      const pairingCode = global.pairing || "BOTCLONE";
      const instance = await global.jadibotManager.create(targetNumber, ownerUser.jid, pairingCode);
      instance.onEvent = () => {}; // silent

      sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
      ], {
        text: `✅ *Restore session ${targetNumber}*\n\nOwner: ${targetNumber}\nSession ditemukan, bot sedang reconnect...`,
        footer: global.footer,
        quoted: m,
      });
    } catch (e) {
      sendIA(sock, m.from, [], {
        text: texted("bold", `Gagal restore: ${e.message}`),
        footer: global.footer,
        quoted: m,
      });
    }
  },
};
