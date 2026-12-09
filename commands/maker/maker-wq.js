const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const { writeFile, mkdir } = require('node:fs/promises');
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const axios = require('axios');
const { AttachmentBuilder } = require('discord.js');

const BG_URL =
  'https://raw.githubusercontent.com/ryyntwx/allimagerin/refs/heads/main/wdws.png'

module.exports = {
    name: 'wq',
    category: 'maker',
    async execute(ctx) {
        if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
            await ctx.interaction.deferReply();
        }
        let text = ctx.args.join(' ');
        let usedPrefix = '!';
        let command = this.name;
                let toSmallCaps = (str) => {
            const map = { a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ',A:'ᴀ',B:'ʙ',C:'ᴄ',D:'ᴅ',E:'ᴇ',F:'ꜰ',G:'ɢ',H:'ʜ',I:'ɪ',J:'ᴊ',K:'ᴋ',L:'ʟ',M:'ᴍ',N:'ɴ',O:'ᴏ',P:'ᴘ',Q:'ǫ',R:'ʀ',S:'s',T:'ᴛ',U:'ᴜ',V:'ᴠ',W:'ᴡ',X:'x',Y:'ʏ',Z:'ᴢ' };
            return typeof str === 'string' ? str.replace(/[a-zA-Z]/g, c => map[c] || c) : str;
        };
        let m = { reply: (msg) => ctx.source === 'interaction' ? ctx.interaction.editReply(toSmallCaps(msg)) : ctx.reply(toSmallCaps(msg)), sender: ctx.author.id, pushName: ctx.author.username, chat: ctx.channel?.id, key: { id: '123' }, react: async () => {} };
        let conn = {
            sendMessage: async (chat, data, options) => {
                let msgOpt = {};
                if (data.image) msgOpt.files = [new AttachmentBuilder(data.image, { name: 'image.jpg' })];
                if (data.caption) msgOpt.content = toSmallCaps(data.caption);
                if (data.react) return;
                return ctx.source === 'interaction' ? ctx.interaction.editReply(msgOpt) : ctx.reply(msgOpt);
            },
            sendFile: async (chat, buffer, filename, caption, m) => {
                let msgOpt = { files: [new AttachmentBuilder(buffer, { name: filename })] };
                if (caption) msgOpt.content = toSmallCaps(caption);
                return ctx.source === 'interaction' ? ctx.interaction.editReply(msgOpt) : ctx.reply(msgOpt);
            },
            profilePictureUrl: async (sender, type) => {
                return ctx.author.displayAvatarURL({ extension: 'png', size: 512, forceStatic: true });
            }
        };
        let isOwner = false;
        let isBot = false;
        try {

  if (!text) {
    return m.reply(
      `*Format salah!*\n\nContoh penggunaan:\n.${command} just friend kok manggil sayang dan cemburu`
    )
  }

  try {
    await m.reply('⏳ Memproses pembuatan gambar...')

    const ASSETS_DIR = join(process.cwd(), 'assets', 'wdws_meme')
    const FONTS_DIR = join(ASSETS_DIR, 'fonts')
    const BG_LOCAL = join(ASSETS_DIR, 'template_wdws.png')

    await mkdir(FONTS_DIR, { recursive: true })

    const fontConfigs = [
      {
        url: 'https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuFuYAZ9hiJ-Ek-_EeA.woff2',
        name: 'Inter-Bold.ttf',
        family: 'InterBoldMeme'
      }
    ]

    for (const font of fontConfigs) {
      const fontPath = join(FONTS_DIR, font.name)

      if (!existsSync(fontPath)) {
        const res = await axios.get(font.url, {
          responseType: 'arraybuffer',
          headers: {
            'User-Agent': 'Mozilla/5.0'
          }
        })

        await writeFile(fontPath, Buffer.from(res.data))
      }

      GlobalFonts.registerFromPath(fontPath, font.family)
    }

    if (!existsSync(BG_LOCAL)) {
      const res = await axios.get(BG_URL, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'Mozilla/5.0'
        }
      })

      await writeFile(BG_LOCAL, Buffer.from(res.data))
    }

    const bgImg = await loadImage(BG_LOCAL)

    const canvas = createCanvas(bgImg.width, bgImg.height)
    const ctx = canvas.getContext('2d')

    ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height)

    const x = 127
    const y = 406
    const w = 450
    const h = 601

    let fontSize = 150
    const lineHeight = 1.3

    const rawText = text.trim()

    ctx.fillStyle = '#1c1d21'
    ctx.textBaseline = 'top'

    function getWrappedLines(context, str, maxWidth) {
      const words = str.split(/\s+/)
      const lines = []

      let current = ''

      for (let i = 0; i < words.length; i++) {
        if (!words[i]) continue

        const test = current + words[i] + ' '

        if (context.measureText(test.trim()).width > maxWidth && i > 0) {
          lines.push(current.trim())
          current = words[i] + ' '
        } else {
          current = test
        }
      }

      if (current.trim()) lines.push(current.trim())

      return lines
    }
        ctx.font = `700 ${fontSize}px InterBoldMeme`

    let lines = getWrappedLines(ctx, rawText, w)
    let totalHeight = lines.length * (fontSize * lineHeight)

    while (totalHeight > h && fontSize > 24) {
      fontSize -= 4

      ctx.font = `700 ${fontSize}px InterBoldMeme`

      lines = getWrappedLines(ctx, rawText, w)
      totalHeight = lines.length * (fontSize * lineHeight)
    }

    let startY = y

    if (totalHeight < h) {
      startY = y + ((h - totalHeight) / 2)
    }

    const wordCount = rawText
      .split(/\s+/)
      .filter(Boolean)
      .length

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const currentY = startY + (i * (fontSize * lineHeight))

      if (currentY + fontSize > y + h) break

      if (wordCount === 1) {
        ctx.textAlign = 'center'
        ctx.fillText(
          line,
          x + (w / 2),
          currentY
        )
      } else {
        ctx.textAlign = 'left'
        ctx.fillText(
          line,
          x,
          currentY
        )
      }
    }

    const buffer = await canvas.encode('png')

    const caption =
      `💬 *Quotes Windows Done*\n\n"${rawText}"`
          await conn.sendFile(
      m.chat,
      buffer,
      'meme_wdws.png',
      caption,
      m
    )

  } catch (err) {
    console.error(err)

    m.reply(
      `❌ Terjadi kesalahan saat memproses gambar\n\n${err.message}`
    )
  }
        } catch (e) {
            if (typeof e === 'string') return m.reply(e);
            console.error(e);
            return m.reply('Terjadi kesalahan: ' + (e.message || e));
        }
    }
};
