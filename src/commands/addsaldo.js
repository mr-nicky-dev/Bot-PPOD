require("../../settings");

module.exports = {
  name: "addsaldo",
  aliases: ["addbalance", "tambahsaldo"],
  category: "Owner",
  description: "Add balance to a user",
  usage: ".addsaldo <number> <amount>",
  owner: true,

  async execute({ sock, m, args }) {
    if (args.length < 2) {
      return sock.sendMessage(m.from, {
        text: `Usage: ${global.prefix}addsaldo <number> <amount>\nExample: ${global.prefix}addsaldo 6285649689059 10000`,
      });
    }

    const number = args[0].replace(/[^0-9]/g, "");
    const amount = parseInt(args[1].replace(/[^0-9]/g, ""), 10);

    if (!amount || amount < 1) {
      return sock.sendMessage(m.from, { text: "Amount must be a positive number." });
    }

    const jid = `${number}@s.whatsapp.net`;
    let user = global.db.users.find((u) => u.jid === jid);

    if (!user) {
      return sock.sendMessage(m.from, { text: `User @${number} not found in database.` });
    }

    user.balance = (user.balance || 0) + amount;

    await sock.sendMessage(m.from, {
      text: `✅ Successfully added Rp${amount.toLocaleString("id-ID")} to @${number}\n\nNew balance: Rp${user.balance.toLocaleString("id-ID")}`,
    });
  },
};
