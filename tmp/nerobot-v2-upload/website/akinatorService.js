const crypto = require('crypto');

const BASE = 'https://id.akinator.com';

const THEMES = {
  'karakter': 1,
  'hewan': 14,
  'benda': 2
};

const ANSWERS = [
  { id: 0, text: 'Ya' },
  { id: 1, text: 'Tidak' },
  { id: 2, text: 'Tidak Tahu' },
  { id: 3, text: 'Mungkin' },
  { id: 4, text: 'Mungkin Tidak' }
];

let gotScrapingModule = null;
let cheerioModule = null;

async function getModules() {
  if (!gotScrapingModule) gotScrapingModule = (await import('got-scraping')).gotScraping;
  if (!cheerioModule) cheerioModule = await import('cheerio');
  return { gotScraping: gotScrapingModule, cheerio: cheerioModule };
}

function cookieString(jar) {
  if (!jar) return '';
  return Object.entries(jar).map(([key, value]) => `${key}=${value}`).join('; ');
}

function saveCookies(jar, res) {
  if (!jar || !res || !res.headers['set-cookie']) return;
  for (const cookie of res.headers['set-cookie']) {
    const [kv] = cookie.split(';');
    const index = kv.indexOf('=');
    if (index > 0) {
      const key = kv.slice(0, index).trim();
      const value = kv.slice(index + 1).trim();
      jar[key] = value;
    }
  }
}

async function post(game, path, form) {
  const { gotScraping } = await getModules();
  const headers = {
    'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
    'x-requested-with': 'XMLHttpRequest',
    'origin': BASE,
    'referer': BASE + '/game'
  };

  if (game.cookies && Object.keys(game.cookies).length > 0) {
    headers.cookie = cookieString(game.cookies);
  }

  const res = await gotScraping({
    url: BASE + path,
    method: 'POST',
    form,
    headers,
    throwHttpErrors: false
  });

  saveCookies(game.cookies, res);
  return res;
}

function parseJSON(body) {
  try {
    return JSON.parse(body);
  } catch {
    throw new Error('Response Akinator bukan format JSON valid.');
  }
}

function handle(game, data) {
  if (data.completion === 'KO') throw new Error('Sesi Akinator telah expired.');
  if (data.completion === 'SOUNDLIKE') return { lost: true };

  if (data.id_proposition) {
    game.step = parseInt(data.step ?? game.step);
    game.stepLastProposition = String(game.step);
    return {
      guess: {
        id: data.id_proposition,
        id_base: data.id_base_proposition,
        name: data.name_proposition,
        description: data.description_proposition,
        photo: data.photo
      }
    };
  }

  if (data.question) game.question = data.question;
  if (data.step !== undefined) game.step = parseInt(data.step);
  if (data.progression !== undefined) game.progression = parseFloat(data.progression);

  return {};
}

const sessions = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [id, game] of sessions.entries()) {
    if (now - game.lastActivity > 15 * 60 * 1000) {
      sessions.delete(id);
    }
  }
}, 5 * 60 * 1000);

async function startSession({ theme = 'karakter' } = {}) {
  const { gotScraping, cheerio } = await getModules();
  const normalizedTheme = String(theme).toLowerCase().trim();
  const sid = THEMES[normalizedTheme] || THEMES.karakter;
  const themeName = Object.keys(THEMES).find(k => THEMES[k] === sid) || 'karakter';

  const sessionId = 'aki_' + crypto.randomBytes(8).toString('hex');
  const game = {
    sessionId,
    sid,
    theme: themeName,
    session: '',
    identifiant: '',
    step: 1,
    num: 1,
    progression: 0,
    stepLastProposition: '',
    question: '',
    cookies: {},
    lastActivity: Date.now()
  };

  const home = await gotScraping({ url: BASE + '/', throwHttpErrors: false });
  saveCookies(game.cookies, home);

  const res = await post(game, '/game', { sid: String(game.sid), cm: 'false' });
  const body = res.body;
  const $ = cheerio.load(body);

  const session = body.match(/session:\s*'([^']+)'/)?.[1] || body.match(/name="session"[^>]*value="([^"]+)"/)?.[1];
  const identifiant = body.match(/localStorage\.setItem\('identifiant',\s*'([^']+)'\)/)?.[1] || body.match(/name="identifiant"[^>]*value="([^"]+)"/)?.[1] || '';
  const question = $('#question-label').text().trim();

  if (!session || !question) {
    throw new Error('Gagal menghubungkan ke server Akinator. Silakan coba lagi.');
  }

  game.session = session;
  game.identifiant = identifiant;
  game.question = question;
  game.step = parseInt(body.match(/localStorage\.setItem\('step',\s*'(\d+)'\)/)?.[1] || '1');
  game.num = 1;
  game.progression = 0;
  game.stepLastProposition = '';

  sessions.set(sessionId, game);

  return {
    sessionId,
    theme: themeName,
    step: game.step,
    questionNumber: game.num,
    progression: Math.round(game.progression),
    question: game.question,
    answers: ANSWERS,
    instructions: 'Kirim jawaban dengan parameter: action=answer&sessionId=' + sessionId + '&answer=[0-4]'
  };
}

async function answerSession({ sessionId, answer: ansId }) {
  if (!sessionId || !sessions.has(sessionId)) {
    throw new Error('Sesi tidak ditemukan atau sudah kadaluarsa. Mulai sesi baru dengan action=start.');
  }
  const game = sessions.get(sessionId);
  game.lastActivity = Date.now();

  const numAns = parseInt(ansId);
  if (isNaN(numAns) || numAns < 0 || numAns > 4) {
    throw new Error('Parameter answer harus bernilai 0 (Ya), 1 (Tidak), 2 (Tidak Tahu), 3 (Mungkin), atau 4 (Mungkin Tidak).');
  }

  const res = await post(game, '/answer', {
    step: String(game.step),
    progression: String(game.progression),
    sid: String(game.sid),
    cm: 'false',
    answer: String(numAns),
    step_last_proposition: game.stepLastProposition,
    session: game.session
  });

  const parsed = parseJSON(res.body);
  const result = handle(game, parsed);

  if (result.guess) {

    return {
      sessionId,
      hasGuess: true,
      step: game.step,
      questionNumber: game.num,
      progression: Math.round(game.progression),
      guess: result.guess
    };
  }

  if (result.lost) {
    sessions.delete(sessionId);
    return {
      sessionId,
      hasGuess: false,
      lost: true,
      message: 'Akinator menyerah dan tidak dapat menebak karakter Anda!'
    };
  }

  game.num++;
  return {
    sessionId,
    hasGuess: false,
    step: game.step,
    questionNumber: game.num,
    progression: Math.round(game.progression),
    question: game.question,
    answers: ANSWERS
  };
}

async function backSession({ sessionId }) {
  if (!sessionId || !sessions.has(sessionId)) {
    throw new Error('Sesi tidak ditemukan atau sudah kadaluarsa. Mulai sesi baru dengan action=start.');
  }
  const game = sessions.get(sessionId);
  game.lastActivity = Date.now();

  if (game.num <= 1) {
    throw new Error('Tidak dapat kembali karena sedang di pertanyaan pertama.');
  }

  const res = await post(game, '/cancel_answer', {
    step: String(game.step),
    progression: String(game.progression),
    sid: String(game.sid),
    cm: 'false',
    session: game.session
  });

  handle(game, parseJSON(res.body));
  game.num = Math.max(1, game.num - 1);

  return {
    sessionId,
    step: game.step,
    questionNumber: game.num,
    progression: Math.round(game.progression),
    question: game.question,
    answers: ANSWERS
  };
}

function stopSession({ sessionId }) {
  if (!sessionId || !sessions.has(sessionId)) {
    return { status: true, message: 'Sesi sudah tidak aktif.' };
  }
  sessions.delete(sessionId);
  return { status: true, message: 'Sesi Akinator berhasil dihentikan.' };
}

module.exports = {
  THEMES,
  ANSWERS,
  startSession,
  answerSession,
  backSession,
  stopSession
};
