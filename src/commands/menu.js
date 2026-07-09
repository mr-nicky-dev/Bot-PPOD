require("../../settings");
const { runtime } = require("../lib/helper");

module.exports = {
  name: "menu",
  aliases: ["help", "?"],
  category: "General",
  description: "Show all available commands",
  usage: ".menu",
  owner: false,

  async execute({ sock, m, args, commands }) {
    const uptime = runtime(process.uptime());

    let text = `┌─⭓ *${global.namaBot}*
│
├• *Version* : ${global.versi}
├• *Runtime* : ${uptime}
│
├─⭓ *Command List*
│\n`;

    const categories = {};
    for (const cmd of commands.values()) {
      if (!cmd.category) continue;
      if (!categories[cmd.category]) categories[cmd.category] = [];
      categories[cmd.category].push(cmd);
    }

    for (const [category, cmds] of Object.entries(categories)) {
      text += `│ *${category}*\n`;
      for (const cmd of cmds) {
        text += `│  ◦ ${global.prefix}${cmd.name}`;
        if (cmd.aliases?.length) {
          text += ` [${cmd.aliases.join(", ")}]`;
        }
        text += ` - ${cmd.description}\n`;
      }
      text += `│\n`;
    }

    text += `└─⭓ *${global.namaBot}*`;

    await sock.sendMessage(m.from, { text });
  },
};
