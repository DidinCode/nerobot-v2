const fs = require('fs');
const path = require('path');

const RPG_PATH = path.join(__dirname, '../data/rpg.json');
const FISH_COOLDOWN_MS = 20 * 1000;
const HUNT_COOLDOWN_MS = 25 * 1000;

const ITEMS = {
  // Fishing loot
  ikan_nila: { id: 'ikan_nila', name: 'Ikan Nila Cyber', category: 'fish', rarity: 'COMMON', price: 45, xp: 15, weight: 45 },
  ikan_koi: { id: 'ikan_koi', name: 'Koi Neon Biru', category: 'fish', rarity: 'UNCOMMON', price: 95, xp: 22, weight: 28 },
  belut_listrik: { id: 'belut_listrik', name: 'Belut Plasma', category: 'fish', rarity: 'RARE', price: 185, xp: 32, weight: 16 },
  hiu_mecha: { id: 'hiu_mecha', name: 'Hiu Mecha', category: 'fish', rarity: 'EPIC', price: 390, xp: 48, weight: 8 },
  leviathan: { id: 'leviathan', name: 'Naga Laut Leviathan', category: 'fish', rarity: 'MYTHIC', price: 950, xp: 85, weight: 3 },

  // Hunting loot
  serigala_bayangan: { id: 'serigala_bayangan', name: 'Serigala Bayangan', category: 'hunt', rarity: 'COMMON', price: 55, xp: 18, weight: 44 },
  rusa_kristal: { id: 'rusa_kristal', name: 'Rusa Tanduk Kristal', category: 'hunt', rarity: 'UNCOMMON', price: 115, xp: 25, weight: 28 },
  macan_cyber: { id: 'macan_cyber', name: 'Macan Cyber', category: 'hunt', rarity: 'RARE', price: 225, xp: 38, weight: 17 },
  griffin_biru: { id: 'griffin_biru', name: 'Griffin Angin Biru', category: 'hunt', rarity: 'EPIC', price: 460, xp: 55, weight: 8 },
  naga_aether: { id: 'naga_aether', name: 'Naga Aether', category: 'hunt', rarity: 'MYTHIC', price: 1150, xp: 100, weight: 3 }
};

const RARITY_COLORS = {
  COMMON: '#94a3b8',
  UNCOMMON: '#38bdf8',
  RARE: '#0ea5e9',
  EPIC: '#818cf8',
  MYTHIC: '#00f5d4'
};

const SLOT_SYMBOLS = [
  { code: 'BOLT', label: 'VOLT', weight: 32, multi3: 3 },
  { code: 'CORE', label: 'CORE', weight: 28, multi3: 3.5 },
  { code: 'PRISM', label: 'PRISM', weight: 20, multi3: 5 },
  { code: 'CYBER', label: 'CYBER', weight: 13, multi3: 7 },
  { code: '777', label: '777', weight: 7, multi3: 12 }
];

let cache = null;
let saveTimer = null;

function ensureStore() {
  if (cache) return cache;
  try {
    if (fs.existsSync(RPG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(RPG_PATH, 'utf8'));
      cache = { users: parsed.users || {} };
      return cache;
    }
  } catch (err) {
    console.error('[RPG] Gagal membaca rpg.json:', err);
  }
  cache = { users: {} };
  return cache;
}

function saveNow() {
  try {
    const store = ensureStore();
    fs.mkdirSync(path.dirname(RPG_PATH), { recursive: true });
    fs.writeFileSync(RPG_PATH, JSON.stringify(store, null, 2));
  } catch (err) {
    console.error('[RPG] Gagal menyimpan rpg.json:', err);
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveNow();
  }, 500);
}

function getUser(userId) {
  const store = ensureStore();
  if (!store.users[userId]) {
    store.users[userId] = {
      coins: 250,
      inventory: {},
      stats: {
        fishCaught: 0,
        huntCount: 0,
        slotSpins: 0,
        slotWins: 0,
        giftsSent: 0,
        totalEarned: 250
      },
      cooldowns: {
        lastFish: 0,
        lastHunt: 0
      }
    };
    scheduleSave();
  }
  const u = store.users[userId];
  u.inventory = u.inventory || {};
  u.stats = u.stats || { fishCaught: 0, huntCount: 0, slotSpins: 0, slotWins: 0, giftsSent: 0, totalEarned: u.coins || 0 };
  u.cooldowns = u.cooldowns || { lastFish: 0, lastHunt: 0 };
  return u;
}

function addCoins(userId, amount) {
  const u = getUser(userId);
  u.coins = Math.max(0, Math.floor(u.coins + amount));
  if (amount > 0) u.stats.totalEarned = (u.stats.totalEarned || 0) + Math.floor(amount);
  scheduleSave();
  return u.coins;
}

function pickWeighted(pool) {
  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * total;
  for (const item of pool) {
    if (r < item.weight) return item;
    r -= item.weight;
  }
  return pool[0];
}

function doFishing(userId) {
  const u = getUser(userId);
  const now = Date.now();
  const diff = now - (u.cooldowns.lastFish || 0);
  if (diff < FISH_COOLDOWN_MS) {
    return { ok: false, remainingMs: FISH_COOLDOWN_MS - diff };
  }

  u.cooldowns.lastFish = now;
  const pool = Object.values(ITEMS).filter(i => i.category === 'fish');
  const caught = pickWeighted(pool);
  u.inventory[caught.id] = (u.inventory[caught.id] || 0) + 1;
  u.stats.fishCaught = (u.stats.fishCaught || 0) + 1;

  const bonusCoins = 10 + Math.floor(Math.random() * 16);
  u.coins += bonusCoins;
  u.stats.totalEarned = (u.stats.totalEarned || 0) + bonusCoins;

  scheduleSave();
  return {
    ok: true,
    item: caught,
    qty: u.inventory[caught.id],
    bonusCoins,
    xpGained: caught.xp,
    coins: u.coins
  };
}

function doHunting(userId) {
  const u = getUser(userId);
  const now = Date.now();
  const diff = now - (u.cooldowns.lastHunt || 0);
  if (diff < HUNT_COOLDOWN_MS) {
    return { ok: false, remainingMs: HUNT_COOLDOWN_MS - diff };
  }

  u.cooldowns.lastHunt = now;
  const pool = Object.values(ITEMS).filter(i => i.category === 'hunt');
  const loot = pickWeighted(pool);
  u.inventory[loot.id] = (u.inventory[loot.id] || 0) + 1;
  u.stats.huntCount = (u.stats.huntCount || 0) + 1;

  const bonusCoins = 15 + Math.floor(Math.random() * 21);
  u.coins += bonusCoins;
  u.stats.totalEarned = (u.stats.totalEarned || 0) + bonusCoins;

  scheduleSave();
  return {
    ok: true,
    item: loot,
    qty: u.inventory[loot.id],
    bonusCoins,
    xpGained: loot.xp,
    coins: u.coins
  };
}

function spinSlot(userId, bet) {
  const u = getUser(userId);
  if (!Number.isFinite(bet) || bet < 10) {
    return { ok: false, error: 'Minimal taruhan adalah 10 Nero Coins.' };
  }
  if (bet > 50000) {
    return { ok: false, error: 'Maksimal taruhan per putaran adalah 50,000 Nero Coins.' };
  }
  if (u.coins < bet) {
    return { ok: false, error: `Koin kamu tidak cukup! Saldo saat ini: ${u.coins.toLocaleString('en-US')} Coins.` };
  }

  u.coins -= bet;
  u.stats.slotSpins = (u.stats.slotSpins || 0) + 1;

  const reels = [
    pickWeighted(SLOT_SYMBOLS),
    pickWeighted(SLOT_SYMBOLS),
    pickWeighted(SLOT_SYMBOLS)
  ];

  let multiplier = 0;
  let outcome = 'LOSE';

  if (reels[0].code === reels[1].code && reels[1].code === reels[2].code) {
    multiplier = reels[0].multi3;
    outcome = reels[0].code === '777' ? 'JACKPOT' : 'BIG WIN';
  } else if (reels[0].code === reels[1].code || reels[1].code === reels[2].code || reels[0].code === reels[2].code) {
    multiplier = 1.5;
    outcome = 'WIN';
  }

  const payout = Math.ceil(bet * multiplier);
  if (payout > 0) {
    u.coins += payout;
    u.stats.slotWins = (u.stats.slotWins || 0) + 1;
    u.stats.totalEarned = (u.stats.totalEarned || 0) + payout;
  }

  scheduleSave();
  return {
    ok: true,
    reels,
    bet,
    multiplier,
    payout,
    net: payout - bet,
    outcome,
    coins: u.coins
  };
}

function findItemByQuery(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;
  if (ITEMS[q]) return ITEMS[q];
  return Object.values(ITEMS).find(
    i => i.id.toLowerCase() === q || i.name.toLowerCase().includes(q)
  ) || null;
}

function sellInventory(userId, targetQuery = 'all') {
  const u = getUser(userId);
  const q = String(targetQuery || 'all').trim().toLowerCase();

  if (q === 'all' || q === 'semua') {
    let totalCoins = 0;
    let totalCount = 0;
    for (const [id, qty] of Object.entries(u.inventory)) {
      const item = ITEMS[id];
      if (!item || qty <= 0) continue;
      totalCoins += item.price * qty;
      totalCount += qty;
      delete u.inventory[id];
    }
    if (totalCount === 0) {
      return { ok: false, error: 'Tas kamu kosong, tidak ada item untuk dijual.' };
    }
    u.coins += totalCoins;
    u.stats.totalEarned = (u.stats.totalEarned || 0) + totalCoins;
    scheduleSave();
    return { ok: true, soldCount: totalCount, earned: totalCoins, coins: u.coins, itemName: 'Semua Item' };
  }

  const item = findItemByQuery(q);
  if (!item) {
    return { ok: false, error: 'Item tidak ditemukan. Gunakan !jual all atau nama item yang valid.' };
  }
  const qty = u.inventory[item.id] || 0;
  if (qty <= 0) {
    return { ok: false, error: `Kamu tidak memiliki ${item.name} di tas.` };
  }
  const earned = item.price * qty;
  delete u.inventory[item.id];
  u.coins += earned;
  u.stats.totalEarned = (u.stats.totalEarned || 0) + earned;
  scheduleSave();
  return { ok: true, soldCount: qty, earned, coins: u.coins, itemName: item.name };
}

function giftCoins(senderId, receiverId, amount) {
  const sender = getUser(senderId);
  if (!Number.isFinite(amount) || amount < 1) {
    return { ok: false, error: 'Jumlah koin yang dikirim harus minimal 1.' };
  }
  if (sender.coins < amount) {
    return { ok: false, error: `Saldo koin kamu tidak cukup! Saldo: ${sender.coins.toLocaleString('en-US')} Coins.` };
  }
  const receiver = getUser(receiverId);
  sender.coins -= amount;
  sender.stats.giftsSent = (sender.stats.giftsSent || 0) + 1;
  receiver.coins += amount;
  scheduleSave();
  return { ok: true, amount, senderCoins: sender.coins, receiverCoins: receiver.coins };
}

function giftItem(senderId, receiverId, itemQuery, amount = 1) {
  const item = findItemByQuery(itemQuery);
  if (!item) {
    return { ok: false, error: 'Nama item tidak ditemukan.' };
  }
  if (!Number.isFinite(amount) || amount < 1) {
    return { ok: false, error: 'Jumlah item harus minimal 1.' };
  }
  const sender = getUser(senderId);
  const owned = sender.inventory[item.id] || 0;
  if (owned < amount) {
    return { ok: false, error: `Kamu hanya punya ${owned}x ${item.name} di tas.` };
  }
  const receiver = getUser(receiverId);
  sender.inventory[item.id] = owned - amount;
  if (sender.inventory[item.id] <= 0) delete sender.inventory[item.id];
  receiver.inventory[item.id] = (receiver.inventory[item.id] || 0) + amount;
  sender.stats.giftsSent = (sender.stats.giftsSent || 0) + 1;
  scheduleSave();
  return { ok: true, item, amount, remaining: sender.inventory[item.id] || 0 };
}

function getInventorySummary(userId) {
  const u = getUser(userId);
  const list = [];
  let totalValue = 0;
  let totalQty = 0;

  for (const [id, qty] of Object.entries(u.inventory)) {
    const item = ITEMS[id];
    if (!item || qty <= 0) continue;
    const subtotal = item.price * qty;
    totalValue += subtotal;
    totalQty += qty;
    list.push({ ...item, qty, subtotal });
  }

  const rarityOrder = { MYTHIC: 5, EPIC: 4, RARE: 3, UNCOMMON: 2, COMMON: 1 };
  list.sort((a, b) => (rarityOrder[b.rarity] || 0) - (rarityOrder[a.rarity] || 0));

  return { coins: u.coins, list, totalValue, totalQty, stats: u.stats };
}

module.exports = {
  ITEMS,
  RARITY_COLORS,
  getUser,
  addCoins,
  doFishing,
  doHunting,
  spinSlot,
  sellInventory,
  giftCoins,
  giftItem,
  getInventorySummary,
  findItemByQuery
};
