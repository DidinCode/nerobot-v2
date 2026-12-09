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
  name: 'upimg',
  description: toSmallCaps('Upload gambar ke Pixhost'),
  category: 'tools',
  emoji: '🖼️',
  async execute(ctx) {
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
        } catch (e) {

        }
      }
    } else if (ctx.interaction) {

      attachment = ctx.interaction.options?.getAttachment('image');
    }

    if (!attachment || !attachment.contentType?.startsWith('image/')) {
      const errMsg = toSmallCaps('harap lampirkan atau balas pesan yang berisi gambar dengan caption !upimg!');
      return ctx.source === 'interaction' ? ctx.interaction.editReply(errMsg) : ctx.reply(errMsg);
    }

    const waitMsg = toSmallCaps('⏳ ᴘʀᴏᴄᴇs...');
    let processingMsg;
    if (ctx.source === 'interaction') {
      await ctx.interaction.editReply(waitMsg);
    } else {
      processingMsg = await ctx.reply(waitMsg);
    }

    try {
      const response = await fetch(attachment.url);
      const blob = await response.blob();

      const form = new FormData();
      form.append('img', blob, attachment.name || 'image.png');
      form.append('content_type', '0');

      const uploadRes = await fetch('https://api.pixhost.cc/images', {
        method: 'POST',
        headers: {
          'Accept': 'application/json'
        },
        body: form
      });

      if (!uploadRes.ok) {
        throw new Error(`HTTP error! status: ${uploadRes.status}`);
      }

      const uploadData = await uploadRes.json();

      const successMsg = `<${uploadData.th_url}>`;

      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply(successMsg);
      } else {
        await processingMsg.edit(successMsg);
      }

    } catch (error) {
      console.error(error);
      const failMsg = toSmallCaps('❌ ɢᴀɢᴀʟ ᴍᴇɴɢᴜɴɢɢᴀʜ ɢᴀᴍʙᴀʀ. sɪʟᴀᴋᴀɴ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.');
      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply(failMsg);
      } else {
        await processingMsg.edit(failMsg);
      }
    }
  }
};
