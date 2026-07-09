/**
 * Serialize raw WhatsApp message to simplified format
 * @param {object} msg - Raw message object
 * @returns {object} Serialized message
 */
function serialize(msg) {
  if (!msg) return null;

  const m = {};

  m.key = msg.key || {};
  m.id = m.key.id || "";
  m.from = m.key.remoteJid || "";
  m.sender = m.key.participant || m.key.remoteJid || "";
  m.isGroup = m.from.endsWith("@g.us");
  m.isBaileys = m.id?.startsWith("BAE5");

  if (m.isGroup) {
    m.sender = m.key.participant || m.key.remoteJid;
  }

  if (msg.message) {
    const messageContent = getContent(msg.message);
    Object.assign(m, messageContent);
  }

  m.pushName = msg.pushName || "";
  m.messageTimestamp = msg.messageTimestamp
    ? new Date(msg.messageTimestamp * 1000)
    : new Date();

  return m;
}

/**
 * Extract content from message type
 * @param {object} message
 * @returns {object}
 */
function getContent(message) {
  const type = Object.keys(message)[0];
  const content = { type, text: "" };

  switch (type) {
    case "conversation":
      content.text = message.conversation || "";
      break;

    case "extendedTextMessage":
      content.text = message.extendedTextMessage?.text || "";
      break;

    case "imageMessage":
      content.text = message.imageMessage?.caption || "";
      content.image = true;
      content.mimetype = message.imageMessage?.mimetype;
      break;

    case "videoMessage":
      content.text = message.videoMessage?.caption || "";
      content.video = true;
      content.mimetype = message.videoMessage?.mimetype;
      break;

    case "audioMessage":
      content.audio = true;
      content.mimetype = message.audioMessage?.mimetype;
      content.seconds = message.audioMessage?.seconds;
      break;

    case "documentMessage":
      content.text = message.documentMessage?.caption || "";
      content.document = true;
      content.filename = message.documentMessage?.fileName;
      content.mimetype = message.documentMessage?.mimetype;
      break;

    case "stickerMessage":
      content.sticker = true;
      break;

    case "buttonsResponseMessage":
      content.text =
        message.buttonsResponseMessage?.selectedDisplayText || "";
      break;

    case "listResponseMessage":
      content.text = message.listResponseMessage?.singleSelectReply?.selectedRowId || "";
      break;

    case "templateButtonReplyMessage":
      content.text = message.templateButtonReplyMessage?.selectedDisplayText || "";
      break;

    default:
      content.text = "";
      break;
  }

  return content;
}

module.exports = { serialize, getContent };
