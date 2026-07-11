/**
 * Interactive message helper — like Elaina Payment's sendIAMessage
 * Supports: single_select, quick_reply, cta_url, cta_copy
 * Uses @ms-nicky/baileys only
 */
const { generateWAMessageFromContent, prepareWAMessageMedia } = require("@ms-nicky/baileys/lib/Utils");

/**
 * Send an interactive message with native flow buttons.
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

  const interactiveMsg = {
    header: {
      title: title || undefined,
      hasMediaAttachment: false,
    },
    body: {
      text,
    },
    footer: {
      text: footer || global.namaBot || "",
    },
    nativeFlowMessage: {
      messageVersion: 3,
      buttons,
    },
    contextInfo: {
      mentionedJid: mentions,
    },
  };

  if (image) {
    try {
      const media = await prepareWAMessageMedia(
        { image: typeof image === "string" ? { url: image } : image },
        { upload: sock.waUploadToServer }
      );
      interactiveMsg.header.hasMediaAttachment = true;
      interactiveMsg.header.imageMessage = media.imageMessage;
    } catch (_) {}
  }

  const userJid = sock.user?.id || sock.authState?.creds?.me?.id;
  const msg = await generateWAMessageFromContent(jid, {
    interactiveMessage: interactiveMsg,
  }, { userJid, quoted });

  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id });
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
