

const axios = require('axios');
const { AttachmentBuilder } = require('discord.js');

module.exports = {
    name: 'fakeduoff',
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

    const ff2DuoText = text ? text.trim() : ''
    const ff2DuoParts = ff2DuoText.split('|')

    if (
        !ff2DuoText ||
        ff2DuoParts.length < 2 ||
        !ff2DuoParts[0].trim() ||
        !ff2DuoParts[1].trim()
    ) {
        return m.reply(`✎ *Fake FF Duo*

Kyaa~ cara bikin fake FF Duo:

Contoh:
*${usedPrefix}${command} nama1|nama2* ✿`)
    }

    const ff2DuoName1 = ff2DuoParts[0].trim()
    const ff2DuoName2 = ff2DuoParts[1].trim()

    if (!isOwner && !isBot) {
        try {
            const senderNomor = String(m.sender || '')
                .replace(/[^0-9]/g, '')

            const getUserData =
                global.getUserData ||
                global.db?.getUserData

            if (typeof getUserData === 'function') {
                const userData = await getUserData(senderNomor)

                if (!userData) {
                    return m.reply(
                        `Kyaa~ kamu belum daftar ya~

Ketik *${usedPrefix}daftar Nama* untuk mendaftar.`
                    )
                }

                if (
                    userData.limit !== '∞' &&
                    Number(userData.limit) < 2
                ) {
                    return m.reply(
                        `Limit-mu kurang nih~ (｡•́︿•̀｡)

Fake FF Duo membutuhkan *2 limit*.
Chat owner untuk tambah limit!`
                    )
                }
            }
        } catch (e) {
            console.error('[fakeffduo-limit]', e)
        }
    }

    try {

        await conn.sendMessage(
            m.chat,
            {
                react: {
                    text: '🕐',
                    key: m.key
                }
            }
        )

        const ff2DuoApiUrl =
            `https://api.snowping.cfd/api/maker/fakeffDuo?username1=${encodeURIComponent(ff2DuoName1)}&username2=${encodeURIComponent(ff2DuoName2)}`

        const {
            data: ff2DuoJson
        } = await axios.get(
            ff2DuoApiUrl,
            {
                timeout: 30000,
                headers: {
                    'User-Agent': 'Mozilla/5.0'
                }
            }
        )

        const ff2DuoUrl =
            ff2DuoJson?.result?.url ||
            ff2DuoJson?.url

        if (!ff2DuoUrl) {
            throw new Error(
                'URL hasil fakeffduo tidak ditemukan'
            )
        }

        const ff2DuoImgRes = await axios.get(
            ff2DuoUrl,
            {
                timeout: 30000,
                responseType: 'arraybuffer',
                headers: {
                    'User-Agent': 'Mozilla/5.0',
                    'Accept': 'image/*'
                },
                maxContentLength: 15 * 1024 * 1024,
                maxBodyLength: 15 * 1024 * 1024
            }
        )

        const ff2DuoImageBuffer =
            Buffer.from(ff2DuoImgRes.data)

        if (
            !ff2DuoImageBuffer ||
            ff2DuoImageBuffer.length === 0
        ) {
            throw new Error(
                'Gambar hasil fakeffduo kosong'
            )
        }

        await conn.sendMessage(
            m.chat,
            {
                image: ff2DuoImageBuffer,
                caption:
`.✦ 🎮 *FF DUO*

✎ *Player 1* : ${ff2DuoName1.toUpperCase()}
✎ *Player 2* : ${ff2DuoName2.toUpperCase()}`
            },
            {
                quoted: m
            }
        )

        if (!isOwner && !isBot) {
            const senderNomor = String(m.sender || '')
                .replace(/[^0-9]/g, '')

            const kurangiLimitGlobal =
                global.kurangiLimitGlobal

            if (typeof kurangiLimitGlobal === 'function') {
                await kurangiLimitGlobal(
                    senderNomor,
                    2
                )
            }
        }

    } catch (e) {

        console.error(
            '[fakeffduo-error]',
            e?.message || e
        )

        try {
            if (
                typeof global.sendAdminLog === 'function'
            ) {
                const senderNomor = String(m.sender || '')
                    .replace(/[^0-9]/g, '')

                await global.sendAdminLog(
                    conn,
                    'fakeffduo',
                    senderNomor,
                    e
                )
            }
        } catch (logError) {
            console.error(
                '[fakeffduo-admin-log]',
                logError?.message || logError
            )
        }

        return m.reply(`✎ *Fake FF Duo*

Kyaa~ fake FF Duo-nya error (ToT)
Coba lagi nanti ya~ ✿`)
    }
        } catch (e) {
            if (typeof e === 'string') return m.reply(e);
            console.error(e);
            return m.reply('Terjadi kesalahan: ' + (e.message || e));
        }
    }
};
