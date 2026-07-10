require("../../settings");
const fs = require("fs");
const { runtime, greeting, getBaileysVersion } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { generateWAMessageFromContent, prepareWAMessageMedia } = require("@ms-nicky/baileys/lib/Utils");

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

    if (args.length) {
      const catName = args.join(" ").trim().toLowerCase();
      const cmds = categories[catName];
      if (!cmds) {
        await sock.sendMessage(m.from, { text: `Category "${catName}" not found.` });
        return;
      }
      const displayName = cmds[0].category;
      let text = `─── *${displayName.toUpperCase()}* ───\n\n`;
      for (const cmd of cmds) {
        text += `◦ ${global.prefix}${cmd.name}`;
        if (cmd.aliases?.length) text += ` [${cmd.aliases.join(", ")}]`;
        text += ` - ${cmd.description}\n`;
      }
      await sock.sendMessage(m.from, { text });
      return;
    }

    const print = global.MenuMsg
      .replace("+tag", `@${m.sender?.split("@")[0] || m.sender}`)
      .replace("+name", m.pushName || "User")
      .replace("+greeting", greeting())
      .replace("+db", dbInfo)
      .replace("+module", global.versi)
      .replace("+version", baileysVer);

    // Info saldo
    const balance = Number(users?.balance || 0);
    const balanceInfo = `━━━ *I N F O* ━━━
◦ *Saldo* : Rp${balance.toLocaleString("id-ID")}
◦ *Commands* : ${commands.size} commands`;

    // ── Single-select rows: Contact Owner + categories ─────
    const rows = [
      {
        id: ".owner",
        title: "Contact Owner",
        description: "Hubungi pemilik bot",
      },
    ];

    for (const key of catKeys) {
      const cmds = categories[key];
      rows.push({
        title: cmds[0].category,
        description: `${cmds.length} command`,
        id: `${global.prefix}menu ${key}`,
      });
    }

    const interactiveMsg = {
      header: {
        title: "Daftar Command",
        hasMediaAttachment: false,
      },
      body: {
        text: `${print}\n\n${balanceInfo}`,
      },
      footer: {
        text: global.namaBot,
      },
      nativeFlowMessage: {
        messageVersion: 3,
        buttons: [
          {
            name: "single_select",
            buttonParamsJson: JSON.stringify({
              title: "☰ Menu",
              sections: [
                {
                  title: "Menu",
                  rows,
                },
              ],
            }),
          },
        ],
      },
      contextInfo: {
        mentionedJid: [m.sender],
      },
    };

    if (global.MenuFoto && global.MenuFoto.trim() !== "") {
      try {
        const media = await prepareWAMessageMedia(
          { image: { url: global.MenuFoto } },
          { upload: sock.waUploadToServer }
        );
        interactiveMsg.header.hasMediaAttachment = true;
        interactiveMsg.header.imageMessage = media.imageMessage;
      } catch (_) {}
    }

    const msg = await generateWAMessageFromContent(m.from, {
      interactiveMessage: interactiveMsg,
    }, {
      userJid: sock.user?.id || sock.authState?.creds?.me?.id,
      quoted: m,
    });

    await sock.relayMessage(m.from, msg.message, { messageId: msg.key.id });
  },
};
