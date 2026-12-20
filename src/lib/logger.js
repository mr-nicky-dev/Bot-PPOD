/**
 * @file src/lib/logger.js
 * @module logger
 * @description Helper/library internal bot; cek dependensi pemanggil sebelum mengubah signature.
 */
require("../../settings");
const chalk = require("chalk");
const util = require("util");
const fs = require("fs");
const path = require("path");

const levelOrder = ["trace", "debug", "info", "warn", "error", "fatal"];

const levelStyles = {
  trace: chalk.gray,
  debug: chalk.blue,
  info: chalk.green,
  warn: chalk.yellow,
  error: chalk.red,
  fatal: chalk.redBright,
};

const logDir = path.resolve(__dirname, "../../logs");
const logFile = path.join(logDir, "bot.log");
const maxLogBytes = 5 * 1024 * 1024;
const ansiPattern = /\u001b\[[0-9;]*m/g;

function appendToFile(levelLabel, msg) {
  try {
    fs.mkdirSync(logDir, { recursive: true });
    if (fs.existsSync(logFile) && fs.statSync(logFile).size > maxLogBytes) {
      const previousLog = `${logFile}.1`;
      try { fs.rmSync(previousLog, { force: true }); } catch (_) {}
      fs.renameSync(logFile, previousLog);
    }
    const line = `${new Date().toISOString()} [${levelLabel}] ${msg.replace(ansiPattern, "")}\n`;
    fs.appendFileSync(logFile, line, { encoding: "utf8", mode: 0o600 });
  } catch (_) {}
}

function timestamp() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  const s = String(now.getSeconds()).padStart(2, "0");
  return chalk.gray(`${h}:${m}:${s}`);
}

function shouldLog(level) {
  if (!global.enableLog) return false;
  const minLevel = levelOrder.indexOf(global.logLevel || "info");
  const currentLevel = levelOrder.indexOf(level);
  return currentLevel >= minLevel;
}

function formatMsg(args) {
  if (args.length === 0) return "";
  if (args.length === 1) {
    const msg = args[0];
    if (typeof msg === "object" && msg !== null) {
      try { return JSON.stringify(msg); } catch { return util.inspect(msg); }
    }
    return String(msg);
  }
  const parts = [];
  for (const a of args) {
    if (typeof a === "object" && a !== null) {
      try { parts.push(JSON.stringify(a)); } catch { parts.push(util.inspect(a)); }
    } else {
      parts.push(String(a));
    }
  }
  return parts.join(" ");
}

function write(level, levelLabel, ...args) {
  if (!shouldLog(level)) return;
  const style = levelStyles[level];
  const msg = formatMsg(args);
  appendToFile(levelLabel, msg);
  console.log(`${timestamp()} ${style(`[${levelLabel}]`)} ${msg}`);
}

const log = {
  trace: (...args) => write("trace", "TRACE", ...args),
  debug: (...args) => write("debug", "DEBUG", ...args),
  info: (...args) => write("info", "INFO", ...args),
  warn: (...args) => write("warn", "WARN", ...args),
  error: (...args) => write("error", "ERROR", ...args),
  fatal: (...args) => write("fatal", "FATAL", ...args),

  raw: (msg) => {
    if (!global.enableLog) return;
    appendToFile("INFO", String(msg));
    console.log(msg);
  },

  child: () => log,
};

module.exports = log;
