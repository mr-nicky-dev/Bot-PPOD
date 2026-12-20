/**
 * @file src/commands/deposit.js
 * @command deposit
 * @category PPOB
 * @description Deposit balance via QRIS
 * @aliases depo
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, jsonFormat, fmtRp } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const OrderkuotaClient = require("../lib/orderkuota/orderkuota");
const { generateCustomQris } = require("../lib/canvas");

module.exports = {
  name: "deposit",
  aliases: ["depo"],
  category: "PPOB",
  description: "Deposit balance via QRIS",

  async execute({ sock, m, args }) {
    const users = ensureUser(m);

    if (!global?.paymentApi?.apiKey) {
      return sock.sendMessage(m.from, { text: texted("bold", "API Key payment belum diatur di config.json") }, { quoted: m });
    }

    const okc = new OrderkuotaClient();

    const depoCooldown = 5 * 60 * 1000;
    if (users.last_deposit && Date.now() - users.last_deposit < depoCooldown) {
      const remaining = Math.ceil((depoCooldown - (Date.now() - users.last_deposit)) / 60000);
      return sock.sendMessage(m.from, { text: texted("bold", `Mohon tunggu ${remaining} menit lagi sebelum melakukan deposit berikutnya.`) }, { quoted: m });
    }

    if (users.deposit !== null) {
      return sock.sendMessage(m.from, {
        text: texted("bold", `Anda masih memiliki tagihan deposit senilai Rp${Number(users.deposit.total).toLocaleString("id-ID")} yang belum terbayar.`) +
          "\n\n" +
          texted("bold", `Silakan selesaikan pembayaran, atau gunakan perintah ${global.prefix}bataldepo untuk membatalkan tagihan tersebut.`),
      }, { quoted: m });
    }

    if (!args[0]) {
      const quickNominal = [10000, 25000, 50000, 100000, 200000, 500000];
      const rows = quickNominal.map(n => ({
        title: `Rp${n.toLocaleString("id-ID")}`,
        description: `Deposit ${fmtRp(n)}`,
        id: `${global.prefix}deposit ${n}`,
      }));
      rows.push({
        title: "✏️ Lainnya",
        description: "Ketik manual: .deposit 50000",
        id: `${global.prefix}deposit 50000`,
      });
      const buttons = [{
        name: "single_select",
        buttonParamsJson: JSON.stringify({
          title: "Pilih Nominal",
          sections: [{ title: "Nominal Deposit", rows }],
        }),
      }];
      return await sock.sendMessage(m.from, {
        interactiveMessage: {
          title: texted("bold", "Pilih nominal deposit:"),
          footer: global.footer,
          buttons,
        },
      }, { quoted: m });
    }

    const nominal = parseInt(args[0]);
    const min = global.deposit?.minNominal ?? 5000;
    const max = global.deposit?.maxNominal ?? 1000000;
    if (isNaN(nominal) || nominal < min || nominal > max) {
      return sock.sendMessage(m.from, { text: texted("bold", `Nominal deposit minimal Rp${Number(min).toLocaleString("id-ID")} dan maksimal Rp${Number(max).toLocaleString("id-ID")}`) }, { quoted: m });
    }

    await sock.sendMessage(m.from, { react: { text: "🕒", key: m.key } });

    try {
      const dTime = new Date();
      const kodeUnik = global.calculateAdditional(nominal, global.kode_unik);
      const totalBayar = kodeUnik.total;

      const result = await okc.createPayment(totalBayar);
      if (!result.success) {
        return sock.sendMessage(m.from, { text: texted("bold", `Gagal membuat pembayaran: ${result.message}`) }, { quoted: m });
      }

      const pay = result.payment;
      const qrImageUrl = pay?.qr_image_url;
      if (!qrImageUrl) {
        return sock.sendMessage(m.from, { text: texted("bold", "Gagal mendapatkan QR image dari server.") }, { quoted: m });
      }

      const finalImageBuffer = await generateCustomQris(qrImageUrl, m.pushName || 'Tamu', totalBayar);

      users.deposit = {
        id: pay.id,
        payment_id: pay.id,
        chat: m.from,
        nominal: nominal,
        kode_unik: kodeUnik.additional,
        total: totalBayar,
        status: "pending",
        timestamp: dTime.getTime(),
        expired_at: dTime.getTime() + 15 * 60 * 1000,
      };
      users.last_deposit = Date.now();

      let txt = `乂  *D E P O S I T   Q R I S*\n\n`;
      txt += `◦ *Nominal* : Rp${Number(nominal).toLocaleString("id-ID")}\n`;
      txt += `◦ *Kode Unik* : ${kodeUnik.additional > 0 ? `Rp${kodeUnik.additional.toLocaleString("id-ID")}` : "-"}\n`;
      txt += `◦ *Total Bayar* : Rp${totalBayar.toLocaleString("id-ID")}\n`;
      txt += `◦ *ID Bayar* : ${pay.id}\n\n`;
      txt += `Scan QRIS di atas untuk melakukan pembayaran.\n\n`;
      txt += `Waktu pembayaran 15 menit.`;

      const buttons = [
        {
          name: "quick_reply",
          buttonParamsJson: JSON.stringify({ display_text: "Cek Status", id: ".cekdepo" }),
        },
        {
          name: "quick_reply",
          buttonParamsJson: JSON.stringify({ display_text: "Batal", id: ".bataldepo" }),
        },
      ];

      const sentMsg = await sock.sendMessage(m.from, {
        image: finalImageBuffer,
        caption: txt,
      });
      users.deposit.msg = sentMsg;

      if (global.log_group) {
        const logMsg =
          `乂  *L O G   D E P O S I T*\n\n` +
          `◦ *Pengirim*  : ${m.pushName || m.sender.replace(/@.+/, "")}\n` +
          `◦ *Nominal*   : Rp${Number(nominal).toLocaleString("id-ID")}\n` +
          `◦ *Kode Unik* : ${kodeUnik.additional > 0 ? `Rp${kodeUnik.additional.toLocaleString("id-ID")}` : "-"}\n` +
          `◦ *Total*     : Rp${totalBayar.toLocaleString("id-ID")}\n` +
          `◦ *Status*    : ⏳ PENDING\n` +
          `◦ *Waktu*     : ${new Date().toLocaleString("id-ID")} WIB\n\n` +
          `> ${global.footer || ""}`;
        sock.sendMessage(global.log_group, { text: logMsg }).catch(() => {});
      }
    } catch (e) {
      await sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
    }
  },
};
