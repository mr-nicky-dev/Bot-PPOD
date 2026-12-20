const test = require("node:test");
const assert = require("node:assert/strict");
const { sendRealMenu } = require("../src/lib/selfMenu");

test("the real menu command emits the original single_select menu (render-safe)", async () => {
  const jid = "123456@lid";
  const sent = [];

  const menuCommand = require("../src/commands/menu");
  global.db = {
    users: [{ jid, last_greeting: Date.now(), balance: 12500 }],
    setting: {},
  };
  global.tipeDatabase = "json";
  global.pathDatabase = "/nonexistent/menu-test-database.json";
  global.versi = "test";
  global.versiWa = "2.3000.0";
  global.prefix = ".";
  global.namaBot = "Test Bot";
  global.MenuMsg = "Halo +name";
  global.MenuFoto = undefined;
  global.nomorOwner = "6281000000000";

  const sock = {
    user: { id: jid },
    sendMessage: async (to, payload) => {
      sent.push({ to, payload });
      return { key: { id: "plain-test" } };
    },
    relayMessage: async (to, message, opts) => {
      sent.push({ to, message, opts });
      return { key: { id: opts?.messageId } };
    },
    waUploadToServer: async () => {
      throw new Error("no upload expected for this test");
    },
  };

  const commands = new Map([
    ["menu", menuCommand],
    ["help", menuCommand],
    [
      "product",
      {
        name: "product",
        category: "PPOB",
        description: "Product test",
        execute: async () => {},
      },
    ],
  ]);

  const result = await sendRealMenu(sock, commands, jid, "Tester");

  assert.equal(result?.key?.remoteJid, jid);
  const interactive = sent.find(
    (entry) => entry.message?.viewOnceMessage?.message?.interactiveMessage
  );
  assert.ok(interactive, "no wrapped interactiveMessage was relayed");
  assert.equal(interactive.to, jid);

  const card = interactive.message.viewOnceMessage.message.interactiveMessage;
  const buttons = card.nativeFlowMessage.buttons;
  assert.equal(buttons.length, 1);
  assert.equal(buttons[0].name, "single_select");

  const params = JSON.parse(buttons[0].buttonParamsJson);
  const rows = params.sections.flatMap((section) => section.rows);
  assert.ok(rows.some((row) => row.id === ".menu ppob"), "PPOB category row missing");
  assert.ok(rows.some((row) => row.id === ".menu general"), "General category row missing");
  assert.match(card.body.text, /Halo Tester/);
  assert.match(card.body.text, /wa\.me\/6281000000000/);
});
