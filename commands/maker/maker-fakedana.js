

const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const { writeFile, mkdir } = require('node:fs/promises');
const { existsSync, unlinkSync } = require('node:fs');
const { join } = require('node:path');
const axios = require('axios');
const { AttachmentBuilder } = require('discord.js');

module.exports = {
    name: 'fakedana',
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

    if (!text) return m.reply(`*Format salah!*\n\nContoh:\n.${command} 50.000`);

    try {
        await m.reply("⏳ Memproses Fake Saldo DANA...");

        const ASSETS_DIR = join(process.cwd(), 'assets', 'fakedana');
        const FONTS_DIR = join(ASSETS_DIR, 'fonts');
        const FONT_PATH = join(FONTS_DIR, 'PlusJakartaSans-SemiBold.ttf');
        const BG_LOCAL = join(ASSETS_DIR, 'fkedana.png');
        const EYE_LOCAL = join(ASSETS_DIR, 'eye_icon.jpg');
        const TMP_DIR = join(process.cwd(), 'tmp');

        const TTF_URL = 'https://cdn.jsdelivr.net/fontsource/fonts/plus-jakarta-sans@latest/latin-600-normal.ttf';
        const BG_URL = 'https://raw.githubusercontent.com/ryyntwx/Image-rinn/refs/heads/main/fkedana.png';
        const EYE_URL = 'https://raw.githubusercontent.com/ryyntwx/Image-rinn/refs/heads/main/IMG-20260726-WA1031.jpg';

        await mkdir(FONTS_DIR, { recursive: true });
        await mkdir(TMP_DIR, { recursive: true });

        if (!existsSync(FONT_PATH)) {
            const fontRes = await axios.get(TTF_URL, {
                responseType: 'arraybuffer',
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });
            await writeFile(FONT_PATH, Buffer.from(fontRes.data));
        }

        GlobalFonts.registerFromPath(FONT_PATH, 'DANA');

        if (!existsSync(BG_LOCAL)) {
            const bgRes = await axios.get(BG_URL, { responseType: 'arraybuffer', headers: { 'User-Agent': 'Mozilla/5.0' } });
            await writeFile(BG_LOCAL, Buffer.from(bgRes.data));
        }

        if (!existsSync(EYE_LOCAL)) {
            const eyeRes = await axios.get(EYE_URL, { responseType: 'arraybuffer', headers: { 'User-Agent': 'Mozilla/5.0' } });
            await writeFile(EYE_LOCAL, Buffer.from(eyeRes.data));
        }

        const bgImg = await loadImage(BG_LOCAL);
        const eyeImg = await loadImage(EYE_LOCAL);

        const canvas = createCanvas(bgImg.width, bgImg.height);
        const ctx = canvas.getContext('2d');

        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);

        const valX = 138;
        const valY = 52;
        const maxFontSize = 37;
        const eyeGap = 7;
        const eyeScale = 1.3;

        const inputSaldo = text.trim();

        let currentFontSize = maxFontSize;
        const maxAllowedWidth = canvas.width - valX - 100;

        ctx.font = `600 ${currentFontSize}px DANA`;
        let textWidth = ctx.measureText(inputSaldo).width;

        while (textWidth > maxAllowedWidth && currentFontSize > 16) {
            currentFontSize -= 2;
            ctx.font = `600 ${currentFontSize}px DANA`;
            textWidth = ctx.measureText(inputSaldo).width;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(inputSaldo, valX, valY);

        const eyeHeight = currentFontSize * eyeScale;
        const eyeWidth = (eyeImg.width / eyeImg.height) * eyeHeight;
        const eyeX = valX + textWidth + eyeGap;
        const eyeY = valY + (currentFontSize - eyeHeight) / 2;

        ctx.drawImage(eyeImg, eyeX, eyeY, eyeWidth, eyeHeight);

        const outPath = join(TMP_DIR, `fakedana-${Date.now()}.png`);
        await writeFile(outPath, await canvas.encode('png'));

        await conn.sendFile(m.chat, outPath, 'fakedana.png', `— *FAKE SALDO DANA* —\n\n✎ *Nominal:* Rp ${inputSaldo}`, m);

        if (existsSync(outPath)) unlinkSync(outPath);

    } catch (e) {
        console.error(e);
        m.reply("❌ Gagal membuat canvas Fake DANA\n\n" + e.message);
    }
        } catch (e) {
            if (typeof e === 'string') return m.reply(e);
            console.error(e);
            return m.reply('Terjadi kesalahan: ' + (e.message || e));
        }
    }
};
