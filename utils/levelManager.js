const fs = require('fs');
const path = require('path');

const LEVELS_PATH = path.join(__dirname, '../data/levels.json');
const MESSAGE_COOLDOWN_MS = 45 * 1000;
const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;

let cache = null;
let saveTimer = null;
const messageCooldowns = new Map();
const voiceSessions = new Map();

function ensureStore() {
  if (cache) return cache;
  try {
    if (fs.existsSync(LEVELS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LEVELS_PATH, 'utf8'));
      cache = {
        guilds: parsed.guilds || {},
        global: parsed.global || {}
      };
      return cache;
    }
  } catch (err) {
    console.error('[LEVEL] Gagal membaca data levels.json:', err);
  }
  cache = { guilds: {}, global: {} };
  return cache;
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const store = ensureStore();
      fs.mkdirSync(path.dirname(LEVELS_PATH), { recursive: true });
      fs.writeFileSync(LEVELS_PATH, JSON.stringify(store, null, 2));
    } catch (err) {
      console.error('[LEVEL] Gagal menyimpan levels.json:', err);
    }
  }, 1000);
}

function xpForLevel(level) {
  return 5 * (level * level) + 50 * level + 100;
}

function getLevelProgress(totalXp = 0) {
  let xp = Math.max(0, Math.floor(totalXp));
  let level = 0;

  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level++;
  }

  const neededXp = xpForLevel(level);
  const pct = neededXp > 0 ? Math.min(100, Math.floor((xp / neededXp) * 100)) : 0;

  return {
    level,
    currentXp: xp,
    neededXp,
    totalXp: Math.max(0, Math.floor(totalXp)),
    pct
  };
}

function getOrCreateEntry(container, key) {
  if (!container[key]) {
    container[key] = {
      xp: 0,
      messages: 0,
      voiceSeconds: 0,
      lastDailyAt: 0,
      dailyStreak: 0,
      username: '',
      avatar: ''
    };
  }
  return container[key];
}

function addXp(guildId, user, xpAmount, opts = {}) {
  if (!user || user.bot) return { leveledUp: false };
  const store = ensureStore();
  const userId = user.id;

  const globalEntry = getOrCreateEntry(store.global, userId);
  const oldGlobalLevel = getLevelProgress(globalEntry.xp).level;
  globalEntry.xp += xpAmount;
  if (opts.isMessage) globalEntry.messages += 1;
  if (opts.voiceSeconds) globalEntry.voiceSeconds += opts.voiceSeconds;
  if (user.username) globalEntry.username = user.username;
  if (typeof user.displayAvatarURL === 'function') {
    globalEntry.avatar = user.displayAvatarURL({ extension: 'png', size: 256 });
  }

  let leveledUp = false;
  let oldLevel = oldGlobalLevel;
  let newLevel = oldGlobalLevel;

  if (guildId) {
    if (!store.guilds[guildId]) store.guilds[guildId] = {};
    const guildEntry = getOrCreateEntry(store.guilds[guildId], userId);
    const oldGuildLevel = getLevelProgress(guildEntry.xp).level;
    guildEntry.xp += xpAmount;
    if (opts.isMessage) guildEntry.messages += 1;
    if (opts.voiceSeconds) guildEntry.voiceSeconds += opts.voiceSeconds;
    if (user.username) guildEntry.username = user.username;
    if (globalEntry.avatar) guildEntry.avatar = globalEntry.avatar;

    const currentGuildLevel = getLevelProgress(guildEntry.xp).level;
    oldLevel = oldGuildLevel;
    newLevel = currentGuildLevel;
    if (currentGuildLevel > oldGuildLevel) {
      leveledUp = true;
    }
  }

  scheduleSave();
  return { leveledUp, oldLevel, newLevel };
}

function handleMessageXp(message) {
  if (!message || !message.guild || !message.author || message.author.bot) return null;

  const key = `${message.guild.id}:${message.author.id}`;
  const now = Date.now();
  const last = messageCooldowns.get(key) || 0;
  if (now - last < MESSAGE_COOLDOWN_MS) return null;

  messageCooldowns.set(key, now);
  const gained = 15 + Math.floor(Math.random() * 11);
  return addXp(message.guild.id, message.author, gained, { isMessage: true });
}

function handleVoiceStateXp(oldState, newState) {
  const member = newState?.member || oldState?.member;
  if (!member || member.user?.bot) return;

  const key = `${member.guild.id}:${member.id}`;
  const wasInChannel = Boolean(oldState?.channelId);
  const isInChannel = Boolean(newState?.channelId);

  if (!wasInChannel && isInChannel) {
    voiceSessions.set(key, {
      guildId: member.guild.id,
      user: member.user,
      joinedAt: Date.now()
    });
    return;
  }

  if (wasInChannel && !isInChannel) {
    const session = voiceSessions.get(key);
    voiceSessions.delete(key);
    if (!session) return;

    const elapsedSec = Math.floor((Date.now() - session.joinedAt) / 1000);
    if (elapsedSec >= 30) {
      const gainedXp = Math.max(5, Math.floor(elapsedSec / 60) * 10);
      addXp(session.guildId, member.user, gainedXp, { voiceSeconds: elapsedSec });
    }
  }
}

function flushActiveVoiceXp() {
  const now = Date.now();
  for (const [key, session] of voiceSessions.entries()) {
    const elapsedSec = Math.floor((now - session.joinedAt) / 1000);
    if (elapsedSec >= 60) {
      const gainedXp = Math.floor(elapsedSec / 60) * 10;
      addXp(session.guildId, session.user, gainedXp, { voiceSeconds: elapsedSec });
      session.joinedAt = now;
    }
  }
}

function claimDaily(guildId, user) {
  const store = ensureStore();
  const globalEntry = getOrCreateEntry(store.global, user.id);
  const now = Date.now();
  const diff = now - (globalEntry.lastDailyAt || 0);

  if (diff < DAILY_COOLDOWN_MS) {
    return {
      ok: false,
      remainingMs: DAILY_COOLDOWN_MS - diff
    };
  }

  const keepStreak = globalEntry.lastDailyAt && diff < DAILY_COOLDOWN_MS * 2;
  globalEntry.dailyStreak = keepStreak ? (globalEntry.dailyStreak || 0) + 1 : 1;
  globalEntry.lastDailyAt = now;

  const bonus = Math.min(250, (globalEntry.dailyStreak - 1) * 25);
  const gainedXp = 150 + bonus;

  const xpResult = addXp(guildId, user, gainedXp);
  scheduleSave();

  return {
    ok: true,
    gainedXp,
    streak: globalEntry.dailyStreak,
    xpResult
  };
}

function sortEntries(obj) {
  return Object.entries(obj || {})
    .map(([userId, data]) => ({
      userId,
      xp: data.xp || 0,
      messages: data.messages || 0,
      voiceSeconds: data.voiceSeconds || 0,
      username: data.username || `User ${userId.slice(-4)}`,
      avatar: data.avatar || '',
      ...getLevelProgress(data.xp || 0)
    }))
    .sort((a, b) => b.xp - a.xp);
}

function getUserRankStats(guildId, userId) {
  const store = ensureStore();
  const serverList = sortEntries(store.guilds[guildId]);
  const globalList = sortEntries(store.global);

  const serverIndex = serverList.findIndex(e => e.userId === userId);
  const globalIndex = globalList.findIndex(e => e.userId === userId);

  const serverData = serverIndex >= 0 ? serverList[serverIndex] : { ...getLevelProgress(0), messages: 0, voiceSeconds: 0 };
  const globalData = globalIndex >= 0 ? globalList[globalIndex] : { ...getLevelProgress(0), messages: 0, voiceSeconds: 0 };

  return {
    server: {
      ...serverData,
      rank: serverIndex >= 0 ? serverIndex + 1 : serverList.length + 1
    },
    global: {
      ...globalData,
      rank: globalIndex >= 0 ? globalIndex + 1 : globalList.length + 1
    }
  };
}

function getServerLeaderboard(guildId, limit = 5) {
  const store = ensureStore();
  return sortEntries(store.guilds[guildId]).slice(0, limit);
}

function getGlobalLeaderboard(limit = 5) {
  const store = ensureStore();
  return sortEntries(store.global).slice(0, limit);
}

module.exports = {
  xpForLevel,
  getLevelProgress,
  addXp,
  handleMessageXp,
  handleVoiceStateXp,
  flushActiveVoiceXp,
  claimDaily,
  getUserRankStats,
  getServerLeaderboard,
  getGlobalLeaderboard
};
