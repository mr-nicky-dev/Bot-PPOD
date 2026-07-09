const { runtime } = require("../lib/helper");

module.exports = {
  name: "runtime",
  aliases: ["uptime", "rt"],
  category: "General",
  description: "Show bot uptime",
  usage: ".runtime",
  owner: false,

  async execute({ sock, m, args }) {
    const uptime = runtime(process.uptime());
    await sock.sendMessage(m.from, {
      text: `┌─⭓ *Runtime*
│
├• *Uptime* : ${uptime}
│
└─⭓ *Bot*`,
    });
  },
};
