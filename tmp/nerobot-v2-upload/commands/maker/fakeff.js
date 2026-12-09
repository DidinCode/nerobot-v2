const { AttachmentBuilder } = require('discord.js');
const generateFF = require('fake-ff');
const fs = require('fs');
const path = require('path');

module.exports = {
    name: 'fakeff',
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

  let [username, lobbyInput] = text ? text.split('|') : []

  if (!username && !text) {
    throw `*— FAKE FF LOBBY —*\n\n` +
          `❀ Format : *${usedPrefix + command} <nama|lobby>*\n` +
          `❀ Contoh : *${usedPrefix + command} Elaina | 3*\n` +
          `❀ Info : Pilihan lobby tersedia dari 1 - 30`
  }

  const name = username?.trim() || m.pushName || 'Ditzzx'
  const selectedLobby = lobbyInput ? parseInt(lobbyInput.trim()) : Math.floor(Math.random() * 30) + 1

  await m.react('🕒')

  try {
    const res = await generateFF({
      username: name,
      lobby: selectedLobby
    })

    if (!res || !res.result) {
      throw new Error('Gagal me-render Fake FF Lobby.')
    }

    const originalPath = path.resolve(res.result)

    if (!fs.existsSync(originalPath)) {
      throw new Error('File hasil render tidak ditemukan.')
    }

    const tmpDir = path.resolve('./tmp')
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true })

    const fileName = path.basename(originalPath)
    const tmpPath = path.join(tmpDir, fileName)

    fs.renameSync(originalPath, tmpPath)

    const fakeFfDir = path.dirname(originalPath)
    if (fs.existsSync(fakeFfDir) && fs.readdirSync(fakeFfDir).length === 0) {
      fs.rmdirSync(fakeFfDir)
    }

    const buffer = fs.readFileSync(tmpPath)

    try {
      fs.unlinkSync(tmpPath)
    } catch (e) {}

    const caption =
      `*— FAKE FF LOBBY —*\n\n` +
      `❀ Username : ${name}\n` +
      `❀ Lobby ID : #${selectedLobby}`

    await conn.sendMessage(
      m.chat,
      {
        image: buffer,
        caption: caption
      },
      { quoted: m }
    )

    await m.react('✅')
  } catch (e) {
    await m.react('❌')
    await m.reply(`❌ Error: ${e.message || e}`)
  }
        } catch (e) {
            if (typeof e === 'string') return m.reply(e);
            console.error(e);
            return m.reply('Terjadi kesalahan: ' + (e.message || e));
        }
    }
};
