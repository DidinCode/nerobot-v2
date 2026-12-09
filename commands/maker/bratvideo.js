const { AttachmentBuilder } = require('discord.js');
const { createCanvas } = require('canvas');
const config = require('../../config');
const fs = require('fs');
const path = require('path');
const os = require('os');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegStatic = require('ffmpeg-static');

ffmpeg.setFfmpegPath(ffmpegStatic);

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

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = ctx.measureText(currentLine + ' ' + word).width;
    if (width < maxWidth) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
}

module.exports = {
  name: 'bratvideo',
  description: toSmallCaps('Buat video animasi gaya brat album cover'),
  usage: 'bratvideo <teks>',
  category: 'maker',
  emoji: '🟩',
  async execute(ctx) {
    const text = ctx.args.join(' ');

    if (!text) {
      return ctx.reply(toSmallCaps('Tolong masukkan teksnya!\nContoh: !bratvideo halo semua'));
    }

    if (text.length > 50) {
      return ctx.reply(toSmallCaps('Teksnya kepanjangan! Maksimal 50 karakter ya biar rendernya cepat.'));
    }

    let processingMsg;
    if (ctx.source === 'interaction') {
      if (!(ctx.interaction.replied || ctx.interaction.deferred)) {
        await ctx.interaction.deferReply();
      }
      await ctx.interaction.editReply(toSmallCaps('sedang merender video brat... (ini mungkin memakan waktu beberapa detik)'));
    } else {
      processingMsg = await ctx.reply(toSmallCaps('sedang merender video brat... (ini mungkin memakan waktu beberapa detik)'));
    }

    const bratConfig = config.brat || {};
    const bgColor = bratConfig.backgroundColor || '#ffffff';
    const textColor = bratConfig.textColor || '#000000';

    const bratText = text.toLowerCase();
    const sessionId = Date.now().toString() + Math.floor(Math.random() * 1000);
    const tempDir = path.join(os.tmpdir(), `brat_${sessionId}`);

    try {
      fs.mkdirSync(tempDir, { recursive: true });

      let framesCount = 0;
      let accumulatedText = "";

      for (let i = 0; i <= bratText.length; i++) {
        accumulatedText = bratText.substring(0, i);

        const canvas = createCanvas(500, 500);
        const canvasCtx = canvas.getContext('2d');

        canvasCtx.fillStyle = bgColor;
        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

        canvasCtx.shadowColor = textColor;
        canvasCtx.shadowBlur = 2;
        canvasCtx.fillStyle = textColor;

        let fontSize = 100;
        canvasCtx.font = `${fontSize}px Arial`;
        let lines = wrapText(canvasCtx, bratText, 400);

        while (lines.length * fontSize > 400 && fontSize > 20) {
          fontSize -= 5;
          canvasCtx.font = `${fontSize}px Arial`;
          lines = wrapText(canvasCtx, bratText, 400);
        }

        canvasCtx.textAlign = 'left';
        canvasCtx.textBaseline = 'middle';

        const totalHeight = lines.length * fontSize;
        let startY = (canvas.height - totalHeight) / 2 + (fontSize / 2);

        let accIndex = 0;
        for (const line of lines) {
          const lineLength = line.length;

          if (accIndex < accumulatedText.length) {
            const lineText = accumulatedText.substring(accIndex, accIndex + lineLength);

            const fullLineWidth = canvasCtx.measureText(line).width;
            const startX = (canvas.width - fullLineWidth) / 2;

            canvasCtx.fillText(lineText, startX, startY);
            accIndex += lineLength;

            accIndex++;
          }
          startY += fontSize;
        }

        const buffer = canvas.toBuffer('image/png');
        fs.writeFileSync(path.join(tempDir, `frame_${String(framesCount).padStart(3, '0')}.png`), buffer);
        framesCount++;
      }

      const lastFrameBuffer = fs.readFileSync(path.join(tempDir, `frame_${String(framesCount - 1).padStart(3, '0')}.png`));
      for (let i = 0; i < 15; i++) {
        fs.writeFileSync(path.join(tempDir, `frame_${String(framesCount).padStart(3, '0')}.png`), lastFrameBuffer);
        framesCount++;
      }

      const outPath = path.join(tempDir, 'output.mp4');

      await new Promise((resolve, reject) => {
        ffmpeg()
          .input(path.join(tempDir, 'frame_%03d.png'))
          .inputFPS(15)
          .output(outPath)
          .videoCodec('libx264')
          .outputOptions([
            '-pix_fmt yuv420p',
            '-vf scale=500:500'
          ])
          .on('end', resolve)
          .on('error', reject)
          .run();
      });

      const attachment = new AttachmentBuilder(outPath, { name: 'brat.mp4' });

      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply({ content: toSmallCaps('Tadaa!'), files: [attachment] });
      } else {
        await processingMsg.edit({ content: toSmallCaps('Tadaa!'), files: [attachment] });
      }

    } catch (e) {
      console.error(e);
      const failMsg = toSmallCaps('Gagal merender video brat.');
      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply(failMsg);
      } else {
        if (processingMsg) await processingMsg.edit(failMsg);
      }
    } finally {

      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (err) {
        console.error("Failed to delete temp dir:", err);
      }
    }
  }
};
