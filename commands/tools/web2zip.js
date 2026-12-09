const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../../config');
const { toSmallCaps } = require('../../utils/format');
const { callNexxoJson, sendInitialStatus, finishReply } = require('../../utils/nexxoApi');

module.exports = {
  name: 'web2zip',
  aliases: [],
  description: toSmallCaps('Download seluruh aset website menjadi file ZIP'),
  usage: 'web2zip <url website>',
  category: 'tools',
  async execute(ctx) {
    let targetUrl = ctx.args[0]?.trim();
    if (!targetUrl) {
      return ctx.reply(toSmallCaps('Masukkan URL website! Contoh: !web2zip https://example.com'));
    }

    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }

    const waitMsg = await sendInitialStatus(ctx, 'Sedang mengarsipkan website ke format ZIP...');

    try {
      const data = await callNexxoJson('web2zip', { url: targetUrl }, 90000);
      const result = data.result || data;
      const downloadUrl = result.downloadUrl || result.download_url || result.url_zip;

      if (!downloadUrl) {
        throw new Error('Link unduhan ZIP tidak ditemukan dari API.');
      }

      const lines = [
        `**${toSmallCaps('Target URL')}:** ${result.url || targetUrl}`,
        result.copiedFilesAmount !== undefined
          ? `**${toSmallCaps('Total File')}:** ${result.copiedFilesAmount}`
          : null,
        `**${toSmallCaps('Status')}:** ${toSmallCaps('Arsip ZIP siap diunduh')}`
      ].filter(Boolean);

      const embed = new EmbedBuilder()
        .setColor(config.bot?.color || 0x5865f2)
        .setTitle(toSmallCaps('[ Web To ZIP ]'))
        .setDescription(lines.join('\n'));

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel(toSmallCaps('Unduh ZIP'))
          .setStyle(ButtonStyle.Link)
          .setURL(downloadUrl)
      );

      return await finishReply(ctx, waitMsg, { content: '', embeds: [embed], components: [row] });
    } catch (err) {
      console.error('[TOOLS WEB2ZIP]', err);
      return await finishReply(ctx, waitMsg, toSmallCaps(`Gagal mengonversi web ke ZIP: ${err.message || 'Terjadi kesalahan.'}`)).catch(() => {});
    }
  }
};
