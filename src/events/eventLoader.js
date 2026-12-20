/**
 * @file src/events/eventLoader.js
 * @event eventLoader
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
const path = require("path");
const fs = require("fs");
const log = require("../lib/logger");

class EventLoader {
  constructor(dir) {
    this.dir = dir;
    this.events = [];
  }

  /**
   * Load all event files from directory
   * @returns {Array} List of event objects
   */
  load() {
    const files = fs
      .readdirSync(this.dir)
      .filter((file) => file.endsWith(".js") && file !== "eventLoader.js");

    for (const file of files) {
      try {
        const event = require(path.join(this.dir, file));
        if (!event.name) {
          log.warn(`Event file "${file}" has no name, skipped`);
          continue;
        }
        this.events.push(event);
      } catch (err) {
        log.error(`Failed to load event "${file}": ${err.message}`);
      }
    }

    log.info(`Loaded ${this.events.length} events`);
    return this.events;
  }
}

module.exports = EventLoader;
