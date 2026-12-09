const axios = require('axios');

const CODASHOP_GAMES = {
  eight_ball_pool: { id: 272564, price: '14000.0000', type: 'EIGHT_BALL_POOL', name: '8 Ball Pool' },
  aether_gazer: { id: '2', price: '16650.0', type: '547-AETHER_GAZER', name: 'Aether Gazer' },
  arena_of_valor: { id: '270294', price: '10000.0000', type: 'AOV', name: 'Arena of Valor' },
  auto_chess: { id: '203879', price: '150000.0000', type: 'AUTO_CHESS', name: 'Auto Chess' },
  azur_lane: { id: '99665', price: '70000.0000', type: 'AZUR_LANE', name: 'Azur Lane' },
  bad_landers: { id: '333121', price: '2300.0000', type: 'BAD_LANDERS', name: 'Badlanders' },
  barbarq: { id: '5145', price: '120000.0000', type: 'ELECSOUL', name: 'BarbarQ' },
  basketrio: { id: '147203', price: '832500.0000', type: 'BASKETRIO', name: 'Basketrio' },
  call_of_duty: { id: '270251', price: '20000.0000', type: 'CALL_OF_DUTY', name: 'Call of Duty Mobile' },
  dragon_city: { id: '254206', price: '65000.0000', type: 'DRAGON_CITY', name: 'Dragon City' },
  free_fire: { id: '270288', price: '200000.0000', type: 'FREEFIRE', name: 'Free Fire' },
  hago: { id: '272113', price: '29700.0000', type: 'HAGO', name: 'Hago' },
  mobile_legends: { id: '5199', price: '68543.0000', type: 'MOBILE_LEGENDS', name: 'Mobile Legends' },
  point_blank: { id: '344845', price: '11000.0000', type: 'POINT_BLANK', name: 'Point Blank', defaultZone: '0' },
  valorant: { id: '950525', price: '75000.0000', type: 'VALORANT', name: 'Valorant', defaultZone: '0' }
};

const GSI_MAP = {
  mobile_legends: 'MOBILE_LEGENDS',
  free_fire: 'FREE_FIRE',
  call_of_duty: 'CALL_OF_DUTY',
  point_blank: 'POINT_BLANK',
  arena_of_valor: 'AOV',
  sausageman: 'SAUSAGE_MAN',
  genshin_impact: 'GENSHIN_IMPACT',
  honkai_star_rail: 'HONKAI_STAR_RAIL',
  valorant: 'VALORANT'
};

// Game slugs exposed by cek.topupgaming.com. Keep these explicit because some
// provider slugs do not match the game's display name exactly.
const TOPUP_GAMING_SLUGS = {
  eight_ball_pool: '8-ball-pool',
  arena_of_valor: 'arena-of-valor',
  call_of_duty: 'call-of-duty-mobile',
  dragon_city: 'dragon-city',
  hago: 'hago',
  point_blank: 'point-blank',
  valorant: 'valorant',
  sausageman: 'sausage-man',
  genshin_impact: 'genshin-impact',
  honkai_star_rail: 'honkai-star-rail'
};

async function checkTopupGaming(productKey, userId, zoneId = '') {
  const slug = TOPUP_GAMING_SLUGS[productKey];
  if (!slug) return null;

  try {
    const res = await axios.get(`https://cek.topupgaming.com/api/game/${slug}`, {
      params: { id: userId, zone: zoneId || undefined },
      headers: { Accept: 'application/json' },
      timeout: 10000
    });
    const data = res.data;
    const username = data?.data?.username;

    if (data?.status && username && String(username).trim()) {
      return {
        status: true,
        game: productKey.replace(/_/g, ' ').toUpperCase(),
        user_id: data.data.user_id || userId,
        zone_id: data.data.zone_id || zoneId || undefined,
        nickname: String(username).trim()
      };
    }

    return {
      status: false,
      game: productKey.replace(/_/g, ' ').toUpperCase(),
      user_id: userId,
      zone_id: zoneId || undefined,
      message: data?.message || 'Akun game tidak ditemukan atau ID tidak valid.'
    };
  } catch (err) {
    return {
      status: false,
      game: productKey.replace(/_/g, ' ').toUpperCase(),
      user_id: userId,
      zone_id: zoneId || undefined,
      message: err.response?.data?.message || err.message
    };
  }
}

async function checkCodashop(productKey, userId, zoneId = null) {
  const cfg = CODASHOP_GAMES[productKey];
  if (!cfg) return null;

  try {
    const postData = {
      'voucherPricePoint.id': cfg.id,
      'voucherPricePoint.price': cfg.price,
      'voucherPricePoint.variablePrice': '0',
      'user.userId': userId,
      'user.zoneId': zoneId || cfg.defaultZone || '',
      'voucherTypeName': cfg.type,
      'shopLang': 'id_ID'
    };

    const res = await axios.post('https://order-sg.codashop.com/initPayment.action', new URLSearchParams(postData).toString(), {
      headers: {
        'Host': 'order-sg.codashop.com',
        'Accept-Language': 'id-ID',
        'Origin': 'https://www.codashop.com',
        'Referer': 'https://www.codashop.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      timeout: 8000
    });

    const d = res.data;
    // Codashop's apiResult can contain a status/echo of the submitted ID, not a
    // player nickname. Only treat explicit account-name fields as a lookup.
    const username = d.confirmationFields?.username || d.confirmationFields?.roles?.[0]?.role;
    if (d.success && username && String(username).trim() && String(username).trim() !== String(userId).trim()) {
      return {
        status: true,
        game: cfg.name,
        user_id: userId,
        zone_id: zoneId || undefined,
        nickname: username,
        server: d.confirmationFields?.roles?.[0]?.server || undefined
      };
    }
    return {
      status: false,
      game: cfg.name,
      user_id: userId,
      message: d.errorMsg || 'Akun tidak ditemukan'
    };
  } catch (err) {
    return {
      status: false,
      game: cfg.name,
      user_id: userId,
      message: err.message
    };
  }
}

async function checkGamestoreIndonesia(productKey, userId, zoneId = '') {
  const gsiSlug = GSI_MAP[productKey];
  if (!gsiSlug) return null;

  try {
    let url = `https://gamestoreindonesia.com/api/v1/order/prepare/${gsiSlug}?userId=${encodeURIComponent(userId)}`;
    if (zoneId) url += `&zoneId=${encodeURIComponent(zoneId)}`;

    const res = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'Accept': 'application/json'
      },
      timeout: 8000
    });

    if (res.data && res.data.message === 'Success' && res.data.data) {
      return {
        status: true,
        game: productKey.replace('_', ' ').toUpperCase(),
        user_id: userId,
        zone_id: zoneId || undefined,
        nickname: res.data.data
      };
    }
  } catch (e) {
    return null;
  }
  return null;
}

async function checkGameAccount(gameKey, userId, zoneId = '') {
  // Keep the current providers for Free Fire, Mobile Legends, and PUBG.
  if (!['free_fire', 'mobile_legends', 'pubg', 'pubg_mobile'].includes(gameKey)) {
    const topupResult = await checkTopupGaming(gameKey, userId, zoneId);
    if (topupResult) return topupResult;
  }

  // Free Fire's GSI response can echo the submitted UID as `data`, which is
  // not proof that the account was resolved. Use Codashop's confirmation data.
  if (gameKey === 'free_fire') {
    const codaResult = await checkCodashop(gameKey, userId, zoneId);
    if (codaResult) return codaResult;
  }

  // Strategy for other games: use GSI first when it returns a resolved profile.
  const gsiResult = await checkGamestoreIndonesia(gameKey, userId, zoneId);
  if (gsiResult && gsiResult.status) {
    return gsiResult;
  }

  // 2. Check Codashop (covers PB, Valorant, 8BP, Hago, AOV, Dragon City, BarbarQ, etc.)
  const codaResult = await checkCodashop(gameKey, userId, zoneId);
  if (codaResult && codaResult.status) {
    return codaResult;
  }

  // If GSI or Codashop gave a clear error message:
  const errMsg = codaResult?.message || 'Akun game tidak ditemukan atau ID tidak valid.';
  return {
    status: false,
    game: gameKey,
    user_id: userId,
    zone_id: zoneId || undefined,
    message: errMsg
  };
}

module.exports = {
  checkGameAccount,
  checkCodashop,
  checkGamestoreIndonesia,
  checkTopupGaming,
  TOPUP_GAMING_SLUGS,
  CODASHOP_GAMES,
  GSI_MAP
};
