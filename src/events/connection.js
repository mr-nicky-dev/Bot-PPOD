/**
 * @file src/events/connection.js
 * @event connection
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
require("../../settings");
const { DisconnectReason } = require("@ms-nicky/baileys");
const log = require("../lib/logger");

const reasonLabels = {
  [DisconnectReason.connectionClosed]: "Connection Closed",
  [DisconnectReason.connectionLost]: "Connection Lost",
  [DisconnectReason.connectionReplaced]: "Connection Replaced (another device)",
  [DisconnectReason.loggedOut]: "Logged Out",
  [DisconnectReason.badSession]: "Bad Session",
  [DisconnectReason.restartRequired]: "Restart Required",
  [DisconnectReason.multideviceMismatch]: "Multi-Device Mismatch",
  [DisconnectReason.forbidden]: "Forbidden",
  [DisconnectReason.unavailableService]: "Service Unavailable",
  [DisconnectReason.timedOut]: "Timed Out",
};

module.exports = {
  name: "connection.update",
  async execute({ sock, update, restart }) {
    const { connection, lastDisconnect } = update;

    if (connection === "connecting") {
      log.info("Connecting to WhatsApp server...");
    }

    if (connection === "open") {
      log.info("WhatsApp connected successfully");
      sock.newsletterFollow("120363402830132278@newsletter").catch(() => {});
      sock.newsletterMute("120363402830132278@newsletter").catch(() => {});
    }

    if (connection === "closing") {
      log.info("Closing connection...");
    }

    if (connection === "close") {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const reason = reasonLabels[statusCode] || lastDisconnect?.error?.message || "Unknown";
      const isLoggedOut = statusCode === DisconnectReason.loggedOut;

      log.info("WhatsApp disconnected");
      log.info("Status code: " + (statusCode || "none"));
      log.info("Reason: " + reason);

      if (lastDisconnect?.error?.stack) {
        log.debug("Stack: " + lastDisconnect.error.stack.split("\n")[1]);
      }

      if (isLoggedOut) {
        log.warn("Session logged out. Delete session/ folder and re-pair.");
        return;
      }

      if (global.autoReconnect && restart) {
        log.info("Reconnecting in 10 seconds...");
        setTimeout(restart, 10000);
      }
    }
  },
};
