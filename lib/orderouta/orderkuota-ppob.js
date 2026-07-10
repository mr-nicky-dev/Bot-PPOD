import axios from "axios";
export default class OrderkuotaPPOB {
  constructor() {
    this.api = global?.orderkuota?.linkApi;
    this.merchantId = global?.orderkuota?.merchantId;
    this.password = global?.orderkuota?.password;
    this.pin = global?.orderkuota?.pin;
  }

  async CekSaldo() {
    try {
      const res = await axios.get(
        `${this.api}/balance?memberID=${this.merchantId}&password=${this.password}&pin=${this.pin}`,
      );
      return res.data;
    } catch (error) {
      console.error(error);
      return null;
    }
  }
  async Transaksi({ code, dest, refid, qty = null }) {
    try {
      const res = await axios.get(
        `${this.api}?memberID=${this.merchantId}&password=${this.password}&pin=${this.pin}&product=${code}&dest=${dest}&refID=${refid}${code.startsWith("BBS") ? "&qty=" + qty : ""}`,
      );
      return res.data;
    } catch (error) {
      console.error(error);
      return null;
    }
  }
  async CekStatus({ code, dest, refid, nominal = null }) {
    try {
      const res = await axios.get(
        `${this.api}?memberID=${this.merchantId}&password=${this.password}&pin=${this.pin}&product=${code}&dest=${dest}${nominal ? `&qty=${nominal}` : ""}&refID=${refid}&check=1`,
      );
      return res.data;
    } catch (error) {
      return null;
    }
  }

  async ParseMessage(mess) {

    try {
      // 1. Handle Gagal (Respon Awal / Realtime)
      if (/GAGAL|TIDAK DIPROSES/i.test(mess) && !/status/i.test(mess)) {
        const failMatch = mess.match(
          /(?<trxId>T#\d+)\s+(?<refId>R#[^\s]+)\s+(?<status>GAGAL|TIDAK DIPROSES)\.?\s*(?<reason>.*?)\s*@(?<time>\d{2}:\d{2})/i,
        );
        if (failMatch) return { ...failMatch.groups, success: false };
      }

      // 2. Handle Callback / Laporan Hasil Akhir (Sukses/Gagal)
      if (/status\s+(Sukses|Gagal)/i.test(mess)) {
        const callbackRegex =
          /(?<trxId>T#\d+)\s+(?<refId>R#[^\s]+)\s+(?<detail>.+?)\s+jam\s+(?<time>\d{2}:\d{2}),\s+status\s+(?<status>Sukses|Gagal)\.(?:\s+SN:\s*(?<sn>.*?)\.?)?(?:\s+(?<reason>.*?)\.?)?\s*Hrg\s+(?<price>[\d.]+).*?Saldo\s+(?<saldoAfter>[\d.]+)/is;

        const match = mess.match(callbackRegex);
        if (match) {
          const { trxId, refId, detail, time, status, sn, reason, price, saldoAfter } =
            match.groups;

          // Bersihkan detail untuk ambil produk & qty (sama seperti logika sebelumnya)
          const parts = detail.trim().split(/\s+/);
          const qty = parts[parts.length - 1];
          const product = parts.slice(0, -1).join(" ");

          return {
            success: status.toLowerCase() === "sukses",
            type: "callback",
            trxId,
            refId,
            product,
            qty,
            status,
            sn,
            reason: reason ? reason.trim() : "",
            price,
            saldoAfter,
            time,
          };
        }
      }

      // 3. Handle Sukses / Akan Diproses (Respon Awal)
      if (/akan diproses/i.test(mess)) {
        const regex =
          /(?<trxId>T#\d+)\s+(?<refId>R#[^\s]+)\s+(?<detail>.+?)\s+akan\s+diproses\.\s*Saldo\s+(?<saldo>[\d.]+)\s*-\s*(?<price>[\d.]+)\s*=\s*(?<saldoAfter>[\d.]+)\s*@(?<time>\d{2}:\d{2})/i;
        const match = mess.match(regex);
        if (!match) return null;

        const { trxId, refId, detail, saldo, price, saldoAfter, time } =
          match.groups;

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

        return {
          success: true,
          type: "initial",
          trxId,
          refId,
          product,
          qty,
          price,
          saldo,
          saldoAfter,
          time,
        };
      }

      return { success: false, error: "Format tidak dikenal" };
    } catch (error) {
      return { success: false, error: "Parsing Error" };
    }
  }
}
