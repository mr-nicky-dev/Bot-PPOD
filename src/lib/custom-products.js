/**
 * @file src/lib/custom-products.js
 * @module custom-products
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
const customProducts = [
  {
    kode: "ASISTEN",
    keterangan: "Elaina Asisten",
    produk: "Elaina Asisten",
    kategori: "BUY SCRIPT",
    harga: 1,
    harga_jual: 1,
    status: "1",
    custom: true,
  },
];

function injectCustomProducts() {
  if (!global.db?.setting?.product) return;
  const existing = global.db.setting.product;
  customProducts.forEach(cp => {
    const idx = existing.findIndex(p => p.kode === cp.kode);
    if (idx === -1) existing.push(cp);
  });
}

function isCustomProduct(kode) {
  return customProducts.some(cp => cp.kode === kode);
}

module.exports = { injectCustomProducts, isCustomProduct, customProducts };