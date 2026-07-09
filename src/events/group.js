const log = require("../lib/logger");

module.exports = {
  name: "groups.update",
  async execute({ sock, update }) {
    const updates = Array.isArray(update) ? update : [update];

    for (const item of updates) {
      try {
        if (item.desc) {
          log.info(`Group description changed: ${item.id}`);
        }
        if (item.subject) {
          log.info(`Group name changed: ${item.id} -> ${item.subject}`);
        }
      } catch (err) {
        log.error(`Group update handler error: ${err.message}`);
      }
    }
  },
};
