const test = require("node:test");
const assert = require("node:assert/strict");
const { resolveSelfJid, buildSelfMenuMessage } = require("../src/lib/selfMenu");

test("resolveSelfJid prefers the LID address over the phone JID", () => {
  const jid = resolveSelfJid(
    { me: { lid: "123456@lid", id: "6281000000000@s.whatsapp.net" } },
    { id: "6281000000000@s.whatsapp.net" }
  );
  assert.equal(jid, "123456@lid");
});

test("resolveSelfJid strips a device suffix from an LID", () => {
  assert.equal(resolveSelfJid({ me: { lid: "123456:7@lid" } }, {}), "123456@lid");
});

test("resolveSelfJid falls back to the phone JID when no LID is present", () => {
  assert.equal(
    resolveSelfJid({ me: { id: "6281000000000@s.whatsapp.net" } }, {}),
    "6281000000000@s.whatsapp.net"
  );
});

test("resolveSelfJid returns null when no usable address exists", () => {
  assert.equal(resolveSelfJid({}, {}), null);
});

test("buildSelfMenuMessage builds a self-chat context for the real menu command", () => {
  const message = buildSelfMenuMessage("123456@lid", "Owner");
  assert.equal(message.from, "123456@lid");
  assert.equal(message.sender, "123456@lid");
  assert.equal(message.key.remoteJid, "123456@lid");
  assert.equal(message.pushName, "Owner");
  assert.equal(message.isBaileys, false);
  assert.deepEqual(message.message, { conversation: ".menu" });
});
