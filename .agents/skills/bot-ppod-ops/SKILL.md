---
name: bot-ppod-ops
description: Diagnose, operate, and make focused fixes to the Bot PPOD WhatsApp bot using its local MCP tools and source code.
---

# Bot PPOD Operations

Use this skill for Bot PPOD runtime errors, WhatsApp connectivity, command failures, MCP tools, and small operational fixes.

## Workflow

- Start with MCP `bot_status`, then `recent_errors` and `get_logs` around the reported time. If the MCP server is not connected, inspect `logs/bot.log` and source directly.
- For a failure, follow the stack into the referenced project source and, when needed, the installed Baileys code. Separate the failing layer from the underlying cause; do not claim a root cause from a generic `bad-request` alone.
- For `.menu` send errors, inspect `src/lib/ia.js`, `src/commands/menu.js`, `src/lib/serializer.js`, and `src/lib/mcpControl.js`. Baileys `assertSessions` errors occur while fetching missing Signal sessions before relay. If a plain text MCP send also fails, investigate recipient Signal session and PN/LID routing before changing interactive payloads. The serializer prefers `remoteJidAlt` when WhatsApp provides an LID for a private chat; MCP remembers observed PN/LID aliases for direct sends.
- Use MCP `diagnose_error`, `search_project`, `validate_config`, and `check_dependencies` to reduce repeated inspection. Keep secrets, auth files, and WhatsApp session data out of logs, responses, commits, and pushes.
- The MCP server persists logs in `logs/bot.log`; logs emitted before the logger file sink was added will not be present there. Logs contain identifiers and must be handled as private data.
- MCP `send_whatsapp_message` is an outbound side effect. Send only when the user has specified or clearly authorized the recipient and message in the active task. Never send diagnostic messages to an inferred recipient without that authorization. The tool talks to a localhost-only control bridge authenticated by a token in ignored `session/` storage.
- Use MCP `send_self_message` / `send_self_media` for a user-requested self-chat transport test. `send_whatsapp_media` / `send_self_media` can send image/video/audio/document/sticker from an http(s) URL or local file path. Check `[DELIVERY]` updates as well as `sendMessage` return: relay success alone does not prove a recipient device displayed the message.
- Use MCP `send_self_menu_test` to render the real `.menu` command from `src/commands/menu.js` in the bot's self-chat. Compare its result and delivery update with `send_self_message` before changing the full menu layout.
- Make the smallest fix supported by evidence. Verify syntax and the relevant observable behavior; do not restart a live bot without the user's instruction. If the user's project rule requires it, commit and push only the reviewed source changes, excluding local settings, database files, and sessions.

## Project map

- Runtime: `src/index.js`
- Message dispatch: `src/events/messages.js`, `src/handlers/commandHandler.js`
- Logs: `src/lib/logger.js` → `logs/bot.log`
- MCP server: `mcp/server.js`; usage and tools: `mcp/README.md`
- Local configuration: ignored `settings.js`; example configuration: `setting.contoh.js`
