require("../../settings");

module.exports = {
  name: "owner",
  aliases: ["creator", "dev"],
  category: "General",
  description: "Show bot owner information",
  usage: ".owner",
  owner: false,

  async execute({ sock, m, args }) {
    const vcard =
      "BEGIN:VCARD\n" +
      "VERSION:3.0\n" +
      `FN:${global.owner}\n` +
      `TEL;type=CELL;type=VOICE;waid=${global.nomorOwner}:+${global.nomorOwner}\n` +
      "END:VCARD";

    await sock.sendMessage(m.from, {
      contacts: {
        displayName: global.owner,
        contacts: [{ vcard }],
      },
    });
  },
};
