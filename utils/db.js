const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../database.json');

function initDb() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({
      verifiedUsers: [],
      verifiedGuilds: [],
      pendingPayments: {}
    }, null, 2));
  }
}

function readDb() {
  initDb();
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function isUserVerified(userId) {
  const db = readDb();
  return db.verifiedUsers.includes(userId);
}

function verifyUser(userId) {
  const db = readDb();
  if (!db.verifiedUsers.includes(userId)) {
    db.verifiedUsers.push(userId);
    writeDb(db);
  }
}

function isGuildPaid(guildId) {
  if (!guildId) return false;
  const db = readDb();
  return (db.paidGuilds || []).some(id => String(id) === String(guildId));
}

function verifyPaidGuild(guildId) {
  if (!guildId) return;
  const db = readDb();
  if (!db.paidGuilds) db.paidGuilds = [];
  if (!db.paidGuilds.some(id => String(id) === String(guildId))) {
    db.paidGuilds.push(String(guildId));
    writeDb(db);
  }
}

function isUserPaid(userId) {
  if (!userId) return false;
  const db = readDb();
  return (db.paidUsers || []).some(id => String(id) === String(userId));
}

function verifyPaidUser(userId) {
  if (!userId) return;
  const db = readDb();
  if (!db.paidUsers) db.paidUsers = [];
  if (!db.paidUsers.some(id => String(id) === String(userId))) {
    db.paidUsers.push(String(userId));
    writeDb(db);
  }
}

function isGuildVerified(guildId) {
  if (!guildId) return false;
  const db = readDb();
  return (db.verifiedGuilds || []).some(id => String(id) === String(guildId));
}

function verifyGuild(guildId) {
  if (!guildId) return;
  const db = readDb();
  if (!db.verifiedGuilds) db.verifiedGuilds = [];
  if (!db.verifiedGuilds.some(id => String(id) === String(guildId))) {
    db.verifiedGuilds.push(String(guildId));
    writeDb(db);
  }
}

function unverifyGuild(guildId) {
  if (!guildId) return;
  const db = readDb();
  if (!db.verifiedGuilds) db.verifiedGuilds = [];
  db.verifiedGuilds = db.verifiedGuilds.filter(id => String(id) !== String(guildId));
  writeDb(db);
}

function addPendingPayment(id, data) {
  const db = readDb();
  db.pendingPayments[id] = data;
  writeDb(db);
}

function getPendingPayment(id) {
  const db = readDb();
  return db.pendingPayments[id];
}

function removePendingPayment(id) {
  const db = readDb();
  delete db.pendingPayments[id];
  writeDb(db);
}

function isUserBanned(userId) {
  const db = readDb();
  return (db.bannedUsers || []).includes(userId);
}

function banUser(userId) {
  const db = readDb();
  if (!db.bannedUsers) db.bannedUsers = [];
  if (!db.bannedUsers.includes(userId)) {
    db.bannedUsers.push(userId);
    writeDb(db);
  }
}

module.exports = {
  readDb,
  isUserVerified,
  verifyUser,
  isGuildVerified,
  verifyGuild,
  unverifyGuild,
  addPendingPayment,
  getPendingPayment,
  removePendingPayment,
  isUserBanned,
  banUser,
  isGuildPaid,
  isUserPaid,
  verifyPaidGuild,
  verifyPaidUser
};
