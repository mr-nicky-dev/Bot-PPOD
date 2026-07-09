module.exports = {
  name: "ping",
  aliases: ["p"],
  category: "General",
  description: "Check bot response time",
  usage: ".ping",
  owner: false,

  async execute({ sock, m, args }) {
    const start = Date.now();
    await sock.sendMessage(m.from, {
      text: `┌─⭓ *Ping*
│
├• *Response* : ${Date.now() - start}ms
│
└─⭓ *Bot*`,
    });
  },
};
