/**
 * @file src/database/database.js
 * @description File proyek Bot PPOD.
 */
require("../../settings");
const log = require("../lib/logger");

class Database {
  constructor() {
    this.type = "json"; // default fallback
    this.db = null;
    this.connected = false;
  }

  async connect() {
    // ── Try PostgreSQL from global.database URI ────────────
    const uri = global.database || "";
    if (typeof uri === "string" && uri.startsWith("postgresql://")) {
      try {
        await this._connectPostgresFromURI(uri);

        // ── Auto-migrate from JSON if PG is empty ────────────
        await this._migrateFromJSON();

        this.connected = true;
        global.tipeDatabase = "postgresql";
        log.info("Database connected (postgresql)");
        return true;
      } catch (err) {
        log.warn(`PostgreSQL unreachable (${err.message}), falling back to JSON`);
      }
    }

    // ── Fallback: JSON ─────────────────────────────────────
    try {
      await this._connectJSON();
      this.connected = true;
      global.tipeDatabase = "json";
      log.info("Database connected (json)");
      return true;
    } catch (err) {
      log.error(`JSON database failed: ${err.message}`);
      return false;
    }
  }

  // ── PostgreSQL from URI ─────────────────────────────────
  async _connectPostgresFromURI(uri) {
    const { Pool } = require("pg");
    const url = new URL(uri);

    const pool = new Pool({
      host: url.hostname,
      port: parseInt(url.port) || 5432,
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password || ""),
      database: url.pathname.replace(/^\//, ""),
      max: 10,
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 30000,
    });

    // Verify connection + create tables
    await pool.query("SELECT 1");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS data (
        key TEXT PRIMARY KEY,
        value JSONB
      )
    `);

    this.type = "postgresql";

    this.db = {
      pool,

      async get(key) {
        const result = await this.pool.query(
          "SELECT value FROM data WHERE key = $1",
          [key]
        );
        return result.rows[0]?.value || null;
      },

      async set(key, value) {
        await this.pool.query(
          "INSERT INTO data (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = $2",
          [key, JSON.stringify(value)]
        );
      },

      async delete(key) {
        await this.pool.query("DELETE FROM data WHERE key = $1", [key]);
      },

      async has(key) {
        const result = await this.pool.query(
          "SELECT 1 FROM data WHERE key = $1",
          [key]
        );
        return result.rows.length > 0;
      },

      async all() {
        const result = await this.pool.query("SELECT key, value FROM data");
        const output = {};
        result.rows.forEach((row) => {
          output[row.key] = row.value;
        });
        return output;
      },
    };
  }

  // ── JSON fallback ───────────────────────────────────────
  async _connectJSON() {
    const fs = require("fs");

    if (!fs.existsSync(global.pathDatabase)) {
      fs.writeFileSync(global.pathDatabase, "{}", "utf-8");
    }

    this.type = "json";

    this.db = {
      path: global.pathDatabase,
      data: JSON.parse(fs.readFileSync(global.pathDatabase, "utf-8")),

      save() {
        fs.writeFileSync(this.path, JSON.stringify(this.data, null, 2), "utf-8");
      },

      get(key) {
        return this.data[key] || null;
      },

      set(key, value) {
        this.data[key] = value;
        this.save();
      },

      delete(key) {
        delete this.data[key];
        this.save();
      },

      has(key) {
        return key in this.data;
      },

      all() {
        return this.data;
      },
    };
  }

  // ── Auto-migrate from JSON → PostgreSQL ────────────────
  async _migrateFromJSON() {
    if (this.type !== "postgresql") return;
    const fs = require("fs");
    if (!fs.existsSync(global.pathDatabase)) return;

    // Only migrate if "database" key is missing
    const hasMainData = await this.db.has("database");
    if (hasMainData) return;

    let jsonData;
    try {
      jsonData = JSON.parse(fs.readFileSync(global.pathDatabase, "utf-8"));
    } catch {
      log.warn("Failed to read JSON file for migration");
      return;
    }

    const keys = Object.keys(jsonData);
    if (keys.length > 0) {
      log.info(`Migrating ${keys.length} key(s) from JSON → PostgreSQL...`);
      for (const key of keys) {
        try {
          await this.db.set(key, jsonData[key]);
        } catch (err) {
          log.error(`Migration failed for key "${key}": ${err.message}`);
        }
      }
    }

    log.info("Migration to PostgreSQL complete");
  }

  // ── Public API ─────────────────────────────────────────
  async get(key) {
    if (!this.db) return null;
    if (this.type === "json") return this.db.get(key);
    return await this.db.get(key);
  }

  async set(key, value) {
    if (!this.db) return;
    if (this.type === "json") return this.db.set(key, value);
    return await this.db.set(key, value);
  }

  async delete(key) {
    if (!this.db) return;
    if (this.type === "json") return this.db.delete(key);
    return await this.db.delete(key);
  }

  async has(key) {
    if (!this.db) return false;
    if (this.type === "json") return this.db.has(key);
    return await this.db.has(key);
  }

  async all() {
    if (!this.db) return {};
    if (this.type === "json") return this.db.all();
    return await this.db.all();
  }

  async close() {
    if (this.db?.pool) await this.db.pool.end();
    this.connected = false;
  }
}

module.exports = Database;
