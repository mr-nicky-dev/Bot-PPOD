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
global.bot = "6285742457043"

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
global.versiWa = "2.3000.1023223821"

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
global.MenuFoto = ""
