const log = require("../lib/logger");
const { serialize } = require("../lib/serializer");

module.exports = {
  name: "messages.upsert",
  async execute({ sock, messages, commandHandler }) {
    for (const msg of messages.messages) {
      const m = serialize(msg);
      if (!m) continue;

      if (m.key?.remoteJid === "status@broadcast") continue;

      try {
        await commandHandler.handle(sock, m);
      } catch (err) {
        log.error(`Message handler error: ${err.message}`);
      }
    }
  },
};
