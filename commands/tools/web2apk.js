const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder } = require('discord.js');
const axios = require('axios');
const config = require('../../config');
const { toSmallCaps } = require('../../utils/format');
const { getNexxoConfig, sendInitialStatus, finishReply } = require('../../utils/nexxoApi');

module.exports = {
  name: 'web2apk',
  aliases: [],
  description: toSmallCaps('Konversi website menjadi aplikasi Android APK'),
  usage: 'web2apk <url website> | <nama aplikasi>',
  category: 'tools',
  async execute(ctx) {
    const raw = ctx.args.join(' ').trim();
    if (!raw) {
      return ctx.reply(
        toSmallCaps('Masukkan URL dan nama aplikasi! Contoh: !web2apk https://example.com | Nama App')
      );
    }

    let targetUrl = '';
    let appName = '';

    if (raw.includes('|')) {
      const [left, ...rest] = raw.split('|');
      targetUrl = left.trim();
      appName = rest.join('|').trim();
    } else {
      targetUrl = ctx.args[0].trim();
      appName = ctx.args.slice(1).join(' ').trim();
    }

    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }

    if (!appName) {
      try {
        appName = new URL(targetUrl).hostname.replace(/^www\./i, '').split('.')[0] || 'WebApp';
      } catch {
        appName = 'WebApp';
      }
    }

    const waitMsg = await sendInitialStatus(ctx, 'Sedang membangun aplikasi APK dari website (mohon tunggu beberapa saat)...');

    try {
      const { url: endpoint, apiKey } = getNexxoConfig('web2apk');
      const res = await axios.get(endpoint, {
        params: { apikey: apiKey, url: targetUrl, name: appName },
        responseType: 'arraybuffer',
        timeout: 180000,
        validateStatus: () => true
      });

      const ct = (res.headers['content-type'] || '').toLowerCase();

      if (res.status !== 200) {
        let errMsg = `Gagal membuat APK (${res.status}).`;
        if (ct.includes('json')) {
          try {
            const parsed = JSON.parse(Buffer.from(res.data).toString('utf8'));
            errMsg = parsed?.message || parsed?.error || errMsg;
          } catch {}
        }
        throw new Error(errMsg);
      }

      if (ct.includes('json') || ct.includes('text')) {
        const parsed = JSON.parse(Buffer.from(res.data).toString('utf8'));
        if (!parsed || parsed.status === false) {
          throw new Error(parsed?.message || parsed?.error || 'Gagal membuat APK.');
        }

        const result = parsed.result || parsed.data || parsed;
        const downloadUrl =
          result.downloadUrl ||
          result.download_url ||
          result.apkUrl ||
          result.apk_url ||
          result.download ||
          result.url ||
          result.file;

        if (!downloadUrl || typeof downloadUrl !== 'string') {
          throw new Error('Link unduhan APK tidak ditemukan dari API.');
        }

        const embed = new EmbedBuilder()
          .setColor(config.bot?.color || 0x5865f2)
          .setTitle(toSmallCaps('[ Web To APK ]'))
          .setDescription(
            [
              `**${toSmallCaps('Nama Aplikasi')}:** ${toSmallCaps(result.appName || result.name || appName)}`,
              `**${toSmallCaps('Target URL')}:** ${targetUrl}`,
              result.packageName || result.package
                ? `**${toSmallCaps('Package')}:** \`${result.packageName || result.package}\``
                : null,
              `**${toSmallCaps('Status')}:** ${toSmallCaps('APK siap diunduh')}`
            ].filter(Boolean).join('\n')
          );

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setLabel(toSmallCaps('Unduh APK'))
            .setStyle(ButtonStyle.Link)
            .setURL(downloadUrl)
        );

        return await finishReply(ctx, waitMsg, { content: '', embeds: [embed], components: [row] });
      }

      const buffer = Buffer.from(res.data);
      const safeName = appName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'app';
      const attachment = new AttachmentBuilder(buffer, { name: `${safeName}.apk` });

      const embed = new EmbedBuilder()
        .setColor(config.bot?.color || 0x5865f2)
        .setTitle(toSmallCaps('[ Web To APK ]'))
        .setDescription(
          [
            `**${toSmallCaps('Nama Aplikasi')}:** ${toSmallCaps(appName)}`,
            `**${toSmallCaps('Target URL')}:** ${targetUrl}`,
            `**${toSmallCaps('Status')}:** ${toSmallCaps('Build APK selesai')}`
          ].join('\n')
        );

      return await finishReply(ctx, waitMsg, { content: '', embeds: [embed], files: [attachment] });
    } catch (err) {
      console.error('[TOOLS WEB2APK]', err);
      return await finishReply(ctx, waitMsg, toSmallCaps(`Gagal mengonversi web ke APK: ${err.message || 'Terjadi kesalahan.'}`)).catch(() => {});
    }
  }
};
