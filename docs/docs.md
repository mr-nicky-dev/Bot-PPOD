# API Documentation — Payment Gateway QRIS OrderKuota

Payment Gateway QRIS — Unofficial OrderKuota API Client v1.0

---

## Base URL

Semua endpoint menggunakan prefix `/api`.

Base URL: `https://orkut.nickystore.my.id`

Contoh: `https://orkut.nickystore.my.id/api/payment/create`

Dokumentasi: `https://orkut.nickystore.my.id/docs`

---

## Autentikasi

Gunakan API Key via header `x-api-key` untuk semua endpoint.

API key didapat dari Dashboard → Akun → API Key.

Master key default: `paymet-bot-2026` (bisa diubah via env `BOT_KEY`).

---

## Endpoint Sesi

### GET /api/session
Mendapatkan informasi sesi user saat ini.

```json
{
  "userId": 123456,
  "username": "john",
  "role": "free",
  "api_key": "...",
  "payment_count": 3,
  "usage_limit": 5,
  "total_income": 150000
}
```

### POST /api/logout
Menghapus sesi user.

```json
{ "success": true }
```

### POST /api/user/api-key
Regenerate API key (key lama tidak berlaku).

```json
{ "success": true, "api_key": "new-api-key-here" }
```

---

## Panduan Integrasi Bot WhatsApp

Flow integrasi untuk bot WhatsApp atau aplikasi eksternal:

1. `POST /api/bot/payment/create` dengan header `x-api-key: YOUR_API_KEY` → dapat `id` + `qr_image_url`
2. Kirim QR image ke customer via WhatsApp
3. Tiap 5-10 detik `GET /api/bot/payment/:id` — cek status payment
4. Kalau status === `"succeed"` — kirim notifikasi "Pembayaran berhasil!"
5. Kalau status === `"cancelled"` — "Pembayaran dibatalkan"
6. Kalau masih status === `"pending"` — "Masih menunggu pembayaran"

### Contoh Kode (JavaScript)

```javascript
// Buat payment
const create = await fetch('https://orkut.nickystore.my.id/api/bot/payment/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': 'YOUR_KEY' },
  body: JSON.stringify({ amount: 10000 })
});
const data = await create.json();
console.log(data.payment.qr_image_url); // Kirim ini ke customer

// Cek status (Loop tiap 5 detik)
setInterval(async () => {
  const res = await fetch(`https://orkut.nickystore.my.id/api/bot/payment/${paymentId}`, {
    headers: { 'x-api-key': 'YOUR_KEY' }
  });
  const d = await res.json();
  if (d.payment.status === 'succeed') {
    console.log('Pembayaran berhasil!');
    clearInterval(interval);
  }
}, 5000);
```

### Contoh dengan Python

```python
import requests, time

# Buat payment
r = requests.post('https://orkut.nickystore.my.id/api/bot/payment/create',
  json={'amount': 10000},
  headers={'x-api-key': 'YOUR_KEY'})
payment = r.json()['payment']
print(payment['qr_image_url']) # Kirim QR ke customer

# Polling status
while True:
    r = requests.get(f'https://orkut.nickystore.my.id/api/bot/payment/{payment["id"]}',
      headers={'x-api-key': 'YOUR_KEY'})
    status = r.json()['payment']['status']
    if status == 'succeed':
        print('Berhasil!')
        break
    elif status == 'cancelled':
        print('Dibatalkan')
        break
    time.sleep(5)
```

**Catatan:** Pastikan sudah menghubungkan akun OrderKuota di dashboard dan menyimpan QRIS string sebelum menggunakan payment endpoint. Limit gratis: 5x create payment.

---

## Contoh Implementasi API

Berikut contoh lengkap penggunaan endpoint utama menggunakan Python, JavaScript, dan cURL.

Base URL: `https://orkut.nickystore.my.id`

Gunakan API Key via header `x-api-key` untuk semua endpoint.

---

### 1. Cek Saldo Utama

Mendapatkan saldo utama akun OrderKuota.

**GET** `https://orkut.nickystore.my.id/api/orkut/qris`

| Parameter | Tipe | Deskripsi |
|-----------|------|-----------|
| — | — | Tidak ada parameter |
| **Auth** | | Header `x-api-key` |

Response:
```json
{
  "success": true,
  "qris_url": "https://...",
  "qris_name": "NAMA TOKO",
  "qris_balance": 500000,
  "balance": 100000,
  "qris_string": "..."
}
```

**Python:**
```python
import requests
url = "https://orkut.nickystore.my.id/api/orkut/qris"
headers = { "x-api-key": "API_KEY_ANDA" }
r = requests.get(url, headers=headers)
data = r.json()
print("Saldo Utama:", data.get("balance"))
print("Saldo QRIS:", data.get("qris_balance"))
```

**JavaScript (fetch):**
```javascript
const res = await fetch("https://orkut.nickystore.my.id/api/orkut/qris", {
  headers: { "x-api-key": "API_KEY_ANDA" }
});
const data = await res.json();
console.log("Saldo Utama:", data.balance);
console.log("Saldo QRIS:", data.qris_balance);
```

**cURL:**
```bash
curl -X GET "https://orkut.nickystore.my.id/api/orkut/qris" \
  -H "x-api-key: API_KEY_ANDA"
```

---

### 2. Cek Saldo QRIS

Mendapatkan saldo QRIS akun OrderKuota (endpoint sama dengan Saldo Utama, field berbeda).

**GET** `https://orkut.nickystore.my.id/api/orkut/qris`

| Parameter | Tipe | Deskripsi |
|-----------|------|-----------|
| — | — | Tidak ada parameter |
| **Auth** | | Header `x-api-key` |

Response:
```json
{
  "success": true,
  "qris_balance": 500000,
  "balance": 100000,
  ...
}
```

**Python:**
```python
import requests
url = "https://orkut.nickystore.my.id/api/orkut/qris"
headers = { "x-api-key": "API_KEY_ANDA" }
r = requests.get(url, headers=headers)
data = r.json()
print("Saldo QRIS:", data.get("qris_balance"))
```

**JavaScript (fetch):**
```javascript
const res = await fetch("https://orkut.nickystore.my.id/api/orkut/qris", {
  headers: { "x-api-key": "API_KEY_ANDA" }
});
const data = await res.json();
console.log("Saldo QRIS:", data.qris_balance);
```

**cURL:**
```bash
curl -X GET "https://orkut.nickystore.my.id/api/orkut/qris" \
  -H "x-api-key: API_KEY_ANDA"
```

---

### 3. Buat Payment QRIS

Membuat payment baru dan mendapatkan QRIS image untuk dibayar customer.

**POST** `https://orkut.nickystore.my.id/api/payment/create`

| Parameter | Tipe | Deskripsi |
|-----------|------|-----------|
| `amount` | number | Nominal pembayaran (bebas, min Rp 1, max Rp 10.000.000) |
| **Auth** | | Header `x-api-key` |

Request:
```json
{ "amount": 10000 }
```

Response:
```json
{
  "success": true,
  "payment": {
    "id": "pay_abc123",
    "amount": 10000,
    "status": "pending",
    "qr_image_url": "https://...",
    "balance_before": 500000
  }
}
```

**Python:**
```python
import requests
url = "https://orkut.nickystore.my.id/api/payment/create"
headers = { "x-api-key": "API_KEY_ANDA", "Content-Type": "application/json" }
body = { "amount": 10000 }
r = requests.post(url, json=body, headers=headers)
payment = r.json()["payment"]
print("Payment ID:", payment["id"])
print("QR Image:", payment["qr_image_url"])
```

**JavaScript (fetch):**
```javascript
const res = await fetch("https://orkut.nickystore.my.id/api/payment/create", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-api-key": "API_KEY_ANDA" },
  body: JSON.stringify({ amount: 10000 })
});
const data = await res.json();
console.log("Payment ID:", data.payment.id);
console.log("QR Image:", data.payment.qr_image_url);
```

**cURL:**
```bash
curl -X POST "https://orkut.nickystore.my.id/api/payment/create" \
  -H "x-api-key: API_KEY_ANDA" \
  -H "Content-Type: application/json" \
  -d '{"amount": 10000}'
```

---

### 4. Withdraw QRIS ke Saldo Utama

Menarik saldo QRIS ke saldo utama akun OrderKuota.

**POST** `https://orkut.nickystore.my.id/api/orkut/withdraw`

| Parameter | Tipe | Deskripsi |
|-----------|------|-----------|
| `amount` | number | Nominal withdraw (kelipatan Rp 1.000) |
| **Auth** | | Header `x-api-key` |

Request:
```json
{ "amount": 50000 }
```

Response:
```json
{ "success": true, "data": { "results": { ... } } }
```

**Python:**
```python
import requests
url = "https://orkut.nickystore.my.id/api/orkut/withdraw"
headers = { "x-api-key": "API_KEY_ANDA", "Content-Type": "application/json" }
body = { "amount": 50000 }
r = requests.post(url, json=body, headers=headers)
print(r.json())
```

**JavaScript (fetch):**
```javascript
const res = await fetch("https://orkut.nickystore.my.id/api/orkut/withdraw", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-api-key": "API_KEY_ANDA" },
  body: JSON.stringify({ amount: 50000 })
});
const data = await res.json();
console.log(data);
```

**cURL:**
```bash
curl -X POST "https://orkut.nickystore.my.id/api/orkut/withdraw" \
  -H "x-api-key: API_KEY_ANDA" \
  -H "Content-Type: application/json" \
  -d '{"amount": 50000}'
```

---

### 5. Cek Status Pembayaran

Memeriksa status payment berdasarkan ID. Auto-check: jika masih pending, sistem akan cek saldo QRIS dulu sebelum return.

**POST** `https://orkut.nickystore.my.id/api/payment/check/:id`

| Parameter | Tipe | Deskripsi |
|-----------|------|-----------|
| `:id` | string (path) | ID payment yang didapat dari create payment |
| **Auth** | | Header `x-api-key` |

Response:
```json
{
  "success": true,
  "payment": {
    "id": "pay_abc123",
    "amount": 10000,
    "status": "succeed",
    "qr_image_url": "https://...",
    "balance_before": 500000,
    "balance_after": 510000
  },
  "increase": 10000
}
```

**Python:**
```python
import requests
payment_id = "pay_abc123"
url = f"https://orkut.nickystore.my.id/api/payment/check/{payment_id}"
headers = { "x-api-key": "API_KEY_ANDA", "Content-Type": "application/json" }
r = requests.post(url, headers=headers)
payment = r.json()["payment"]
print("Status:", payment["status"])
print("Nominal:", payment["amount"])
```

**JavaScript (fetch):**
```javascript
const paymentId = "pay_abc123";
const res = await fetch(`https://orkut.nickystore.my.id/api/payment/check/${paymentId}`, {
  method: "POST",
  headers: { "x-api-key": "API_KEY_ANDA", "Content-Type": "application/json" }
});
const data = await res.json();
console.log("Status:", data.payment.status);
```

**cURL:**
```bash
curl -X POST "https://orkut.nickystore.my.id/api/payment/check/pay_abc123" \
  -H "x-api-key: API_KEY_ANDA" \
  -H "Content-Type: application/json"
```

---

### 6. Withdraw QRIS via Bot (API Key)

Menarik saldo QRIS ke saldo utama menggunakan API Key (untuk bot WhatsApp / aplikasi eksternal).

**POST** `https://orkut.nickystore.my.id/api/bot/withdraw`

| Parameter | Tipe | Deskripsi |
|-----------|------|-----------|
| `amount` | number | Nominal withdraw (kelipatan Rp 1.000) |
| **Auth** | | Header `x-api-key` |

Request:
```json
{ "amount": 50000 }
```

Response:
```json
{ "success": true, "data": { "results": { ... } } }
```

**Python:**
```python
import requests
url = "https://orkut.nickystore.my.id/api/bot/withdraw"
headers = { "x-api-key": "API_KEY_ANDA", "Content-Type": "application/json" }
body = { "amount": 50000 }
r = requests.post(url, json=body, headers=headers)
print(r.json())
```

**JavaScript (fetch):**
```javascript
const res = await fetch("https://orkut.nickystore.my.id/api/bot/withdraw", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-api-key": "API_KEY_ANDA" },
  body: JSON.stringify({ amount: 50000 })
});
const data = await res.json();
console.log(data);
```

**cURL:**
```bash
curl -X POST "https://orkut.nickystore.my.id/api/bot/withdraw" \
  -H "x-api-key: API_KEY_ANDA" \
  -H "Content-Type: application/json" \
  -d '{"amount": 50000}'
```

---

**Tips:** Gunakan API Key via header `x-api-key` untuk semua endpoint. Semua nominal dalam Rupiah (integer).

---

© 2026 Paymet Gateway — Unofficial OrderKuota API Client. [Beranda](/) - [Dashboard](/dashboard) - [Kembali ke atas](#)
