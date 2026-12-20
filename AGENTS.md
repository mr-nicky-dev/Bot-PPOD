# Bot PPOD Project Notes

## Runtime and troubleshooting

- Start the bot with `npm start`; MCP server entrypoint is `mcp/server.js` (`npm run mcp`).
- For runtime incidents, inspect `logs/bot.log` or MCP tools `bot_status`, `whatsapp_status`, `recent_errors`, `get_logs`, and `diagnose_error` before changing code.
- WhatsApp send failures in Baileys can happen during Signal pre-key/session lookup, before message payload relay. Compare plain-text and interactive sends before blaming button payloads.
- Preserve WhatsApp LID addressing when Baileys provides `remoteJidAlt`. Do not convert an observed LID chat back to its phone JID for replies; this fork's LID mapping is needed for outbound session lookup.
- Use the live WhatsApp Web revision through `fetchLatestWaWebVersion()` when no explicit local version is configured.

## MCP control bridge

- The bridge is localhost-only (`127.0.0.1`) and uses a random bearer token at `session/mcp-control.token` with mode `0600`.
- Do not log, display, commit, or push the bridge token, auth credentials, session files, database snapshots, or local `settings.js`.
- `send_whatsapp_message` sends a real WhatsApp message. Use it only for a recipient and content the user has authorized in the active task.
- `send_whatsapp_media` / `send_self_media` send image/video/audio/document/sticker through the running socket. `media` can be an http(s) URL or a local file path on this machine; treat outbound sends as real actions.
- `send_self_message` sends a plain-text test to the bot's own chat. For delivery checks, inspect `[DELIVERY]` log entries; `sendMessage` returning a message ID only confirms relay acceptance.
- `send_self_menu_test` renders the real `.menu` command from `src/commands/menu.js` in the bot's own chat; it uses the live command registry instead of a synthetic button payload.
- Keep MCP protocol output on stdout only; diagnostics for the MCP process go to stderr.

## Interactive menu/buttons

- Interactive menu buttons are built by `src/lib/ia.js` and sent via `relayMessage`. For WA Web/phone rendering, use the `viewOnceMessage` envelope with `deviceListMetadata`, set `nativeFlowMessage.messageVersion` to `1`, and include the `<biz>` native-flow node (`interactive type=native_flow v=1`, child `native_flow name=mixed v=9`).
- Do not mix incompatible native-flow button types in one message (e.g. CTA + single_select). Prefer one button type per menu render.
- The real `.menu` command is `src/commands/menu.js`; self-test should call it through the live command registry, not a synthetic payload.

## Agent bug-fix workflow

- Saat ada error/bug, agent harus: reproduksi atau kumpulkan bukti dulu (`logs/bot.log`, MCP status/log tools, stack trace, perilaku aktual), lalu cari akar masalah di source yang relevan.
- Terapkan fix kecil yang didukung bukti. Jangan menebak root cause dari gejala umum saja.
- Setelah fix, agent harus uji coba: `node --check` untuk file yang diubah, test relevan bila ada, lalu verifikasi runtime/MCP (`bot_status`/`whatsapp_status`, kirim self-test, simulasi command, atau cek log `[OUT]/[DELIVERY]/[ERROR]`) sesuai kasus.
- Jika masih error, agent harus ulangi siklus: baca error baru, cari penyebab, perbaiki, uji lagi. Jangan berhenti di analisis jika masih bisa diperbaiki dengan aman.
- Prioritaskan jalur yang bisa dijalankan nyata (bot/MCP/self-chat test) untuk memastikan fitur benar-benar bekerja, sambil tetap menjaga data sensitif dan hanya melakukan aksi kirim yang diizinkan user.

## Changes and publishing

- Keep npm dependencies and `package-lock.json` in sync when changing packages.
- Make focused fixes and run syntax checks plus relevant MCP/runtime checks when changing the bot or MCP bridge.
- This repository's update target is `https://github.com/mr-nicky-dev/Bot-PPOD` on `main`. The user asked that completed project updates be committed and pushed there.
- After every bot update, commit and push immediately (only intended source/docs/dependency files).
- Stage only source/docs/dependency changes intended for the update. Never include local session, database, ignored settings, or log files.
