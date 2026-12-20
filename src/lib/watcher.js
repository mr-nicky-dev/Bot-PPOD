/**
 * @file src/lib/watcher.js
 * @module watcher
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
const fs = require("fs");
const path = require("path");
const log = require("./logger");

class FileWatcher {
  constructor() {
    this.watched = new Map();
    this.interval = null;
  }

  addDir(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir).filter(f => f.endsWith(".js"));
    for (const file of files) {
      const fp = path.join(dir, file);
      try {
        this.watched.set(fp, fs.statSync(fp).mtimeMs);
      } catch (_) {}
    }
  }

  start(onChange) {
    this.interval = setInterval(() => {
      for (const [fp, mtime] of this.watched) {
        try {
          const stat = fs.statSync(fp);
          if (stat.mtimeMs > mtime) {
            this.watched.set(fp, stat.mtimeMs);
            onChange(fp);
          }
        } catch (_) {
          this.watched.delete(fp);
        }
      }
    }, 2000);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }
}

module.exports = { FileWatcher };