# Bot PPOD MCP

MCP server lokal berbasis stdio untuk membantu memeriksa proses bot, log, konfigurasi, dependensi, dan sumber kode. Server tidak mengirim pesan WhatsApp, tidak mengubah sesi, dan tidak menjalankan command bot.

## Jalankan

Pastikan dependensi sudah dipasang, lalu jalankan:

```bash
npm run mcp
```

Untuk memakai server dari MCP client, tambahkan konfigurasi berikut dan sesuaikan path project:

```json
{
  "mcpServers": {
    "bot-ppod": {
      "command": "node",
      "args": ["/home/kali/Bot-PPOD/mcp/server.js"]
    }
  }
}
```

Server menulis protokol MCP lewat stdout. Log bot disimpan di `logs/bot.log`, dengan rotasi satu file cadangan saat melewati 5 MB. Nomor JID dan nilai yang tampak seperti secret disamarkan saat dibaca lewat tool MCP.

## Tools

- `bot_status`: proses bot, lokasi log, versi Node.
- `get_logs`: log terbaru dengan filter level.
- `recent_errors`: error dan potongan stack trace terbaru.
- `diagnose_error`: klasifikasi error dan langkah pemeriksaan lanjutan.
- `validate_config`: cek konfigurasi umum tanpa menampilkan nilai rahasia.
- `check_dependencies`: versi dependency yang terpasang.
- `search_project`: cari teks pada source `src/` dan `mcp/`.
