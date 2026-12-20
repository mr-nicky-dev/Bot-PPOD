/**
 * @file src/lib/orderkuota/orderkuota-product-updater.js
 * @module orderkuota-product-updater
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
const axios = require("axios");
const cron = require("node-cron");
const { injectCustomProducts } = require("../custom-products");

const TAG = "\x1b[90m[ProductUpdater]\x1b[0m";

class ProductUpdater {
  constructor(clientSock) {
    this.sock = clientSock;
    this.cronJob = null;
  }

  start() {
    // Update every 1 hour at minute 5 (05 * * * *)
    // Avoids exactly-on-the-hour API load
    this.cronJob = cron.schedule("5 * * * *", () => { this.updateProducts(false); }, {
      scheduled: true,
      timezone: "Asia/Jakarta",
    });

    // Initial update: wait 15s then check if data needs refreshing
    setTimeout(() => {
      if (!this._isFresh()) {
        this.updateProducts(true);
      }
    }, 15000);
  }

  _isFresh() {
    if (!global.db?.setting?.product?.length) return false;
    const lastUpdate = global.db.setting.product_last_updated;
    if (!lastUpdate) return false;
    return Date.now() - lastUpdate < 60 * 60 * 1000; // 1 hour freshness
  }

  async updateProducts(isInitial = false) {
    try {
      const url = global.orderkuota?.linkHarga;
      if (!url) return;

      const res = await axios.get(url);
      if (res.status === 200 && Array.isArray(res.data)) {
        if (global.db && global.db.setting) {
          const tiers = (global.db.setting.margin_tiers || [])
            .filter(t => t.max > 0)
            .sort((a, b) => a.max - b.max);
          const defaultTier = (global.db.setting.margin_tiers || []).find(t => t.max === 0);

          const data = res.data.map(item => {
            const modal = Number(item.harga);
            const tier = tiers.find(t => modal <= t.max);
            const persentase = (tier?.percent ?? defaultTier?.percent ?? 2) / 100;
            const hargaJual = Math.round(modal + modal * persentase);
            return { ...item, harga_jual: hargaJual };
          });

          global.db.setting.product = data;
          global.db.setting.product_last_updated = Date.now();
          injectCustomProducts();

          if (this.sock && !isInitial && global.db?.setting?.owners?.length) {
            const owners = global.db.setting.owners || [];
            const msg = "乂  *S Y S T E M   U P D A T E R*\n\nBerhasil mensinkronisasi *" + res.data.length.toLocaleString("id-ID") + "* data produk otomatis dari pusat. Katalog harga pelanggan saat ini sudah dalam keadaan paling relevan.\n\n> " + (global.footer || "");

            for (const owner of owners) {
              try {
                await this.sock.sendMessage(owner + "@s.whatsapp.net", { text: msg });
              } catch (e) {
                console.log(TAG, "\x1b[31m" + "✗ Gagal kirim notifikasi ke owner: " + e.message + "\x1b[0m");
              }
            }
          }
        }
      } else {
        console.log(TAG, "\x1b[33m" + "⚠ Response produk tidak valid atau bukan bentuk Array" + "\x1b[0m");
      }
    } catch (error) {
      console.log(TAG, "\x1b[31m" + "✗ Gagal mengambil data produk: " + error.message + "\x1b[0m");
    }
  }
}

/**
 * Check if product data is stale (>1 hour) and refresh in background if so.
 * Fire-and-forget — does not block the caller.
 */
function ensureFreshProducts() {
  if (!global.db?.setting?.product?.length) return;
  const lastUpdate = global.db.setting.product_last_updated;
  if (lastUpdate && Date.now() - lastUpdate < 60 * 60 * 1000) return; // still fresh

  // Stale — refresh in background
  const updater = new ProductUpdater(null);
  updater.updateProducts(false).catch(() => {});
}

module.exports = { ProductUpdater, ensureFreshProducts };
