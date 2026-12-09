const { EmbedBuilder } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, NoSubscriberBehavior } = require('@discordjs/voice');
const axios = require('axios');
const config = require('../../config');
const { toSmallCaps } = require('../../utils/format');
const { getNexxoConfig: getNexxoEndpointConfig } = require('../../utils/nexxoApi');

const PLATFORM_LABELS = {
  youtube: 'YouTube',
  spotify: 'Spotify',
  soundcloud: 'SoundCloud'
};

const PLATFORM_COLORS = {
  youtube: 0xFF0000,
  spotify: 0x1DB954,
  soundcloud: 0xFF5500
};

function getNexxoConfig() {
  return getNexxoEndpointConfig();
}

async function searchYouTubeTrack(query, isAutoplay = false) {
  try {
    const searchRes = await axios.get(`https://api.siputzx.my.id/api/s/youtube?query=${encodeURIComponent(query)}`, { timeout: 15000 });
    const items = searchRes.data?.data;
    if (Array.isArray(items) && items.length > 0) {
      const track = items[isAutoplay ? Math.floor(Math.random() * Math.min(items.length, 5)) : 0];
      if (track?.url) {
        return {
          url: track.url,
          title: track.title || '',
          thumbnail: track.thumbnail || track.image || '',
          author: track.author?.name || 'YouTube'
        };
      }
    }
  } catch {}

  const htmlRes = await axios.get(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  const matches = [...String(htmlRes.data).matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map(m => m[1]);
  const uniqueIds = [...new Set(matches)];
  if (!uniqueIds.length) {
    throw new Error('Lagu tidak ditemukan di YouTube.');
  }
  const pickedId = uniqueIds[isAutoplay ? Math.floor(Math.random() * Math.min(uniqueIds.length, 5)) : 0];
  return {
    url: `https://www.youtube.com/watch?v=${pickedId}`,
    title: '',
    thumbnail: `https://img.youtube.com/vi/${pickedId}/hqdefault.jpg`,
    author: 'YouTube'
  };
}

async function fetchYouTubeAudio(query, baseUrl, apiKey, isAutoplay = false) {
  let ytUrl = query;
  let searchMeta = null;

  if (!/^https?:\/\//i.test(query)) {
    searchMeta = await searchYouTubeTrack(query, isAutoplay);
    ytUrl = searchMeta.url;
  }

  const ytEndpoint = `${baseUrl}/api/dl/yt`;
  let data = null;

  for (const [format, quality] of [['mp4', '720'], ['mp3', '128']]) {
    try {
      const res = await axios.get(ytEndpoint, {
        params: { apikey: apiKey, url: ytUrl, format, quality },
        timeout: 25000
      });
      if (res.data?.status && res.data?.data?.download_url) {
        data = res.data.data;
        break;
      }
    } catch {}
  }

  if (!data?.download_url) {
    throw new Error('Gagal mendownload audio dari YouTube.');
  }

  const match = ytUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([^&?/]{11})/);
  const videoId = data.videoId || (match ? match[1] : null);

  return {
    downloadUrl: data.download_url,
    title: data.title || searchMeta?.title || 'YouTube Audio',
    type: 'YouTube',
    sourceKey: 'youtube',
    thumbnail: videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : (searchMeta?.thumbnail || ''),
    authorName: searchMeta?.author || 'YouTube',
    sourceUrl: ytUrl
  };
}

async function fetchSpotifyAudio(query, baseUrl, apiKey) {
  let searchQuery = query;

  if (/^https?:\/\/open\.spotify\.com\//i.test(query)) {
    try {
      const oembed = await axios.get('https://open.spotify.com/oembed', {
        params: { url: query },
        timeout: 15000
      });
      if (oembed.data?.title) {
        searchQuery = oembed.data.title;
      }
    } catch {}
  }

  const res = await axios.get(`${baseUrl}/api/dl/spotifyplay`, {
    params: { apikey: apiKey, q: searchQuery },
    timeout: 25000
  });

  const data = res.data;
  if (!data || data.status === false || !data.result?.download) {
    throw new Error(data?.message || 'Lagu tidak ditemukan di Spotify.');
  }

  const result = data.result;
  return {
    downloadUrl: result.download,
    title: result.title || searchQuery,
    type: 'Spotify',
    sourceKey: 'spotify',
    thumbnail: result.cover || '',
    authorName: result.artist || 'Spotify',
    sourceUrl: result.spotify || ''
  };
}

async function fetchSoundCloudAudio(query, baseUrl, apiKey, isAutoplay = false) {
  let scUrl = query;
  let searchTitle = '';

  if (!/^https?:\/\//i.test(query)) {
    const searchRes = await axios.get(`${baseUrl}/api/search/soundcloud`, {
      params: { apikey: apiKey, q: query },
      timeout: 25000
    });

    const items = searchRes.data?.data?.items;
    if (!searchRes.data || searchRes.data.status === false || !Array.isArray(items) || items.length === 0) {
      throw new Error('Lagu tidak ditemukan di SoundCloud.');
    }

    const tracks = items.filter(item => item.kind === 'track' || (item.permalink_url && !item.permalink_url.includes('/sets/')));
    const pool = tracks.length > 0 ? tracks : items;
    const picked = pool[isAutoplay ? Math.floor(Math.random() * Math.min(pool.length, 5)) : 0];

    scUrl = picked.permalink_url;
    searchTitle = picked.title || '';
  }

  const dlRes = await axios.get(`${baseUrl}/api/dl/soundcloud`, {
    params: { apikey: apiKey, url: scUrl },
    timeout: 25000
  });

  const dlData = dlRes.data;
  const result = dlData?.result;
  const streamUrl = result?.download || result?.stream;

  if (!dlData || dlData.status === false || !streamUrl) {
    throw new Error('Gagal mendownload audio dari SoundCloud.');
  }

  return {
    downloadUrl: streamUrl,
    title: result.title || searchTitle || 'SoundCloud Audio',
    type: 'SoundCloud',
    sourceKey: 'soundcloud',
    thumbnail: result.artwork_url || '',
    authorName: result.artist || 'SoundCloud',
    sourceUrl: result.permalink_url || scUrl
  };
}

async function fetchAudioData(query, source, baseUrl, apiKey, isAutoplay = false) {
  if (source === 'spotify') {
    return fetchSpotifyAudio(query, baseUrl, apiKey);
  }
  if (source === 'soundcloud') {
    return fetchSoundCloudAudio(query, baseUrl, apiKey, isAutoplay);
  }
  if (source === 'youtube') {
    return fetchYouTubeAudio(query, baseUrl, apiKey, isAutoplay);
  }

  // Otomatis gabungkan 3 sumber (Spotify, YouTube, SoundCloud) dan ambil hasil valid tercepat
  try {
    return await Promise.any([
      fetchSpotifyAudio(query, baseUrl, apiKey),
      fetchYouTubeAudio(query, baseUrl, apiKey, isAutoplay),
      fetchSoundCloudAudio(query, baseUrl, apiKey, isAutoplay)
    ]);
  } catch {
    throw new Error('Lagu tidak ditemukan di YouTube, Spotify, maupun SoundCloud.');
  }
}

async function playNext(guildId, client) {
  const queue = client.musicQueues.get(guildId);
  if (!queue || queue.stopped) return;

  if (queue.songs.length === 0) {
    queue.playing = false;
    const autoplayEnabled = client.autoplayMap && client.autoplayMap.get(guildId);
    if (autoplayEnabled && queue.lastSong) {
      const last = queue.lastSong;
      const randomQuery = (last.authorName && !['YouTube', 'Spotify', 'SoundCloud'].includes(last.authorName))
        ? `${last.authorName} song`
        : `${last.title.split(' ')[0]} song`;

      try {
        const audioData = await fetchAudioData(randomQuery, null, queue.baseUrl, queue.apiKey, true);
        if (audioData) {
          audioData.requesterId = client.user.id;
          audioData.isAutoplay = true;
          queue.songs.push(audioData);
          return playNext(guildId, client);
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

    const displayLink = (song.sourceUrl && song.sourceUrl.length <= 500) ? song.sourceUrl : null;
    const titleDisplay = displayLink
      ? `[**${toSmallCaps(song.title)}**](${displayLink})`
      : `**${toSmallCaps(song.title)}**`;

    const embed = new EmbedBuilder()
      .setColor(PLATFORM_COLORS[song.sourceKey] || config.bot?.color || 0x5865f2)
      .setAuthor({ name: song.type + (song.isAutoplay ? ' (AutoPlay)' : '') })
      .setDescription(titleDisplay);

    if (song.authorName && song.authorName !== song.type) embed.setTitle(toSmallCaps(song.authorName));
    if (song.thumbnail) embed.setThumbnail(song.thumbnail);

    const infoEmbed = new EmbedBuilder()
      .setColor(0xE5E5E5)
      .setDescription(`Started playing **${toSmallCaps(song.title)}**\nRequested by: <@${song.requesterId}>`);

    if (song.waitMsg) {
      song.waitMsg.edit({ content: '', embeds: [embed, infoEmbed], components: [] }).catch(() => {});
      song.waitMsg = null;
    } else {
      queue.textChannel.send({ embeds: [embed, infoEmbed] }).catch(() => {});
    }
  } catch (err) {
    console.error('[PLAY] Error memutar audio:', err);
    queue.songs.shift();
    playNext(guildId, client);
  }
}

async function enqueueAndPlay({ client, channel, voiceChannel, authorId, query, source, waitMsg }) {
  const { baseUrl, apiKey } = getNexxoConfig();

  const audioData = await fetchAudioData(query, source, baseUrl, apiKey, false);
  audioData.requesterId = authorId;
  audioData.waitMsg = waitMsg;

  if (!client.musicQueues) {
    client.musicQueues = new Map();
  }

  let queue = client.musicQueues.get(voiceChannel.guild.id);

  if (!queue) {
    const player = createAudioPlayer({
      behaviors: {
        noSubscriber: NoSubscriberBehavior.Play,
      },
    });

    queue = {
      textChannel: channel,
      voiceChannel: voiceChannel,
      connection: null,
      player: player,
      songs: [],
      playing: false,
      stopped: false,
      baseUrl,
      apiKey
    };

    client.musicQueues.set(voiceChannel.guild.id, queue);

    queue.connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: voiceChannel.guild.id,
      adapterCreator: voiceChannel.guild.voiceAdapterCreator,
    });

    queue.connection.on('error', (error) => {
      console.error('[PLAY] Error koneksi voice:', error);
    });

    queue.connection.subscribe(queue.player);

    queue.player.on(AudioPlayerStatus.Idle, () => {
      if (queue.stopped) return;
      queue.songs.shift();
      playNext(voiceChannel.guild.id, client);
    });

    queue.player.on('error', error => {
      console.error('Error Audio Player:', error.message);
      queue.textChannel.send('❌ | ' + toSmallCaps('Terjadi kesalahan saat memutar audio.')).catch(() => {});
      if (queue.stopped) return;
      queue.songs.shift();
      playNext(voiceChannel.guild.id, client);
    });
  }

  queue.songs.push(audioData);

  if (!queue.playing) {
    playNext(voiceChannel.guild.id, client);
  } else {
    const embed = new EmbedBuilder()
      .setColor(PLATFORM_COLORS[audioData.sourceKey] || config.bot?.color || 0x5865f2)
      .setAuthor({ name: audioData.type })
      .setDescription(`Berhasil ditambahkan ke antrean: **${toSmallCaps(audioData.title)}**`);
    if (audioData.thumbnail) embed.setThumbnail(audioData.thumbnail);
    await waitMsg.edit({ content: '', embeds: [embed], components: [] }).catch(() => {});
  }
}

function detectDirectSource(args) {
  const first = args[0];
  const lower = first.toLowerCase();

  if (/^https?:\/\//i.test(first)) {
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
      return { source: 'youtube', query: first };
    }
    if (lower.includes('open.spotify.com')) {
      return { source: 'spotify', query: first };
    }
    if (lower.includes('soundcloud.com')) {
      return { source: 'soundcloud', query: first };
    }
    return { source: 'unsupported', query: first };
  }

  if (args.length > 1) {
    if (lower === 'yt' || lower === 'youtube') {
      return { source: 'youtube', query: args.slice(1).join(' ') };
    }
    if (lower === 'sp' || lower === 'spotify') {
      return { source: 'spotify', query: args.slice(1).join(' ') };
    }
    if (lower === 'sc' || lower === 'soundcloud') {
      return { source: 'soundcloud', query: args.slice(1).join(' ') };
    }
  }

  return { source: null, query: args.join(' ') };
}

module.exports = {
  name: 'play',
  aliases: ['p'],
  description: 'Memutar lagu otomatis dari YouTube, Spotify, atau SoundCloud',
  usage: 'play <url / judul lagu>',
  emoji: '🎵',
  category: 'download',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply('❌ | ' + toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    const args = ctx.args;
    if (!args.length) {
      return ctx.reply('❌ | ' + toSmallCaps('Tolong berikan judul lagu atau link YouTube, Spotify, maupun SoundCloud.'));
    }

    const voiceChannel = ctx.member?.voice?.channel;
    if (!voiceChannel) {
      return ctx.reply('❌ | ' + toSmallCaps('Kamu harus berada di Voice Channel terlebih dahulu!'));
    }

    const guardChannelId = ctx.client.guardVoiceChannels?.get(voiceChannel.guild.id);
    if (guardChannelId) {
      return ctx.reply('❌ | ' + toSmallCaps('Bot sedang bertugas sebagai penjaga di voice channel ') + `<#${guardChannelId}>! ` + toSmallCaps('Gunakan !stop untuk menghentikan penjaga terlebih dahulu.'));
    }

    const permissions = voiceChannel.permissionsFor(ctx.client.user);
    if (!permissions?.has('Connect') || !permissions?.has('Speak')) {
      return ctx.reply('❌ | ' + toSmallCaps('Bot tidak memiliki izin untuk bergabung atau berbicara di Voice Channel tersebut.'));
    }

    const { source, query } = detectDirectSource(args);

    if (source === 'unsupported') {
      return ctx.reply('❌ | ' + toSmallCaps('Link tidak didukung! Gunakan link YouTube, Spotify, atau SoundCloud.'));
    }

    const loadingText = source
      ? `⏳ | ${toSmallCaps(`Mencari lagu di ${PLATFORM_LABELS[source]}...`)}`
      : `⏳ | ${toSmallCaps('Mencari lagu...')}`;

    const waitMsg = await ctx.reply(loadingText);

    try {
      await enqueueAndPlay({
        client: ctx.client,
        channel: ctx.channel,
        voiceChannel,
        authorId: ctx.author.id,
        query,
        source,
        waitMsg
      });
    } catch (err) {
      console.error('[PLAY]', err);
      await waitMsg.edit('❌ | ' + toSmallCaps(err.message || 'Terjadi kesalahan pada sistem.')).catch(() => {});
    }
  }
};
