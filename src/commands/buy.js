/**
 * @file src/commands/buy.js
 * @command buy
 * @category PPOB
 * @description Buy a product
 * @aliases beli, order
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, fmtRp, example, jsonFormat, normalizeDestination } = require("../lib/helper");
const { ensureUser } = require("../lib/schema");
const { sendIA, quickReply } = require("../lib/ia");
const OrderkuotaPPOB = require("../lib/orderkuota/orderkuota-ppob");
const { generateSuccessImage } = require("../lib/canvas");
const lock = require("../lib/lock");

module.exports = {
  name: "buy",
  aliases: ["beli", "order"],
  category: "PPOB",
  description: "Buy a product",

  async execute({ sock, m, args }) {
    try {
      const users = ensureUser(m);
      const text = args.join(" ");

      if (users.ppob_session) {
        return sock.sendMessage(m.from, { text: texted("bold", "Anda masih memiliki transaksi yang belum dilanjutkan, ketik batal atau lanjutkan transaksi.") }, { quoted: m });
      }

      const orderCooldown = 30000;
      if (users.last_order && Date.now() - users.last_order < orderCooldown) {
        const remaining = Math.ceil((orderCooldown - (Date.now() - users.last_order)) / 1000);
        return sock.sendMessage(m.from, { text: texted("bold", `Mohon tunggu ${remaining} detik lagi sebelum melakukan transaksi berikutnya.`) }, { quoted: m });
      }

      if (!text) {
        return sock.sendMessage(m.from, { text: example(global.prefix, "buy", "CODE") }, { quoted: m });
      }

      const p = global.db.setting.product;
      if (!p || p.length === 0) {
        return sock.sendMessage(m.from, { text: texted("bold", "Produk tidak tersedia.") }, { quoted: m });
      }

      const data = p.find((item) => item.kode === text.toUpperCase());
      if (!data || data.status !== "1") {
        return sock.sendMessage(m.from, { text: texted("bold", "Produk tidak ditemukan atau sedang gangguan.") }, { quoted: m });
      }

      const isBBS = data.kode.startsWith("BBS");

      users.ppob_session = {
        item: data,
        step: isBBS ? "nominal" : "target",
        nominal: 0,
        coupon: null,
      };

      const hargaTotal = global.calculateAdditional(data.harga_jual, global.getPajakConfig(users, data)).total;
      const txt = isBBS
        ? `乂  *N O M I N A L*\n\n◦ *Produk* : ${data.keterangan}\n◦ *Biaya Admin* : Rp${hargaTotal.toLocaleString("id-ID")}\n\nKirim nominal yang diinginkan. Ketik *batal* untuk membatalkan.`
        : `乂  *T A R G E T*\n\n◦ *Produk* : ${data.keterangan}\n◦ *Harga* : Rp${hargaTotal.toLocaleString("id-ID")}\n\nKirim nomor/ID tujuan. Ketik *batal* untuk membatalkan.`;

      return sock.sendMessage(m.from, { text: txt }, { quoted: m });
    } catch (error) {
      sock.sendMessage(m.from, { text: jsonFormat(error) }, { quoted: m });
    }
  },
};

/**
 * Step handler for non-command message processing.
 * 
 * NOTE: This handler is for processing multi-step PPOB sessions where users
 * send plain messages (like "50000", "batal", "ya") without command prefixes.
 * 
 * To use this, you need a non-command message handler in your message
 * processing pipeline that calls this function when a user has an active
 * ppob_session. Example middleware:
 * 
 *   const { handleStep } = require("./commands/buy");
 *   if (users.ppob_session) {
 *     await handleStep({ sock, m, users });
 *     return;
 *   }
 */
async function handleStep({ sock, m, users }) {
  try {
    const body = m.text || "";
    const text = body.trim();
    if (!text) return;

    if (text.toLowerCase() === "batal") {
      users.ppob_session = null;
      return sock.sendMessage(m.from, { text: texted("bold", "Transaksi pembelian telah dibatalkan.") }, { quoted: m });
    }

    const sess = users.ppob_session;
    if (!sess) return;

    // Step 1: Input Nominal (Khusus produk BBS)
    if (sess.step === "nominal") {
      const nom = parseInt(text.replace(/[^0-9]/g, ""), 10);
      if (!nom || nom < 10000) {
        return sock.sendMessage(m.from, { text: "Nominal tidak valid. Masukkan angka minimal 10000 (tanpa titik/koma).\n\nAtau ketik *Batal* untuk membatalkan." }, { quoted: m });
      }

      sess.nominal = nom;
      sess.step = "target";

      const baseHarga = nom + sess.item.harga_jual;
      const pajak = global.calculateAdditional(baseHarga, global.getPajakConfig(users, sess.item));
      const totalHarga = pajak.total;
      return sock.sendMessage(m.from, { text: `乂  *K O N F I R M A S I*\n\n◦ *Nominal* : Rp${nom.toLocaleString("id-ID")}\n◦ *Admin* : Rp${sess.item.harga_jual.toLocaleString("id-ID")}\n◦ *Total* : Rp${totalHarga.toLocaleString("id-ID")}\n\nKirim nomor/ID tujuan. Ketik *batal* untuk membatalkan.` }, { quoted: m });
    }

    // Step 2: Input Target
    if (sess.step === "target") {
      if (text.length < 3) {
        return sock.sendMessage(m.from, { text: "Nomor tujuan terlalu pendek. Coba lagi atau ketik *Batal*." }, { quoted: m });
      }

      sess.target = normalizeDestination(text);

      const coupons = global.db?.setting?.coupons || [];
      const activeCoupons = coupons.filter(
        (c) => c.used < c.max_use && (!c.expired || Date.now() < c.expired),
      );

      if (activeCoupons.length > 0) {
        sess.step = "coupon";
        return sock.sendMessage(m.from, { text: `乂  *K U P O N*\n\nPunya kode kupon? Kirim kode kupon atau ketik *skip* untuk lanjut tanpa diskon.\n\nKupon tersedia: ${activeCoupons.length} aktif` }, { quoted: m });
      }

      sess.step = "confirm";
      return _showConfirmation(sock, m, sess, users);
    }

    // Step 3: Input Kupon (opsional)
    if (sess.step === "coupon") {
      if (text.toLowerCase() === "skip") {
        sess.coupon = null;
        sess.step = "confirm";
        return _showConfirmation(sock, m, sess, users);
      }

      const code = text.toUpperCase();
      const coupons = global.db?.setting?.coupons || [];
      const coupon = coupons.find((c) => c.code === code);

      if (!coupon) {
        return sock.sendMessage(m.from, { text: "Kupon tidak ditemukan. Coba lagi atau ketik *skip*." }, { quoted: m });
      }

      if (coupon.used >= coupon.max_use) {
        return sock.sendMessage(m.from, { text: "Kupon sudah habis masa pemakaian. Ketik *skip* untuk lanjut." }, { quoted: m });
      }

      if (coupon.expired && Date.now() >= coupon.expired) {
        return sock.sendMessage(m.from, { text: "Kupon sudah expired. Ketik *skip* untuk lanjut." }, { quoted: m });
      }

      const isBBS = sess.item.kode.startsWith("BBS");
      const baseHarga = isBBS ? sess.nominal + sess.item.harga_jual : sess.item.harga_jual;
      const hargaDgnPajak = global.calculateAdditional(baseHarga, global.getPajakConfig(users, sess.item)).total;

      if (coupon.min_purchase && hargaDgnPajak < coupon.min_purchase) {
        return sock.sendMessage(m.from, { text: `Minimal pembelian untuk kupon ini: ${fmtRp(coupon.min_purchase)}. Ketik *skip* untuk lanjut.` }, { quoted: m });
      }

      sess.coupon = coupon;
      sess.step = "confirm";
      return _showConfirmation(sock, m, sess, users);
    }

    // Step 4: Konfirmasi
    if (sess.step === "confirm") {
      if (text.toLowerCase() !== "ya" && text.toLowerCase() !== "y") {
        return sock.sendMessage(m.from, { text: "Ketik *ya* untuk konfirmasi atau *batal* untuk membatalkan." }, { quoted: m });
      }

      const isBBS = sess.item.kode.startsWith("BBS");
      const baseHarga = isBBS ? sess.nominal + sess.item.harga_jual : sess.item.harga_jual;
      const pajak = global.calculateAdditional(baseHarga, global.getPajakConfig(users, sess.item));
      const hargaDgnPajak = pajak.total;
      let discount = 0;

      if (sess.coupon) {
        if (sess.coupon.type === "percent") {
          discount = Math.floor((hargaDgnPajak * sess.coupon.value) / 100);
        } else {
          discount = sess.coupon.value;
        }
        discount = Math.min(discount, hargaDgnPajak);
      }

      const totalHarga = hargaDgnPajak - discount;

      if (!lock.acquire(m.sender)) {
        users.ppob_session = null;
        return sock.sendMessage(m.from, { text: texted("bold", "Ada transaksi lain yang sedang diproses. Silakan tunggu beberapa saat.") }, { quoted: m });
      }

      try {
        if (users.balance < totalHarga) {
          users.ppob_session = null;
          return sock.sendMessage(m.from, { text: `Saldo tidak cukup!\n\nTotal Tagihan: ${fmtRp(totalHarga)}\nSaldo Anda: ${fmtRp(users.balance)}` }, { quoted: m });
        }

        users.balance -= totalHarga;
        users.last_order = Date.now();
        users.ppob_session = null;
      } finally {
        lock.release(m.sender);
      }
      sock.sendMessage(m.from, { text: `⏳ Memproses pembelian...` }, { quoted: m });

      let data, refId;

      if (sess.item.custom) {
        refId = "CST" + Date.now();
        data = { success: true, trxId: refId, refId };
      } else {
        refId = "ORD" + Date.now();
        const ppob = new OrderkuotaPPOB();
        const trx = await ppob.Transaksi({
          code: sess.item.kode,
          dest: sess.target,
          refid: refId,
          qty: isBBS ? sess.nominal : null,
        });
        if (!trx) {
          users.balance += totalHarga;
          return sock.sendMessage(m.from, { text: `❌ Transaksi gagal dikirim ke pusat. Produk mungkin sedang gangguan.\n\n*Saldo ${fmtRp(totalHarga)} telah dikembalikan secara otomatis.*` }, { quoted: m });
        }
        data = await ppob.ParseMessage(trx);
        if (!data.success) {
          users.balance += totalHarga;
          return sock.sendMessage(m.from, { text: texted("bold", `Gagal memproses transaksi. Saldo telah dikembalikan.`) }, { quoted: m });
        }
      }

      // Increment coupon only after successful transaction
      if (sess.coupon) {
        const idx = (global.db?.setting?.coupons || []).findIndex((c) => c.code === sess.coupon.code);
        if (idx !== -1) global.db.setting.coupons[idx].used += 1;
      }

      global.db.transaction.push({
        ref_id: refId,
        jid: m.sender,
        kode_produk: sess.item.kode,
        nama_produk: sess.item.keterangan,
        tujuan: sess.target,
        harga_jual: totalHarga,
        harga_modal: isBBS
          ? sess.nominal + Number(sess.item.harga)
          : Number(sess.item.harga),
        type: isBBS ? "BBS" : "REG",
        nominal_requested: isBBS ? sess.nominal : null,
        status: sess.item.custom ? "success" : "pending",
        sn: "",
        created_at: Date.now(),
        updated_at: 0,
      });

      const profitOwner = _getProfitOwner(sock, users);
      if (profitOwner.reseller && profitOwner.profit) {
        let profitCfg = null;
        const produk = sess.item.kode || "";
        if (profitOwner.profit.products && profitOwner.profit.products[produk]) {
          profitCfg = profitOwner.profit.products[produk];
        } else if (profitOwner.profit.all) {
          profitCfg = profitOwner.profit.all;
        }
        if (profitCfg) {
          let profitAmount = 0;
          if (profitCfg.type === "percent") {
            profitAmount = Math.floor((totalHarga * profitCfg.value) / 100);
          } else {
            profitAmount = Number(profitCfg.value);
          }
          if (profitAmount > 0) {
            profitOwner.profit_balance = (profitOwner.profit_balance || 0) + profitAmount;
          }
        }
      }

      let rMsg =
        `✅ *P E S A N A N   D I P R O S E S*\n\n` +
        `◦ *Produk*  : ${sess.item.keterangan}\n` +
        `◦ *Target*  : ${sess.target}\n` +
        `◦ *Tagihan* : ${fmtRp(totalHarga)}\n`;

      if (discount > 0) {
        rMsg += `◦ *Diskon*  : -${fmtRp(discount)} (${sess.coupon.code})\n`;
      }

      const isCustom = sess.item.custom;
      rMsg +=
        `◦ *Status*  : ${isCustom ? "✅ SUCCESS" : "DIPROSES"}\n` +
        `◦ *Trx ID*  : ${data.trxId}\n` +
        `◦ *Ref ID*  : ${data.refId}\n` +
        `◦ *Saldo*   : ${fmtRp(users.balance)}\n\n` +
        (isCustom ? "_Pembelian langsung sukses._" : "_Kami akan mengirimkan notifikasi SN jika pesanan telah berhasil diproses._") + `\n\n> ${global.footer || ""}`;

      sock.sendMessage(m.from, { text: rMsg }, { quoted: m });

      if (sess.item.custom) {
        try {
          const imgBuf = await generateSuccessImage({
            name: m.pushName || m.sender.replace(/@.+/, ""),
            product: sess.item.keterangan,
            refId: data.refId,
          });
          await sock.sendMessage(m.from, {
            image: imgBuf,
            caption: `✅ Pembelian *${sess.item.keterangan}* berhasil!\n\nRef: ${data.refId}\n\n> ${global.footer || ""}`,
          });
        } catch (e) {
          console.log("Gagal kirim gambar sukses:", e.message);
        }
      }

      if (global.log_group) {
        const logMsg =
          `乂  *L O G   P E M B E L I A N*\n\n` +
          `◦ *Pembeli*  : ${m.pushName || m.sender.replace(/@.+/, "")}\n` +
          `◦ *Produk*   : ${sess.item.keterangan}\n` +
          `◦ *Target*   : ${sess.target}\n` +
          `◦ *Tagihan*  : ${fmtRp(totalHarga)}\n` +
          `◦ *Status*   : ${sess.item.custom ? "✅ SUCCESS" : "DIPROSES"}\n` +
          `◦ *Waktu*    : ${new Date().toLocaleString("id-ID")} WIB\n\n` +
          `> ${global.footer || ""}`;
        sock.sendMessage(global.log_group, { text: logMsg }).catch(() => {});
      }
    }
  } catch (e) {
    sock.sendMessage(m.from, { text: jsonFormat(e) }, { quoted: m });
  }
}

function _showConfirmation(sock, m, sess, users) {
  const isBBS = sess.item.kode.startsWith("BBS");
  const baseHarga = isBBS ? sess.nominal + sess.item.harga_jual : sess.item.harga_jual;
  const pajak = global.calculateAdditional(baseHarga, global.getPajakConfig(users, sess.item));
  const hargaDgnPajak = pajak.total;
  let discount = 0;
  let discountInfo = "";

  if (sess.coupon) {
    if (sess.coupon.type === "percent") {
      discount = Math.floor((hargaDgnPajak * sess.coupon.value) / 100);
      discountInfo = `◦ *Kupon*    : ${sess.coupon.code} (-${sess.coupon.value}%)\n`;
    } else {
      discount = sess.coupon.value;
      discountInfo = `◦ *Kupon*    : ${sess.coupon.code} (-${fmtRp(discount)})\n`;
    }
    discount = Math.min(discount, hargaDgnPajak);
  }

  const totalHarga = hargaDgnPajak - discount;

  let msg =
    `乂  *K O N F I R M A S I*\n\n` +
    `◦ *Produk*   : ${sess.item.keterangan}\n` +
    `◦ *Target*   : ${sess.target}\n` +
    `◦ *Harga*    : ${fmtRp(hargaDgnPajak)}\n`;

  if (discountInfo) {
    msg += discountInfo;
    msg += `◦ *Diskon*   : -${fmtRp(discount)}\n`;
  }

  msg += `◦ *Total*    : *${fmtRp(totalHarga)}*\n`;
  msg += `◦ *Saldo*    : ${fmtRp(users.balance)}\n`;

  const buttons = [
    quickReply("✅ Ya, Bayar", "ya"),
    quickReply("❌ Batal", "batal"),
  ];

  return sendIA(sock, m.from, buttons, {
    text: msg,
    footer: global.footer || "",
    quoted: m,
  });
}

/**
 * Determine who should receive profit for this transaction.
 * - If the socket belongs to a jadibot, profit goes to the bot owner.
 * - Otherwise, profit goes to the buyer (if they are a reseller).
 */
function _getProfitOwner(sock, buyer) {
  try {
    if (global.jadibotManager) {
      const bot = global.jadibotManager.findBySock(sock);
      if (bot && bot.ownerJid) {
        const owner = global.db.users.find(v => v.jid === bot.ownerJid);
        if (owner) return owner;
      }
    }
  } catch (_) {}
  return buyer;
}

module.exports.handleStep = handleStep;
