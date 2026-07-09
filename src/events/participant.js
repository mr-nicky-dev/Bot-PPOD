const log = require("../lib/logger");

module.exports = {
  name: "group-participants.update",
  async execute({ sock, update }) {
    try {
      const { id, participants, action } = update;

      if (action === "add") {
        for (const participant of participants) {
          log.info(`New member added to group ${id}: ${participant}`);
        }
      }

      if (action === "remove") {
        for (const participant of participants) {
          log.info(`Member removed from group ${id}: ${participant}`);
        }
      }

      if (action === "promote") {
        for (const participant of participants) {
          log.info(`Member promoted in group ${id}: ${participant}`);
        }
      }

      if (action === "demote") {
        for (const participant of participants) {
          log.info(`Member demoted in group ${id}: ${participant}`);
        }
      }
    } catch (err) {
      log.error(`Participant update handler error: ${err.message}`);
    }
  },
};
