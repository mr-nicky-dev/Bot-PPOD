import { generatePpobReceipt } from "../canvas.js";
import { Utils } from "@neoxr/wb";
import colors from "colors";

const TAG = "[PPOB]";

/**
 * Shared handler untuk hasil transaksi PPOB (sukses/gagal).
 * Dipanggil dari:
 *   - orderkuota-checker.js (polling mode)
 *   - server.js (webhook mode)
 *
 * @param {object} trx    - Record transaksi dari global.db.transaction
 * @param {object} parsed - Hasil ParseMessage() { success, sn, ... }
 * @param {object} sock   - Baileys socket instance
 */
export async function handleTransactionResult(trx, parsed, sock) {
  trx.updated_at = Date.now();

  if (parsed.success) {
    trx.status = "success";
    trx.sn = parsed.sn || "";

    console.log(
      colors.gray(TAG),
      colors.green(`✓ ${trx.ref_id} → ${trx.nama_produk} ke ${trx.tujuan} SUKSES`),
    );

    if (sock) {
      try {
        const user = global.db.users.find((u) => u.jid === trx.jid);
        const receiptBuf = await generatePpobReceipt({
          success: true,
          produk: trx.nama_produk,
          target: trx.tujuan,
          tagihan: trx.harga_jual,
          sn: trx.sn,
          refId: trx.ref_id,
          dateStr: new Date(trx.updated_at).toLocaleString("id-ID"),
          name: user?.name || "Pelanggan",
        });
        const caption =
          `乂  *T R A N S A K S I   B E R H A S I L*\n\n` +
          `◦ *Produk* : ${trx.nama_produk}\n` +
          `◦ *Target* : ${trx.tujuan}\n` +
          `◦ *SN*     : ${trx.sn || "-"}\n\n` +
          `> ${global.footer || ""}`;
        await sock.sendMessage(trx.jid, {
          image: receiptBuf,
          caption,
        });
      } catch (e) {
        console.log(
          colors.gray(TAG),
          colors.red(`✗ Gagal kirim receipt sukses ${trx.ref_id}:`),
          e.message,
        );
      }

      // Notifikasi ke owner
      const profit = trx.harga_jual - (trx.harga_modal || 0);
      Utils.notifyOwners(
        sock,
        `[✅ TRX] ${trx.nama_produk} ke ${trx.tujuan} — Profit: ${Utils.fmtRp(profit)}`,
      );
    }
  } else {
    trx.status = "failed";

    const user = global.db.users.find((u) => u.jid === trx.jid);
    if (user) user.balance += trx.harga_jual;

    console.log(
      colors.gray(TAG),
      colors.red(`✗ ${trx.ref_id} → ${trx.nama_produk} ke ${trx.tujuan} GAGAL (refund Rp${trx.harga_jual.toLocaleString("id-ID")})`),
    );

    if (sock) {
      try {
        const receiptBuf = await generatePpobReceipt({
          success: false,
          produk: trx.nama_produk,
          target: trx.tujuan,
          tagihan: trx.harga_jual,
          sn: "-",
          refId: trx.ref_id,
          dateStr: new Date(trx.updated_at).toLocaleString("id-ID"),
          name: user?.name || "Pelanggan",
        });
        const caption =
          `乂  *T R A N S A K S I   G A G A L*\n\n` +
          `◦ *Produk* : ${trx.nama_produk}\n` +
          `◦ *Target* : ${trx.tujuan}\n\n` +
          `Saldo *Rp${trx.harga_jual.toLocaleString("id-ID")}* telah dikembalikan otomatis.\n\n` +
          `> ${global.footer || ""}`;
        await sock.sendMessage(trx.jid, {
          image: receiptBuf,
          caption,
        });
      } catch (e) {
        console.log(
          colors.gray(TAG),
          colors.red(`✗ Gagal kirim receipt gagal ${trx.ref_id}:`),
          e.message,
        );
      }

      // Notifikasi ke owner
      Utils.notifyOwners(
        sock,
        `[❌ GAGAL] ${trx.nama_produk} ke ${trx.tujuan} — Refund ${Utils.fmtRp(trx.harga_jual)}`,
      );
    }
  }
}
