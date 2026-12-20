/**
 * @file src/commands/setpajak.js
 * @command setpajak
 * @category Owner
 * @description Set global tax configuration
 * @usage .setpajak <type> <value> [min] [max]\nType: off, nominal_fixed, nominal_random, percent_fixed, percent_random
 * @aliases settax, pajak
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "setpajak",
  aliases: ["settax", "pajak"],
  category: "Owner",
  description: "Set global tax configuration",
  usage: ".setpajak <type> <value> [min] [max]\nType: off, nominal_fixed, nominal_random, percent_fixed, percent_random",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      const p = global.pajak;
      let text = `─── *PAJAK CONFIG* ───\n\n`;
      text += `Type: ${p.type || "off"}\n`;
      if (p.type) {
        text += `Value: ${p.value}\n`;
        if (p.min) text += `Min: ${p.min}\n`;
        if (p.max) text += `Max: ${p.max}\n`;
      }
      text += `\nReseller pajak:\nType: ${global.reseller_pajak.type || "off"}\n`;
      if (global.reseller_pajak.type) {
        text += `Value: ${global.reseller_pajak.value}\n`;
      }
      text += `\nUsage: ${global.prefix}setpajak <type> <value> [min] [max]\n`;
      text += `Types: off, nominal_fixed, nominal_random, percent_fixed, percent_random`;
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text,
        footer: global.footer,
        quoted: m,
      });
    }

    const type = args[0].toLowerCase();

    if (type === "off") {
      global.pajak = { type: "", value: 0, min: 0, max: 0 };
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "✅ Tax disabled.",
        footer: global.footer,
        quoted: m,
      });
    }

    const value = parseInt(args[1]);
    if (isNaN(value)) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: "Value must be a number.",
        footer: global.footer,
        quoted: m,
      });
    }

    const min = parseInt(args[2]) || 0;
    const max = parseInt(args[3]) || 0;

    if (!["nominal_fixed", "nominal_random", "percent_fixed", "percent_random"].includes(type)) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".menu owner"),
      ], {
        text: `Invalid type: ${type}. Valid: off, nominal_fixed, nominal_random, percent_fixed, percent_random`,
        footer: global.footer,
        quoted: m,
      });
    }

    global.pajak = { type, value, min, max };
    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".menu owner"),
    ], {
      text: `✅ Tax updated\nType: ${type}\nValue: ${value}\nMin: ${min}\nMax: ${max}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
