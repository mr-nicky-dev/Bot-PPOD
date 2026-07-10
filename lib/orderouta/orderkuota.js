export default class OrderkuotaClient {
  constructor() {
    this.timeout = 30000;
  }

  async createPayment(amount) {
    const baseUrl = global?.paymentApi?.baseUrl || "https://orkut.nickystore.my.id";
    const apiKey = global?.paymentApi?.apiKey;

    if (!apiKey) return { success: false, message: "API Key payment belum diatur" };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const res = await fetch(`${baseUrl}/api/bot/payment/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({ amount }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const data = await res.json();

      if (data?.success && data?.payment) {
        return { success: true, payment: data.payment };
      }

      return { success: false, message: data?.error || "Gagal membuat payment" };
    } catch (e) {
      throw new Error(`Create payment failed: ${e.message}`);
    }
  }

  async checkPayment(paymentId) {
    const baseUrl = global?.paymentApi?.baseUrl || "https://orkut.nickystore.my.id";
    const apiKey = global?.paymentApi?.apiKey;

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

      if (data?.success && data?.payment) {
        return { success: true, payment: data.payment };
      }

      return { success: false, message: data?.error || "Gagal cek payment" };
    } catch (e) {
      throw new Error(`Check payment failed: ${e.message}`);
    }
  }
}
