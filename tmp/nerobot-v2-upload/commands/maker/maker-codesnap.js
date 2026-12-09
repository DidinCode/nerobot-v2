const { AttachmentBuilder } = require('discord.js');
const fetch = require('node-fetch');

module.exports = {
    name: 'codesnap',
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

  await m.react('✨')

  if (!text) throw `*Format Salah!*\nContoh: ${usedPrefix}${command} console.log("Hello World")`;

  let url = `https://api-faa.my.id/faa/codesnap?text=${encodeURIComponent(text)}`
  let res = await fetch(url)

  if (!res.ok) throw 'Maaf, terjadi kesalahan pada API server.'

  let buffer = Buffer.from(await res.arrayBuffer())

  await conn.sendFile(m.chat, buffer, 'codesnap.png', '', m)
        } catch (e) {
            if (typeof e === 'string') return m.reply(e);
            console.error(e);
            return m.reply('Terjadi kesalahan: ' + (e.message || e));
        }
    }
};
