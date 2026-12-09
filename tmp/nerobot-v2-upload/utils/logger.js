const os = require('os');
const { toSmallCaps } = require('./format');
const stringWidth = require('string-width');

const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',

  white: '\x1b[38;2;255;255;255m',
  yellow: '\x1b[38;2;249;226;175m',
  lightYellow: '\x1b[38;2;254;240;138m',
  lightBlue: '\x1b[38;2;116;199;236m',
  cyan: '\x1b[38;2;137;220;235m',
  orange: '\x1b[38;2;250;179;135m',
  deepOrange: '\x1b[38;2;254;100;11m',
  dark: '\x1b[38;2;17;17;27m',
  slate: '\x1b[38;2;69;71;90m',
  muted: '\x1b[38;2;166;173;200m',

  bgSlate: '\x1b[48;2;49;50;68m',
  bgOrange: '\x1b[48;2;254;110;20m',
  bgLightBlue: '\x1b[48;2;116;199;236m',
  bgYellow: '\x1b[48;2;249;226;175m',
};

const P_RIGHT = '\uE0B0';

function getTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

function getMemInfo() {
  const total = os.totalmem();
  const free = os.freemem();
  const used = total - free;
  const pct = Math.round((used / total) * 100);
  const usedGB = (used / (1024 ** 3)).toFixed(1);
  const totalGB = (total / (1024 ** 3)).toFixed(0);
  return { pct, usedGB, totalGB };
}

const logger = {
  colors: c,
  getMemInfo,

  command(cmdName, user, location) {
    const time = getTimeStr();
    const timeShort = time.slice(0, 5);

    const timeBadge = `${c.bgSlate}${c.yellow} ${time} `;
    const sepTime = `${c.slate}${c.bgOrange}${P_RIGHT}`;
    const userBadge = `${c.bgOrange}${c.dark}${c.bold} 👤 ${String(user).trim()}  `;
    const sepUser = `${c.deepOrange}\x1b[49m${P_RIGHT}${c.reset}`;
    const line1 = ` ${timeBadge}${sepTime}${userBadge}${sepUser}`;

    const locText = location ? ` ${c.muted}(${toSmallCaps(location)})${c.reset}` : '';
    const line2 = ` ${c.lightBlue}╰─> ${c.orange}♡ ${c.yellow}${timeShort} ${c.slate}| ${c.lightYellow}# ${c.white}${c.bold}${cmdName}${c.reset}${locText}`;

    console.log(`\n${line1}\n${line2}`);
  },

  info(tag, msg) {
    const time = getTimeStr();
    console.log(` ${c.lightBlue}[${time}]${c.reset} ${c.yellow}${toSmallCaps(tag)}${c.reset} : ${c.white}${msg}${c.reset}`);
  },

  warn(msg) {
    const time = getTimeStr();
    console.log(` ${c.orange}[${time}] ⚠️ ${toSmallCaps('warn')}${c.reset} : ${c.yellow}${msg}${c.reset}`);
  },

  error(msg, err = '') {
    const time = getTimeStr();
    console.log(` ${c.orange}[${time}] ❌ ${toSmallCaps('error')}${c.reset} : ${c.white}${msg} ${err ? (err.message || err) : ''}${c.reset}`);
  },

  banner(client = {}) {
    const mem = getMemInfo();
    const ping = client.ws?.ping >= 0 ? `${client.ws.ping}ms` : '302ms';
    const cmds = client.commands?.size || 71;
    const servers = client.guilds?.cache?.size || 0;
    const tag = client.user?.tag || 'ɴᴇʀᴏ ʙᴏᴛ#1407';
    const port = process.env.PORT || 3000;

    const BOX_WIDTH = 66;
    const borderLine = '─'.repeat(BOX_WIDTH + 4);

    const padIndent = ' '.repeat(Math.floor((BOX_WIDTH + 4 - 39) / 2));
    const ascii = [
      `${padIndent}${c.orange} _  _ ___ ___  ___    ___  ___ _____ ${c.reset}`,
      `${padIndent}${c.lightYellow}| \\| | __| _ \\/ _ \\  | _ )/ _ \\_   _|${c.reset}`,
      `${padIndent}${c.yellow}| .\` | _||   / (_) | | _ \\ (_) || |  ${c.reset}`,
      `${padIndent}${c.lightBlue}|_|\\_|___|_|_\\\\___/  |___/\\___/ |_|  ${c.reset}`,
    ];

    console.log('\n' + ascii.join('\n') + '\n');

    const makeRow = (content) => {
      const len = stringWidth(content);
      const pad = Math.max(0, BOX_WIDTH - len);
      return `${c.lightBlue}│${c.reset}  ${content}${' '.repeat(pad)}  ${c.lightBlue}│${c.reset}`;
    };

    const makeCenteredRow = (content) => {
      const len = stringWidth(content);
      const totalPad = Math.max(0, BOX_WIDTH - len);
      const padLeft = Math.floor(totalPad / 2);
      const padRight = totalPad - padLeft;
      return `${c.lightBlue}│${c.reset}  ${' '.repeat(padLeft)}${content}${' '.repeat(padRight)}  ${c.lightBlue}│${c.reset}`;
    };

    console.log(`${c.lightBlue}┌${borderLine}┐${c.reset}`);
    console.log(makeCenteredRow(`${c.bold}${c.lightYellow}${toSmallCaps('nero bot system dashboard')}${c.reset}`));
    console.log(`${c.lightBlue}├${borderLine}┤${c.reset}`);
    console.log(makeRow(`${c.orange}${toSmallCaps('bot tag')}${c.reset}    : ${c.white}${c.bold}${tag}${c.reset}`));
    console.log(makeRow(`${c.orange}${toSmallCaps('status')}${c.reset}     : ${c.lightYellow}${toSmallCaps('online')}${c.reset} ${c.muted}(${toSmallCaps('latency')}: ${c.white}${ping}${c.muted})${c.reset}`));
    console.log(makeRow(`${c.orange}${toSmallCaps('servers')}${c.reset}    : ${c.white}${servers} ${toSmallCaps('guilds')}${c.reset}   ${c.slate}|${c.reset}   ${c.orange}${toSmallCaps('commands')}${c.reset} : ${c.white}${cmds} ${toSmallCaps('loaded')}${c.reset}`));
    console.log(makeRow(`${c.orange}${toSmallCaps('dashboard')}${c.reset}  : ${c.cyan}http://localhost:${port}${c.reset}`));
    console.log(makeRow(`${c.orange}${toSmallCaps('system ram')}${c.reset} : ${c.white}${mem.pct}% (${mem.usedGB}/${mem.totalGB} ɢʙ)${c.reset}   ${c.slate}|${c.reset}   ${c.orange}${toSmallCaps('node.js')}${c.reset}  : ${c.white}${process.version}${c.reset}`));
    console.log(`${c.lightBlue}└${borderLine}┘${c.reset}`);
  }
};

module.exports = logger;
