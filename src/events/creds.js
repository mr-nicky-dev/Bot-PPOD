module.exports = {
  name: "creds.update",
  async execute({ sock, update, saveCreds }) {
    if (saveCreds) {
      await saveCreds();
    }
  },
};
