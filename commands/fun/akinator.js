const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, AttachmentBuilder } = require('discord.js');
const config = require('../../config');

let gotScrapingModule;
let cheerioModule;

const BASE = 'https://id.akinator.com';

const THEMES = {
  'theme_1': ['Karakter', 1],
  'theme_2': ['Hewan', 14],
  'theme_3': ['Benda', 2]
};

function toSmallCaps(text) {
  const chars = {
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ', 'j': 'ᴊ',
    'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ', 's': 's', 't': 'ᴛ',
    'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ',
    'A': 'ᴀ', 'B': 'ʙ', 'C': 'ᴄ', 'D': 'ᴅ', 'E': 'ᴇ', 'F': 'ꜰ', 'G': 'ɢ', 'H': 'ʜ', 'I': 'ɪ', 'J': 'ᴊ',
    'K': 'ᴋ', 'L': 'ʟ', 'M': 'ᴍ', 'N': 'ɴ', 'O': 'ᴏ', 'P': 'ᴘ', 'Q': 'ǫ', 'R': 'ʀ', 'S': 's', 'T': 'ᴛ',
    'U': 'ᴜ', 'V': 'ᴠ', 'W': 'ᴡ', 'X': 'x', 'Y': 'ʏ', 'Z': 'ᴢ',
    '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9', '0': '0',
    '-': '-', '%': '%'
  };
  return text.split('').map(c => chars[c] || c).join('');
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
  if (!gotScrapingModule) gotScrapingModule = (await import('got-scraping')).gotScraping;
  const headers = {
    'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
    'x-requested-with': 'XMLHttpRequest',
    'origin': BASE,
    'referer': BASE + '/game'
  };

  if (game.cookies && Object.keys(game.cookies).length > 0) {
    headers.cookie = cookieString(game.cookies);
  }

  const res = await gotScrapingModule({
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
    throw new Error('Response Akinator bukan JSON.');
  }
}

async function start(game) {
  if (!gotScrapingModule) gotScrapingModule = (await import('got-scraping')).gotScraping;
  if (!cheerioModule) cheerioModule = await import('cheerio');

  const home = await gotScrapingModule({ url: BASE + '/', throwHttpErrors: false });
  saveCookies(game.cookies, home);

  const res = await post(game, '/game', { sid: String(game.sid), cm: 'false' });
  const body = res.body;
  const $ = cheerioModule.load(body);

  const session = body.match(/session:\s*'([^']+)'/)?.[1] || body.match(/name="session"[^>]*value="([^"]+)"/)?.[1];
  const identifiant = body.match(/localStorage\.setItem\('identifiant',\s*'([^']+)'\)/)?.[1] || body.match(/name="identifiant"[^>]*value="([^"]+)"/)?.[1] || '';
  const question = $('#question-label').text().trim();

  if (!session || !question) throw new Error('Gagal mengambil data dari Akinator. Coba lagi.');

  game.session = session;
  game.identifiant = identifiant;
  game.question = question;
  game.step = parseInt(body.match(/localStorage\.setItem\('step',\s*'(\d+)'\)/)?.[1] || '1');
  game.num = 1;
  game.progression = 0;
  game.stepLastProposition = '';
}

function handle(game, data) {
  if (data.completion === 'KO') throw new Error('Sesi expired.');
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

async function answer(game, id) {
  const res = await post(game, '/answer', {
    step: String(game.step), progression: String(game.progression),
    sid: String(game.sid), cm: 'false', answer: String(id),
    step_last_proposition: game.stepLastProposition, session: game.session
  });
  const result = handle(game, parseJSON(res.body));
  if (!result.guess && !result.lost) game.num++;
  return result;
}

async function back(game) {
  const res = await post(game, '/cancel_answer', {
    step: String(game.step), progression: String(game.progression),
    sid: String(game.sid), cm: 'false', session: game.session
  });
  handle(game, parseJSON(res.body));
  game.num = Math.max(1, game.num - 1);
}

async function exclude(game) {
  const res = await post(game, '/exclude', {
    step: String(game.step), sid: String(game.sid), cm: 'false',
    progression: String(game.progression), session: game.session, forward_answer: '1'
  });
  const result = handle(game, parseJSON(res.body));
  if (!result.guess && !result.lost) game.num++;
  return result;
}

async function confirmAct(game, guess) {
  try {
    await post(game, '/choice', {
      sid: String(game.sid), pid: String(guess.id),
      identifiant: game.identifiant, charac_name: guess.name,
      charac_desc: guess.description, session: game.session, step: String(game.step)
    });
  } catch { }
}

module.exports = {
  name: 'akinator',
  description: 'Main tebak-tebakan bareng Akinator!',
  category: 'fun',
  args: false,
  async execute(ctx) {
    const authorId = ctx.source === 'interaction' ? ctx.interaction.user.id : ctx.message.author.id;

    const game = {
      sid: 1, session: '', identifiant: '', step: 1, num: 1,
      progression: 0, stepLastProposition: '', question: '',
      theme: '', cookies: {}
    };

    const emojis = config.akinator?.emojis || {
      karakter: '👤', hewan: '🐾', benda: '📦',
      ya: '✅', tidak: '❌', tidaktahu: '🤷', mungkin: '🤔', mungkintidak: '🤨',
      kembali: '🔙', stop: '🛑'
    };

    const btnKarakter = new ButtonBuilder().setCustomId('theme_1').setLabel(toSmallCaps('karakter')).setStyle(ButtonStyle.Primary);
    if (emojis.karakter) btnKarakter.setEmoji(emojis.karakter);

    const btnHewan = new ButtonBuilder().setCustomId('theme_2').setLabel(toSmallCaps('hewan')).setStyle(ButtonStyle.Primary);
    if (emojis.hewan) btnHewan.setEmoji(emojis.hewan);

    const btnBenda = new ButtonBuilder().setCustomId('theme_3').setLabel(toSmallCaps('benda')).setStyle(ButtonStyle.Primary);
    if (emojis.benda) btnBenda.setEmoji(emojis.benda);

    const btnBatal = new ButtonBuilder().setCustomId('stop').setLabel(toSmallCaps('batal')).setStyle(ButtonStyle.Danger);
    if (emojis.stop) btnBatal.setEmoji(emojis.stop);

    const rowTheme = new ActionRowBuilder().addComponents(btnKarakter, btnHewan, btnBenda, btnBatal);

    const attachAkinator = new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });
    const contentTheme = `**${emojis.karakter || '🎭'} ${toSmallCaps('akinator')}**\n\n${toSmallCaps('pilih tema permainan di bawah ini:')}`;

    let replyMsg;
    if (ctx.source === 'interaction') {
      if (!ctx.interaction.deferred && !ctx.interaction.replied) await ctx.interaction.deferReply();
      replyMsg = await ctx.interaction.editReply({ content: contentTheme, files: [attachAkinator], embeds: [], components: [rowTheme], fetchReply: true });
    } else {
      replyMsg = await ctx.reply({ content: contentTheme, files: [attachAkinator], embeds: [], components: [rowTheme], fetchReply: true });
    }

    const collector = replyMsg.createMessageComponentCollector({
      filter: i => i.user.id === authorId,
      time: 300000
    });

    const updateQuestionUI = async (i, gm) => {
      const contentQ = `**🧠 ${toSmallCaps(`akinator - ${gm.theme}`)}**\n**${toSmallCaps(`pertanyaan ke-${gm.num}`)}**\n\n${gm.question}\n\n${toSmallCaps(`progress: ${Math.round(gm.progression)}%`)}`;

      const btnYa = new ButtonBuilder().setCustomId('ans_0').setLabel(toSmallCaps('ya')).setStyle(ButtonStyle.Success);
      if (emojis.ya) btnYa.setEmoji(emojis.ya);

      const btnTidak = new ButtonBuilder().setCustomId('ans_1').setLabel(toSmallCaps('tidak')).setStyle(ButtonStyle.Danger);
      if (emojis.tidak) btnTidak.setEmoji(emojis.tidak);

      const btnTidakTahu = new ButtonBuilder().setCustomId('ans_2').setLabel(toSmallCaps('tidak tahu')).setStyle(ButtonStyle.Secondary);
      if (emojis.tidaktahu) btnTidakTahu.setEmoji(emojis.tidaktahu);

      const btnMungkin = new ButtonBuilder().setCustomId('ans_3').setLabel(toSmallCaps('mungkin')).setStyle(ButtonStyle.Primary);
      if (emojis.mungkin) btnMungkin.setEmoji(emojis.mungkin);

      const btnMungkinTidak = new ButtonBuilder().setCustomId('ans_4').setLabel(toSmallCaps('mungkin tidak')).setStyle(ButtonStyle.Primary);
      if (emojis.mungkintidak) btnMungkinTidak.setEmoji(emojis.mungkintidak);

      const btnBack = new ButtonBuilder().setCustomId('back').setLabel(toSmallCaps('kembali')).setStyle(ButtonStyle.Secondary).setDisabled(gm.num <= 1);
      if (emojis.kembali) btnBack.setEmoji(emojis.kembali);

      const btnStop = new ButtonBuilder().setCustomId('stop').setLabel(toSmallCaps('stop')).setStyle(ButtonStyle.Danger);
      if (emojis.stop) btnStop.setEmoji(emojis.stop);

      const rowAnswers1 = new ActionRowBuilder().addComponents(btnYa, btnTidak, btnTidakTahu);
      const rowAnswers2 = new ActionRowBuilder().addComponents(btnMungkin, btnMungkinTidak, btnBack, btnStop);

      const att = new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });
      await i.editReply({ content: contentQ, files: [att], embeds: [], components: [rowAnswers1, rowAnswers2] });
    };

    const handleGuess = async (i, gm, result) => {
      if (result.lost) {
        collector.stop('lost');
        const contentLost = `**😵 ${toSmallCaps('akinator menyerah')}**\n\n${toSmallCaps('aku tidak bisa menebak apa yang ada di pikiranmu.')}`;
        const att = new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });
        return i.editReply({ content: contentLost, files: [att], embeds: [], components: [] });
      }

      gm.guess = result.guess;
      const contentGuess = `**🎯 ${toSmallCaps('tebakan akinator')}**\n\n${toSmallCaps('apakah ini yang kamu pikirkan?')}\n\n**${gm.guess.name}**\n_${gm.guess.description || '-'}_`;

      const btnYes = new ButtonBuilder().setCustomId('guess_yes').setLabel(toSmallCaps('ya, benar!')).setStyle(ButtonStyle.Success);
      if (emojis.ya) btnYes.setEmoji(emojis.ya);

      const btnNo = new ButtonBuilder().setCustomId('guess_no').setLabel(toSmallCaps('bukan')).setStyle(ButtonStyle.Danger);
      if (emojis.tidak) btnNo.setEmoji(emojis.tidak);

      const rowConfirm = new ActionRowBuilder().addComponents(btnYes, btnNo);

      const guessAtt = gm.guess.photo ? new AttachmentBuilder(gm.guess.photo, { name: 'guess.jpg' }) : new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });

      await i.editReply({ content: contentGuess, files: [guessAtt], embeds: [], components: [rowConfirm] });
    };

    collector.on('collect', async (i) => {
      await i.deferUpdate();

      try {
        if (i.customId === 'stop') {
          collector.stop('stopped');
          const att = new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });
          return i.editReply({ content: `**🛑 ${toSmallCaps('game dihentikan.')}**`, files: [att], embeds: [], components: [] });
        }

        if (THEMES[i.customId]) {
          game.theme = THEMES[i.customId][0];
          game.sid = THEMES[i.customId][1];
          const att = new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });
          await i.editReply({ content: `**⏳ ${toSmallCaps('memulai game...')}**`, files: [att], embeds: [], components: [] });
          await start(game);
          return updateQuestionUI(i, game);
        }

        if (i.customId.startsWith('ans_')) {
          const ansId = i.customId.split('_')[1];
          const result = await answer(game, ansId);
          if (result.guess || result.lost) {
            return handleGuess(i, game, result);
          } else {
            return updateQuestionUI(i, game);
          }
        }

        if (i.customId === 'back') {
          await back(game);
          return updateQuestionUI(i, game);
        }

        if (i.customId === 'guess_yes') {
          collector.stop('won');
          await confirmAct(game, game.guess);
          const contentFinal = `**🎯 ${toSmallCaps('yey, akinator benar!')}**\n\n**${game.guess.name}**\n_${game.guess.description || '-'}_`;
          const guessAtt = game.guess.photo ? new AttachmentBuilder(game.guess.photo, { name: 'guess.jpg' }) : new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });
          return i.editReply({ content: contentFinal, files: [guessAtt], embeds: [], components: [] });
        }

        if (i.customId === 'guess_no') {
          const contentWait = `**⏳ ${toSmallCaps('akinator mencari tebakan lain...')}**`;
          const attWait = new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });
          await i.editReply({ content: contentWait, files: [attWait], embeds: [], components: [] });
          const result = await exclude(game);
          if (result.guess || result.lost) {
            return handleGuess(i, game, result);
          } else {
            return updateQuestionUI(i, game);
          }
        }
      } catch (err) {
        console.error(err);
        collector.stop('error');
        const att = new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });
        await i.editReply({ content: `**⚠️ ${toSmallCaps('terjadi kesalahan')}:** ${err.message}`, files: [att], embeds: [], components: [] });
      }
    });

    collector.on('end', (_, reason) => {
      if (reason === 'time') {
        const att = new AttachmentBuilder('./assets/akinator.png', { name: 'akinator.png' });
        replyMsg.edit({ content: `**⌛ ${toSmallCaps('waktu permainan habis karena tidak ada aktivitas.')}**`, files: [att], components: [] }).catch(() => { });
      }
    });
  }
};
