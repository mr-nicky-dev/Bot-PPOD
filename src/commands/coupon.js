/**
 * @file src/commands/coupon.js
 * @command coupon
 * @category Owner
 * @description Manage discount coupons
 * @usage .coupon add <code> <percent/flat> <value> [max_use] [min_purchase] [expired_days]\n.coupon list\n.coupon del <code>
 * @aliases kupon, voucher
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted } = require("../lib/helper");
const { sendIA, quickReply } = require("../lib/ia");

module.exports = {
  name: "coupon",
  aliases: ["kupon", "voucher"],
  category: "Owner",
  description: "Manage discount coupons",
  usage: ".coupon add <code> <percent/flat> <value> [max_use] [min_purchase] [expired_days]\n.coupon list\n.coupon del <code>",
  owner: true,

  async execute({ sock, m, args }) {
    if (!args.length) {
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: `Usage:\n${global.prefix}coupon add <code> <percent/flat> <value> [max_use] [min_purchase] [expired_days]\n${global.prefix}coupon list\n${global.prefix}coupon del <code>`,
        footer: global.footer,
        quoted: m,
      });
    }

    const action = args[0].toLowerCase();

    if (action === "list") {
      const coupons = global.db?.setting?.coupons || [];
      if (!coupons.length) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: "No coupons available.",
          footer: global.footer,
          quoted: m,
        });
      }
      let text = "─── *COUPON LIST* ───\n\n";
      for (const c of coupons) {
        const used = c.used || 0;
        const max = c.max_use || Infinity;
        const expired = c.expired
          ? c.expired > Date.now()
            ? `Exp: ${new Date(c.expired).toLocaleDateString("id-ID")}`
            : "EXPIRED"
          : "No expiry";
        text += `◦ *${c.code}* — ${c.type === "percent" ? `${c.value}%` : `Rp${c.value.toLocaleString("id-ID")}`}\n  Used: ${used}/${max} | ${expired}\n`;
      }
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text,
        footer: global.footer,
        quoted: m,
      });
    }

    if (action === "del" || action === "delete") {
      const code = args[1]?.toUpperCase();
      if (!code) return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: "Usage: .coupon del <code>",
        footer: global.footer,
        quoted: m,
      });

      const coupons = global.db?.setting?.coupons || [];
      const idx = coupons.findIndex((c) => c.code === code);
      if (idx === -1) return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: `Coupon "${code}" not found.`,
        footer: global.footer,
        quoted: m,
      });

      coupons.splice(idx, 1);
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: `✅ Coupon "${code}" deleted.`,
        footer: global.footer,
        quoted: m,
      });
    }

    if (action === "add") {
      const code = args[1]?.toUpperCase();
      const type = args[2]?.toLowerCase();
      const value = parseInt(args[3]);
      const maxUse = parseInt(args[4]) || Infinity;
      const minPurchase = parseInt(args[5]) || 0;
      const expiredDays = parseInt(args[6]) || 0;

      if (!code || !type || !value) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: "Usage: .coupon add <code> <percent/flat> <value> [max_use] [min_purchase] [expired_days]",
          footer: global.footer,
          quoted: m,
        });
      }

      if (type !== "percent" && type !== "flat") {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: "Type must be 'percent' or 'flat'.",
          footer: global.footer,
          quoted: m,
        });
      }

      if (isNaN(value) || value < 1) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", "Nilai diskon harus minimal 1."),
          footer: global.footer,
          quoted: m,
        });
      }

      if (type === "percent" && value > 100) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", "Diskon persen maksimal 100%."),
          footer: global.footer,
          quoted: m,
        });
      }

      if (type === "percent" && minPurchase > 0 && value === 100) {
        return sendIA(sock, m.from, [
          quickReply("📋 Menu", ".menu"),
          quickReply("👤 Owner", ".owner"),
        ], {
          text: texted("bold", "Diskon 100% tidak diizinkan. Gunakan maksimal 99%."),
          footer: global.footer,
          quoted: m,
        });
      }

      if (!global.db.setting.coupons) global.db.setting.coupons = [];

      const coupon = {
        code,
        type,
        value,
        max_use: maxUse,
        min_purchase: minPurchase,
        used: 0,
        expired: expiredDays > 0 ? Date.now() + expiredDays * 86400000 : null,
        created_at: Date.now(),
      };

      global.db.setting.coupons.push(coupon);
      return sendIA(sock, m.from, [
        quickReply("📋 Menu", ".menu"),
        quickReply("👤 Owner", ".owner"),
      ], {
        text: `✅ Coupon *${code}* created\nType: ${type === "percent" ? `${value}%` : `Rp${value.toLocaleString("id-ID")}`}\nMax use: ${maxUse === Infinity ? "∞" : maxUse}\nMin purchase: Rp${minPurchase.toLocaleString("id-ID")}\nExpires: ${expiredDays > 0 ? `${expiredDays} days` : "Never"}`,
        footer: global.footer,
        quoted: m,
      });
    }

    return sendIA(sock, m.from, [
      quickReply("📋 Menu", ".menu"),
      quickReply("👤 Owner", ".owner"),
    ], {
      text: `Unknown action: ${action}`,
      footer: global.footer,
      quoted: m,
    });
  },
};
