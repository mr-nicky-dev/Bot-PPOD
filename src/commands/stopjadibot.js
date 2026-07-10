require("../../settings");
const { texted } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");

module.exports = {
  name: "stopjadibot",
  aliases: ["stopjb"],
  category: "Jadibot",
  description: "Stop a jadibot instance",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);
    const text = args.join(" ");

    if (!users.reseller) {
      return sock.sendMessage(m.from, { text: texted("bold", "Fitur ini hanya untuk reseller.") }, { quoted: m });
    }

    const bots = users.jadibot_bots || [];
    const active = bots.filter(b => b.status === 'connected' || b.status === 'starting');

    if (!active.length) {
      return sock.sendMessage(m.from, { text: texted("bold", "Tidak ada jadibot aktif.") }, { quoted: m });
    }

    if (!text) {
      let txt = `乂  *S T O P   J A D I B O T*\n\nDaftar bot aktif:\n`;
      active.forEach((b, i) => {
        const running = global.jadibotProcesses?.has(b.number) ? "🟢" : "🔴";
        txt += `${i + 1}. ${running} *${b.number}*\n`;
      });
      txt += `\nKetik: ${global.prefix}stopjadibot <nomor>\n> ${global.footer || ""}`;
      return sock.sendMessage(m.from, { text: txt }, { quoted: m });
    }

    const number = text.replace(/\D/g, "");
    const bot = active.find(b => b.number === number);
    if (!bot) {
      return sock.sendMessage(m.from, { text: texted("bold", "Bot dengan nomor tersebut tidak ditemukan.") }, { quoted: m });
    }

    const entry = global.jadibotProcesses?.get(number);
    if (entry) {
      entry.child.send({ type: 'stop' });
      setTimeout(() => { try { entry.child.kill() } catch {} }, 3000);
      global.jadibotProcesses.delete(number);
    }

    users.jadibot_bots = bots.filter(b => b.number !== number);

    sock.sendMessage(m.from, { text: `✅ *Jadibot ${number} dihentikan.*` }, { quoted: m });
  },
};
