# Bot PPOD MCP

MCP server lokal berbasis stdio untuk membantu memeriksa proses bot, log, konfigurasi, dependensi, dan sumber kode. MCP juga dapat memeriksa socket WhatsApp dan mengirim teks melalui socket bot yang sedang berjalan.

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

Bot membuka control bridge hanya pada `127.0.0.1` (port default `33131`). Token acak disimpan di `session/mcp-control.token` dengan permission `0600`; folder `session/` sudah diabaikan Git. MCP dan bot harus dijalankan oleh user OS yang sama. Port dapat diganti dengan `BOT_MCP_PORT` pada kedua proses.

## Tools

- `bot_status`: proses bot, lokasi log, versi Node.
- `whatsapp_status`: status socket WhatsApp aktif.
- `bot_profile`: identitas bot yang aktif (id/lid/name).
- `list_commands`: daftar command yang dimuat bot.
- `list_groups`: daftar grup yang diikuti bot.
- `get_group_metadata`: metadata grup (peserta, subject, owner).
- `get_profile_picture`: URL foto profil JID.
- `send_whatsapp_raw`: kirim payload Baileys mentah (advanced).
- `simulate_command`: simulasi pesan/command masuk ke command handler bot.
- `send_whatsapp_message`: kirim teks ke JID user/grup/LID melalui socket aktif.
- `send_whatsapp_media`: kirim media (image/video/audio/document/sticker) ke JID user/grup/LID. `media` bisa URL http(s) atau path file lokal.
- `send_whatsapp_location`: kirim lokasi.
- `send_whatsapp_contact`: kirim kartu kontak (vCard).
- `send_whatsapp_reaction`: kirim/hapus reaksi emoji ke pesan.
- `send_whatsapp_poll`: kirim polling.
- `set_whatsapp_presence`: set presence (composing/recording/available/dll).
- `send_self_message`: kirim teks uji ke chat nomor WhatsApp bot sendiri.
- `send_self_media`: kirim media uji ke chat nomor WhatsApp bot sendiri.
- `send_self_menu_test`: kirim menu asli dari `src/commands/menu.js` ke chat bot sendiri, lengkap dengan kategori dan tombol dari sistem menu yang dipakai `.menu`. Argumen `title` dipakai sebagai nama tampilan saat sapaan menu dibuat.
- `get_logs`: log terbaru dengan filter level.
- `recent_errors`: error dan potongan stack trace terbaru.
- `diagnose_error`: klasifikasi error dan langkah pemeriksaan lanjutan.
- `validate_config`: cek konfigurasi umum tanpa menampilkan nilai rahasia.
- `check_dependencies`: versi dependency yang terpasang.
- `search_project`: cari teks pada source `src/` dan `mcp/`.

Event `messages.update` juga dicatat sebagai `[DELIVERY]` untuk melihat status pesan keluar ketika WhatsApp mengirim ACK/update.

`send_self_menu_test` tidak membuat payload tombol sendiri: ia memanggil command `menu` yang sama dengan `.menu`, sehingga hasilnya mencerminkan konfigurasi `MenuMsg`, `MenuFoto`, kategori command, dan tombol yang sebenarnya dipakai bot.
