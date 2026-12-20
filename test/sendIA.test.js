const test = require("node:test");
const assert = require("node:assert/strict");
const { sendIA, quickReply } = require("../src/lib/ia");

test("sendIA sends native-flow buttons in the wire format WhatsApp Web renders", async () => {
  const jid = "123456@lid";
  const sent = [];
  const sock = {
    user: { id: jid },
    relayMessage: async (to, message, opts) => {
      sent.push({ to, message, opts });
      return { key: { id: opts?.messageId } };
    },
  };

  await sendIA(sock, jid, [quickReply("☰ Menu", ".menu")], {
    text: "Menu test",
    footer: "Test Bot",
  });

  assert.equal(sent.length, 1);
  const relayed = sent[0].message;
  const inner = relayed?.viewOnceMessage?.message || relayed;
  const nativeFlow = inner.interactiveMessage?.nativeFlowMessage;

  // WA Web only renders native-flow payloads with version <= 1.
  assert.equal(nativeFlow?.messageVersion, 1);
  assert.equal(nativeFlow?.buttons?.[0]?.name, "quick_reply");

  // relayMessage bypasses sendMessage, so the <biz> node must be injected
  // explicitly or WA Web ignores every native-flow button.
  const biz = (sent[0].opts?.additionalNodes || []).find((node) => node.tag === "biz");
  assert.ok(biz, "missing <biz> node for native-flow buttons");
  const interactiveNode = biz.content?.[0];
  assert.equal(interactiveNode?.tag, "interactive");
  assert.equal(interactiveNode?.attrs?.type, "native_flow");
  assert.equal(interactiveNode?.attrs?.v, "1");
  assert.equal(interactiveNode?.content?.[0]?.tag, "native_flow");
  assert.equal(interactiveNode?.content?.[0]?.attrs?.name, "mixed");
  assert.equal(interactiveNode?.content?.[0]?.attrs?.v, "9");
});
