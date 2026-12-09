const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const axios = require('axios');
const config = require('../../config');
const { toSmallCaps } = require('../../utils/format');
const { callNexxoJson, sendInitialStatus, finishReply } = require('../../utils/nexxoApi');

module.exports = {
  name: 'logo',
  aliases: ['ailogo'],
  description: toSmallCaps('Buat desain logo AI berdasarkan teks dan kata kunci'),
  usage: 'logo <teks> | <kata kunci>',
  category: 'artificial intelligence',
  async execute(ctx) {
    const raw = ctx.args.join(' ').trim();
    if (!raw) {
      return ctx.reply(toSmallCaps('Masukkan teks logo! Contoh: !logo didin | bulat kek kopi'));
    }

    let text = '';
    let keywords = '';
    if (raw.includes('|')) {
      const [left, ...rest] = raw.split('|');
      text = left.trim();
      keywords = rest.join('|').trim() || text;
    } else if (ctx.args.length > 1) {
      text = ctx.args[0].trim();
      keywords = ctx.args.slice(1).join(' ').trim();
    } else {
      text = raw;
      keywords = raw;
    }

    if (!text) {
      return ctx.reply(toSmallCaps('Teks logo tidak boleh kosong! Contoh: !logo didin | bulat kek kopi'));
    }

    const waitMsg = await sendInitialStatus(ctx, 'Sedang membuat desain logo AI...');

    try {
      const data = await callNexxoJson('logo', { text, keywords }, 30000);
      const assets = (data.result?.assets || []).filter(item => item?.imageUrl);

      if (!assets.length) {
        throw new Error('Desain logo tidak ditemukan untuk kata kunci tersebut.');
      }

      const picked = assets[0];
      const imageUrl = picked.imageRetinaUrl || picked.imageUrl;

      const embed = new EmbedBuilder()
        .setColor(config.bot?.color || 0x5865f2)
        .setTitle(toSmallCaps('[ AI Logo Generator ]'))
        .setDescription(
          [
            `**${toSmallCaps('Teks')}:** ${toSmallCaps(text)}`,
            `**${toSmallCaps('Kata Kunci')}:** ${toSmallCaps(keywords)}`,
            picked.designName ? `**${toSmallCaps('Desain')}:** ${toSmallCaps(picked.designName)}` : null,
            picked.designerName ? `**${toSmallCaps('Desainer')}:** ${toSmallCaps(picked.designerName)}` : null
          ].filter(Boolean).join('\n')
        );

      try {
        const imgRes = await axios.get(imageUrl, { responseType: 'arraybuffer', timeout: 30000 });
        const attachment = new AttachmentBuilder(Buffer.from(imgRes.data), { name: 'logo.png' });
        embed.setImage('attachment://logo.png');
        return await finishReply(ctx, waitMsg, { content: '', embeds: [embed], files: [attachment] });
      } catch {
        embed.setImage(imageUrl);
        return await finishReply(ctx, waitMsg, { content: '', embeds: [embed] });
      }
    } catch (err) {
      console.error('[AI LOGO]', err);
      return await finishReply(ctx, waitMsg, toSmallCaps(`Gagal membuat logo: ${err.message || 'Terjadi kesalahan.'}`)).catch(() => {});
    }
  }
};
