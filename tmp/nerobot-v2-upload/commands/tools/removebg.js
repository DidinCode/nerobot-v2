const { AttachmentBuilder } = require('discord.js');
const config = require('../../config');

function toSmallCaps(text) {
  const chars = {
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ', 'j': 'ᴊ',
    'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ', 's': 's', 't': 'ᴛ',
    'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ',
    'A': 'ᴀ', 'B': 'ʙ', 'C': 'ᴄ', 'D': 'ᴅ', 'E': 'ᴇ', 'F': 'ꜰ', 'G': 'ɢ', 'H': 'ʜ', 'I': 'ɪ', 'J': 'ᴊ',
    'K': 'ᴋ', 'L': 'ʟ', 'M': 'ᴍ', 'N': 'ɴ', 'O': 'ᴏ', 'P': 'ᴘ', 'Q': 'ǫ', 'R': 'ʀ', 'S': 's', 'T': 'ᴛ',
    'U': 'ᴜ', 'V': 'ᴠ', 'W': 'ᴡ', 'X': 'x', 'Y': 'ʏ', 'Z': 'ᴢ'
  };
  return text.split('').map(c => chars[c] || c).join('');
}

module.exports = {
  name: 'removebg',
  aliases: ['rbg'],
  description: toSmallCaps('Hapus background foto menggunakan remove.bg'),
  category: 'tools',
  emoji: '✂️',
  async execute(ctx) {

    const apiConfig = config.removeBg || {};
    const apiKey = apiConfig.apiKey;
    const baseUrl = apiConfig.baseUrl || 'https://api.remove.bg/v1.0/removebg';

    const interaction = ctx.interaction || ctx.message;

    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    let attachment;

    if (ctx.message) {
      attachment = ctx.message.attachments.first();

      if (!attachment && ctx.message.reference) {
        try {
          const referencedMessage = await ctx.message.channel.messages.fetch(ctx.message.reference.messageId);
          attachment = referencedMessage.attachments.first();
        } catch (e) { }
      }
    } else if (ctx.interaction) {
      attachment = ctx.interaction.options?.getAttachment('image');
    }

    if (!attachment || !attachment.contentType?.startsWith('image/')) {
      const errMsg = toSmallCaps('harap lampirkan atau balas pesan yang berisi gambar dengan caption !removebg!');
      return ctx.source === 'interaction' ? ctx.interaction.editReply(errMsg) : ctx.reply(errMsg);
    }

    if (!apiKey || apiKey === 'GANTI_DENGAN_API_KEY_REMOVE_BG_KAMU') {
      const keyMsg = toSmallCaps('bot belum dikonfigurasi dengan api key remove.bg. silakan isi di file config.js terlebih dahulu!');
      return ctx.source === 'interaction' ? ctx.interaction.editReply(keyMsg) : ctx.reply(keyMsg);
    }

    const waitMsg = toSmallCaps('ᴘʀᴏᴄᴇs...');
    let processingMsg;
    if (ctx.source === 'interaction') {
      await ctx.interaction.editReply(waitMsg);
    } else {
      processingMsg = await ctx.reply(waitMsg);
    }

    try {
      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'X-API-Key': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          image_url: attachment.url,
          size: 'auto',
          format: 'png'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorText = errorData.errors?.[0]?.title || response.statusText;
        throw new Error(errorText);
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const outputAttachment = new AttachmentBuilder(buffer, { name: 'removebg.png' });

      const successMsg = toSmallCaps('ʙᴇʀʜᴀsɪʟ ᴍᴇɴɢʜᴀᴘᴜs ʙᴀᴄᴋɢʀᴏᴜɴᴅ!');

      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply({ content: successMsg, files: [outputAttachment] });
      } else {
        await processingMsg.edit({ content: successMsg, files: [outputAttachment] });
      }

    } catch (error) {
      console.error(error);
      const failMsg = toSmallCaps(`ɢᴀɢᴀʟ ᴍᴇɴɢʜᴀᴘᴜs ʙᴀᴄᴋɢʀᴏᴜɴᴅ. ᴇʀʀᴏʀ: ${error.message}`);
      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply(failMsg);
      } else {
        await processingMsg.edit(failMsg);
      }
    }
  }
};
