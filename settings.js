// ── Required for @ms-nicky/baileys compatibility ─────────
globalThis.__EL_VERIFY = (challenge) => challenge;

// ── Global utilities ──────────────────────────────────────
const { calculateAdditional } = require("./src/lib/additional");
global.calculateAdditional = calculateAdditional;

// ── Suppress noisy libsignal console.error (Bad MAC) ─────────
const _origConsoleError = console.error;
console.error = (...args) => {
  const msg = args.join(" ");
  if (msg.includes("Bad MAC") || msg.includes("Failed to decrypt")) return;
  _origConsoleError.apply(console, args);
};

/**
 * ===================================
 *          OWNER
 * ===================================
 */

/** Nama Owner yang akan ditampilkan di menu */
global.owner = "NICKY"

/** Nomor Owner (Format Internasional tanpa +) */
global.nomorOwner = "6285649689059"

/**
 * ===================================
 *         BOT SETTINGS
 * ===================================
 */

/** Nomor WhatsApp Bot (Format Internasional tanpa +) */
global.bot = "6285126523554"

/** Nama Bot yang akan muncul pada Menu */
global.namaBot = "WhatsApp Bot"

/** Versi Bot */
global.versi = "1.0.0"

/** Prefix Command (Contoh: ".menu") */
global.prefix = "."

/** Nama OS yang terlihat di WhatsApp (contoh: Ubuntu, Windows, MacOs) */
global.device = "Ubuntu"

/** Tipe Browser (Chrome, Safari, Firefox, Edge) */
global.browser = "Chrome"

/** Versi Browser (contoh: "20.0.00") */
global.deviceVersion = "20.0.00"

/**
 * Versi WhatsApp Web untuk koneksi ke server.
 * Jika dikosongkan (""), bot akan otomatis mengambil versi terbaru.
 * Contoh: "2.2400.0"
 */
global.versiWa = ""

/**
 * Pairing Code (Maksimal 8 karakter)
 * Hanya huruf A-Z dan angka 0-9
 * Huruf kecil akan diubah menjadi kapital
 * Jika kosong (""), bot akan membuat kode acak 8 karakter
 */
global.pairing = "ELAINA13"

/**
 * Mode Login
 * true  = Login menggunakan Pairing Code
 * false = Login menggunakan QR Code
 */
global.modekonek = true

/**
 * ===================================
 *          SYSTEM
 * ===================================
 */

/** Bahasa Bot: id = Indonesia, en = English */
global.bahasa = "id"

/** Zona Waktu (Contoh: Asia/Jakarta, Asia/Makassar) */
global.timezone = "Asia/Jakarta"

/** Auto Reconnect saat bot terputus */
global.autoReconnect = true

/**
 * ===================================
 *          LOGGING
 * ===================================
 */

/** Level Log: trace, debug, info, warn, error, fatal */
global.logLevel = "info"

/** Tampilkan log di console */
global.enableLog = true

/**
 * ===================================
 *          DATABASE
 * ===================================
 */

/** Tipe Database: json, mongodb, postgresql, mysql */
global.tipeDatabase = "json"

/** Path File Database (hanya untuk tipe json) */
global.pathDatabase = "./database.json"

/** URI Koneksi MongoDB (diperlukan jika tipe = mongodb) */
global.mongoUri = ""

/** Host PostgreSQL */
global.pgHost = "localhost"

/** Port PostgreSQL */
global.pgPort = 5432

/** User PostgreSQL */
global.pgUser = "postgres"

/** Password PostgreSQL */
global.pgPassword = ""

/** Nama Database PostgreSQL */
global.pgDatabase = "bot"

/** Host MySQL */
global.mysqlHost = "localhost"

/** Port MySQL */
global.mysqlPort = 3306

/** User MySQL */
global.mysqlUser = "root"

/** Password MySQL */
global.mysqlPassword = ""

/** Nama Database MySQL */
global.mysqlDatabase = "bot"

/**
 * ===================================
 *          SESSION
 * ===================================
 */

/** Direktori penyimpanan session */
global.sessionDir = "./session"

/**
 * ===================================
 *          MENU
 * ===================================
 */

/** URL Gambar yang akan ditampilkan pada Menu Bot */
global.MenuFoto = "https://upload.nickystore.my.id/uploads/TsJqyg.png"

/** Pesan yang akan ditampilkan pada Menu Bot */
global.MenuMsg = "Hi +tag 🪸\nI am an automated system (WhatsApp Bot) that can help to do something, search and get data / information only through WhatsApp.\n\n◦ *Module* : +module\n◦ *Database* : +db\n◦ *Library* : Baileys +version\n\nIf you find an error or want to buy source code, contact the owner."

/**
 * ===================================
 *         BOT HEADER / FOOTER
 * ===================================
 */

global.botName = "Bot PPOD"
global.header = "Bot PPOD - Payment"
global.footer = global.namaBot

/**
 * ===================================
 *         PPOB THEME
 * ===================================
 */

global.ppobTheme = {
  mode: "dark",
  primary: "#3b82f6",
}

/**
 * ===================================
 *         H2H OKECONNECT (PPOB)
 * ===================================
 */

global.orderkuota = {
  linkHarga: "https://okeconnect.com/harga/json?id=905ccd028329b0a",
  linkApi: "https://h2h.okeconnect.com/trx",
  merchantId: " ",
  password: "",
  pin: "5622",
}

/**
 * ===================================
 *         PAYMENT GATEWAY (QRIS)
 * ===================================
 */

global.paymentApi = {
  baseUrl: "https://orkut.nickystore.my.id",
  apiKey: "xNcq4viMi3FhIp3xuR5Zs-DGmFd0w-bOJFQ",
}

/**
 * ===================================
 *         LOG GROUP
 * ===================================
 */

global.log_group = ""

/**
 * ===================================
 *         PAJAK / MARKUP
 * ===================================
 */

global.pajak = { type: "", value: 0, min: 0, max: 0 }
global.reseller_pajak = { type: "", value: 0, min: 0, max: 0 }
global.kode_unik = { type: "", value: 0, min: 0, max: 0 }

global.getPajakConfig = (user, product) => {
  if (product && product.pajak_produk && product.pajak_produk.type) {
    return product.pajak_produk
  }
  if (user && user.reseller) {
    const now = Date.now()
    if (!user.reseller_expires_at || user.reseller_expires_at === 0 || now < user.reseller_expires_at) {
      return global.reseller_pajak
    }
  }
  return global.pajak
}

/**
 * ===================================
 *         RESELLER
 * ===================================
 */

global.reseller_config = {
  price: 50000,
  duration: 0,
  benefits: [
    "Harga lebih murah dari pengguna biasa",
    "Pajak/markup lebih rendah",
    "Badge Reseller pada akun",
    "Prioritas transaksi",
    "Promo khusus reseller",
    "Akses seluruh produk",
  ],
  packages: [
    { name: "1 Hari", price: 5000, duration: 1 },
    { name: "7 Hari", price: 20000, duration: 7 },
    { name: "30 Hari", price: 50000, duration: 30 },
    { name: "1 Tahun", price: 350000, duration: 365 },
  ],
}

/**
 * ===================================
 *         DEPOSIT
 * ===================================
 */

global.deposit = {
  minNominal: 1,
  maxNominal: 1000000,
  checker: {
    enabled: true,
    interval: 10000,
  },
}

/**
 * ===================================
 *         LIMIT / COOLDOWN
 * ===================================
 */

global.limit = 15
global.cooldown = 3
global.timeout = 1800000

/**
 * ===================================
 *         STATUS MESSAGES
 * ===================================
 */

global.status = {
  owner: "This command only for owner.",
  group: "This command will only work in groups.",
  botAdmin: "This command will work when I become an admin.",
  admin: "This command only for group admin.",
  private: "Use this command in private chat.",
  premium: "This feature only for premium user.",
}
