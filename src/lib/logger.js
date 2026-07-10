require("../../settings");
const chalk = require("chalk");
const util = require("util");

const levelOrder = ["trace", "debug", "info", "warn", "error", "fatal"];

const levelStyles = {
  trace: chalk.gray,
  debug: chalk.blue,
  info: chalk.green,
  warn: chalk.yellow,
  error: chalk.red,
  fatal: chalk.redBright,
};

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
    console.log(msg);
  },

  child: () => log,
};

module.exports = log;
