/**
 * @file src/lib/additional.js
 * @module additional
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
function calculateAdditional(amount, config) {
  if (!config || !config.type) {
    return { additional: 0, total: amount };
  }

  let additional = 0;

  switch (config.type) {
    case "nominal_fixed":
      additional = config.value || 0;
      break;

    case "nominal_random": {
      const min = config.min || 0;
      const max = config.max || 0;
      additional = Math.floor(Math.random() * (max - min + 1)) + min;
      break;
    }

    case "percent_fixed":
      additional = Math.floor(amount * ((config.value || 0) / 100));
      break;

    case "percent_random": {
      const pMin = config.min || 0;
      const pMax = config.max || 0;
      const pct = Math.random() * (pMax - pMin) + pMin;
      additional = Math.floor(amount * (pct / 100));
      break;
    }
  }

  return { additional, total: amount + additional };
}

module.exports = { calculateAdditional };