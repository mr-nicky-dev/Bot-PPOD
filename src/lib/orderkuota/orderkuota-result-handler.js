/**
 * @file src/lib/orderkuota/orderkuota-result-handler.js
 * @module orderkuota-result-handler
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
const { fmtRp, notifyOwners } = require("../helper");
const { generatePpobReceipt } = require("../canvas");

const TAG = "[PPOB]";

async function handleTransactionResult(trx, parsed, sock) {
  trx.updated_at = Date.now();

  if (parsed.success) {
    trx.status = "success";
    trx.sn = parsed.sn || "";

    console.log("\x1b[90m" + TAG + "\x1b[0m", "\x1b[32m" + "✓ " + trx.ref_id + " → " + trx.nama_produk + " ke " + trx.tujuan + " SUKSES" + "\x1b[0m");

    if (sock) {
      try {
        const user = global.db.users.find(u => u.jid === trx.jid);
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
          "乂  *T R A N S A K S I   B E R H A S I L*\n\n" +
          "◦ *Produk* : " + trx.nama_produk + "\n" +
          "◦ *Target* : " + trx.tujuan + "\n" +
          "◦ *SN*     : " + (trx.sn || "-") + "\n\n" +
          "> " + (global.footer || "");
        await sock.sendMessage(trx.jid, { image: receiptBuf, caption });
      } catch (e) {
        console.log("\x1b[90m" + TAG + "\x1b[0m", "\x1b[31m" + "✗ Gagal kirim receipt sukses " + trx.ref_id + ": " + e.message + "\x1b[0m");
      }

      const profit = trx.harga_jual - (trx.harga_modal || 0);
      notifyOwners(sock, "[✅ TRX] " + trx.nama_produk + " ke " + trx.tujuan + " — Profit: " + fmtRp(profit));
    }
  } else {
    trx.status = "failed";

    const user = global.db.users.find(u => u.jid === trx.jid);
    if (user) user.balance += trx.harga_jual;

    console.log("\x1b[90m" + TAG + "\x1b[0m", "\x1b[31m" + "✗ " + trx.ref_id + " → " + trx.nama_produk + " ke " + trx.tujuan + " GAGAL (refund Rp" + trx.harga_jual.toLocaleString("id-ID") + ")" + "\x1b[0m");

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
          "乂  *T R A N S A K S I   G A G A L*\n\n" +
          "◦ *Produk* : " + trx.nama_produk + "\n" +
          "◦ *Target* : " + trx.tujuan + "\n\n" +
          "Saldo *Rp" + trx.harga_jual.toLocaleString("id-ID") + "* telah dikembalikan otomatis.\n\n" +
          "> " + (global.footer || "");
        await sock.sendMessage(trx.jid, { image: receiptBuf, caption });
      } catch (e) {
        console.log("\x1b[90m" + TAG + "\x1b[0m", "\x1b[31m" + "✗ Gagal kirim receipt gagal " + trx.ref_id + ": " + e.message + "\x1b[0m");
      }

      notifyOwners(sock, "[❌ GAGAL] " + trx.nama_produk + " ke " + trx.tujuan + " — Refund " + fmtRp(trx.harga_jual));
    }
  }
}

module.exports = { handleTransactionResult };