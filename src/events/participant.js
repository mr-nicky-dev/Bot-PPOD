/**
 * @file src/events/participant.js
 * @event participant
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
const log = require("../lib/logger");
const { greetingWIB } = require("../lib/helper");

module.exports = {
  name: "group-participants.update",
  async execute({ sock, update }) {
    try {
      const { id, participants, action } = update;
      const group = global.db.groups.find(g => g.jid === id);
      if (!group) return;

      for (const participant of participants) {
        const number = participant.split("@")[0];

        if (action === "add" && group.welcome) {
          const text = group.text_welcome ||
            `Halo @${number} 👋\n${greetingWIB()}, Welcome to the group!`;
          await sock.sendMessage(id, {
            text,
            mentions: [participant],
          }).catch(() => {});
          log.info(`Welcome message sent to ${number} in ${id}`);
        }

        if (action === "remove" && group.left) {
          const text = group.text_left ||
            `Goodbye @${number} 👋`;
          await sock.sendMessage(id, {
            text,
            mentions: [participant],
          }).catch(() => {});
          log.info(`Left message sent for ${number} in ${id}`);
        }
      }
    } catch (err) {
      log.error(`Participant update handler error: ${err.message}`);
    }
  },
};
