# WhatsApp Bot

WhatsApp Bot menggunakan [Baileys](https://github.com/WhiskeySockets/Baileys) dengan **Pairing Code** authentication.

## Features

- Pairing Code login (no QR scan)
- Custom Pairing Code (tentukan kode sendiri)
- Auto-generate Pairing Code (jika tidak ditentukan)
- Validasi konfigurasi otomatis saat startup
- Auto reconnect on disconnect
- Session tersimpan secara lokal
- Modular command system (auto-load)
- Event system (auto-load)
- Multi-database support (JSON, MongoDB, PostgreSQL, MySQL)
- Hot reload commands (SIGUSR2)
- Structured logging
- Error handling

## Prerequisites

- Node.js 18+ LTS
- npm

## Installation

```bash
# Clone
git clone <repository-url>
cd whatsapp-bot

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

## Configuration

Semua konfigurasi terpusat di `src/config/settings.js`.

File ini sudah memiliki komentar penjelasan untuk setiap pengaturan.

Atau, Anda bisa menggunakan file `.env` untuk mengubah nilai tanpa mengedit kode:

| Variable | Description | Default |
|----------|-------------|---------|
| `BOT_NAME` | Nama bot | WhatsApp Bot |
| `BOT_VERSION` | Versi bot | 1.0.0 |
| `PREFIX` | Prefix command | `.` |
| `LANGUAGE` | Bahasa (`id`/`en`) | `id` |
| `TZ` | Timezone | Asia/Jakarta |
| `LOG_LEVEL` | Level log | info |
| `ENABLE_LOGGER` | Tampilkan log | true |
| `OWNER_NUMBER` | Nomor owner | 6281234567890 |
| `PAIRING_NUMBER` | Nomor untuk pairing | 6281234567890 |
| `CUSTOM_PAIRING_CODE` | Pairing Code kustom (opsional) | (kosong) |
| `AUTO_RECONNECT` | Auto reconnect | true |
| `DB_TYPE` | Tipe database | json |
| `SESSION_DIR` | Direktori session | ./session |

## Running

```bash
# Start
npm start

# Development (dengan auto-restart via nodemon)
npm run dev
```

## Pairing Code

1. Jalankan bot: `npm start`
2. Bot akan menampilkan **Pairing Code** (contoh: `NICK-1234`)
3. Buka WhatsApp di HP
4. Tap **3 titik (⋮)** > **Perangkat Tertaut** > **Tautkan Perangkat**
5. Tap **Tautkan dengan nomor telepon saja**
6. Masukkan Pairing Code yang ditampilkan
7. Selesai! Bot terhubung.

### Custom Pairing Code

Anda bisa menentukan Pairing Code sendiri di `settings.js`:

```js
customPairingCode: "NICKY123"
```

Atau via `.env`:

```
CUSTOM_PAIRING_CODE=NICKY123
```

Aturan:
- Maksimal 8 karakter
- Minimal 1 karakter
- Hanya huruf A-Z dan angka 0-9
- Huruf kecil otomatis diubah menjadi huruf besar

Jika dikosongkan, bot akan membuat kode acak 8 karakter.

## Project Structure

```
bot/
├── src/
│   ├── commands/          # File command (auto-loaded)
│   │   ├── ping.js
│   │   ├── menu.js
│   │   ├── runtime.js
│   │   └── owner.js
│   │
│   ├── events/            # Event handlers (auto-loaded)
│   │   ├── connection.js
│   │   ├── messages.js
│   │   ├── group.js
│   │   ├── participant.js
│   │   ├── contacts.js
│   │   ├── creds.js
│   │   └── eventLoader.js
│   │
│   ├── handlers/
│   │   └── commandHandler.js   # Command dispatcher
│   │
│   ├── lib/
│   │   ├── logger.js      # Logging utility
│   │   ├── helper.js      # Helper functions
│   │   └── serializer.js  # Message serializer
│   │
│   ├── config/
│   │   ├── settings.js    # Semua konfigurasi (dengan komentar)
│   │   └── config.js      # Re-export dari settings.js
│   │
│   ├── database/
│   │   └── database.js    # Database abstraction
│   │
│   └── index.js           # Main entry point
│
├── session/               # Session files (auto-generated)
├── .env                   # Environment variables
├── .env.example           # Contoh environment variables
├── package.json
└── README.md
```

## Adding Commands

1. Buat file baru di `src/commands/` (contoh: `src/commands/hello.js`)

2. Gunakan template berikut:

```js
module.exports = {
  name: "hello",
  aliases: ["hi"],
  category: "General",
  description: "Say hello",
  usage: ".hello",
  owner: false,

  async execute({ sock, m, args }) {
    const name = m.pushName || "User";
    await sock.sendMessage(m.from, {
      text: `Hello ${name}!`,
    });
  },
};
```

3. Restart bot atau kirim `SIGUSR2` untuk hot reload:

```bash
kill -SIGUSR2 <pid>
```

### Command Properties

| Property | Type | Description |
|----------|------|-------------|
| `name` | string | Nama command (digunakan setelah prefix) |
| `aliases` | string[] | Nama alternatif |
| `category` | string | Kategori untuk grouping di menu |
| `description` | string | Deskripsi singkat |
| `usage` | string | Contoh penggunaan |
| `owner` | boolean | Hanya untuk owner |
| `execute` | function | Fungsi utama command |

### Execute Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `sock` | object | Instance WhatsApp socket |
| `m` | object | Pesan yang sudah di-serialize |
| `args` | string[] | Argumen command |
| `commands` | Map | Semua command yang ter-load |

## Adding Events

1. Buat file baru di `src/events/` (contoh: `src/events/presence.js`)

2. Gunakan template berikut:

```js
module.exports = {
  name: "presence.update",
  async execute({ sock, update }) {
    // Handle event
  },
};
```

### Available Events

- `connection.update` - Perubahan status koneksi
- `messages.upsert` - Pesan baru masuk
- `groups.update` - Perubahan metadata grup
- `group-participants.update` - Participant add/remove/promote/demote
- `contacts.update` - Update kontak
- `creds.update` - Update credentials (session auto-save)

## Database

Bot memiliki abstraction layer database yang mendukung:

- **JSON** (default) - File-based, tanpa dependencies tambahan
- **MongoDB** - Butuh package `mongodb`
- **PostgreSQL** - Butuh package `pg`
- **MySQL** - Butuh package `mysql2`

Untuk mengganti database, ubah `DB_TYPE` di `.env` dan install package yang diperlukan.

Semua database menggunakan API yang sama:

```js
await db.get("key");
await db.set("key", value);
await db.delete("key");
await db.has("key");
await db.all();
```

## Commands

| Command | Aliases | Description |
|---------|---------|-------------|
| `.ping` | `.p` | Cek response time bot |
| `.menu` | `.help`, `.?` | Tampilkan semua command |
| `.runtime` | `.uptime`, `.rt` | Tampilkan uptime bot |
| `.owner` | `.creator`, `.dev` | Tampilkan kontak owner |

## Troubleshooting

### Pairing Code Gagal

- Pastikan nomor telepon benar (format internasional, tanpa + atau spasi)
- WhatsApp harus terinstall dan aktif di HP
- Tunggu 30 detik dan coba lagi
- Cek apakah nomor di-banned oleh WhatsApp

### Custom Pairing Code Error

Bot akan menampilkan pesan error jika Pairing Code tidak valid:
- `Pairing Code maksimal 8 karakter.`
- `Pairing Code hanya boleh berisi huruf dan angka.`

### Sering Disconnect

- Cek koneksi internet
- Pastikan tidak ada perangkat lain yang menggunakan session yang sama

### Session Rusak

- Hapus folder `session/`
- Restart bot untuk mendapatkan Pairing Code baru

### Rate Limited

- Kurangi frekuensi penggunaan command
- Hindari broadcast ke grup besar
- Tunggu 1-24 jam hingga rate limit hilang

### Hot Reload Not Working

```bash
ps aux | grep "node src/index"
kill -SIGUSR2 <pid>
```

## License

MIT
