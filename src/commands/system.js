/**
 * @file src/commands/system.js
 * @command system
 * @category Owner
 * @description Toggle system settings
 * @usage .system <setting> [on/off]\nSettings: antispam, self, online, debug, groupmode, noprefix, multiprefix, autodownload, notifier
 * @aliases sys, toggle
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "system",
  aliases: ["sys", "toggle"],
  category: "Owner",
  description: "Toggle system settings",
  usage: ".system <setting> [on/off]\nSettings: antispam, self, online, debug, groupmode, noprefix, multiprefix, autodownload, notifier",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      const s = global.db?.setting || {};
      let text = `─── *SYSTEM SETTINGS* ───\n\n`;
      const flags = [
        "antispam", "self", "online", "debug", "groupmode",
        "noprefix", "multiprefix", "autodownload", "notifier",
      ];
      for (const f of flags) {
        text += `◦ ${f}: ${s[f] ? "✅ ON" : "❌ OFF"}\n`;
      }
      text += `\nUsage: ${global.prefix}system <setting> [on/off]`;
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text,
        footer: global.footer,
        quoted: m,
      });
    }

    const setting = args[0].toLowerCase();
    const value = args[1]?.toLowerCase();

    const validSettings = [
      "antispam", "self", "online", "debug", "groupmode",
      "noprefix", "multiprefix", "autodownload", "notifier",
    ];

    if (!validSettings.includes(setting)) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Invalid setting: ${setting}\nValid: ${validSettings.join(", ")}`,
        footer: global.footer,
        quoted: m,
      });
    }

    const current = global.db.setting[setting];
    const newValue = value === "on" ? true : value === "off" ? false : !current;
    global.db.setting[setting] = newValue;

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ ${setting} → ${newValue ? "ON" : "OFF"}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
