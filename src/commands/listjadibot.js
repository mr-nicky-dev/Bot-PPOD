require("../../settings");
const { texted } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");

module.exports = {
  name: "listjadibot",
  aliases: ["listjb"],
  category: "Jadibot",
  description: "List your jadibot instances",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);

    if (!users.reseller) {
      return sock.sendMessage(m.from, { text: texted("bold", "Fitur ini hanya untuk reseller.") }, { quoted: m });
    }

    const bots = users.jadibot_bots || [];
    if (!bots.length) {
      return sock.sendMessage(m.from, { text: texted("bold", "Kamu belum memiliki jadibot. Gunakan `jadibot` untuk membuat.") }, { quoted: m });
    }

    let txt = `乂  *L I S T   J A D I B O T*\n\n`;
    txt += `Limit: *${users.jadibot_limit ?? 1}*\n`;
    txt += `Terpakai: *${bots.length}*\n\n`;
    bots.forEach((b, i) => {
      const isOnline = global.jadibotProcesses?.has(b.number);
      const icon = isOnline ? "🟢" : "🔴";
      const status = isOnline ? "Online" : "Offline";
      const started = b.startedAt ? new Date(b.startedAt).toLocaleString("id-ID") : "-";
      txt += `${i + 1}. ${icon} *${b.number}*\n`;
      txt += `   Status: ${status}\n`;
      txt += `   Dibuat: ${started}\n\n`;
    });
    txt += `> ${global.footer || ""}`;

    sock.sendMessage(m.from, { text: txt }, { quoted: m });
  },
};
