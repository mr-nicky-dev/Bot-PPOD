/**
 * Helpers for rendering the script's real .menu card in the bot's own chat.
 *
 * The MCP self-test must use the same command implementation as a normal
 * `.menu` request, otherwise it only proves that a generic button can be sent.
 */

const SELF_JID_PATTERN = /^(\d+)(?::\d+)?@(lid|s\.whatsapp\.net)$/;

/**
 * Resolve the bot's own WhatsApp address, preferring the LID address used by
 * the active session.
 *
 * @param {object} creds - Baileys auth credentials.
 * @param {object} user - Baileys socket user state.
 * @returns {string|null} A normalized self JID, or null when unresolvable.
 */
function resolveSelfJid(creds = {}, user = {}) {
  const candidates = [creds?.me?.lid, creds?.me?.id, user?.id];
  for (const candidate of candidates) {
    const match = String(candidate || "").match(SELF_JID_PATTERN);
    if (match) return `${match[1]}@${match[2]}`;
  }
  return null;
}

/**
 * Build the minimal serialized-message shape needed by the real menu command.
 *
 * @param {string} jid - The bot's own JID.
 * @param {string} displayName - Name shown in the menu greeting/template.
 * @returns {object} Synthetic message context.
 */
function buildSelfMenuMessage(jid, displayName) {
  return {
    key: { remoteJid: jid, participant: jid, fromMe: false },
    from: jid,
    sender: jid,
    pushName: displayName || "User",
    isBaileys: false,
    // The menu command quotes the incoming message, so the synthetic context
    // must carry a real message body for Baileys' quoted-message builder.
    message: { conversation: ".menu" },
  };
}

/**
 * Send the real command-based menu into the bot's own chat.
 *
 * @param {object} sock - Connected Baileys socket.
 * @param {Map} commands - The live command registry from CommandHandler.
 * @param {string} jid - The bot's own JID.
 * @param {string} displayName - Name shown in the menu greeting/template.
 * @returns {Promise<object>} The sent menu message.
 */
async function sendRealMenu(sock, commands, jid, displayName) {
  const menuCommand = commands?.get?.("menu");
  if (!menuCommand?.execute) throw new Error("menu command is not loaded");
  const m = buildSelfMenuMessage(jid, displayName);
  return menuCommand.execute({ sock, m, args: [], commands });
}

module.exports = { resolveSelfJid, buildSelfMenuMessage, sendRealMenu };
