/**
 * @file src/commands/plugin.js
 * @command plugin
 * @category Owner
 * @description Manage plugins (list/install/delete)
 * @usage .plugin list\n.plugin install <url>\n.plugin del <name>
 * @aliases plugins, cmd
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const fs = require("fs");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "plugin",
  aliases: ["plugins", "cmd"],
  category: "Owner",
  description: "Manage plugins (list/install/delete)",
  usage: ".plugin list\n.plugin install <url>\n.plugin del <name>",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length || args[0] === "list") {
      const files = fs.readdirSync("./src/commands/").filter((f) => f.endsWith(".js"));
      let text = `─── *PLUGINS (${files.length})* ───\n\n`;
      files.forEach((f) => (text += `◦ ${f.replace(".js", "")}\n`));
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text,
        footer: global.footer,
        quoted: m,
      });
    }

    const target = args[1];
    if (args[0] === "del" && target) {
      const name = target.replace(".js", "");
      const path = `./src/commands/${name}.js`;
      if (!fs.existsSync(path)) return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Plugin "${name}" not found.`,
        footer: global.footer,
        quoted: m,
      });
      fs.unlinkSync(path);
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `✅ Plugin "${name}" deleted.`,
        footer: global.footer,
        quoted: m,
      });
    }

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: "Usage: .plugin list | .plugin del <name>",
      footer: global.footer,
      quoted: m,
    });
  },
};
