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
    log.info("Commands reloaded successfully");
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

      if (cmd.owner && !isOwner(msg.sender)) {
        await sock.sendMessage(msg.from, {
          text: "This command is only for the owner.",
        });
        return;
      }

      await cmd.execute({
        sock,
        m: msg,
        args,
        commands: this.commands,
      });
    } catch (err) {
      log.error(`Command error: ${err.message}`);
      try {
        await sock.sendMessage(msg.from, {
          text: `An error occurred while executing the command.`,
        });
      } catch (_) {}
    }
  }
}

module.exports = CommandHandler;
