require("../../settings");
const log = require("../lib/logger");

class Database {
  constructor() {
    this.type = global.tipeDatabase;
    this.db = null;
    this.connected = false;
  }

  async connect() {
    try {
      switch (this.type) {
        case "json":
          await this._connectJSON();
          break;
        case "mongodb":
          await this._connectMongo();
          break;
        case "postgresql":
          await this._connectPostgres();
          break;
        case "mysql":
          await this._connectMySQL();
          break;
        default:
          throw new Error(`Unsupported database type: ${this.type}`);
      }
      this.connected = true;
      log.info(`Database connected (${this.type})`);
      return true;
    } catch (err) {
      log.error(`Database connection failed: ${err.message}`);
      return false;
    }
  }

  async _connectJSON() {
    const fs = require("fs");

    if (!fs.existsSync(global.pathDatabase)) {
      fs.writeFileSync(global.pathDatabase, "{}", "utf-8");
    }

    this.db = {
      path: global.pathDatabase,
      data: JSON.parse(fs.readFileSync(global.pathDatabase, "utf-8")),

      save() {
        fs.writeFileSync(this.path, JSON.stringify(this.data, null, 2), "utf-8");
      },

      get(key) {
        return this.data[key];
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

  async _connectMongo() {
    try {
      const { MongoClient } = require("mongodb");
      const client = new MongoClient(global.mongoUri);
      await client.connect();
      const db = client.db();
      this.db = {
        client,
        collection: db.collection("data"),

        async get(key) {
          const doc = await this.collection.findOne({ _key: key });
          return doc?.value;
        },

        async set(key, value) {
          await this.collection.updateOne(
            { _key: key },
            { $set: { _key: key, value } },
            { upsert: true }
          );
        },

        async delete(key) {
          await this.collection.deleteOne({ _key: key });
        },

        async has(key) {
          const doc = await this.collection.findOne({ _key: key });
          return !!doc;
        },

        async all() {
          const docs = await this.collection.find({}).toArray();
          const result = {};
          docs.forEach((doc) => {
            result[doc._key] = doc.value;
          });
          return result;
        },
      };
    } catch (err) {
      throw new Error(`MongoDB: ${err.message}`);
    }
  }

  async _connectPostgres() {
    try {
      const { Pool } = require("pg");
      const pool = new Pool({
        host: global.pgHost,
        port: global.pgPort,
        user: global.pgUser,
        password: global.pgPassword,
        database: global.pgDatabase,
      });

      await pool.query(`
        CREATE TABLE IF NOT EXISTS data (
          key TEXT PRIMARY KEY,
          value JSONB
        )
      `);

      this.db = {
        pool,
        async get(key) {
          const result = await this.pool.query(
            "SELECT value FROM data WHERE key = $1",
            [key]
          );
          return result.rows[0]?.value;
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
    } catch (err) {
      throw new Error(`PostgreSQL: ${err.message}`);
    }
  }

  async _connectMySQL() {
    try {
      const mysql = require("mysql2/promise");
      const connection = await mysql.createConnection({
        host: global.mysqlHost,
        port: global.mysqlPort,
        user: global.mysqlUser,
        password: global.mysqlPassword,
        database: global.mysqlDatabase,
      });

      await connection.execute(`
        CREATE TABLE IF NOT EXISTS data (
          \`key\` VARCHAR(255) PRIMARY KEY,
          \`value\` JSON
        )
      `);

      this.db = {
        connection,
        async get(key) {
          const [rows] = await this.connection.execute(
            "SELECT `value` FROM data WHERE `key` = ?",
            [key]
          );
          return rows[0]?.value;
        },

        async set(key, value) {
          await this.connection.execute(
            "INSERT INTO data (\`key\`, \`value\`) VALUES (?, ?) ON DUPLICATE KEY UPDATE \`value\` = ?",
            [key, JSON.stringify(value), JSON.stringify(value)]
          );
        },

        async delete(key) {
          await this.connection.execute(
            "DELETE FROM data WHERE \`key\` = ?",
            [key]
          );
        },

        async has(key) {
          const [rows] = await this.connection.execute(
            "SELECT 1 FROM data WHERE \`key\` = ?",
            [key]
          );
          return rows.length > 0;
        },

        async all() {
          const [rows] = await this.connection.execute(
            "SELECT \`key\`, \`value\` FROM data"
          );
          const output = {};
          rows.forEach((row) => {
            output[row.key] = row.value;
          });
          return output;
        },
      };
    } catch (err) {
      throw new Error(`MySQL: ${err.message}`);
    }
  }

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
    if (this.type === "json") return;
    if (this.db?.client) await this.db.client.close();
    if (this.db?.pool) await this.db.pool.end();
    if (this.db?.connection) await this.db.connection.end();
    this.connected = false;
  }
}

module.exports = Database;
