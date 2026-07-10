const log = require("../lib/logger");
const { serialize } = require("../lib/serializer");
const { ensureUser, ensureGroup, ensureChat } = require("../lib/schema");
const { handleStep } = require("../commands/buy");

module.exports = {
  name: "messages.upsert",
  async execute({ sock, messages, commandHandler }) {
    for (const msg of messages.messages) {
      const rawKeys = msg.message ? Object.keys(msg.message) : [];
      log.info(`[IN] id=${msg.key?.id} from=${msg.key?.remoteJid} sender=${msg.key?.participant} me=${msg.key?.fromMe} type=${rawKeys.join(",")} pushName=${msg.pushName} timestamp=${msg.messageTimestamp}`);

      if (msg.key?.fromMe) continue;

      const m = serialize(msg);
      if (!m) continue;

      if (m.key?.remoteJid === "status@broadcast") continue;

      const user = ensureUser(m);
      ensureChat(m);
      if (m.isGroup) ensureGroup(m);

      if (m && !m.command && user.ppob_session) {
        try {
          await handleStep({ sock, m, users: user });
          continue;
        } catch (err) {
          log.error(`Step handler error: ${err.message}`);
          continue;
        }
      }

      try {
        await commandHandler.handle(sock, m);
      } catch (err) {
        log.error(`Message handler error: ${err.message}`);
      }
    }
  },
};
