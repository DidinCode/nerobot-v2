const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const axios = require('axios');
const config = require('../../config');
const { toSmallCaps } = require('../../utils/format');
const { callNexxoJson, resolveInputImageUrl, sendInitialStatus, finishReply } = require('../../utils/nexxoApi');

module.exports = {
  name: 'editimage',
  aliases: ['aiedit'],
  description: toSmallCaps('Edit gambar menggunakan AI sesuai prompt'),
  usage: 'editimage <url gambar / lampiran> <prompt>',
  category: 'artificial intelligence',
  async execute(ctx) {
    const inputImg = await resolveInputImageUrl(ctx);
    const promptArgs = inputImg && !inputImg.fromAttachment ? ctx.args.slice(1) : ctx.args;
    const prompt = promptArgs.join(' ').trim();

    if (!inputImg || !prompt) {
      return ctx.reply(
        toSmallCaps('Format salah! Gunakan: !editimage <url gambar> <prompt> atau balas/kirim gambar dengan caption !editimage <prompt>')
      );
    }

    const waitMsg = await sendInitialStatus(ctx, 'Sedang memproses edit gambar dengan AI...');

    try {
      const data = await callNexxoJson('editimage', { url: inputImg.url, prompt }, 60000);
      const outputUrl = Array.isArray(data.result?.output_url)
        ? data.result.output_url[0]
        : (data.result?.output_url || data.output_url);

      if (!outputUrl) {
        throw new Error('Hasil gambar tidak ditemukan dari API.');
      }

      const embed = new EmbedBuilder()
        .setColor(config.bot?.color || 0x5865f2)
        .setTitle(toSmallCaps('[ AI Edit Image ]'))
        .setDescription(`**${toSmallCaps('Prompt')}:** ${toSmallCaps(prompt)}`);

      try {
        const imgRes = await axios.get(outputUrl, { responseType: 'arraybuffer', timeout: 30000 });
        const attachment = new AttachmentBuilder(Buffer.from(imgRes.data), { name: 'editimage.png' });
        embed.setImage('attachment://editimage.png');
        return await finishReply(ctx, waitMsg, { content: '', embeds: [embed], files: [attachment] });
      } catch {
        embed.setImage(outputUrl);
        return await finishReply(ctx, waitMsg, { content: '', embeds: [embed] });
      }
    } catch (err) {
      console.error('[AI EDITIMAGE]', err);
      return await finishReply(ctx, waitMsg, toSmallCaps(`Gagal mengedit gambar: ${err.message || 'Terjadi kesalahan.'}`)).catch(() => {});
    }
  }
};
