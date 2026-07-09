const log = require("../lib/logger");

module.exports = {
  name: "contacts.update",
  async execute({ sock, updates }) {
    try {
      for (const update of updates) {
        if (update.name) {
          log.debug(`Contact updated: ${update.id} -> ${update.name}`);
        }
      }
    } catch (err) {
      log.error(`Contacts update handler error: ${err.message}`);
    }
  },
};
