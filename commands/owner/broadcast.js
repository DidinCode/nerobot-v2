const { toSmallCaps } = require('../../utils/format');

module.exports = {
  name: 'broadcast',
  aliases: ['bc'],
  description: 'Broadcast pesan ke semua server (Owner Only)',
  category: 'owner',
  ownerOnly: true,
  async execute(ctx) {
    let filesToAttach = [];
    if (ctx.message) {
      if (ctx.message.reference) {
        try {
          const repliedMsg = await ctx.message.channel.messages.fetch(ctx.message.reference.messageId);
          if (repliedMsg && repliedMsg.attachments.size > 0) {
            filesToAttach = Array.from(repliedMsg.attachments.values()).map(a => ({ attachment: a.url, name: a.name }));
          }
        } catch (e) {}
      }

      if (filesToAttach.length === 0 && ctx.message.attachments && ctx.message.attachments.size > 0) {
        filesToAttach = Array.from(ctx.message.attachments.values()).map(a => ({ attachment: a.url, name: a.name }));
      }
    }

    if (!ctx.args.length && filesToAttach.length === 0) {
      return ctx.reply('❌ Format: `!broadcast <pesan>` atau reply media dengan `!broadcast [pesan]`');
    }

    let fullText = '';
    if (ctx.message && ctx.message.content) {

      const rawContent = ctx.message.content.trim();
      const firstSpaceIdx = rawContent.indexOf(' ');
      if (firstSpaceIdx !== -1) {
        fullText = rawContent.substring(firstSpaceIdx + 1);
      } else {
        fullText = ctx.args.join(' ');
      }
    } else {
      fullText = ctx.args.join(' ');
    }

    fullText = fullText.replace(/\r\n/g, '\n');

    const parts = fullText.split(/(<a?:.+?:\d+>|https?:\/\/\S+)/g);
    const smallCapsMessage = parts.map(part => {
      if (/^<a?:.+?:\d+>$/.test(part) || /^https?:\/\/\S+$/.test(part)) return part;
      return toSmallCaps(part);
    }).join('');

    const displayMessage = smallCapsMessage ? `\n\n${smallCapsMessage}\n` : '\n';

    let loadingMsg = null;
    if (ctx.message) {
      loadingMsg = await ctx.reply('⏳ Sedang memproses broadcast, mohon tunggu...').catch(() => {});
    }

    const guilds = Array.from(ctx.client.guilds.cache.values());

    let success = 0;
    let failed = 0;

    const chatKeywords = ['general', 'chat', 'ngobrol', 'utama', 'public', 'publik', 'main', 'lobby', 'santai', 'bacot', 'lounge', 'obrolan'];
    const ignoreKeywords = ['welcome', 'rules', 'info', 'announcement', 'log', 'intro', 'pengumuman', 'aturan'];

    for (const guild of guilds) {
      try {
        const textChannels = guild.channels.cache.filter(
          c => c.isTextBased() && c.permissionsFor(guild.members.me).has('SendMessages')
        );

        if (textChannels.size === 0) {
          failed++;
          continue;
        }

        const normalizeName = (name) => {
          if (!name) return '';

          let norm = name.normalize('NFKD');

          return norm.toLowerCase().replace(/[^a-z0-9]/g, '');
        };

        let targetChannel = null;

        targetChannel = textChannels.find(c => {
          const normName = normalizeName(c.name);
          const isIgnored = ignoreKeywords.some(keyword => normName.includes(keyword));
          if (isIgnored) return false;
          return chatKeywords.some(keyword => normName.includes(keyword));
        });

        if (!targetChannel) {
          targetChannel = textChannels.find(c => {
            const normName = normalizeName(c.name);
            const isIgnored = ignoreKeywords.some(keyword => normName.includes(keyword));
            if (isIgnored) return false;

            if (c.parentId) {
              const category = guild.channels.cache.get(c.parentId);
              if (category) {
                const normCategory = normalizeName(category.name);
                return chatKeywords.some(keyword => normCategory.includes(keyword));
              }
            }
            return false;
          });
        }

        if (!targetChannel) {
          targetChannel = textChannels.find(c => {
            const normName = normalizeName(c.name);
            return !ignoreKeywords.some(keyword => normName.includes(keyword));
          });
        }

        if (!targetChannel) {
          if (guild.systemChannel && guild.systemChannel.permissionsFor(guild.members.me).has('SendMessages')) {
            targetChannel = guild.systemChannel;
          } else {
            targetChannel = textChannels.first();
          }
        }

        if (targetChannel) {
          const sendOptions = {
            content: `**「 ʙʀᴏᴀᴅᴄᴀsᴛ 」**${displayMessage}───────────────────────────────\n-# © **ᴅɪᴅɪɴ ᴄᴏᴅᴇ - 𝟤𝟢𝟤𝟨** @everyone`,
            allowedMentions: { parse: ['everyone'] }
          };
          if (filesToAttach.length > 0) {
            sendOptions.files = filesToAttach.map(f => ({ attachment: f.attachment, name: f.name }));
          }

          await targetChannel.send(sendOptions);
          success++;
        } else {
          failed++;
        }
      } catch (err) {
        failed++;
      }
    }

    if (ctx.message) {
      ctx.message.delete().catch(() => {});
    }
    if (loadingMsg) {
      loadingMsg.delete().catch(() => {});
    }

    const reportMsg = `Broadcast selesai!\nBerhasil: ${success} server\nGagal: ${failed} server`;
    await ctx.send(toSmallCaps(reportMsg));
  }
};
