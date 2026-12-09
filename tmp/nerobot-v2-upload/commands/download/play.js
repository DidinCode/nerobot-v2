const { EmbedBuilder } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, NoSubscriberBehavior, getVoiceConnection } = require('@discordjs/voice');
const axios = require('axios');
const config = require('../../config');

function toSmallCaps(str) {
  if (!str) return '';
  const map = {
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ',
    'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ',
    's': 's', 't': 'ᴛ', 'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ',
    'A': 'ᴀ', 'B': 'ʙ', 'C': 'ᴄ', 'D': 'ᴅ', 'E': 'ᴇ', 'F': 'ꜰ', 'G': 'ɢ', 'H': 'ʜ', 'I': 'ɪ',
    'J': 'ᴊ', 'K': 'ᴋ', 'L': 'ʟ', 'M': 'ᴍ', 'N': 'ɴ', 'O': 'ᴏ', 'P': 'ᴘ', 'Q': 'ǫ', 'R': 'ʀ',
    'S': 's', 'T': 'ᴛ', 'U': 'ᴜ', 'V': 'ᴠ', 'W': 'ᴡ', 'X': 'x', 'Y': 'ʏ', 'Z': 'ᴢ'
  };
  return str.split('').map(c => map[c] || c).join('');
}

async function fetchAudioData(query, isYouTube, baseUrl, apiKey, isAutoplay = false) {
  let downloadUrl = '';
  let title = '';
  let type = '';
  let thumbnail = '';
  let authorName = '';

  if (isYouTube) {
    let ytUrl = query;
    if (!/^https?:\/\//.test(query)) {
      const searchRes = await axios.get(`https://api.siputzx.my.id/api/s/youtube?query=${encodeURIComponent(query)}`, { timeout: 20000 });
      const items = searchRes.data?.data;
      if (items && items.length > 0) {
        const track = items[isAutoplay ? Math.floor(Math.random() * Math.min(items.length, 5)) : 0];
        ytUrl = track.url;
      } else {
        throw new Error('Not found');
      }
    }

    const ytEndpoint = `${baseUrl}/api/dl/yt`;
    const res = await axios.get(ytEndpoint, {
      params: { apikey: apiKey, url: ytUrl, format: 'mp3', quality: '720' },
      timeout: 20000
    });

    const data = res.data;
    if (!data || data.status === false || !data.data) {
      throw new Error('Gagal mendownload audio dari YouTube.');
    }

    downloadUrl = data.data.download_url;
    title = data.data.title;
    type = 'YouTube';

    const match = ytUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&]{11})/);
    const videoId = data.data.videoId || (match ? match[1] : null);

    thumbnail = videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : '';
    authorName = 'YouTube';

  } else {
    const scEndpoint = `${baseUrl}/api/search/soundcloud`;
    const searchRes = await axios.get(scEndpoint, {
      params: { apikey: apiKey, q: query },
      timeout: 20000
    });

    const searchData = searchRes.data;
    if (!searchData || searchData.status === false || !searchData.data || !searchData.data.items || searchData.data.items.length === 0) {
      throw new Error('Lagu tidak ditemukan di SoundCloud.');
    }

    const track = searchData.data.items[isAutoplay ? Math.floor(Math.random() * Math.min(searchData.data.items.length, 5)) : 0];
    const scUrl = track.permalink_url;

    const scDlEndpoint = `https://api.siputzx.my.id/api/d/soundcloud`;
    const dlRes = await axios.get(scDlEndpoint, {
      params: { url: scUrl },
      timeout: 20000
    });

    const dlData = dlRes.data;
    if (!dlData || dlData.status === false || !dlData.data) {
      throw new Error('Gagal mendownload audio dari SoundCloud.');
    }

    downloadUrl = dlData.data.url;
    title = dlData.data.title || track.title;
    thumbnail = dlData.data.thumbnail || '';
    authorName = dlData.data.user || 'SoundCloud';
    type = 'SoundCloud';
  }

  return { downloadUrl, title, type, thumbnail, authorName };
}

async function playNext(guildId, client) {
  const queue = client.musicQueues.get(guildId);
  if (!queue) return;
  if (queue.stopped) return;

  if (queue.songs.length === 0) {
    queue.playing = false;
    const autoplayEnabled = client.autoplayMap && client.autoplayMap.get(guildId);
    if (autoplayEnabled && queue.lastSong) {
      const last = queue.lastSong;
      const randomQuery = (last.authorName && last.authorName !== 'YouTube' && last.authorName !== 'SoundCloud')
         ? `${last.authorName} song`
         : `${last.title.split(' ')[0]} song`;

      try {
        const audioData = await fetchAudioData(randomQuery, true, queue.baseUrl, queue.apiKey, true);
        if (audioData) {
           audioData.requesterId = client.user.id;
           audioData.isAutoplay = true;
           queue.songs.push(audioData);
           playNext(guildId, client);
        }
      } catch (e) {
        console.error('Autoplay error:', e);
      }
    }
    return;
  }

  queue.playing = true;
  const song = queue.songs[0];
  queue.lastSong = song;

  try {
    const resource = createAudioResource(song.downloadUrl);
    queue.player.play(resource);

    const embed = new EmbedBuilder()
      .setColor(config.bot?.color || 0x5865f2)
      .setAuthor({ name: song.type + (song.isAutoplay ? ' (AutoPlay)' : '') })
      .setDescription(`[**${toSmallCaps(song.title)}**](${song.downloadUrl})`);

    if (song.authorName && song.authorName !== song.type) embed.setTitle(toSmallCaps(song.authorName));
    if (song.thumbnail) embed.setImage(song.thumbnail);

    const infoEmbed = new EmbedBuilder()
      .setColor(0xE5E5E5)
      .setDescription(`Started playing **${toSmallCaps(song.title)}**\nRequested by: <@${song.requesterId}>`);

    if (song.waitMsg) {
       song.waitMsg.edit({ content: '', embeds: [embed, infoEmbed] }).catch(()=>{});
       song.waitMsg = null;
    } else {
       queue.textChannel.send({ embeds: [embed, infoEmbed] }).catch(()=>{});
    }
  } catch (err) {
    console.error(err);
    queue.songs.shift();
    playNext(guildId, client);
  }
}

module.exports = {
  name: 'play',
  aliases: ['p'],
  description: 'Memutar lagu atau menambahkannya ke antrean',
  usage: 'play <url yt / judul lagu>',
  emoji: '🎵',
  category: 'download',
  async execute(ctx) {
    const args = ctx.args;
    if (!args.length) {
      return ctx.reply('❌ | ' + toSmallCaps('Tolong berikan link YouTube atau judul lagu.'));
    }

    const voiceChannel = ctx.member.voice.channel;
    if (!voiceChannel) {
      return ctx.reply('❌ | ' + toSmallCaps('Kamu harus berada di Voice Channel terlebih dahulu!'));
    }

    const permissions = voiceChannel.permissionsFor(ctx.client.user);
    if (!permissions.has('Connect') || !permissions.has('Speak')) {
      return ctx.reply('❌ | ' + toSmallCaps('Bot tidak memiliki izin untuk bergabung atau berbicara di Voice Channel tersebut.'));
    }

    const query = args.join(' ');
    const isUrl = /^https?:\/\//.test(args[0]);
    const isYouTube = isUrl ? (query.includes('youtube.com') || query.includes('youtu.be')) : true;

    const apiConfig = config.api || {};
    const baseUrl = apiConfig.baseUrl || 'https://api.beraknew.web.id';
    const apiKey = apiConfig.apiKey || 'zar_7e654634ac8c43f6aa655045dddd4774';

    let waitMsg = await ctx.reply('⏳ | ' + toSmallCaps('Mencari lagu...'));

    try {
      const audioData = await fetchAudioData(query, isYouTube, baseUrl, apiKey, false);
      audioData.requesterId = ctx.author.id;
      audioData.waitMsg = waitMsg;

      if (!ctx.client.musicQueues) {
        ctx.client.musicQueues = new Map();
      }

      let queue = ctx.client.musicQueues.get(voiceChannel.guild.id);

      if (!queue) {
        const player = createAudioPlayer({
          behaviors: {
            noSubscriber: NoSubscriberBehavior.Play,
          },
        });

        queue = {
          textChannel: ctx.channel,
          voiceChannel: voiceChannel,
          connection: null,
          player: player,
          songs: [],
          playing: false,
          stopped: false,
          baseUrl,
          apiKey
        };

        ctx.client.musicQueues.set(voiceChannel.guild.id, queue);

        queue.connection = joinVoiceChannel({
          channelId: voiceChannel.id,
          guildId: voiceChannel.guild.id,
          adapterCreator: voiceChannel.guild.voiceAdapterCreator,
        });

        queue.connection.subscribe(queue.player);

        queue.player.on(AudioPlayerStatus.Idle, () => {
          if (queue.stopped) return;
          queue.songs.shift();
          playNext(voiceChannel.guild.id, ctx.client);
        });

        queue.player.on('error', error => {
          console.error('Error Audio Player:', error.message);
          queue.textChannel.send('❌ | ' + toSmallCaps('Terjadi kesalahan saat memutar audio.')).catch(()=>{});
          if (queue.stopped) return;
          queue.songs.shift();
          playNext(voiceChannel.guild.id, ctx.client);
        });
      }

      queue.songs.push(audioData);

      if (!queue.playing) {
        playNext(voiceChannel.guild.id, ctx.client);
      } else {
        const embed = new EmbedBuilder()
          .setColor(config.bot?.color || 0x5865f2)
          .setDescription(`Berhasil ditambahkan ke antrean: **${toSmallCaps(audioData.title)}**`);
        waitMsg.edit({ content: '', embeds: [embed] });
      }

    } catch (err) {
      console.error(err);
      waitMsg.edit('❌ | ' + toSmallCaps(err.message || 'Terjadi kesalahan pada sistem.'));
    }
  }
};
