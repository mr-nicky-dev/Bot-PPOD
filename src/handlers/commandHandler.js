/**
 * @file src/handlers/commandHandler.js
 * @description Handler utama; perubahan di sini mempengaruhi routing command/event.
 */
const path = require("path");
const fs = require("fs");
const log = require("../lib/logger");
const { parseMessage, isOwner } = require("../lib/helper");

class CommandHandler {
  constructor() {
    this.commands = new Map();
  }

  /**
   * Load all commands from commands directory
   * @param {string} dir - Commands directory path
   */
  loadCommands(dir) {
    const files = fs
      .readdirSync(dir)
      .filter((file) => file.endsWith(".js"));

    for (const file of files) {
      try {
        const cmd = require(path.join(dir, file));
        if (!cmd.name) {
          log.warn(`Command file "${file}" has no name, skipped`);
          continue;
        }

        this.commands.set(cmd.name, cmd);

        if (cmd.aliases && Array.isArray(cmd.aliases)) {
          for (const alias of cmd.aliases) {
            this.commands.set(alias, cmd);
          }
        }
      } catch (err) {
        log.error(`Failed to load command "${file}": ${err.message}`);
      }
    }

    log.info(`Loaded ${this.commands.size} commands`);
    return this.commands;
  }

  /**
   * Reload all commands (hot reload)
   * @param {string} dir - Commands directory path
   */
  reloadCommands(dir) {
    const cacheKeys = Object.keys(require.cache);
    for (const key of cacheKeys) {
      if (key.includes(dir)) {
        delete require.cache[key];
      }
    }

    this.commands.clear();
    this.loadCommands(dir);
    log.info(`\x1b[33mCommands reloaded successfully\x1b[0m`);
    return this.commands;
  }

  /**
   * Handle incoming message
   * @param {object} sock - WhatsApp socket
   * @param {object} msg - Serialized message
   */
  async handle(sock, msg) {
    try {
      if (!msg.text || msg.isBaileys) return;

      const parsed = parseMessage(msg.text);
      if (!parsed) return;

      const { command, args } = parsed;
      const cmd = this.commands.get(command);
      if (!cmd) return;

      const sender = msg.sender?.split("@")[0] || msg.sender;
      const cmdName = cmd.name || command;
      const argStr = args.length ? " " + args.join(" ") : "";

      log.info(`\x1b[31m[CMD]\x1b[0m ${sender} >> .${cmdName}${argStr}`);

      if (cmd.owner && !isOwner(msg.sender, msg)) {
        await sock.sendMessage(msg.from, {
          text: global.status?.owner || "This command is only for the owner.",
        });
        return;
      }

      // Admin check for group-only admin commands
      if (cmd.admin && msg.isGroup) {
        try {
          const groupMetadata = await sock.groupMetadata(msg.from);
          const participants = groupMetadata.participants;
          const isAdmin = participants.some(p => p.id === msg.sender && p.admin);
          if (!isAdmin) {
            await sock.sendMessage(msg.from, {
              text: global.status?.admin || "This command is only for group admins.",
            });
            return;
          }
        } catch (e) {
          log.error(`Admin check failed: ${e.message}`);
          await sock.sendMessage(msg.from, {
            text: "Failed to verify admin status.",
          });
          return;
        }
      }

      try {
        await sock.readMessages([msg.key]);
      } catch (_) {}
      try {
        await sock.sendPresenceUpdate("composing", msg.from);
      } catch (_) {}

      await cmd.execute({
        sock,
        m: msg,
        args,
        commands: this.commands,
      });

      try {
        await sock.sendPresenceUpdate("paused", msg.from);
      } catch (_) {}

      log.info(`\x1b[31m[CMD]\x1b[0m ${sender} << .${cmdName} OK`);
    } catch (err) {
      log.error(`Command error: ${err.message}\n${err.stack}`);
      try { await sock.sendPresenceUpdate("paused", msg.from); } catch (_) {}
      try {
        await sock.sendMessage(msg.from, {
          text: `An error occurred while executing the command.`,
        });
      } catch (_) {}
    }
  }
}

module.exports = CommandHandler;
