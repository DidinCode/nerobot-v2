const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { AttachmentBuilder, MessageFlags } = require('discord.js');
const ffmpegPath = require('ffmpeg-static');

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

const effects = {
  bass: '-af equalizer=f=54:width_type=o:width=2:g=20',
  blown: '-af acrusher=.1:1:64:0:log',
  deep: '-af atempo=4/4,asetrate=44500*2/3',
  earrape: '-af volume=12',
  fast: '-filter:a "atempo=1.63,asetrate=44100"',
  fat: '-filter:a "atempo=1.6,asetrate=22100"',
  nightcore: '-filter:a atempo=1.06,asetrate=44100*1.25',
  reverse: '-filter_complex "areverse"',
  robot: '-filter_complex "afftfilt=real=\'hypot(re,im)*sin(0)\':imag=\'hypot(re,im)*cos(0)\':win_size=512:overlap=0.75"',
  slow: '-filter:a "atempo=0.7,asetrate=44100"',
  smooth: '-filter:v "minterpolate=\'mi_mode=mci:mc_mode=aobmc:vsbmc=1:fps=120\'"',
  squirrel: '-filter:a "atempo=0.5,asetrate=65100"'
};

const createCommand = (name, set) => ({
  name,
  description: toSmallCaps(`Efek audio ${name}`),
  category: 'tools',
  emoji: '🎵',
  async execute(ctx) {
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
      attachment = ctx.interaction.options?.getAttachment('audio');
    }

    if (!attachment || !(attachment.contentType?.startsWith('audio/') || attachment.contentType?.startsWith('video/'))) {
      const errMsg = toSmallCaps(`harap lampirkan atau balas pesan yang berisi vn/audio dengan caption !${name}!`);
      return ctx.source === 'interaction' ? ctx.interaction.editReply(errMsg) : ctx.reply(errMsg);
    }

    const waitMsg = toSmallCaps('ᴘʀᴏᴄᴇs...');
    let processingMsg;
    if (ctx.source === 'interaction') {
      await ctx.interaction.editReply(waitMsg);
    } else {
      processingMsg = await ctx.reply(waitMsg);
    }

    try {
      const response = await fetch(attachment.url);
      if (!response.ok) throw new Error('Gagal download audio dari Discord.');
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const ext = attachment.name.split('.').pop() || 'mp3';
      const tempId = crypto.randomBytes(8).toString('hex');
      const inputPath = path.join(os.tmpdir(), `input_${tempId}.${ext}`);
      const outputPath = path.join(os.tmpdir(), `output_${tempId}.mp3`);

      fs.writeFileSync(inputPath, buffer);

      const commandStr = `"${ffmpegPath}" -i "${inputPath}" ${set} "${outputPath}"`;

      exec(commandStr, async (err) => {
        try {
          if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);

          if (err) {
            console.error(`[NERO] ffmpeg error: ${err}`);
            const failMsg = toSmallCaps('ɢᴀɢᴀʟ ᴍᴇᴍᴘʀᴏsᴇs ᴀᴜᴅɪᴏ, ᴘᴀsᴛɪᴋᴀɴ ꜰꜰᴍᴘᴇɢ ᴛᴇʀɪɴsᴛᴀʟ.');
            if (ctx.source === 'interaction') await ctx.interaction.editReply(failMsg);
            else await processingMsg.edit(failMsg);
            if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
            return;
          }

          const outBuffer = fs.readFileSync(outputPath);
          const outAttachment = new AttachmentBuilder(outBuffer, { name: `${name}_${attachment.name}.mp3` });

          const successMsg = toSmallCaps(`ʙᴇʀʜᴀsɪʟ ᴍᴇɴᴇʀᴀᴘᴋᴀɴ ᴇꜰᴇᴋ ${name}!`);
          if (ctx.source === 'interaction') {
            await ctx.interaction.editReply({ content: successMsg, files: [outAttachment] });
          } else {
            await processingMsg.edit({ content: successMsg, files: [outAttachment] });
          }

          if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        } catch (innerErr) {
          console.error(innerErr);
        }
      });
    } catch (error) {
      console.error(error);
      const failMsg = toSmallCaps(`ɢᴀɢᴀʟ ᴍᴇᴍᴘʀᴏsᴇs ᴀᴜᴅɪᴏ. ᴇʀʀᴏʀ: ${error.message}`);
      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply(failMsg);
      } else {
        await processingMsg.edit(failMsg);
      }
    }
  }
});

module.exports = Object.entries(effects).map(([name, set]) => createCommand(name, set));
