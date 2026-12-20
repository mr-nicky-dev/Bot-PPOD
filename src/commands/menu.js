require("../../settings");
const fs = require("fs");
const { runtime, greeting, getBaileysVersion } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, singleSelect, quickReply } = require("../lib/ia");

module.exports = {
  name: "menu",
  aliases: ["help", "?"],
  category: "General",
  description: "Show all available commands",
  usage: ".menu",
  owner: false,

  async execute({ sock, m, args, commands }) {
    const uptime = runtime(process.uptime());
    const baileysVer = getBaileysVersion();
    const users = ensureUser(m);

    let dbInfo = global.tipeDatabase;
    if (global.tipeDatabase === "json" && fs.existsSync(global.pathDatabase)) {
      const size = fs.statSync(global.pathDatabase).size;
      dbInfo += ` (${(size / 1024).toFixed(1)} KB)`;
    }

    const seen = new Set();
    const categories = {};
    for (const cmd of commands.values()) {
      if (!cmd.name || seen.has(cmd.name)) continue;
      seen.add(cmd.name);
      if (!cmd.category) continue;
      const key = cmd.category.toLowerCase();
      if (!categories[key]) categories[key] = [];
      categories[key].push(cmd);
    }
    const catKeys = Object.keys(categories).sort();

    // ── .menu <category> → text listing with buttons ──
    if (args.length) {
      const catName = args.join(" ").trim().toLowerCase();
      const cmds = categories[catName];
      if (!cmds) {
        return sock.sendMessage(m.from, { text: `Category "${catName}" not found.` });
      }
      let text = `─── *${cmds[0].category.toUpperCase()}* ───\n\n`;
      for (const cmd of cmds) {
        text += `◦ ${global.prefix}${cmd.name}`;
        if (cmd.aliases?.length) text += ` [${cmd.aliases.join(", ")}]`;
        text += ` - ${cmd.description}\n`;
      }
      const catButtons = {
        ppob: [
          quickReply("🛒 Product", ".product"),
          quickReply("📥 Deposit", ".deposit"),
          quickReply("📋 Menu", ".menu"),
        ],
        reseller: [
          quickReply("🔄 Reseller", ".reseller"),
          quickReply("📋 Menu", ".menu"),
        ],
        owner: [
          quickReply("👤 Owner", ".menu owner"),
          quickReply("🤖 Jadibot", ".menu jadibot"),
          quickReply("📋 Menu", ".menu"),
          quickReply("💳 Profit", ".profit"),
        ],
        group: [
          quickReply("👥 Group", ".menu group"),
          quickReply("📋 Menu", ".menu"),
        ],
        misc: [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ],
        general: [
          quickReply("📋 Menu", ".menu"),
        ],
        jadibot: [
          quickReply("🤖 Jadibot", ".jadibot"),
          quickReply("📋 Menu", ".menu"),
        ],
      };
      return sendIA(sock, m.from, catButtons[catName] || [quickReply("📋 Menu", ".menu")], {
        text,
        footer: global.namaBot,
        image: global.MenuFoto || undefined,
        quoted: m,
      });
    }

    const print = global.MenuMsg
      .replace("+tag", `@${m.sender?.split("@")[0] || m.sender}`)
      .replace("+name", m.pushName || "User")
      .replace("+greeting", greeting())
      .replace("+db", dbInfo)
      .replace("+module", global.versi)
      .replace("+version", baileysVer);

    // Info saldo (kaya Elaina style 6)
    const balance = Number(users?.balance || 0);
    let catList = "";
    const sectionGroups = {
      "🛒 PPOB & Reseller": ["ppob", "reseller"],
      "👑 Owner": ["owner"],
      "👥 Group": ["group"],
      "📦 Lainnya": ["misc", "general", "jadibot"],
    };
    for (const [groupName, keys] of Object.entries(sectionGroups)) {
      const found = keys.filter(k => categories[k]);
      if (!found.length) continue;
      catList += `\n${groupName}:\n`;
      for (const key of found) {
        const cmds = categories[key];
        catList += `  ◦ *${cmds[0].category}* (${cmds.length})\n`;
      }
    }
    const body = `${print}\n\n━━━ *I N F O* ━━━
◦ *Saldo* : Rp${balance.toLocaleString("id-ID")}
◦ *Commands* : ${commands.size} commands
━━━ *CATEGORIES* ━━━${catList}`;

    // Categories sebagai single-select rows — grouped sections
    const sections = [];
    for (const [groupName, keys] of Object.entries(sectionGroups)) {
      const rows = [];
      for (const key of keys) {
        if (!categories[key]) continue;
        const cmds = categories[key];
        rows.push({
          title: cmds[0].category,
          description: `${cmds.length} command`,
          id: `${global.prefix}menu ${key}`,
        });
      }
      if (rows.length) sections.push({ title: groupName, rows });
    }

    // Greeting card (kaya Elaina)
    if (!users.last_greeting || !isToday(users.last_greeting)) {
      users.last_greeting = Date.now();
      try {
        await sock.sendMessage(m.from, {
          text: `🌅 *${greeting()}* ${m.pushName || "User"}!\n\nSelamat datang kembali! Saldo kamu: Rp${balance.toLocaleString("id-ID")}`,
        });
      } catch (_) {}
    }

    // Sistem menu asli: single_select kategori (seperti sebelumnya), tapi tanpa
    // mencampur CTA URL agar payload tetap bisa dirender.
    const ownerLine = global.nomorOwner
      ? `\n◦ *Owner* : wa.me/${global.nomorOwner}`
      : "";
    const buttons = sections.length > 0
      ? [singleSelect("☰ Menu", sections)]
      : [quickReply("📋 Menu", `${global.prefix}menu`)];

    return sendIA(sock, m.from, buttons, {
      text: body + ownerLine,
      footer: global.namaBot,
      image: global.MenuFoto || undefined,
      quoted: m,
      mentions: [m.sender],
    });
  },
};

function isToday(timestamp) {
  if (!timestamp) return false;
  const t = new Date(timestamp);
  const n = new Date();
  return t.getDate() === n.getDate() && t.getMonth() === n.getMonth() && t.getFullYear() === n.getFullYear();
}
