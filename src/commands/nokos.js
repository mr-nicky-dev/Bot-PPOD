/**
 * @file src/commands/nokos.js
 * @command nokos
 * @category PPOB
 * @description ${c.name}
 * @usage .nokos
 * @aliases otp, sms
 * @owner true
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { sendIA, singleSelect, quickReply, ctaCopy } = require("../lib/ia");
const { ensureUser } = require("../lib/schema");
const nokos = require("../lib/nokos");

const SESS = "nokos_session";

function rp(n) {
  return "Rp" + Number(n || 0).toLocaleString("id-ID");
}

function getSess(user) {
  return user && user[SESS] && typeof user[SESS] === "object" ? user[SESS] : null;
}
function setSess(user, data) {
  user[SESS] = { ...(data || {}), updatedAt: Date.now() };
}
function clearSess(user) {
  delete user[SESS];
}

async function showCountries(sock, m, user, page = 1) {
  const raw = await nokos.listCountries();
  const all = (raw || []).map((c) => ({
    id: c.id,
    name: c.name || c.country_name || `Negara ${c.id}`,
    emoji: c.emoji || "",
  }));
  // Indonesia dulu, lalu urut nama
  all.sort((a,b)=> (String(a.id)==='7'? -1 : String(b.id)==='7'? 1 : a.name.localeCompare(b.name)));
  const perPage = 15;
  const totalPages = Math.max(1, Math.ceil(all.length / perPage));
  const p = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const list = all.slice((p-1)*perPage, (p-1)*perPage + perPage);
  const rows = list.map((c) => ({
    title: `${c.emoji ? c.emoji + " " : ""}${c.name}`.slice(0, 24),
    description: `${c.name}`.slice(0, 72),
    id: `${global.prefix}nokos country ${c.id}`,
  }));
  if (!rows.length) return sock.sendMessage(m.from, { text: "Daftar negara nokos kosong." }, { quoted: m });
  setSess(user, { step: "country", countries: all, countryPage: p });
  const buttons = [singleSelect("🌍 Pilih Negara", [{ title: `Negara (${p}/${totalPages})`, rows }])];
  if (p > 1) buttons.push(quickReply("⬅️ Prev", `${global.prefix}nokos countries ${p-1}`));
  if (p < totalPages) buttons.push(quickReply("➡️ Next", `${global.prefix}nokos countries ${p+1}`));
  const preview = list.slice(0, 8).map((c) => `• ${c.emoji ? c.emoji + " " : ""}${c.name}`).join("\n");
  return sendIA(sock, m.from, buttons, {
    text: `*NOKOS / OTP* (uji coba owner)\n\nPilih negara untuk nomor OTP.\nHalaman: ${p}/${totalPages}\n\n${preview}`,
    footer: global.namaBot,
    quoted: m,
  });
}

async function showServices(sock, m, user, countryId, page = 1) {
  const sess0 = getSess(user) || {};
  let services = sess0.servicesAll && String(sess0.countryId) === String(countryId) ? sess0.servicesAll : null;
  if (!services) {
    const raw = await nokos.listServices(countryId);
    services = (raw || []).map((s) => ({ id: s.id, name: s.name || s.service_name || `Service ${s.id}` }));
    services.sort((a, b) => {
      const aw = /whatsapp/i.test(a.name) ? 0 : 1;
      const bw = /whatsapp/i.test(b.name) ? 0 : 1;
      if (aw !== bw) return aw - bw;
      return a.name.localeCompare(b.name);
    });
  }
  const perPage = 15;
  const totalPages = Math.max(1, Math.ceil(services.length / perPage));
  const p = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (p - 1) * perPage;
  const list = services.slice(start, start + perPage);
  const rows = list.map((s) => ({
    title: s.name.slice(0, 24),
    description: `ID: ${s.id}`,
    id: `${global.prefix}nokos service ${s.id}`,
  }));
  if (!rows.length) return sock.sendMessage(m.from, { text: "Layanan untuk negara ini tidak tersedia." }, { quoted: m });
  const sess = getSess(user) || {};
  setSess(user, { ...sess, step: "service", countryId, servicesAll: services, servicePage: p });
  const countryName = (sess.countries || []).find((c) => String(c.id) === String(countryId))?.name || countryId;
  const buttons = [singleSelect("📱 Pilih Aplikasi/OTP", [{ title: `Layanan (${p}/${totalPages})`, rows }])];
  if (p > 1) buttons.push(quickReply("⬅️ Prev", `${global.prefix}nokos country ${countryId} ${p - 1}`));
  if (p < totalPages) buttons.push(quickReply("➡️ Next", `${global.prefix}nokos country ${countryId} ${p + 1}`));
  return sendIA(sock, m.from, buttons, {
    text: `*NOKOS / OTP*\n\nNegara: *${countryName}*\nPilih aplikasi/layanan OTP.\nHalaman: ${p}/${totalPages} (total ${services.length} layanan)`,
    footer: global.namaBot,
    quoted: m,
  });
}

async function showProducts(sock, m, user, serviceId) {
  const sess = getSess(user) || {};
  const countryId = sess.countryId;
  if (!countryId) return sock.sendMessage(m.from, { text: "Sesi nokos tidak lengkap. Ketik .nokos untuk mulai ulang." }, { quoted: m });
  const products = await nokos.listProducts({ country_id: countryId, platform_id: serviceId, sort: "price_asc", limit: 20, page: 1 });
  const list = (products?.items || products?.data || products || []).slice(0, 20);
  const rows = list.map((p) => {
    const price = p.price ?? p.price_idr ?? p.canonical_amount ?? 0;
    const provider = p.provider_name || p.operator_name || p.provider || p.tier || "Slot";
    const avail = p.available ?? p.stock ?? "?";
    return {
      title: `${rp(price)}`.slice(0, 24),
      description: `${provider} • Stok: ${avail}`.slice(0, 72),
      id: `${global.prefix}nokos product ${p.id}`,
    };
  });
  if (!rows.length) return sock.sendMessage(m.from, { text: "Produk/operator untuk pilihan ini tidak tersedia." }, { quoted: m });
  setSess(user, { ...sess, step: "product", serviceId, products: list.map((p) => ({
    id: p.id,
    price: p.price ?? p.price_idr ?? p.canonical_amount ?? 0,
    provider: p.provider_name || p.operator_name || p.provider || p.tier || "Slot",
    available: p.available ?? p.stock ?? null,
    name: p.name || p.platform_name || "",
    catalogProductId: p.catalog_product_id || null,
  })) });
  const countryName = (sess.countries || []).find((c) => String(c.id) === String(countryId))?.name || countryId;
  const serviceName = (sess.servicesAll || sess.services || []).find((s) => String(s.id) === String(serviceId))?.name || serviceId;
  return sendIA(sock, m.from, [singleSelect("🏷️ Pilih Provider/Produk", [{ title: "Produk", rows }])], {
    text: `*NOKOS / OTP*\n\nNegara: *${countryName}*\nAplikasi: *${serviceName}*\n\nPilih provider/produk (harga termurah di atas).`,
    footer: global.namaBot,
    quoted: m,
  });
}

async function showConfirm(sock, m, user, productId) {
  const sess = getSess(user) || {};
  const product = (sess.products || []).find((p) => String(p.id) === String(productId));
  if (!product) return sock.sendMessage(m.from, { text: "Produk tidak ditemukan di sesi. Ketik .nokos untuk mulai ulang." }, { quoted: m });
  const countryName = (sess.countries || []).find((c) => String(c.id) === String(sess.countryId))?.name || sess.countryId;
  const serviceName = (sess.servicesAll || sess.services || []).find((s) => String(s.id) === String(sess.serviceId))?.name || sess.serviceId;
  const balance = Number(user.balance || 0);
  setSess(user, { ...sess, step: "confirm", productId, selectedProduct: product });
  return sendIA(sock, m.from, [
    quickReply("✅ Setuju Beli", `${global.prefix}nokos confirm`),
    quickReply("❌ Batal", `${global.prefix}nokos cancel`),
  ], {
    text: [
      "*KONFIRMASI BELI NOKOS*",
      "",
      `Negara   : ${countryName}`,
      `Aplikasi : ${serviceName}`,
      `Provider : ${product.provider}`,
      `Harga    : ${rp(product.price)}`,
      `Saldo kamu: ${rp(balance)}`,
      "",
      "Dengan lanjut, saldo kamu akan dipotong sesuai harga dan nomor OTP akan diproses.",
      "Ketik/klik *Setuju Beli* untuk lanjut.",
    ].join("\n"),
    footer: global.namaBot,
    quoted: m,
  });
}

async function createOrder(sock, m, user) {
  const sess = getSess(user) || {};
  const product = sess.selectedProduct;
  if (!sess.productId || !product) return sock.sendMessage(m.from, { text: "Tidak ada produk yang dipilih. Ketik .nokos untuk mulai ulang." }, { quoted: m });

  const price = Number(product.price || 0);
  const balance = Number(user.balance || 0);
  if (balance < price) {
    clearSess(user);
    return sock.sendMessage(m.from, { text: `Saldo kamu tidak cukup.\nHarga: ${rp(price)}\nSaldo: ${rp(balance)}\n\nSilakan deposit dulu.` }, { quoted: m });
  }

  const idem = ("nokos-" + m.sender + "-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8)).replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 128);
  let order = await nokos.createOrder({ product_id: Number(sess.productId), quantity: 1 }, idem);
  // Beberapa response create tidak membawa nomor; ambil detail order bila perlu.
  const orderId = order?.id || order?.order_id || order?.orderId;
  if (orderId && (!order?.phone_number && !order?.number)) {
    try { order = { ...order, ...(await nokos.getOrder(orderId)) }; } catch (_) {}
  }

  // Potong saldo user lokal setelah order provider berhasil dibuat.
  user.balance = balance - price;

  const orderData = {
    orderId: orderId,
    phone: order?.phone_number || order?.number || order?.phone || "-",
    price,
    status: order?.status || "ACTIVE",
    country: (sess.countries || []).find((c) => String(c.id) === String(sess.countryId))?.name || sess.countryId,
    service: (sess.servicesAll || sess.services || []).find((s) => String(s.id) === String(sess.serviceId))?.name || sess.serviceId,
    provider: product.provider,
    createdAt: Date.now(),
    chatJid: m.from,
    sender: m.sender,
  };
  setSess(user, { step: "waiting_otp", order: orderData });

  await sendIA(sock, m.from, [
    quickReply("🔄 Cek OTP", `${global.prefix}nokos cekotp`),
    quickReply("✅ Selesai", `${global.prefix}nokos finish`),
    quickReply("❌ Batal", `${global.prefix}nokos batalorder`),
  ], {
    text: [
      "*ORDER NOKOS DIBUAT*",
      "",
      `Order ID : ${orderData.orderId}`,
      `Nomor    : ${orderData.phone}`,
      `Negara   : ${orderData.country}`,
      `Aplikasi : ${orderData.service}`,
      `Provider : ${orderData.provider}`,
      `Harga    : ${rp(price)}`,
      `Status   : ${orderData.status}`,
      "",
      "Gunakan nomor di atas untuk meminta OTP.",
      "Bot akan cek OTP saat kamu klik *Cek OTP* atau saat polling aktif.",
    ].join("\n"),
    footer: global.namaBot,
    quoted: m,
  });

  if (orderData.phone && orderData.phone !== "-") {
    try {
      await sendIA(sock, m.from, [ctaCopy("📋 Copy Nomor", String(orderData.phone))], {
        text: `Nomor nokos: ${orderData.phone}`,
        footer: global.namaBot,
      });
    } catch (_) {}
  }

  startOtpPolling(sock, m.from, user, orderData.orderId).catch(() => {});
  return orderData;
}

async function checkOtp(sock, m, user) {
  const sess = getSess(user) || {};
  const orderId = sess?.order?.orderId;
  if (!orderId) return sock.sendMessage(m.from, { text: "Tidak ada order nokos aktif. Ketik .nokos untuk buat order baru." }, { quoted: m });
  const order = await nokos.getOrder(orderId);
  return handleOrderStatus(sock, m.from, user, order);
}

async function handleOrderStatus(sock, jid, user, order) {
  const sess = getSess(user) || {};
  const prev = sess.order || {};
  const merged = {
    ...prev,
    orderId: order.id || order.order_id || prev.orderId,
    phone: order.phone_number || order.number || order.phone || prev.phone,
    status: order.status || prev.status,
    otp: order.otp_code || order.otp || prev.otp || null,
    otpMessage: order.otp_message || prev.otpMessage || null,
  };
  setSess(user, { ...sess, step: "waiting_otp", order: merged });

  if (merged.otp || ["OTP_RECEIVED", "COMPLETED"].includes(String(merged.status).toUpperCase())) {
    await sendIA(sock, jid, [
      quickReply("✅ Selesai", `${global.prefix}nokos finish`),
      quickReply("🔄 Cek Lagi", `${global.prefix}nokos cekotp`),
    ], {
      text: [
        "*OTP NOKOS DITERIMA*",
        "",
        `Order ID : ${merged.orderId}`,
        `Nomor    : ${merged.phone}`,
        `Status   : ${merged.status}`,
        `OTP      : ${merged.otp || "(lihat pesan OTP)"}`,
        merged.otpMessage ? `Pesan    : ${merged.otpMessage}` : "",
        "",
        "Jika OTP sudah dipakai, klik *Selesai*.",
      ].filter(Boolean).join("\n"),
      footer: global.namaBot,
    });
    return merged;
  }

  await sendIA(sock, jid, [
    quickReply("🔄 Cek OTP", `${global.prefix}nokos cekotp`),
    quickReply("📋 Kirim Nomor", `${global.prefix}nokos nomor`),
    quickReply("❌ Batal", `${global.prefix}nokos batalorder`),
  ], {
    text: [
      "*STATUS NOKOS*",
      "",
      `Order ID : ${merged.orderId}`,
      `Nomor    : ${merged.phone || "-"}`,
      `Status   : ${merged.status}`,
      "",
      "OTP belum masuk. Klik *Cek OTP* untuk cek lagi.",
      "Klik *Kirim Nomor* untuk menampilkan tombol copy nomor.",
    ].join("\n"),
    footer: global.namaBot,
  });
  return merged;
}

async function startOtpPolling(sock, jid, user, orderId) {
  for (let i = 0; i < 24; i++) { // ~2 menit (5 detik x 24)
    await new Promise((r) => setTimeout(r, 5000));
    const sess = getSess(user);
    if (!sess?.order || String(sess.order.orderId) !== String(orderId)) return;
    try {
      const order = await nokos.getOrder(orderId);
      const status = String(order.status || "").toUpperCase();
      const otp = order.otp_code || order.otp;
      if (otp || ["OTP_RECEIVED", "COMPLETED"].includes(status)) {
        await handleOrderStatus(sock, jid, user, order);
        return;
      }
      if (["CANCELED", "EXPIRED"].includes(status)) {
        setSess(user, { ...sess, order: { ...sess.order, status } });
        await sock.sendMessage(jid, { text: `Order nokos ${orderId} berstatus ${status}.` });
        return;
      }
    } catch (_) {}
  }
}

module.exports = {
  name: "nokos",
  aliases: ["otp", "sms"],
  category: "PPOB",
  description: "Beli nomor OTP (nokos) via SMSCode",
  usage: ".nokos",
  owner: true,

  async execute({ sock, m, args }) {
    const { isOwner } = require("../lib/helper");
    if (!isOwner(m.sender, m)) return sock.sendMessage(m.from, { text: "Fitur nokos masih tahap uji coba (owner only)." }, { quoted: m });
    const user = ensureUser(m);
    const sub = (args[0] || "").toLowerCase();

    try {
      if (!sub) return showCountries(sock, m, user, 1);
      if (sub === "countries") return showCountries(sock, m, user, args[1] || 1);

      if (sub === "country") return showServices(sock, m, user, args[1], args[2] || 1);
      if (sub === "service") return showProducts(sock, m, user, args[1]);
      if (sub === "product") return showConfirm(sock, m, user, args[1]);

      if (sub === "confirm") return createOrder(sock, m, user);
      if (sub === "cancel") {
        clearSess(user);
        return sock.sendMessage(m.from, { text: "Sesi nokos dibatalkan." }, { quoted: m });
      }

      if (sub === "cekotp" || sub === "status") return checkOtp(sock, m, user);

      if (sub === "nomor" || sub === "number") {
        const sess = getSess(user) || {};
        const phone = sess?.order?.phone;
        if (!phone || phone === "-") return sock.sendMessage(m.from, { text: "Nomor order belum tersedia." }, { quoted: m });
        return sendIA(sock, m.from, [ctaCopy("📋 Copy Nomor", String(phone))], {
          text: `Nomor nokos: ${phone}`,
          footer: global.namaBot,
          quoted: m,
        });
      }

      if (sub === "finish") {
        const sess = getSess(user) || {};
        const orderId = sess?.order?.orderId;
        if (!orderId) return sock.sendMessage(m.from, { text: "Tidak ada order nokos aktif." }, { quoted: m });
        await nokos.finishOrder(orderId).catch(() => {});
        clearSess(user);
        return sock.sendMessage(m.from, { text: `Order nokos ${orderId} ditandai selesai.` }, { quoted: m });
      }

      if (sub === "batalorder") {
        const sess = getSess(user) || {};
        const orderId = sess?.order?.orderId;
        if (!orderId) return sock.sendMessage(m.from, { text: "Tidak ada order nokos aktif." }, { quoted: m });
        await nokos.cancelOrder(orderId);
        // refund sederhana ke saldo lokal
        const price = Number(sess.order?.price || 0);
        if (price > 0) user.balance = Number(user.balance || 0) + price;
        clearSess(user);
        return sock.sendMessage(m.from, { text: `Order nokos ${orderId} dibatalkan. Saldo dikembalikan ${rp(price)}.` }, { quoted: m });
      }

      if (sub === "saldo") {
        const bal = await nokos.getBalance();
        const value = typeof bal?.balance === "number" ? bal.balance : (bal?.balance?.canonical_amount ?? bal?.balance?.amount ?? JSON.stringify(bal));
        return sock.sendMessage(m.from, { text: `Saldo provider SMSCode: ${typeof value === "number" ? rp(value) : value}` }, { quoted: m });
      }

      return sock.sendMessage(m.from, { text: "Perintah nokos tidak dikenal. Ketik .nokos untuk mulai." }, { quoted: m });
    } catch (err) {
      return sock.sendMessage(m.from, { text: `Nokos error: ${err.code || err.message}` }, { quoted: m });
    }
  },
};
