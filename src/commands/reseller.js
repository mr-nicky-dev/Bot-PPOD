/**
 * @file src/commands/reseller.js
 * @command reseller
 * @category Reseller
 * @description Show reseller status and packages
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, jsonFormat } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");

module.exports = {
  name: "reseller",
  category: "Reseller",
  description: "Show reseller status and packages",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);

    if (users.reseller && users.reseller_expires_at > 0 && Date.now() >= users.reseller_expires_at) {
      users.reseller = false;
      users.reseller_activated_at = 0;
      users.reseller_expires_at = 0;
    }
    const active = users.reseller;

    if (active) {
      const expiryInfo = users.reseller_expires_at > 0
        ? `\nBerlaku sampai: ${new Date(users.reseller_expires_at).toLocaleString("id-ID")}`
        : "\nBerlaku: Permanen";

      let txt = `乂  *R E S E L L E R*\n\n`;
      txt += `*Role* : Reseller${expiryInfo}\n\n`;
      txt += `⭐ *Keuntungan Reseller*\n`;
      const benefits = global.reseller_config?.benefits || [];
      benefits.forEach((b) => { txt += `• ${b}\n`; });

      const allProfit = users.profit?.all;
      const prodCount = Object.keys(users.profit?.products || {}).length;
      if (allProfit || prodCount > 0) {
        txt += `\n📊 *Profit Settings*\n`;
        if (allProfit) txt += `• Semua produk: ${allProfit.type === "percent" ? allProfit.value + "%" : "Rp" + Number(allProfit.value).toLocaleString("id-ID")}\n`;
        if (prodCount > 0) txt += `• ${prodCount} produk dengan profit khusus\n`;
        txt += `• Profit balance: Rp${(users.profit_balance || 0).toLocaleString("id-ID")}\n`;
      }

      const activeBots = users.jadibot_bots?.length || 0;
      const botLimit = users.jadibot_limit || 1;
      txt += `\n🤖 *Jadibot*\n• Slot: ${activeBots}/${botLimit}\n`;

      txt += `\n> ${global.footer || ""}`;

      const buttons = [{
        name: "single_select",
        buttonParamsJson: JSON.stringify({
          title: "Menu Reseller",
          sections: [
            {
              title: "Transaksi",
              rows: [
                { title: "Mulai Topup", description: "Beli produk", id: `${global.prefix}product` },
                { title: "Cek Harga", description: "Cek harga produk", id: `${global.prefix}harga` },
              ],
            },
            {
              title: "Profit",
              rows: [
                { title: "Setprofit", description: "Atur profit per produk", id: `${global.prefix}setprofit` },
                { title: "Setprofitall", description: "Atur profit semua produk", id: `${global.prefix}setprofitall` },
              ],
            },
            {
              title: "Jadibot",
              rows: [
                { title: "Buat Jadibot", description: "Buat bot turunan", id: `${global.prefix}jadibot` },
                { title: "Stop Jadibot", description: "Hentikan bot turunan", id: `${global.prefix}stopjadibot` },
                { title: "List Jadibot", description: "Cek status bot turunan", id: `${global.prefix}listjadibot` },
                { title: "Shop Jadibot", description: "Beli slot tambahan", id: `${global.prefix}shopjb` },
              ],
            },
            {
              title: "Lainnya",
              rows: [
                { title: "Kembali", description: "Ke menu utama", id: `${global.prefix}menu` },
              ],
            },
          ],
        }),
      }];

      return await sock.sendMessage(m.from, {
        interactiveMessage: {
          title: txt,
          footer: global.footer || "",
          buttons,
        },
      }, { quoted: m });
    }

    const pkgs = global.reseller_config?.packages || [];
    let txt = `乂  *R E S E L L E R*\n\n`;
    txt += `*Role* : Regular\n\n`;
    txt += `⭐ *Keuntungan Reseller*\n`;
    (global.reseller_config?.benefits || []).forEach((b) => { txt += `• ${b}\n`; });
    txt += `\n📦 *Paket Tersedia:*\n`;
    if (pkgs.length === 0) {
      txt += `  (belum ada paket, hubungi owner)\n`;
    } else {
      pkgs.forEach((p, i) => {
        txt += `${i + 1}. *${p.name}* — Rp${Number(p.price).toLocaleString("id-ID")} (${p.duration > 0 ? p.duration + " Hari" : "Permanen"})\n`;
      });
    }
    txt += `\n> ${global.footer || ""}`;

    const rows = pkgs.map((p, i) => ({
      title: `${p.name} — Rp${Number(p.price).toLocaleString("id-ID")}`,
      description: `${p.duration > 0 ? p.duration + " Hari" : "Permanen"}`,
      id: `${global.prefix}buyreseller ${i}`,
    }));
    rows.push({
      title: "Kembali",
      description: "Ke menu utama",
      id: `${global.prefix}menu`,
    });

    const buttons = [{
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "Pilih Paket",
        sections: [{ title: "Paket Reseller", rows }],
      }),
    }];

    return await sock.sendMessage(m.from, {
      interactiveMessage: {
        title: txt,
        footer: global.footer || "",
        buttons,
      },
    }, { quoted: m });
  },
};
