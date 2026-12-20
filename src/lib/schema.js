/**
 * @file src/lib/schema.js
 * @module schema
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
const { texted } = require("./helper");

const models = {
  users: {
    lid: null,
    afk: -1,
    afkReason: "",
    afkObj: {},
    banned: false,
    ban_temporary: 0,
    ban_times: 0,
    premium: false,
    expired: 0,
    lastseen: 0,
    name: "",
    hit: 0,
    warning: 0,
    balance: 0,
    deposit: null,
    ppob_session: null,
    last_greeting: 0,
    last_order: 0,
    last_deposit: 0,
    last_transfer: 0,
    reseller: false,
    reseller_activated_at: 0,
    reseller_expires_at: 0,
    jadibot_limit: 1,
    jadibot_bots: [],
    profit: { products: {} },
    profit_balance: 0,
    limit: global.limit || 15,
    usebot: 0,
  },
  groups: {
    activity: 0,
    antidelete: true,
    antilink: false,
    antivirtex: false,
    antitagall: false,
    filter: false,
    mute: false,
    welcome: true,
    left: false,
    member: {},
    text_welcome: "",
    text_left: "",
    expired: 0,
    stay: false,
  },
  chats: {
    chat: 0,
    lastchat: 0,
    lastseen: 0,
  },
  setting: {
    online: true,
    self: false,
    noprefix: false,
    multiprefix: true,
    prefix: [".", "#", "!", "/"],
    onlyprefix: ".",
    error: [],
    hidden: [],
    pluginDisable: [],
    owners: [global.nomorOwner],
    lastReset: new Date() * 1,
    msg: global.MenuMsg || "",
    style: 6,
    cover: global.MenuFoto || "",
    link: "",
    antispam: true,
    autodownload: true,
    autoread: false,
    debug: false,
    groupmode: false,
    toxic: [],
    margin_tiers: [
      { max: 10000, percent: 10 },
      { max: 50000, percent: 5 },
      { max: 150000, percent: 3 },
      { max: 0, percent: 2 },
    ],
    webhook: { enabled: false, port: 3000, secret: "" },
    coupons: [],
    product: [],
    product_last_updated: 0,
    qris_cache: "",
  },
  transaction: {
    ref_id: "",
    jid: "",
    kode_produk: "",
    nama_produk: "",
    tujuan: "",
    harga_jual: 0,
    harga_modal: 0,
    type: "",
    nominal_requested: null,
    status: "PENDING",
    sn: "",
    created_at: 0,
    updated_at: 0,
  },
};

function getModel(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function execute(target, template, custom) {
  const tmpl = Object.assign({}, template);
  const cust = Object.assign({}, custom || {});
  for (const key of Object.keys(tmpl)) {
    if (!(key in target)) {
      target[key] = tmpl[key];
    }
  }
  for (const key of Object.keys(cust)) {
    if (!(key in target)) {
      target[key] = cust[key];
    }
  }
}

async function initSchema(db) {
  let data = null;
  try {
    if (db && db.get) {
      const raw = db.get("database");
      data = raw && typeof raw.then === "function" ? await raw : raw;
    }
  } catch {}
  if (data) {
    global.db = data;
  } else {
    global.db = {};
  }

  if (!global.db.users) global.db.users = [];
  if (!global.db.groups) global.db.groups = [];
  if (!global.db.chats) global.db.chats = [];
  if (!global.db.setting) global.db.setting = getModel(models.setting);
  if (!global.db.transaction) global.db.transaction = [];
  if (!global.db.statistic) global.db.statistic = { today: 0, yesterday: 0, total: 0 };

  // Periodically save global.db to persistent storage
  if (db && db.set && !global._dbSaveTimer) {
    global._dbSaveTimer = setInterval(() => {
      try {
        if (global.db) db.set("database", global.db);
      } catch {}
    }, 30000);
  }
}

function ensureUser(m) {
  const candidates = [m.sender, m.from, m?.key?.remoteJidAlt, m?.remoteJidAlt, m?.key?.remoteJid, m?.remoteJid]
    .filter((v) => typeof v === "string" && v && !v.endsWith("@g.us"));
  const primary = m.sender || m.from;
  let user = global.db.users.find((v) => v.jid === primary)
    || global.db.users.find((v) => candidates.includes(v.jid));
  if (user) {
    // Keep jid stable, but remember LID when seen.
    const lid = candidates.find((v) => v.endsWith("@lid"));
    if (lid && !user.lid) user.lid = lid;
    execute(user, models.users, {
      name: m.pushName || user.name,
      lastseen: Date.now(),
    });
  } else {
    const jid = m.sender || m.from;
    global.db.users.push({
      jid,
      lid: candidates.find((v) => v.endsWith("@lid")) || null,
      ...getModel(models.users),
      name: m.pushName || "User",
      lastseen: Date.now(),
      limit: global.limit || 15,
    });
    user = global.db.users[global.db.users.length - 1];
  }
  return user;
}

function ensureGroup(m) {
  if (!m.isGroup) return null;
  let group = global.db.groups.find(v => v.jid === m.from);
  if (group) {
    execute(group, models.groups);
  } else {
    global.db.groups.push({
      jid: m.from,
      ...getModel(models.groups),
    });
    group = global.db.groups[global.db.groups.length - 1];
  }
  return group;
}

function ensureChat(m) {
  let chat = global.db.chats.find(v => v.jid === m.from);
  if (chat) {
    execute(chat, models.chats);
  } else {
    global.db.chats.push({
      jid: m.from,
      ...getModel(models.chats),
    });
    chat = global.db.chats[global.db.chats.length - 1];
  }
  return chat;
}

module.exports = { initSchema, ensureUser, ensureGroup, ensureChat, models, getModel, execute };