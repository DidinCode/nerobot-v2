const { AttachmentBuilder } = require('discord.js');
const axios = require('axios');
const { toSmallCaps } = require('../../utils/format');
const { getNexxoConfig } = require('../../utils/nexxoApi');

module.exports = {
  name: 'bratanime',
  description: toSmallCaps('Buat gambar anime gaya brat dengan teks'),
  usage: 'bratanime <teks>',
  category: 'maker',
  emoji: '🖼️',
  async execute(ctx) {
    const text = ctx.args.join(' ').trim();

    if (!text) {
      return ctx.reply('❌ | ' + toSmallCaps('Tolong masukkan teksnya!\nContoh: !bratanime halo semua'));
    }

    let nexxo;
    try {
      nexxo = getNexxoConfig('bratanime');
    } catch (e) {
      return ctx.reply('❌ | ' + toSmallCaps(e.message));
    }

    let waitMsg = null;
    if (ctx.source === 'interaction') {
      if (!(ctx.interaction.replied || ctx.interaction.deferred)) {
        await ctx.interaction.deferReply();
      }
      await ctx.interaction.editReply('⏳ | ' + toSmallCaps('Membuat gambar brat anime...'));
    } else {
      waitMsg = await ctx.reply('⏳ | ' + toSmallCaps('Membuat gambar brat anime...'));
    }

    try {
      const response = await axios.get(nexxo.url, {
        params: {
          apikey: nexxo.apiKey,
          text
        },
        responseType: 'arraybuffer',
        timeout: 25000,
        validateStatus: () => true
      });

      const contentType = response.headers['content-type'] || '';
      if (response.status !== 200 || contentType.includes('application/json')) {
        let errMsg = 'Gagal membuat gambar brat anime.';
        try {
          const parsed = JSON.parse(Buffer.from(response.data).toString('utf8'));
          if (parsed?.message) errMsg = parsed.message;
        } catch {}
        throw new Error(errMsg);
      }

      const buffer = Buffer.from(response.data);
      const attachment = new AttachmentBuilder(buffer, { name: 'bratanime.png' });

      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply({ content: '', files: [attachment] });
      } else {
        await waitMsg.edit({ content: '', files: [attachment] });
      }
    } catch (err) {
      console.error('[BRATANIME]', err);
      const failText = '❌ | ' + toSmallCaps(err.message || 'Gagal membuat gambar brat anime.');
      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply(failText).catch(() => {});
      } else if (waitMsg) {
        await waitMsg.edit(failText).catch(() => {});
      }
    }
  }
};
