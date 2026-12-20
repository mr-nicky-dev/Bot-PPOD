/**
 * @file src/lib/orderkuota/orderkuota.js
 * @module orderkuota
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
class OrderkuotaClient {
  constructor() {
    this.timeout = 30000;
  }

  async createPayment(amount) {
    const baseUrl = global.paymentApi?.baseUrl || "https://orkut.nickystore.my.id";
    const apiKey = global.paymentApi?.apiKey;
    if (!apiKey) return { success: false, message: "API Key payment belum diatur" };
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);
      const res = await fetch(`${baseUrl}/api/bot/payment/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey },
        body: JSON.stringify({ amount }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const data = await res.json();
      if (data?.success && data?.payment) return { success: true, payment: data.payment };
      return { success: false, message: data?.error || "Gagal membuat payment" };
    } catch (e) {
      throw new Error("Create payment failed: " + e.message);
    }
  }

  async checkPayment(paymentId) {
    const baseUrl = global.paymentApi?.baseUrl || "https://orkut.nickystore.my.id";
    const apiKey = global.paymentApi?.apiKey;
    if (!apiKey) return { success: false, message: "API Key payment belum diatur" };
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);
      const res = await fetch(`${baseUrl}/api/bot/payment/${paymentId}`, {
        method: "GET",
        headers: { "x-api-key": apiKey },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const data = await res.json();
      if (data?.success && data?.payment) return { success: true, payment: data.payment };
      return { success: false, message: data?.error || "Gagal cek payment" };
    } catch (e) {
      throw new Error("Check payment failed: " + e.message);
    }
  }

  async cancelPayment(paymentId) {
    const baseUrl = global.paymentApi?.baseUrl || "https://orkut.nickystore.my.id";
    const apiKey = global.paymentApi?.apiKey;
    if (!apiKey) return { success: false, message: "API Key payment belum diatur" };
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);
      const res = await fetch(`${baseUrl}/api/bot/payment/${paymentId}/cancel`, {
        method: "POST",
        headers: { "x-api-key": apiKey },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const data = await res.json();
      return { success: data?.success || false, message: data?.error || "OK" };
    } catch (e) {
      return { success: false, message: e.message };
    }
  }

  async checkBalance() {
    const baseUrl = global.paymentApi?.baseUrl || "https://orkut.nickystore.my.id";
    const apiKey = global.paymentApi?.apiKey;
    if (!apiKey) return { success: false, message: "API Key payment belum diatur" };
    try {
      const res = await fetch(`${baseUrl}/api/orkut/qris`, {
        headers: { "x-api-key": apiKey },
      });
      const data = await res.json();
      if (data?.success) {
        return {
          success: true,
          mainBalance: data.balance || 0,
          qrisBalance: data.qris_balance || 0,
          qrisUrl: data.qris_url || "",
          qrisName: data.qris_name || "",
        };
      }
      return { success: false, message: data?.error || "Gagal cek saldo" };
    } catch (e) {
      throw new Error("Check balance failed: " + e.message);
    }
  }

  async withdrawQris(amount) {
    const baseUrl = global.paymentApi?.baseUrl || "https://orkut.nickystore.my.id";
    const apiKey = global.paymentApi?.apiKey;
    if (!apiKey) return { success: false, message: "API Key payment belum diatur" };
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);
      const res = await fetch(`${baseUrl}/api/bot/withdraw`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey },
        body: JSON.stringify({ amount }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const data = await res.json();
      if (data?.success) return { success: true, data: data.data };
      return { success: false, message: data?.error || "Gagal withdraw QRIS" };
    } catch (e) {
      throw new Error("Withdraw QRIS failed: " + e.message);
    }
  }
}

module.exports = OrderkuotaClient;