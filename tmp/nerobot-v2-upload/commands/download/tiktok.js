const { ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder } = require('discord.js');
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

module.exports = {
  name: 'tiktok',
  aliases: ['tt', 'ttdl'],
  description: 'Download video TikTok',
  usage: 'tiktok <url>',
  emoji: '🎵',
  category: 'download',
  async execute(ctx) {
    const url = ctx.args[0];
    if (!url) {
      return ctx.reply('❌ | ' + toSmallCaps('Tolong berikan link TikTok yang valid.'));
    }

    const apiConfig = config.api || {};
    const baseUrl = apiConfig.baseUrl || 'https://api.beraknew.web.id';
    const apiKey = apiConfig.apiKey || 'zar_7e654634ac8c43f6aa655045dddd4774';
    const endpoint = `${baseUrl}/api/dl/tiktok`;

    const apiPromise = axios.get(endpoint, {
      params: { url: url, apikey: apiKey },
      validateStatus: () => true,
      timeout: 15000
    }).catch(() => null);

    let waitMsg = await ctx.reply('⏳ | ' + toSmallCaps('Proses...'));

    try {
      const response = await apiPromise;
      if (!response) {
        return waitMsg.edit('❌ | ' + toSmallCaps('Gagal menghubungi server API, coba lagi nanti.'));
      }

      const data = response.data;
      if (!data || data.status === false || !data.data) {

        const errMsg = data?.error || data?.message || 'Gagal mengambil data, API sedang bermasalah.';
        return waitMsg.edit('❌ | ' + toSmallCaps(errMsg));
      }

      const tt = data.data;
      const stats = tt.stats || {};
      const author = tt.author || {};

      const videoNoWm = tt.links?.find(l => l.name.toLowerCase().includes('no watermark'))?.url || tt.links?.[0]?.url;

      if (!videoNoWm) {
        return waitMsg.edit('❌ | ' + toSmallCaps('Video tidak ditemukan dari API.'));
      }

      const title = toSmallCaps(tt.title || tt.desc || 'Tidak ada caption');
      const nickname = toSmallCaps(author.nickname || 'Unknown');

      const em = config.tiktok?.emojis || {};
      const likeEm = em.like || '❤️';
      const commentEm = em.comment || '💬';
      const shareEm = em.share || '🔁';
      const viewEm = em.views || '👁️';

      const caption = `**${nickname}**\n📝 ᴄᴀᴘᴛɪᴏɴ : ${title}\n📊 sᴛᴀᴛɪsᴛɪᴋ:\n${likeEm} ${stats.likes || 0} ʟɪᴋᴇs | ${commentEm} ${stats.comments || 0} ᴄᴏᴍᴍᴇɴᴛs\n${shareEm} ${stats.shares || 0} sʜᴀʀᴇs | ${viewEm} ${stats.views || 0} ᴠɪᴇᴡs`;

      const downloadBtn = new ButtonBuilder()
        .setLabel(toSmallCaps('Unduh'))
        .setStyle(ButtonStyle.Link)
        .setURL(videoNoWm);

      if (em.download) downloadBtn.setEmoji(em.download);

      const audioBtn = new ButtonBuilder()
        .setCustomId('tt_audio')
        .setLabel(toSmallCaps('Audio'))
        .setStyle(ButtonStyle.Secondary);

      if (em.audio) audioBtn.setEmoji(em.audio);

      const actionRow = new ActionRowBuilder().addComponents(downloadBtn, audioBtn);

      try {

        const videoAttachment = new AttachmentBuilder(videoNoWm, { name: 'tiktok-video.mp4' });

        await waitMsg.edit({
          content: caption,
          files: [videoAttachment],
          components: [actionRow]
        });
      } catch (err) {

        await waitMsg.edit({
           content: `${caption}\n\n🔗 ʟɪɴᴋ ᴠɪᴅᴇᴏ (ꜰɪʟᴇ ᴛᴇʀʟᴀʟᴜ ʙᴇsᴀʀ ᴜɴᴛᴜᴋ ᴅɪsᴄᴏʀᴅ) : ${videoNoWm}`,
           files: [],
           components: [actionRow]
        });
      }

      const sentMsg = waitMsg;

      if (sentMsg && sentMsg.createMessageComponentCollector) {

        const collector = sentMsg.createMessageComponentCollector({ time: 300000 });

        collector.on('collect', async (i) => {
          await i.deferReply({ ephemeral: true }).catch(() => {});

          if (i.customId === 'tt_audio') {
             try {

                const fs = require('fs');
                const path = require('path');
                const ffmpeg = require('fluent-ffmpeg');
                const ffmpegStatic = require('ffmpeg-static');

                ffmpeg.setFfmpegPath(ffmpegStatic);

                const timestamp = Date.now();
                const tempVideo = path.join(__dirname, `temp_${timestamp}.mp4`);
                const tempAudio = path.join(__dirname, `temp_${timestamp}.mp3`);

                const vidRes = await axios.get(videoNoWm, { responseType: 'arraybuffer' });
                fs.writeFileSync(tempVideo, vidRes.data);

                await new Promise((resolve, reject) => {
                   ffmpeg(tempVideo)
                    .output(tempAudio)
                    .noVideo()
                    .audioCodec('libmp3lame')
                    .on('end', resolve)
                    .on('error', reject)
                    .run();
                });

                const audioAttachment = new AttachmentBuilder(tempAudio, { name: 'tiktok-audio.mp3' });

                await i.followUp({
                   content: '🎵 | ' + toSmallCaps('Berikut adalah audionya.'),
                   files: [audioAttachment]
                });

                if (fs.existsSync(tempVideo)) fs.unlinkSync(tempVideo);
                if (fs.existsSync(tempAudio)) fs.unlinkSync(tempAudio);

             } catch (err) {
                console.error('Audio Convert Error:', err.message);
                await i.followUp('❌ | ' + toSmallCaps('Gagal mengkonversi video menjadi audio.'));
             }
          }
        });

        collector.on('end', () => {
           audioBtn.setDisabled(true);

           const disabledRow = new ActionRowBuilder().addComponents(downloadBtn, audioBtn);
           sentMsg.edit({ components: [disabledRow] }).catch(() => {});
        });
      }

    } catch (err) {
      console.error(err);
      if (waitMsg && waitMsg.edit) {
        await waitMsg.edit('❌ | ' + toSmallCaps('Terjadi kesalahan saat memproses permintaan.'));
      }
    }
  }
};
