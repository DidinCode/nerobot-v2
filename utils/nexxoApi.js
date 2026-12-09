const axios = require('axios');
const config = require('../config');
const { toSmallCaps } = require('./format');

function getNexxoConfig(endpointKey) {
  const nexxo = config.nexxoApi || {};
  const baseUrl = nexxo.baseUrl ? nexxo.baseUrl.replace(/\/+$/, '') : '';
  const apiKey = nexxo.apiKey || '';
  const path = endpointKey ? nexxo.endpoints?.[endpointKey] : '';

  if (!baseUrl || !apiKey || (endpointKey && !path)) {
    throw new Error(`Konfigurasi nexxoApi (${endpointKey || 'base'}) di config.js belum lengkap.`);
  }

  return {
    baseUrl,
    apiKey,
    url: endpointKey ? `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}` : baseUrl
  };
}

async function callNexxoJson(endpointKey, params = {}, timeout = 30000, maxRetries = 2) {
  const { url, apiKey } = getNexxoConfig(endpointKey);
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await axios.get(url, {
        params: { apikey: apiKey, ...params },
        timeout,
        validateStatus: () => true
      });

      const data = res.data;
      if (res.status === 200 && data && data.status !== false) {
        return data;
      }

      const errMsg = data?.message || data?.error || `Gagal memproses permintaan (${res.status}).`;
      lastError = new Error(errMsg);

      const retryable = res.status >= 500 || /kosong|busy|timeout|unavailable/i.test(errMsg);
      if (!retryable || attempt === maxRetries) {
        throw lastError;
      }
    } catch (err) {
      lastError = err;
      const isNetworkRetry = !err.response && attempt < maxRetries;
      const isMsgRetry = /kosong|busy|timeout|unavailable|ECONNRESET|ETIMEDOUT/i.test(err.message || '');
      if (attempt === maxRetries || (!isNetworkRetry && !isMsgRetry)) {
        throw lastError;
      }
    }

    await new Promise(resolve => setTimeout(resolve, 600));
  }

  throw lastError || new Error('Gagal memproses permintaan.');
}

async function resolveInputImageUrl(ctx) {
  if (ctx.message) {
    const directAtt = ctx.message.attachments?.first();
    if (directAtt?.url && (!directAtt.contentType || directAtt.contentType.startsWith('image/'))) {
      return { url: directAtt.url, fromAttachment: true };
    }
    if (ctx.message.reference?.messageId) {
      try {
        const refMsg = await ctx.message.channel.messages.fetch(ctx.message.reference.messageId);
        const refAtt = refMsg.attachments?.first();
        if (refAtt?.url && (!refAtt.contentType || refAtt.contentType.startsWith('image/'))) {
          return { url: refAtt.url, fromAttachment: true };
        }
      } catch {}
    }
  } else if (ctx.interaction) {
    const att = ctx.interaction.options?.getAttachment?.('image');
    if (att?.url) return { url: att.url, fromAttachment: true };
  }

  const firstArg = ctx.args?.[0];
  if (firstArg && /^https?:\/\//i.test(firstArg)) {
    return { url: firstArg, fromAttachment: false };
  }

  return null;
}

function formatSmallCapsResponse(text, maxLen = 3900) {
  if (!text) return '';
  const parts = String(text).split(/(```[\s\S]*?```)/g);
  let out = parts
    .map((part, idx) => (idx % 2 === 1 ? part : toSmallCaps(part)))
    .join('');

  if (out.length > maxLen) {
    out = out.slice(0, maxLen - 10);
    const fenceCount = (out.match(/```/g) || []).length;
    if (fenceCount % 2 === 1) {
      out += '\n```';
    }
    out += '\n...';
  }
  return out;
}

async function sendInitialStatus(ctx, text) {
  const formatted = toSmallCaps(text);
  if (ctx.source === 'interaction') {
    if (!(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }
    return ctx.interaction.editReply(formatted);
  }
  return ctx.reply(formatted);
}

async function finishReply(ctx, waitMsg, payload) {
  if (ctx.source === 'interaction') {
    return ctx.interaction.editReply(payload);
  }
  if (waitMsg?.edit) {
    return waitMsg.edit(payload);
  }
  return ctx.reply(payload);
}

module.exports = {
  getNexxoConfig,
  callNexxoJson,
  resolveInputImageUrl,
  formatSmallCapsResponse,
  sendInitialStatus,
  finishReply
};
