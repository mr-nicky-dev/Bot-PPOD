/**
 * @file src/events/messageStatus.js
 * @event messageStatus
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
const log = require("../lib/logger");

module.exports = {
  name: "messages.update",
  async execute({ updates = [] }) {
    for (const entry of updates) {
      const id = entry?.key?.id || "?";
      const status = entry?.update?.status;
      const error = entry?.update?.messageStubParameters?.join(",") || "";
      log.info(`[DELIVERY] id=${id} status=${status ?? "unknown"}${error ? ` detail=${error}` : ""}`);
    }
  },
};
