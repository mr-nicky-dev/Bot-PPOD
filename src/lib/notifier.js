/**
 * @file src/lib/notifier.js
 * @module notifier
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
const { texted } = require("./helper");

class Notifier {
  constructor(client, verbose = false) {
    this.client = client;
    this.verbose = verbose;
    this.recurringIntervalId = null;
    this._checkingPremium = false;
  }

  async _checkPremiumAndRent() {
    if (this._checkingPremium) return;
    this._checkingPremium = true;

    try {
      const data = global.db;
      const now = Date.now();
      const day = 86400000;

      const premiumUsers = (data.users || []).filter(v => v.premium).sort((a, b) => a.expired - b.expired);

      for (const user of premiumUsers) {
        const timeLeft = user.expired - now;
        const daysLeft = Math.ceil(timeLeft / day);

        if (daysLeft > 0 && daysLeft <= 3 && user.lastnotified !== daysLeft) {
          if (data.setting.notifier) {
            await this.client.sendMessage(user.jid, { text: texted("italic", "⚠ Your premium access will expire in " + daysLeft + " day(s).") });
            user.lastnotified = daysLeft;
          }
        } else if (daysLeft <= 0) {
          Object.assign(user, { premium: false, expired: 0, limit: 0, lastnotified: 0 });
          if (data.setting.notifier) {
            await this.client.sendMessage(user.jid, { text: texted("italic", "⚠ Your premium package has expired.") });
          }
        }
      }

      const rentedGroups = (data.groups || []).filter(v => v.expired > 0).sort((a, b) => a.expired - b.expired);

      for (const group of rentedGroups) {
        const timeLeft = group.expired - now;
        const daysLeft = Math.ceil(timeLeft / day);

        if (daysLeft > 0 && daysLeft <= 3 && group.lastnotified !== daysLeft) {
          const participants = (await this.client.groupMetadata(group.jid))?.participants || [];
          if (data.setting.notifier) {
            await this.client.sendMessage(group.jid, {
              text: texted("italic", "⚠ Bot's active period for this group will expire in " + daysLeft + " day(s)."),
              mentions: participants.map(p => p.id),
            });
            group.lastnotified = daysLeft;
          }
        } else if (daysLeft <= 0) {
          const participants = (await this.client.groupMetadata(group.jid))?.participants || [];
          if (data.setting.notifier) {
            await this.client.sendMessage(group.jid, {
              text: texted("italic", "⚠ Bot's active period for this group has expired."),
              mentions: participants.map(p => p.id),
            });
          }
          await this.client.groupLeave(group.jid);
          const idx = data.groups.indexOf(group);
          if (idx !== -1) data.groups.splice(idx, 1);
        }
      }
    } catch (e) {
      if (this.verbose) console.error("Error during premium/rent check:", e);
    } finally {
      this._checkingPremium = false;
    }
  }

  start(recurringIntervalSec = 15) {
    const runRecurringTasks = () => this._checkPremiumAndRent();
    runRecurringTasks();
    this.recurringIntervalId = setInterval(runRecurringTasks, recurringIntervalSec * 1000);
    if (this.verbose) console.log("Premium/Rent check started, running every " + recurringIntervalSec + " seconds.");
  }

  stop() {
    if (this.recurringIntervalId) {
      clearInterval(this.recurringIntervalId);
      this.recurringIntervalId = null;
    }
    if (this.verbose) console.log("Premium/Rent check stopped.");
  }
}

module.exports = Notifier;