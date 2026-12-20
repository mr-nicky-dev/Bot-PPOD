/**
 * @file src/commands/buyreseller.js
 * @command buyreseller
 * @category Reseller
 * @description Buy a reseller package
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, jsonFormat } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");
const { generateCustomQris } = require("../lib/canvas");

module.exports = {
  name: "buyreseller",
  category: "Reseller",
  description: "Buy a reseller package",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);

    if (users.reseller) {
      if (!(users.reseller_expires_at > 0 && Date.now() >= users.reseller_expires_at)) {
        return sock.sendMessage(m.from, { text: texted("bold", "Kamu sudah menjadi reseller.") }, { quoted: m });
      }
      users.reseller = false;
      users.reseller_activated_at = 0;
      users.reseller_expires_at = 0;
    }

    const pkgs = global.reseller_config?.packages || [];
    const pkgIdx = parseInt(args[0]);
    if (isNaN(pkgIdx) || !pkgs[pkgIdx]) {
      return sock.sendMessage(m.from, { text: texted("bold", "Paket tidak valid. Ketik .reseller untuk melihat paket.") }, { quoted: m });
    }

    const pkg = pkgs[pkgIdx];

    if (!global?.paymentApi?.apiKey) {
      return sock.sendMessage(m.from, { text: texted("bold", "Sistem pembayaran belum siap.") }, { quoted: m });
    }

    if (users.deposit !== null) {
      return sock.sendMessage(m.from, { text: texted("bold", "Kamu masih memiliki tagihan yang belum dibayar.") }, { quoted: m });
    }

    const okc = new OrderkuotaClient();
    await sock.sendMessage(m.from, { react: { text: "🕒", key: m.key } });

    try {
      const dTime = new Date();
      const kodeUnik = global.calculateAdditional(pkg.price, global.kode_unik);
      const totalBayar = kodeUnik.total;

      const result = await okc.createPayment(totalBayar);
      if (!result.success || !result.payment?.qr_image_url) {
        return sock.sendMessage(m.from, { text: texted("bold", "Gagal membuat pembayaran.") }, { quoted: m });
      }

      const finalImageBuffer = await generateCustomQris(result.payment.qr_image_url, m.pushName || 'Tamu', totalBayar);

      users.deposit = {
        id: result.payment.id,
        payment_id: result.payment.id,
        chat: m.from,
        nominal: pkg.price,
        kode_unik: kodeUnik.additional,
        total: totalBayar,
        status: "pending",
        timestamp: dTime.getTime(),
        expired_at: dTime.getTime() + 15 * 60 * 1000,
        is_reseller: true,
        reseller_pkg: pkg,
      };

      let txt = `乂  *B E L I   R E S E L L E R*\n\n`;
      txt += `• *Paket* : ${pkg.name}\n`;
      txt += `• *Harga* : Rp${Number(pkg.price).toLocaleString("id-ID")}\n`;
      txt += `• *Durasi* : ${pkg.duration > 0 ? pkg.duration + " Hari" : "Permanen"}\n`;
      txt += `• *Kode Unik* : ${kodeUnik.additional > 0 ? `Rp${kodeUnik.additional.toLocaleString("id-ID")}` : "-"}\n`;
      txt += `• *Total Bayar* : Rp${totalBayar.toLocaleString("id-ID")}\n`;
      txt += `• *ID Bayar* : ${result.payment.id}\n\n`;
      txt += `Scan QRIS di atas untuk membayar.\n\n`;
      txt += `Setelah bayar, status reseller aktif otomatis.\nWaktu pembayaran 15 menit.`;

      const buttons = [{
        name: "single_select",
        buttonParamsJson: JSON.stringify({
          title: "Pilihan",
          sections: [{
            title: "Aksi",
            rows: [
              { title: "Cek Status", description: "Cek status pembayaran", id: ".cekdepo" },
              { title: "Batal", description: "Batalkan pembayaran", id: ".bataldepo" },
            ],
          }],
        }),
      }];

      const msg = await sock.sendMessage(m.from, {
        image: finalImageBuffer,
        caption: txt,
      });

      if (msg) {
        users.deposit.msg = msg;
      }

      if (global.log_group) {
        sock.sendMessage(global.log_group, {
          text: `乂  *L O G   P E M B E L I A N   R E S E L L E R*\n\n◦ *User* : ${m.pushName || m.sender.replace(/@.+/, "")}\n◦ *Paket* : ${pkg.name}\n◦ *Total* : Rp${totalBayar.toLocaleString("id-ID")}\n◦ *Status* : ⏳ PENDING\n◦ *Waktu* : ${new Date().toLocaleString("id-ID")} WIB\n\n> ${global.footer || ""}`,
        }).catch(() => {});
      }
    } catch (e) {
      sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }
  },
};
