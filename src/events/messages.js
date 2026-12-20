/**
 * @file src/events/messages.js
 * @event messages
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
const log = require("../lib/logger");
const { serialize } = require("../lib/serializer");
const { ensureUser, ensureGroup, ensureChat } = require("../lib/schema");
const { handleStep } = require("../commands/buy");
const mcpControl = require("../lib/mcpControl");

// Event plugin modules
const antilink = require("./plugins/antilink");
const antivirtex = require("./plugins/antivirtex");
const filter = require("./plugins/filter");
const afk = require("./plugins/afk");
const antitagall = require("./plugins/antitagall");

module.exports = {
  name: "messages.upsert",
  async execute({ sock, messages, commandHandler }) {
    for (const msg of messages.messages) {
      mcpControl.rememberMessageJids(msg.key);
      const rawKeys = msg.message ? Object.keys(msg.message) : [];
      log.info(`[IN] id=${msg.key?.id} from=${msg.key?.remoteJid} alt=${msg.key?.remoteJidAlt || "-"} sender=${msg.key?.participant} me=${msg.key?.fromMe} type=${rawKeys.join(",")} pushName=${msg.pushName} timestamp=${msg.messageTimestamp}`);

      if (msg.key?.fromMe) continue;

      const m = serialize(msg);
      if (!m) continue;

      if (m.key?.remoteJid === "status@broadcast") continue;

      // Self mode: skip if enabled and sender is not owner
      if (global.db.setting?.self) {
        const { isOwner } = require("../lib/helper");
        if (!isOwner(m.sender)) continue;
      }

      const user = ensureUser(m);
      ensureChat(m);
      const group = m.isGroup ? ensureGroup(m) : null;

      // Event plugin checks (only in groups)
      if (m.isGroup && group) {
        try { await antilink.execute({ sock, m, group }); } catch (e) { log.error(`antilink: ${e.message}`); }
        try { await antivirtex.execute({ sock, m, group }); } catch (e) { log.error(`antivirtex: ${e.message}`); }
        try { await filter.execute({ sock, m, group }); } catch (e) { log.error(`filter: ${e.message}`); }
        try { await antitagall.execute({ sock, m, group }); } catch (e) { log.error(`antitagall: ${e.message}`); }
      }

      // AFK check (works everywhere)
      try { await afk.execute({ sock, m, user }); } catch (e) { log.error(`afk: ${e.message}`); }

      // Auto-read
      if (global.db.setting?.autoread) {
        try { await sock.readMessages([m.key]); } catch (_) {}
      }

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
