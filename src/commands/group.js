/**
 * @file src/commands/group.js
 * @command group
 * @category Group
 * @description Open/close group
 * @usage .group open / .group close
 * @aliases gc
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "group",
  aliases: ["gc"],
  category: "Group",
  description: "Open/close group",
  usage: ".group open / .group close",
  admin: true,

  async execute({ sock, m, args }) {
    if (!m.isGroup) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Group only.", footer: global.footer, quoted: m });
    if (!args.length) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Usage: .group open | .group close", footer: global.footer, quoted: m });

    const action = args[0].toLowerCase();
    if (action === "open") {
      await sock.groupSettingUpdate(m.from, "announcement");
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: "✅ Group opened.", footer: global.footer, quoted: m });
    } else if (action === "close") {
      await sock.groupSettingUpdate(m.from, "not_announcement");
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: "✅ Group closed.", footer: global.footer, quoted: m });
    } else if (action === "info") {
      // edit group info
    } else {
      await sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: "Usage: .group open | .group close", footer: global.footer, quoted: m });
    }
  },
};
