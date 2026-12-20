/**
 * @file src/events/creds.js
 * @event creds
 * @description Event handler Baileys; pastikan payload dan nama event sesuai listener di src/index.js.
 */
module.exports = {
  name: "creds.update",
  async execute({ sock, update, saveCreds }) {
    if (saveCreds) {
      await saveCreds();
    }
  },
};
