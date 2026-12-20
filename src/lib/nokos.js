/**
 * SMSCode (nokos) API client.
 * Config: global.nokosApiKey, global.nokosBaseUrl (default v1 IDR).
 */
const BASE = () => (global.nokosBaseUrl || "https://api.smscode.gg/v1").replace(/\/$/, "");
const KEY = () => global.nokosApiKey || "";

async function api(path, options = {}) {
  const key = KEY();
  if (!key) throw new Error("NOKOS_API_KEY_MISSING");
  const res = await fetch(BASE() + path, {
    ...options,
    headers: {
      "Authorization": "Bearer " + key,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const err = data?.error || {};
    const e = new Error(err.message || err.code || `HTTP ${res.status}`);
    e.code = err.code || "HTTP_ERROR";
    e.status = res.status;
    e.detail = err;
    throw e;
  }
  return data.data;
}

function qs(params = {}) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? "?" + s : "";
}

async function getBalance() {
  return api("/balance");
}

async function listCountries() {
  return api("/catalog/countries");
}

async function listServices(countryId) {
  return api("/catalog/services" + qs({ country_id: countryId }));
}

async function listProducts(params = {}) {
  return api("/catalog/products" + qs(params));
}

async function createOrder(body, idempotencyKey) {
  return api("/orders/create", {
    method: "POST",
    headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {},
    body: JSON.stringify(body),
  });
}

async function getOrder(id) {
  return api("/orders/" + encodeURIComponent(id));
}

async function getActiveOrders() {
  return api("/orders/active");
}

async function cancelOrder(id) {
  return api("/orders/cancel", { method: "POST", body: JSON.stringify({ id }) });
}

async function finishOrder(id) {
  return api("/orders/finish", { method: "POST", body: JSON.stringify({ id }) });
}

module.exports = {
  api,
  getBalance,
  listCountries,
  listServices,
  listProducts,
  createOrder,
  getOrder,
  getActiveOrders,
  cancelOrder,
  finishOrder,
};
