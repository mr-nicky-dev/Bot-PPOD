/**
 * Interactive message helper — like Elaina Payment's sendIAMessage
 * Supports: single_select, quick_reply, cta_url, cta_copy
 * Uses @ms-nicky/baileys only
 */
const { generateWAMessageFromContent, prepareWAMessageMedia } = require("@ms-nicky/baileys/lib/Utils");

/**
 * Send an interactive native-flow message.
 *
 * Uses the viewOnceMessage envelope plus the <biz> native_flow node required by
 * WA Web when relaying interactive buttons directly.
 *
 * @param {object} sock - Baileys socket
 * @param {string} jid - Remote JID
 * @param {Array} buttons - Button array [{ name, buttonParamsJson }]
 * @param {object} opts
 * @param {string} opts.text - Body text
 * @param {string} opts.footer - Footer text
 * @param {string} opts.title - Header title
 * @param {string|Buffer} [opts.image] - Image URL or Buffer
 * @param {object} [opts.quoted] - Quoted message
 * @param {Array} [opts.mentions] - Mentioned JIDs
 * @returns {Promise<object>} Sent message
 */
async function sendIA(sock, jid, buttons, opts = {}) {
  const {
    text = "",
    footer = "",
    title = "",
    image,
    quoted,
    mentions = [],
  } = opts;

  const interactiveMessage = {
    body: { text: text || " " },
    footer: { text: footer || global.namaBot || "" },
    header: {
      title: title || "",
      hasMediaAttachment: false,
    },
    nativeFlowMessage: {
      buttons,
      // WA Web renders native-flow payloads with version <= 1.
      messageVersion: 1,
    },
    contextInfo: {
      mentionedJid: Array.isArray(mentions) ? mentions : [],
    },
  };

  if (image) {
    try {
      const media = await prepareWAMessageMedia(
        { image: typeof image === "string" ? { url: image } : image },
        { upload: sock.waUploadToServer }
      );
      interactiveMessage.header.hasMediaAttachment = true;
      interactiveMessage.header.imageMessage = media.imageMessage;
    } catch (_) {
      // Text-only fallback when media upload fails.
    }
  }

  const userJid = sock.user?.id || sock.authState?.creds?.me?.id;
  const safeQuoted = quoted?.message ? quoted : undefined;

  const msg = await generateWAMessageFromContent(
    jid,
    {
      viewOnceMessage: {
        message: {
          messageContextInfo: {
            deviceListMetadata: {},
            deviceListMetadataVersion: 2,
          },
          interactiveMessage,
        },
      },
    },
    { userJid, quoted: safeQuoted }
  );

  // relayMessage bypasses sendMessage, so the <biz> node must be injected
  // explicitly or WA Web ignores every native-flow button.
  const additionalNodes = [
    {
      tag: "biz",
      attrs: {},
      content: [
        {
          tag: "interactive",
          attrs: { type: "native_flow", v: "1" },
          content: [{ tag: "native_flow", attrs: { name: "mixed", v: "9" } }],
        },
      ],
    },
  ];

  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id, additionalNodes });
  return msg;
}

/**
 * Quick helpers for common button types
 */
function singleSelect(title, sections) {
  return {
    name: "single_select",
    buttonParamsJson: JSON.stringify({ title, sections }),
  };
}

function quickReply(displayText, id) {
  return {
    name: "quick_reply",
    buttonParamsJson: JSON.stringify({ display_text: displayText, id }),
  };
}

function ctaUrl(displayText, url) {
  return {
    name: "cta_url",
    buttonParamsJson: JSON.stringify({ display_text: displayText, url, merchant_url: url }),
  };
}

function ctaCopy(displayText, copyCode) {
  return {
    name: "cta_copy",
    buttonParamsJson: JSON.stringify({ display_text: displayText, copy_code: copyCode }),
  };
}

module.exports = { sendIA, singleSelect, quickReply, ctaUrl, ctaCopy };
