/**
 * @file src/commands/settoxic.js
 * @command settoxic
 * @category Group
 * @description Add/remove filter words
 * @usage .settoxic add <word>\n.settoxic del <word>\n.settoxic list
 * @aliases addtoxic, addfilterword
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "settoxic",
  aliases: ["addtoxic", "addfilterword"],
  category: "Group",
  description: "Add/remove filter words",
  usage: ".settoxic add <word>\n.settoxic del <word>\n.settoxic list",
  admin: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      const toxic = global.db.setting.toxic || [];
      let text = `─── *FILTER WORDS (${toxic.length})* ───\n\n`;
      toxic.forEach((w, i) => (text += `${i + 1}. ${w}\n`));
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: text || "No filter words.", footer: global.footer, quoted: m });
    }

    const action = args[0].toLowerCase();
    const word = args.slice(1).join(" ");
    if (!word) return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Please provide a word.", footer: global.footer, quoted: m });

    if (!global.db.setting.toxic) global.db.setting.toxic = [];

    if (action === "add") {
      global.db.setting.toxic.push(word);
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `✅ "${word}" added to filter.`, footer: global.footer, quoted: m });
    }
    if (action === "del" || action === "delete" || action === "remove") {
      const idx = global.db.setting.toxic.indexOf(word);
      if (idx === -1) return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `"${word}" not found.`, footer: global.footer, quoted: m });
      global.db.setting.toxic.splice(idx, 1);
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👥 Group", ".menu group"),
      ], { text: `✅ "${word}" removed from filter.`, footer: global.footer, quoted: m });
    }

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👥 Group", ".menu group"),
    ], { text: "Usage: .settoxic add <word> | .settoxic del <word> | .settoxic list", footer: global.footer, quoted: m });
  },
};
