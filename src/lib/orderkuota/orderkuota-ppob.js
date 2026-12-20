/**
 * @file src/lib/orderkuota/orderkuota-ppob.js
 * @module orderkuota-ppob
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
const axios = require("axios");

class OrderkuotaPPOB {
  constructor() {
    this.api = global.orderkuota?.linkApi;
    this.merchantId = global.orderkuota?.merchantId;
    this.password = global.orderkuota?.password;
    this.pin = global.orderkuota?.pin;
  }

  async CekSaldo() {
    try {
      const res = await axios.get(
        this.api + "/balance?memberID=" + this.merchantId + "&password=" + this.password + "&pin=" + this.pin,
      );
      return res.data;
    } catch { return null; }
  }

  async Transaksi({ code, dest, refid, qty }) {
    try {
      let url = this.api + "?memberID=" + this.merchantId + "&password=" + this.password + "&pin=" + this.pin +
        "&product=" + code + "&dest=" + dest + "&refID=" + refid;
      if (qty != null) url += "&qty=" + qty;
      const res = await axios.get(url);
      return res.data;
    } catch { return null; }
  }

  async CekStatus({ code, dest, refid, nominal }) {
    try {
      let url = this.api + "?memberID=" + this.merchantId + "&password=" + this.password + "&pin=" + this.pin +
        "&product=" + code + "&dest=" + dest + (nominal ? "&qty=" + nominal : "") + "&refID=" + refid + "&check=1";
      const res = await axios.get(url);
      return res.data;
    } catch { return null; }
  }

  async ParseMessage(mess) {
    try {
      if (/GAGAL|TIDAK DIPROSES/i.test(mess) && !/status/i.test(mess)) {
        const failMatch = mess.match(
          /(?<trxId>T#\d+)\s+(?<refId>R#[^\s]+)\s+(?<status>GAGAL|TIDAK DIPROSES)\.?\s*(?<reason>.*?)\s*@(?<time>\d{2}:\d{2})/i,
        );
        if (failMatch) return { ...failMatch.groups, success: false };
      }

      if (/status\s+(Sukses|Gagal)/i.test(mess)) {
        const callbackRegex =
          /(?<trxId>T#\d+)\s+(?<refId>R#[^\s]+)\s+(?<detail>.+?)\s+jam\s+(?<time>\d{2}:\d{2}),\s+status\s+(?<status>Sukses|Gagal)\.(?:\s+SN:\s*(?<sn>.*?)\.?)?(?:\s+(?<reason>.*?)\.?)?\s*Hrg\s+(?<price>[\d.]+).*?Saldo\s+(?<saldoAfter>[\d.]+)/is;
        const match = mess.match(callbackRegex);
        if (match) {
          const { trxId, refId, detail, time, status, sn, reason, price, saldoAfter } = match.groups;
          const parts = detail.trim().split(/\s+/);
          const qty = parts[parts.length - 1];
          const product = parts.slice(0, -1).join(" ");
          return {
            success: status.toLowerCase() === "sukses",
            type: "callback", trxId, refId, product, qty, status, sn,
            reason: reason ? reason.trim() : "", price, saldoAfter, time,
          };
        }
      }

      if (/akan diproses/i.test(mess)) {
        const regex =
          /(?<trxId>T#\d+)\s+(?<refId>R#[^\s]+)\s+(?<detail>.+?)\s+akan\s+diproses\.\s*Saldo\s+(?<saldo>[\d.]+)\s*-\s*(?<price>[\d.]+)\s*=\s*(?<saldoAfter>[\d.]+)\s*@(?<time>\d{2}:\d{2})/i;
        const match = mess.match(regex);
        if (!match) return null;
        const { trxId, refId, detail, saldo, price, saldoAfter, time } = match.groups;
        let product, qty;
        if (/QTY/i.test(detail)) {
          const parts = detail.split(/\s+,\s+QTY\s+:\s+/);
          product = parts[0];
          qty = parts[1];
        } else {
          const parts = detail.trim().split(/\s+/);
          qty = parts[parts.length - 1];
          product = parts.slice(0, -1).join(" ");
        }
        return { success: true, type: "initial", trxId, refId, product, qty, price, saldo, saldoAfter, time };
      }

      return { success: false, error: "Format tidak dikenal" };
    } catch { return { success: false, error: "Parsing Error" }; }
  }
}

module.exports = OrderkuotaPPOB;