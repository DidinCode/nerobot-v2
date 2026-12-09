const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const axios = require('axios');
const config = require('../../config');
const { toSmallCaps } = require('../../utils/format');
const { callNexxoJson, resolveInputImageUrl, sendInitialStatus, finishReply } = require('../../utils/nexxoApi');

module.exports = {
  name: 'remini',
  aliases: ['hd', 'enhance'],
  description: toSmallCaps('Tingkatkan kualitas dan resolusi foto menjadi HD dengan AI'),
  usage: 'remini <url gambar / lampiran>',
  category: 'artificial intelligence',
  async execute(ctx) {
    const inputImg = await resolveInputImageUrl(ctx);
    if (!inputImg) {
      return ctx.reply(
        toSmallCaps('Kirim atau balas gambar dengan caption !remini, atau gunakan !remini <url gambar>')
      );
    }

    const waitMsg = await sendInitialStatus(ctx, 'Sedang meningkatkan kualitas gambar menjadi HD...');

    try {
      const data = await callNexxoJson('remini', { url: inputImg.url }, 45000);
      const enhancedUrl = data.enhanced_image || data.enhanced_file_url || data.result?.enhanced_image;

      if (!enhancedUrl) {
        throw new Error('Hasil gambar HD tidak ditemukan dari API.');
      }

      const infoLines = [
        data.original_resolution && data.output_resolution
          ? `**${toSmallCaps('Resolusi')}:** ${data.original_resolution} -> ${data.output_resolution}`
          : null,
        data.original_size && data.output_size
          ? `**${toSmallCaps('Ukuran')}:** ${data.original_size} -> ${data.output_size}`
          : null,
        data.processing_time
          ? `**${toSmallCaps('Waktu Proses')}:** ${data.processing_time}`
          : null
      ].filter(Boolean);

      const embed = new EmbedBuilder()
        .setColor(config.bot?.color || 0x5865f2)
        .setTitle(toSmallCaps('[ AI Remini Enhancer ]'));

      if (infoLines.length) {
        embed.setDescription(infoLines.join('\n'));
      }

      try {
        const imgRes = await axios.get(enhancedUrl, { responseType: 'arraybuffer', timeout: 30000 });
        const ext = data.output_format || 'jpg';
        const filename = `remini.${ext}`;
        const attachment = new AttachmentBuilder(Buffer.from(imgRes.data), { name: filename });
        embed.setImage(`attachment://${filename}`);
        return await finishReply(ctx, waitMsg, { content: '', embeds: [embed], files: [attachment] });
      } catch {
        embed.setImage(enhancedUrl);
        return await finishReply(ctx, waitMsg, { content: '', embeds: [embed] });
      }
    } catch (err) {
      console.error('[AI REMINI]', err);
      return await finishReply(ctx, waitMsg, toSmallCaps(`Gagal meningkatkan gambar: ${err.message || 'Terjadi kesalahan.'}`)).catch(() => {});
    }
  }
};
