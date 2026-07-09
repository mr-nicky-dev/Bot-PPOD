require("../../settings");
const chalk = require("chalk");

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

function shouldLog() {
  return global.enableLog;
}

function write(level, levelLabel, msg) {
  if (!shouldLog()) return;
  const style = levelStyles[level];
  console.log(`${timestamp()} ${style(`[${levelLabel}]`)} ${msg}`);
}

const log = {
  trace: (msg) => write("trace", "TRACE", msg),
  debug: (msg) => write("debug", "DEBUG", msg),
  info: (msg) => write("info", "INFO", msg),
  warn: (msg) => write("warn", "WARN", msg),
  error: (msg) => write("error", "ERROR", msg),
  fatal: (msg) => write("fatal", "FATAL", msg),

  raw: (msg) => {
    if (!shouldLog()) return;
    console.log(msg);
  },
};

module.exports = log;
