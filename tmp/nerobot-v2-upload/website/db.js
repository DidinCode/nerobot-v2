const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const dbPath = path.join(__dirname, '../web_database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    discordId TEXT UNIQUE,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT DEFAULT 'user'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS guild_configs (
    guildId TEXT PRIMARY KEY,
    ownerId TEXT,
    welcomeChannelId TEXT,
    welcomeBackgroundUrl TEXT,
    welcomeMessage TEXT,
    colorOverlayMain TEXT,
    colorOverlayBorder TEXT,
    colorBand TEXT,
    colorTextWelcome TEXT,
    colorTextUsername TEXT,
    colorTextMemberCount TEXT,
    colorTextGuildName TEXT,
    colorBorderGuildIconOuter TEXT,
    goodbyeEnabled INTEGER DEFAULT 0,
    goodbyeChannelId TEXT,
    goodbyeBackgroundUrl TEXT,
    goodbyeMessage TEXT,
    banEnabled INTEGER DEFAULT 0,
    banChannelId TEXT,
    banBackgroundUrl TEXT,
    banMessage TEXT,
    nitroEnabled INTEGER DEFAULT 0,
    nitroChannelId TEXT,
    nitroBackgroundUrl TEXT,
    nitroMessage TEXT
  )`);

  const addCol = (col, type) => {
    db.run(`ALTER TABLE guild_configs ADD COLUMN ${col} ${type}`, () => {});
  };
  const addUserCol = (col, type) => {
    db.run(`ALTER TABLE users ADD COLUMN ${col} ${type}`, () => {});
  };
  addUserCol('apiKey', "TEXT");
  addUserCol('apiHits', "INTEGER DEFAULT 0");
  addUserCol('apiLimit', "INTEGER DEFAULT 100");
  addUserCol('apiLastReset', "TEXT DEFAULT ''");
  addUserCol('apiUnlimitedUntil', "TEXT DEFAULT NULL");
  addUserCol('email', "TEXT DEFAULT ''");
  addUserCol('phone', "TEXT DEFAULT ''");

  const addDonationCol = (col, type) => {
    db.run(`ALTER TABLE donations ADD COLUMN ${col} ${type}`, () => {});
  };
  addDonationCol('discordId', "TEXT DEFAULT NULL");
  addDonationCol('userId', "INTEGER DEFAULT NULL");

  db.run(`UPDATE users SET apiKey = 'nero_' || lower(hex(randomblob(12))) WHERE apiKey IS NULL OR apiKey = ''`);
  db.run(`UPDATE users SET apiLimit = 100 WHERE apiLimit IS NULL`);
  db.run(`UPDATE users SET apiHits = 0 WHERE apiHits IS NULL`);
  addCol('welcomeFont', "TEXT DEFAULT 'Plus Jakarta Sans'");
  addCol('announcementJoin', "INTEGER DEFAULT 0");
  addCol('announcementLeave', "INTEGER DEFAULT 0");
  addCol('announcementBan', "INTEGER DEFAULT 0");
  addCol('announcementBoost', "INTEGER DEFAULT 0");
  addCol('announcementChannelId', "TEXT DEFAULT ''");
  addCol('announcementFont', "TEXT DEFAULT 'Inter'");
  addCol('botBio', "TEXT DEFAULT ''");
  addCol('welcomeEnabled', "INTEGER DEFAULT 1");
  addCol('announcementEnabled', "INTEGER DEFAULT 1");
  addCol('botEnabled', "INTEGER DEFAULT 1");
  addCol('structureEnabled', "INTEGER DEFAULT 1");

  addCol('goodbyeEnabled', "INTEGER DEFAULT 0");
  addCol('goodbyeChannelId', "TEXT");
  addCol('goodbyeBackgroundUrl', "TEXT");
  addCol('goodbyeMessage', "TEXT");

  addCol('banEnabled', "INTEGER DEFAULT 0");
  addCol('banChannelId', "TEXT");
  addCol('banBackgroundUrl', "TEXT");
  addCol('banMessage', "TEXT");

  addCol('nitroEnabled', "INTEGER DEFAULT 0");
  addCol('nitroChannelId', "TEXT");
  addCol('nitroBackgroundUrl', "TEXT");
  addCol('nitroMessage', "TEXT");

  addCol('ticketEnabled', "INTEGER DEFAULT 0");
  addCol('ticketCategoryId', "TEXT DEFAULT ''");
  addCol('ticketCategoryName', "TEXT DEFAULT 'TIKET SUPPORT'");
  addCol('ticketChannelId', "TEXT DEFAULT ''");
  addCol('ticketChannelName', "TEXT DEFAULT 'open-ticket'");
  addCol('ticketMessageId', "TEXT DEFAULT ''");
  addCol('ticketRoleId', "TEXT DEFAULT ''");
  addCol('ticketTitle', "TEXT DEFAULT 'Bantuan'");
  addCol('ticketMessage', "TEXT DEFAULT 'Untuk membuat tiket, silakan klik tombol Buat Tiket di bawah ini.'");
  addCol('ticketCounter', "INTEGER DEFAULT 0");

  db.run('DROP TABLE IF EXISTS verification_sessions');

  db.run(`CREATE TABLE IF NOT EXISTS guild_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guildId TEXT,
    channelId TEXT UNIQUE,
    userId TEXT,
    ticketNumber INTEGER,
    status TEXT DEFAULT 'OPEN',
    createdAt TEXT,
    closedAt TEXT,
    closedBy TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS donations (
    id TEXT PRIMARY KEY,
    donorName TEXT,
    donorMessage TEXT,
    baseAmount INTEGER,
    uniqueCode INTEGER,
    finalAmount INTEGER,
    status TEXT DEFAULT 'PENDING',
    createdAt TEXT,
    paidAt TEXT
  )`);
});

const generateRandomString = (length) => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const getTodayDateStr = () => {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
};

const ensureUserApiKey = (row) => {
  if (!row) return row;
  const today = getTodayDateStr();
  let needUpdate = false;
  if (!row.apiKey) {
    row.apiKey = 'nero_' + crypto.randomBytes(12).toString('hex');
    needUpdate = true;
  }
  if (row.apiLastReset !== today) {
    row.apiHits = 0;
    row.apiLastReset = today;
    needUpdate = true;
  }
  if (row.apiLimit == null) {
    row.apiLimit = 100;
    needUpdate = true;
  }
  if (needUpdate) {
    db.run(
      `UPDATE users SET apiKey = ?, apiHits = ?, apiLimit = ?, apiLastReset = ? WHERE id = ?`,
      [row.apiKey, row.apiHits, row.apiLimit, row.apiLastReset, row.id]
    );
  }
  return row;
};

const createUser = async (discordId, role = 'user') => {
  return new Promise(async (resolve, reject) => {
    db.get(`SELECT * FROM users WHERE discordId = ?`, [discordId], async (err, row) => {
      if (err) return reject(err);
      if (row) {
        ensureUserApiKey(row);
        return resolve({ username: row.username, password: null, exists: true, apiKey: row.apiKey });
      }

      const username = `user_${generateRandomString(6)}`;
      const rawPassword = generateRandomString(10);
      const hashedPassword = await bcrypt.hash(rawPassword, 10);
      const apiKey = 'nero_' + crypto.randomBytes(12).toString('hex');
      const today = getTodayDateStr();

      db.run(
        `INSERT INTO users (discordId, username, password, role, apiKey, apiHits, apiLimit, apiLastReset) VALUES (?, ?, ?, ?, ?, 0, 100, ?)`,
        [discordId, username, hashedPassword, role, apiKey, today],
        function (err) {
          if (err) return reject(err);
          resolve({ username, password: rawPassword, exists: false, apiKey });
        }
      );
    });
  });
};

const getUser = (username) => {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, row) => {
      if (err) reject(err);
      else resolve(ensureUserApiKey(row));
    });
  });
};

const getUserByApiKey = (apiKey) => {
  return new Promise((resolve, reject) => {
    if (!apiKey) return resolve(null);
    db.get(`SELECT * FROM users WHERE apiKey = ?`, [apiKey], (err, row) => {
      if (err) reject(err);
      else resolve(ensureUserApiKey(row));
    });
  });
};

const setUserRoleByDiscordId = (discordId, role) => {
  return new Promise((resolve, reject) => {
    db.run(`UPDATE users SET role = ? WHERE discordId = ?`, [role, discordId], function(err) {
      if (err) reject(err);
      else resolve(this.changes > 0);
    });
  });
};

const regenerateApiKey = (discordId) => {
  return new Promise((resolve, reject) => {
    const newApiKey = 'nero_' + crypto.randomBytes(12).toString('hex');
    db.run(
      `UPDATE users SET apiKey = ? WHERE discordId = ?`,
      [newApiKey, discordId],
      function (err) {
        if (err) reject(err);
        else resolve(newApiKey);
      }
    );
  });
};

const setCustomApiKey = (discordId, customKey) => {
  return new Promise((resolve, reject) => {
    if (!customKey || customKey.trim().length < 3) {
      return reject(new Error('API Key minimal 3 karakter!'));
    }
    const cleanKey = customKey.trim();
    if (cleanKey.length > 64) {
      return reject(new Error('API Key maksimal 64 karakter!'));
    }
    if (!/^[a-zA-Z0-9_\-]+$/.test(cleanKey)) {
      return reject(new Error('API Key hanya boleh berupa huruf, angka, garis bawah (_), atau strip (-) tanpa spasi!'));
    }

    db.get(`SELECT id FROM users WHERE apiKey = ? AND discordId != ?`, [cleanKey, discordId], (err, row) => {
      if (err) return reject(err);
      if (row) return reject(new Error('API Key tersebut sudah digunakan oleh akun lain. Silakan pilih API Key unik lainnya!'));

      db.run(
        `UPDATE users SET apiKey = ? WHERE discordId = ?`,
        [cleanKey, discordId],
        function (updateErr) {
          if (updateErr) return reject(updateErr);
          resolve(cleanKey);
        }
      );
    });
  });
};

const isEligibleForCustomKey = (user) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.apiLimit === -1) return true;
  if (user.apiUnlimitedUntil && new Date(user.apiUnlimitedUntil).getTime() > Date.now()) return true;
  return false;
};

const checkAndConsumeApiHit = (apiKey) => {
  return new Promise((resolve, reject) => {
    if (!apiKey) {
      return resolve({
        allowed: false,
        status: 401,
        message: 'API Key diperlukan. Cantumkan ?apikey=YOUR_KEY pada URL query atau header x-api-key.'
      });
    }

    db.get(`SELECT * FROM users WHERE apiKey = ?`, [apiKey], (err, rawRow) => {
      if (err) return reject(err);
      if (!rawRow) {
        return resolve({
          allowed: false,
          status: 403,
          message: 'API Key tidak valid atau tidak terdaftar di Nero Bot.'
        });
      }

      const row = ensureUserApiKey(rawRow);
      let hits = row.apiHits || 0;
      const today = getTodayDateStr();

      const isUnlimitedPermanent = (row.apiLimit === -1);
      const isUnlimitedTimeActive = row.apiUnlimitedUntil && (new Date(row.apiUnlimitedUntil).getTime() > Date.now());
      const isUnlimited = isUnlimitedPermanent || Boolean(isUnlimitedTimeActive);

      const nextHits = hits + 1;

      if (isUnlimited) {
        db.run(
          `UPDATE users SET apiHits = ?, apiLastReset = ? WHERE id = ?`,
          [nextHits, today, row.id],
          (updateErr) => {
            if (updateErr) return reject(updateErr);
            resolve({
              allowed: true,
              status: 200,
              hits: nextHits,
              limit: 'Unlimited',
              remaining: 'Unlimited',
              isUnlimited: true,
              unlimitedUntil: row.apiUnlimitedUntil || 'Permanent',
              user: { id: row.id, username: row.username, role: row.role, discordId: row.discordId }
            });
          }
        );
        return;
      }

      const limit = Number(row.apiLimit) || 100;
      if (hits >= limit) {
        return resolve({
          allowed: false,
          status: 429,
          hits,
          limit,
          remaining: 0,
          isUnlimited: false,
          message: `Limit harian API key kamu telah habis (${hits}/${limit} hit). Kuota akan direset otomatis setiap 00:00 WIB. Upgrade ke Unlimited selama 1 bulan dengan donasi min Rp 5.000 di http://localhost:3000/donate !`
        });
      }

      db.run(
        `UPDATE users SET apiHits = ?, apiLastReset = ? WHERE id = ?`,
        [nextHits, today, row.id],
        (updateErr) => {
          if (updateErr) return reject(updateErr);
          resolve({
            allowed: true,
            status: 200,
            hits: nextHits,
            limit,
            remaining: Math.max(0, limit - nextHits),
            isUnlimited: false,
            user: { id: row.id, username: row.username, role: row.role, discordId: row.discordId }
          });
        }
      );
    });
  });
};

const updateProfile = async (discordId, newUsername, newPassword, email, phone) => {
    return new Promise(async (resolve, reject) => {
      let query = `UPDATE users SET username = ?`;
      const params = [newUsername];
      if (email !== undefined && email !== null) {
        query += `, email = ?`;
        params.push(email);
      }
      if (phone !== undefined && phone !== null) {
        query += `, phone = ?`;
        params.push(phone);
      }
      if (newPassword) {
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        query += `, password = ?`;
        params.push(hashedPassword);
      }
      query += ` WHERE discordId = ?`;
      params.push(discordId);
      db.run(query, params, function(err) {
        if (err) reject(err); else resolve(true);
      });
    });
};

const updatePassword = async (discordId, newPassword) => {
  return new Promise(async (resolve, reject) => {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      db.run(`UPDATE users SET password = ? WHERE discordId = ?`, [hashedPassword, discordId], function(err) {
        if (err) reject(err);
        else resolve(true);
      });
    } catch(e) {
      reject(e);
    }
  });
};

const getUserByDiscordId = (discordId) => {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM users WHERE discordId = ?`, [discordId], (err, row) => {
      if (err) reject(err);
      else resolve(ensureUserApiKey(row));
    });
  });
};

const getGuildConfig = (guildId) => {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM guild_configs WHERE guildId = ?`, [guildId], (err, row) => {
      if (err) reject(err);
      else resolve(row || { guildId, welcomeFont: 'Plus Jakarta Sans', announcementFont: 'Inter' });
    });
  });
};

const removeLegacyVerificationSettings = () => new Promise((resolve, reject) => {
  db.all('PRAGMA table_info(guild_configs)', (err, columns) => {
    if (err) return reject(err);
    const legacyColumns = [
      'verifyEnabled',
      'verifyChannelId',
      'verifyChannelName',
      'verifyRoleId',
      'verifyProtectedChannels',
      'verifyTitle',
      'verifyMessage',
      'verifyMessageId'
    ];
    const remaining = legacyColumns.filter(name => columns.some(column => column.name === name));
    const dropNext = () => {
      const name = remaining.shift();
      if (!name) return resolve(true);
      db.run(`ALTER TABLE guild_configs DROP COLUMN ${name}`, dropErr => {
        if (dropErr) return reject(dropErr);
        dropNext();
      });
    };
    dropNext();
  });
});

const setGuildOwner = (guildId, ownerId) => {
  return new Promise((resolve, reject) => {
    db.get(`SELECT guildId FROM guild_configs WHERE guildId = ?`, [guildId], (err, row) => {
      if (err) return reject(err);
      if (!row) {
        db.run(`INSERT INTO guild_configs (guildId, ownerId) VALUES (?, ?)`, [guildId, ownerId], (err) => {
          if (err) reject(err);
          else resolve(true);
        });
      } else {
        db.run(`UPDATE guild_configs SET ownerId = ? WHERE guildId = ?`, [ownerId, guildId], (err) => {
          if (err) reject(err);
          else resolve(true);
        });
      }
    });
  });
};

const saveGuildConfig = (guildId, config) => {
  return new Promise((resolve, reject) => {
    db.run(`INSERT OR IGNORE INTO guild_configs (guildId) VALUES (?)`, [guildId], (err) => {
      if (err) return reject(err);
      const keys = Object.keys(config).filter(k => k !== 'guildId' && k !== 'ownerId');
      if (keys.length === 0) return resolve(true);
      const setClause = keys.map(k => `${k} = ?`).join(', ');
      const values = keys.map(k => config[k]);
      values.push(guildId);

      db.run(`UPDATE guild_configs SET ${setClause} WHERE guildId = ?`, values, (err) => {
        if (err) reject(err);
        else resolve(true);
      });
    });
  });
};

const getServersByOwner = (ownerId) => {
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM guild_configs WHERE ownerId = ?`, [ownerId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
};

const getAllUsers = () => {
    return new Promise((resolve, reject) => {
        db.all(`SELECT id, discordId, username, role, apiKey, apiHits, apiLimit, apiLastReset, apiUnlimitedUntil FROM users`, (err, rows) => {
            if(err) reject(err); else resolve(rows);
        });
    });
};

const updateUserPasswordById = async (id, newPassword) => {
  return new Promise(async (resolve, reject) => {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      db.run(`UPDATE users SET password = ? WHERE id = ?`, [hashedPassword, id], function(err) {
        if (err) reject(err);
        else resolve(true);
      });
    } catch(e) {
      reject(e);
    }
  });
};

const deleteUserById = (id) => {
  return new Promise((resolve, reject) => {
    db.run(`DELETE FROM users WHERE id = ?`, [id], function(err) {
      if (err) reject(err);
      else resolve(true);
    });
  });
};

const getSystemSettings = () => {
  return new Promise((resolve, reject) => {
    db.all(`SELECT key, value FROM system_settings`, (err, rows) => {
      if (err) return reject(err);
      const defaults = {
        discordLink: 'https://discord.com',
        tiktokLink: 'https://tiktok.com',
        youtubeLink: 'https://youtube.com',
        websiteLink: 'https://discord.gg',
        announcementBanner: '',
        infoBannerUrl: '',
        infoBannerTitle: '',
        infoBannerDesc: ''
      };
      if (!rows) return resolve(defaults);
      const map = { ...defaults };
      rows.forEach(r => {
        map[r.key] = r.value;
      });
      resolve(map);
    });
  });
};

const updateSystemSettings = (settings) => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      const stmt = db.prepare(`INSERT OR REPLACE INTO system_settings (key, value) VALUES (?, ?)`);
      for (const [key, val] of Object.entries(settings)) {
        stmt.run(key, val !== undefined && val !== null ? String(val) : '');
      }
      stmt.finalize((err) => {
        if (err) reject(err);
        else resolve(true);
      });
    });
  });
};

const createDonation = (data) => {
  return new Promise((resolve, reject) => {
    const { id, donorName, donorMessage, baseAmount, uniqueCode, finalAmount, createdAt, discordId, userId } = data;
    db.run(
      `INSERT INTO donations (id, donorName, donorMessage, baseAmount, uniqueCode, finalAmount, status, createdAt, discordId, userId) VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`,
      [id, donorName || 'Anonim', donorMessage || '', baseAmount, uniqueCode, finalAmount, createdAt, discordId || null, userId || null],
      function (err) {
        if (err) reject(err);
        else resolve(data);
      }
    );
  });
};

const updateUserApiLimit = async (userId, options = {}) => {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM users WHERE id = ?`, [userId], (err, row) => {
      if (err) return reject(err);
      if (!row) return reject(new Error('Pengguna tidak ditemukan'));

      let newLimit = row.apiLimit;
      let newUnlimitedUntil = row.apiUnlimitedUntil;
      const resetHits = options.resetHits === true || options.resetHits === 'true' || options.resetHits === '1';

      if (options.mode === 'unlimited_30d') {
        const now = Date.now();
        const base = (row.apiUnlimitedUntil && new Date(row.apiUnlimitedUntil).getTime() > now)
          ? new Date(row.apiUnlimitedUntil).getTime()
          : now;
        newUnlimitedUntil = new Date(base + (30 * 24 * 60 * 60 * 1000)).toISOString();
        if (newLimit === -1) newLimit = 100;
      } else if (options.mode === 'unlimited_custom_days') {
        const days = Math.max(1, parseInt(options.days) || 30);
        const now = Date.now();
        const base = (row.apiUnlimitedUntil && new Date(row.apiUnlimitedUntil).getTime() > now)
          ? new Date(row.apiUnlimitedUntil).getTime()
          : now;
        newUnlimitedUntil = new Date(base + (days * 24 * 60 * 60 * 1000)).toISOString();
        if (newLimit === -1) newLimit = 100;
      } else if (options.mode === 'unlimited_permanent') {
        newLimit = -1;
        newUnlimitedUntil = null;
      } else if (options.mode === 'revoke_unlimited') {
        newUnlimitedUntil = null;
        newLimit = parseInt(options.limit) || 100;
      } else if (options.mode === 'custom_limit') {
        newLimit = parseInt(options.limit);
        if (isNaN(newLimit) || newLimit < 0) newLimit = 100;
        if (options.keepUnlimited !== true) {
          newUnlimitedUntil = null;
        }
      } else if (options.limit !== undefined) {
        const parsed = parseInt(options.limit);
        if (!isNaN(parsed)) newLimit = parsed;
      }

      const hitsVal = resetHits ? 0 : row.apiHits;

      db.run(
        `UPDATE users SET apiLimit = ?, apiUnlimitedUntil = ?, apiHits = ? WHERE id = ?`,
        [newLimit, newUnlimitedUntil, hitsVal, userId],
        function (updateErr) {
          if (updateErr) return reject(updateErr);
          resolve({
            id: userId,
            apiLimit: newLimit,
            apiUnlimitedUntil: newUnlimitedUntil,
            apiHits: hitsVal
          });
        }
      );
    });
  });
};

const grantUnlimitedApi = async (identifier, days = 30) => {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT * FROM users WHERE id = ? OR discordId = ? OR username = ? OR apiKey = ?`,
      [identifier, identifier, identifier, identifier],
      (err, row) => {
        if (err) return reject(err);
        if (!row) return resolve({ success: false, message: 'Pengguna tidak ditemukan' });

        const now = Date.now();
        const base = (row.apiUnlimitedUntil && new Date(row.apiUnlimitedUntil).getTime() > now)
          ? new Date(row.apiUnlimitedUntil).getTime()
          : now;
        const newExpiry = new Date(base + (days * 24 * 60 * 60 * 1000)).toISOString();

        db.run(
          `UPDATE users SET apiUnlimitedUntil = ? WHERE id = ?`,
          [newExpiry, row.id],
          function (updateErr) {
            if (updateErr) return reject(updateErr);
            resolve({
              success: true,
              user: {
                id: row.id,
                username: row.username,
                discordId: row.discordId
              },
              unlimitedUntil: newExpiry,
              daysAdded: days
            });
          }
        );
      }
    );
  });
};

const getDonation = (id) => {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM donations WHERE id = ?`, [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const markDonationPaid = (id) => {
  return new Promise((resolve, reject) => {
    const paidAt = new Date().toISOString();
    db.run(`UPDATE donations SET status = 'PAID', paidAt = ? WHERE id = ?`, [paidAt, id], function (err) {
      if (err) reject(err);
      else resolve(true);
    });
  });
};

const getRecentDonations = (limit = 10) => {
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM donations WHERE status = 'PAID' ORDER BY paidAt DESC LIMIT ?`, [limit], (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
};

const createTicket = (guildId, channelId, userId, ticketNumber) => {
  return new Promise((resolve, reject) => {
    const now = new Date().toISOString();
    db.run(
      `INSERT INTO guild_tickets (guildId, channelId, userId, ticketNumber, status, createdAt) VALUES (?, ?, ?, ?, 'OPEN', ?)`,
      [guildId, channelId, userId, ticketNumber, now],
      function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, guildId, channelId, userId, ticketNumber, status: 'OPEN', createdAt: now });
      }
    );
  });
};

const getActiveTicket = (guildId, userId) => {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT * FROM guild_tickets WHERE guildId = ? AND userId = ? AND status = 'OPEN' ORDER BY id DESC LIMIT 1`,
      [guildId, userId],
      (err, row) => {
        if (err) reject(err);
        else resolve(row || null);
      }
    );
  });
};

const getTicketByChannel = (channelId) => {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT * FROM guild_tickets WHERE channelId = ?`,
      [channelId],
      (err, row) => {
        if (err) reject(err);
        else resolve(row || null);
      }
    );
  });
};

const closeTicket = (channelId, closedBy) => {
  return new Promise((resolve, reject) => {
    const now = new Date().toISOString();
    db.run(
      `UPDATE guild_tickets SET status = 'CLOSED', closedAt = ?, closedBy = ? WHERE channelId = ?`,
      [now, closedBy || 'SYSTEM', channelId],
      function (err) {
        if (err) reject(err);
        else resolve(true);
      }
    );
  });
};

const getNextTicketNumber = (guildId) => {
  return new Promise((resolve, reject) => {
    db.get(`SELECT ticketCounter FROM guild_configs WHERE guildId = ?`, [guildId], (err, row) => {
      if (err) return reject(err);
      const nextNum = (row && typeof row.ticketCounter === 'number' ? row.ticketCounter : 0) + 1;
      db.run(
        `UPDATE guild_configs SET ticketCounter = ? WHERE guildId = ?`,
        [nextNum, guildId],
        (updateErr) => {
          if (updateErr) return reject(updateErr);
          resolve(nextNum);
        }
      );
    });
  });
};

module.exports = {
  db,
  createUser,
  getUser,
  updateProfile,
  getGuildConfig,
  removeLegacyVerificationSettings,
  setGuildOwner,
  saveGuildConfig,
  getServersByOwner,
  getAllUsers,
  updateUserPasswordById,
  deleteUserById,
  updatePassword,
  getUserByDiscordId,
  setUserRoleByDiscordId,
  getSystemSettings,
  updateSystemSettings,
  createDonation,
  getDonation,
  markDonationPaid,
  getRecentDonations,
  getUserByApiKey,
  regenerateApiKey,
  setCustomApiKey,
  isEligibleForCustomKey,
  checkAndConsumeApiHit,
  ensureUserApiKey,
  updateUserApiLimit,
  grantUnlimitedApi,
  createTicket,
  getActiveTicket,
  getTicketByChannel,
  closeTicket,
  getNextTicketNumber
};

