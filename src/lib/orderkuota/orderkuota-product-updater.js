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
    this.cronJob = cron.schedule("0 0 * * *", () => { this.updateProducts(false); }, {
      scheduled: true,
      timezone: "Asia/Jakarta",
    });

    setTimeout(() => {
      if (global.db && global.db.setting) {
        const prod = global.db.setting.product;
        if (!prod || prod.length < 1 || prod[0].harga_jual === undefined) {
          this.updateProducts(true);
        }
      }
    }, 15000);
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
          injectCustomProducts();

          if (this.sock && !isInitial) {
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

module.exports = ProductUpdater;