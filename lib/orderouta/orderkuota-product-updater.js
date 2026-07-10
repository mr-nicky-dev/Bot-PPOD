import axios from "axios";
import cron from "node-cron";
import colors from "colors";
import { injectCustomProducts } from "../custom-products.js";

const TAG = colors.gray("[ProductUpdater]");

export default class ProductUpdater {
  constructor(clientSock) {
    this.sock = clientSock;
    this.cronJob = null;
  }

  start() {
    // Jadwalkan update produk setiap jam 00:00 WIB menggunakan node-cron
    this.cronJob = cron.schedule(
      "0 0 * * *",
      () => {
        this.updateProducts(false);
      },
      {
        scheduled: true,
        timezone: "Asia/Jakarta",
      },
    );

    // Auto-migration: jika produk kosong atau belum punya harga_jual, update saat startup
    setTimeout(() => {
      if (global.db && global.db.setting) {
        const prod = global.db.setting.product;
        // Trigger update jika kosong ATAU jika struktur terlama tidak memiliki harga_jual
        if (!prod || prod.length < 1 || prod[0].harga_jual === undefined) {
          this.updateProducts(true);
        }
      }
    }, 15000); // Beri jeda 15 detik setelah bot start agar tidak bentrok dengan loading engine lain
  }

  async updateProducts(isInitial = false) {
    try {
      const url = global?.orderkuota?.linkHarga;
      if (!url) {
        return;
      }

      const res = await axios.get(url);
      if (res.status === 200 && Array.isArray(res.data)) {
        if (global.db && global.db.setting) {
          const tiers = (global.db.setting.margin_tiers || [])
            .filter((t) => t.max > 0)
            .sort((a, b) => a.max - b.max);
          const defaultTier = (global.db.setting.margin_tiers || []).find(
            (t) => t.max === 0,
          );

          const data = res.data.map((item) => {
            const modal = Number(item.harga);
            const tier = tiers.find((t) => modal <= t.max);
            const persentase = (tier?.percent ?? defaultTier?.percent ?? 2) / 100;

            const hargaJual = Math.round(modal + modal * persentase);
            return {
              ...item,
              harga_jual: hargaJual,
            };
          });
          global.db.setting.product = data;
          injectCustomProducts();

          // Notifikasi ke owner WhatsApp jika ini event update rutin jam 12 malam
          if (this.sock && !isInitial) {
            const owners = global.db.setting.owners || [];
            const msg = `乂  *S Y S T E M   U P D A T E R*\n\nBerhasil mensinkronisasi *${res.data.length.toLocaleString("id-ID")}* data produk otomatis dari pusat. Katalog harga pelanggan saat ini sudah dalam keadaan paling relevan.\n\n> ${global.footer || ""}`;

            for (const owner of owners) {
              try {
                await this.sock.sendMessage(owner + "@s.whatsapp.net", {
                  text: msg,
                });
              } catch (e) {
                console.log(TAG, colors.red("✗ Gagal kirim notifikasi ke owner:"), e.message);
              }
            }
          }
        }
      } else {
        console.log(
          TAG,
          colors.yellow("⚠ Response produk tidak valid atau bukan bentuk Array"),
        );
      }
    } catch (error) {
      console.log(
        TAG,
        colors.red("✗ Gagal mengambil data produk:"),
        error.message,
      );
    }
  }
}

