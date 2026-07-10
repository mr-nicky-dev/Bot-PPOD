import { generateReceipt } from "../canvas.js";
import { Utils } from "@neoxr/wb";
import { handleTransactionResult } from "./orderkuota-result-handler.js";
import OrderkuotaPPOB from "./orderkuota-ppob.js";
import colors from "colors";

const TAG = colors.gray("[Checker]");

export default class OrderkuotaChecker {
  constructor(clientSock) {
    this.sock = clientSock;
    this.intervalId = null;
    this.isRunning = false;
    this.depositTimeout = 15 * 60 * 1000;
  }

  get checkInterval() {
    return global.db?.setting?.webhook?.enabled ? 60000 : 15000;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.intervalId = setInterval(() => {
      this._check();
      this._checkPpob();
    }, this.checkInterval);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
  }

  async _check() {
    try {
      if (!global.db || !global.db.users) return;

      const pendingUsers = global.db.users.filter((u) => u.deposit !== null);

      if (pendingUsers.length === 0) {
        return;
      }

      const now = Date.now();
      let hasActiveDeposit = false;

      for (const user of pendingUsers) {
        if (now > user.deposit.expired_at) {
          if (this.sock) {
            try {
              const msg = `乂  *E X P I R E D*\n\n◦ *Nominal* : Rp${Number(user.deposit.total).toLocaleString("id-ID")}\n\nWaktu pembayaran telah habis (15 Menit). Sesi deposit ini dibatalkan secara otomatis. Silakan request ulang dengan *.deposit* jika masih ingin mengisi saldo.\n\n> ${global.footer || ""}`;
              const targetChats = [user.jid];
              if (user.deposit.chat && user.deposit.chat !== user.jid) {
                targetChats.push(user.deposit.chat);
              }
              for (const chat of targetChats) {
                await this.sock.sendMessage(chat, { text: msg }, { quoted: user.deposit.msg }).catch(() => {});
              }
              await this.sock.sendMessage(user.jid, {
                delete: user.deposit.msg?.key,
              });
            } catch (e) {}
          }
          user.deposit = null;
        } else {
          hasActiveDeposit = true;
        }
      }

      if (!hasActiveDeposit) return;

      if (!global.OrderkuotaClient) return;
      const okc = new global.OrderkuotaClient();

      for (const user of pendingUsers) {
        if (!user.deposit || !user.deposit.payment_id) continue;

        const paymentId = user.deposit.payment_id;
        const nominal = user.deposit.nominal;

        let payStatus;
        try {
          const res = await okc.checkPayment(paymentId);
          if (!res.success || !res.payment) continue;
          payStatus = res.payment.status;
        } catch {
          continue;
        }

        if (payStatus === "succeed") {
          if (user.deposit.is_reseller) {
            const pkg = user.deposit.reseller_pkg || global.reseller_config?.packages?.[0] || {};
            const duration = pkg.duration || 0;
            user.reseller = true;
            user.name = user.name || "User";
            user.reseller_activated_at = Date.now();
            user.reseller_expires_at = duration > 0
              ? Date.now() + duration * 24 * 60 * 60 * 1000
              : 0;
            user.jadibot_limit = user.jadibot_limit ?? 1;

            console.log(
              TAG,
              colors.green(`✓ Reseller activated (${pkg.name}) → ${user.name || user.jid}`),
            );

            if (this.sock) {
              try {
                const expiryInfo = user.reseller_expires_at > 0
                  ? `\nBerlaku sampai: ${new Date(user.reseller_expires_at).toLocaleString("id-ID")}`
                  : "\nBerlaku: Permanen";

                const msg = `🎉 *Selamat!*\n\nStatus Reseller berhasil diaktifkan.\nPaket: ${pkg.name}${expiryInfo}\n\nSekarang kamu mendapatkan harga reseller.\n\n> ${global.footer || ""}`;

                const targetChats = [user.jid];
                if (user.deposit.chat && user.deposit.chat !== user.jid) {
                  targetChats.push(user.deposit.chat);
                }
                for (const chat of targetChats) {
                  await this.sock.sendMessage(chat, { text: msg }).catch(() => {});
                }
                await this.sock.sendMessage(user.jid, {
                  delete: user.deposit.msg?.key,
                });
              } catch (e) {
                console.log(TAG, colors.red("✗ Gagal kirim notif reseller:"), e.message);
              }
            }

            user.deposit = null;

            Utils.notifyOwners(
              this.sock,
              `[🎟 RESELLER] ${user.name || user.jid.replace(/@.+/, "")} ${pkg.name} ✅`,
            );

            if (global.log_group) {
              const logMsg =
                `乂  *L O G   A K T I V A S I   R E S E L L E R*\n\n` +
                `◦ *User*      : ${user.name || user.jid.replace(/@.+/, "")}\n` +
                `◦ *Paket*     : ${pkg.name}\n` +
                `◦ *Durasi*    : ${duration > 0 ? duration + " Hari" : "Permanen"}\n` +
                `◦ *Waktu*     : ${new Date().toLocaleString("id-ID")} WIB\n\n` +
                `> ${global.footer || ""}`;
              this.sock.sendMessage(global.log_group, { text: logMsg }).catch(() => {});
            }
          } else {
            user.balance += nominal;

            console.log(
              TAG,
              colors.green(`✓ Deposit Rp${nominal.toLocaleString("id-ID")} verified → ${user.name || user.jid}`),
            );

            if (this.sock) {
              try {
                const msg = `乂  *D E P O S I T   S U C C E S S*\n\n◦ *Saldo Ditambahkan* : Rp${Number(nominal).toLocaleString("id-ID")}\n◦ *Total Saldo Kini* : Rp${Number(user.balance).toLocaleString("id-ID")}\n◦ *Referensi* : ${paymentId}\n\nTerima kasih telah melakukan pengisian saldo!\n\n> ${global.footer || ""}`;

                const rTime = new Date();
                const receiptBuffer = await generateReceipt({
                  nominal,
                  dateStr: rTime.toLocaleString("id-ID") + " WIB",
                  method: "QRIS",
                  trxId: paymentId,
                  name: user.name || "Pelanggan",
                });

                const targetChats = [user.jid];
                if (user.deposit.chat && user.deposit.chat !== user.jid) {
                  targetChats.push(user.deposit.chat);
                }
                for (const chat of targetChats) {
                  await this.sock.sendMessage(chat, {
                    image: receiptBuffer,
                    caption: msg,
                  }).catch(() => {});
                }
                await this.sock.sendMessage(user.jid, {
                  delete: user.deposit.msg?.key,
                });
              } catch (e) {
                console.log(TAG, colors.red("✗ Gagal kirim receipt deposit:"), e.message);
              }
            }

            user.deposit = null;

            Utils.notifyOwners(
              this.sock,
              `[💰 DEPOSIT] ${user.name || user.jid.replace(/@.+/, "")} deposit ${Utils.fmtRp(nominal)} ✅ (saldo: ${Utils.fmtRp(user.balance)})`,
            );

            if (global.log_group) {
              const logMsg =
                `乂  *L O G   D E P O S I T   S U K S E S*\n\n` +
                `◦ *User*      : ${user.name || user.jid.replace(/@.+/, "")}\n` +
                `◦ *Nominal*   : Rp${Number(nominal).toLocaleString("id-ID")}\n` +
                `◦ *Saldo Kini*: Rp${Number(user.balance).toLocaleString("id-ID")}\n` +
                `◦ *Waktu*     : ${new Date().toLocaleString("id-ID")} WIB\n\n` +
                `> ${global.footer || ""}`;
              this.sock.sendMessage(global.log_group, { text: logMsg }).catch(() => {});
            }
          }
        } else if (payStatus === "cancelled" || payStatus === "expired") {
          if (this.sock) {
            try {
              const msg = `乂  *E X P I R E D*\n\n◦ *Nominal* : Rp${Number(nominal).toLocaleString("id-ID")}\n\nPembayaran telah dibatalkan/kedaluwarsa. Silakan request ulang dengan *.deposit* jika masih ingin mengisi saldo.\n\n> ${global.footer || ""}`;
              const targetChats = [user.jid];
              if (user.deposit.chat && user.deposit.chat !== user.jid) {
                targetChats.push(user.deposit.chat);
              }
              for (const chat of targetChats) {
                await this.sock.sendMessage(chat, { text: msg }, { quoted: user.deposit.msg }).catch(() => {});
              }
              await this.sock.sendMessage(user.jid, { delete: user.deposit.msg?.key });
            } catch (e) {}
          }
          user.deposit = null;
        }
      }
    } catch (e) {
      console.log(TAG, colors.red("✗ Deposit polling error:"), e.message);
    }
  }

  async _checkPpob() {
    try {
      if (!global.db || !global.db.transaction) return;

      const pending = global.db.transaction.filter(
        (t) => t.status === "pending",
      );
      if (pending.length === 0) return;

      const ppob = new OrderkuotaPPOB();

      for (const trx of pending) {
        try {
          const raw = await ppob.CekStatus({
            code: trx.kode_produk,
            dest: trx.tujuan,
            refid: trx.ref_id,
            nominal: trx.type === "BBS" ? trx.nominal_requested : null,
          });
          if (!raw) continue;

          const parsed = await ppob.ParseMessage(raw);
          if (!parsed) continue;

          // Hanya proses jika sudah merupakan laporan akhir (type: callback)
          if (parsed.type !== "callback") continue;

          await handleTransactionResult(trx, parsed, this.sock);
        } catch (e) {
          console.log(
            TAG,
            colors.red(`✗ Gagal cek status ${trx.ref_id}:`),
            e.message,
          );
        }
      }
    } catch (e) {
      console.log(TAG, colors.red("✗ PPOB polling error:"), e.message);
    }
  }
}
