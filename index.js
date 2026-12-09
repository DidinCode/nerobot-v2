const { Client, GatewayIntentBits, Partials, Collection, Events, ActivityType, MessageFlags } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config');
const { fromMessage, fromInteraction } = require('./utils/context');
const { runCommand } = require('./utils/runCommand');
const { IDS, buildCommandList, buildCommandInfo } = require('./utils/menu');

if (!config.token || config.token === 'ISI_TOKEN_BOT_KAMU') {
  console.error('[NERO] TOKEN belum diisi! Buka config.js lalu isi token bot kamu.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildVoiceStates,
  ],
  partials: [Partials.Channel],
});

client.config = config;
client.commands = new Collection();
client.aliases = new Collection();

const COMMANDS_DIR = path.join(__dirname, 'commands');

const logger = require('./utils/logger');
client.logger = logger;

const walk = (folder, category) => {
  if (!fs.existsSync(folder)) return;
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const fullPath = path.join(folder, entry.name);

    if (entry.isDirectory()) {
      walk(fullPath, entry.name);
      continue;
    }
    if (!entry.name.endsWith('.js')) continue;

    try {
      delete require.cache[require.resolve(fullPath)];
      const exported = require(fullPath);
      const commands = Array.isArray(exported) ? exported : [exported];

      for (const command of commands) {
        if (!command.name || typeof command.execute !== 'function') {
          logger.warn(`Skip ${entry.name}: butuh "name" dan "execute()"`);
          continue;
        }

        command.name = command.name.toLowerCase();
        command.category = (command.category || category || 'lainnya').toLowerCase();
        command.aliases = command.aliases || [];

        client.commands.set(command.name, command);
        for (const alias of command.aliases) client.aliases.set(alias.toLowerCase(), command.name);
      }
    } catch (err) {
      logger.error(`Gagal load ${entry.name}:`, err);
    }
  }
};
walk(COMMANDS_DIR, null);

function getCommand(name) {
  if (!name) return null;
  const key = name.toLowerCase();
  return client.commands.get(key) || client.commands.get(client.aliases.get(key)) || null;
}

client.once(Events.ClientReady, () => {
  const { prefix, bot } = client.config;
  client.user.setPresence({
    activities: [{ name: `${prefix}${bot.status}`, type: ActivityType.Listening }],
    status: 'online',
  });
  logger.banner(client);
});

client.once(Events.ClientReady, async () => {
  try {
    await require('./utils/verificationCleanup').removeVerificationSetup(client);
  } catch (err) {
    console.error('[VERIFY CLEANUP ERROR]', err);
  }
});

const paymentHandler = require('./utils/paymentHandler');
const levelManager = require('./utils/levelManager');
const { sendLevelUpNotification } = require('./utils/levelUpNotifier');

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;

  if (await paymentHandler.handleMessageCreate(client, message)) {
    return;
  }

  const { prefix } = client.config;
  const content = message.content.trim();

  if (new RegExp(`^<@!?${client.user.id}>$`).test(content)) {
    return message
      .reply({
        content: `👋 Halo! Prefix aku \`${prefix}\` — ketik \`${prefix}menu\` untuk lihat semua command.`,
        allowedMentions: { repliedUser: false },
      })
      .catch(() => {});
  }

  const db = require('./utils/db');
  if (db.isUserBanned(message.author.id)) return;

  if (message.guild) {
    try {
      const xpRes = levelManager.handleMessageXp(message);
      if (xpRes?.leveledUp) {
        sendLevelUpNotification({
          channel: message.channel,
          guild: message.guild,
          user: message.author,
          newLevel: xpRes.newLevel,
          oldLevel: xpRes.oldLevel
        }).catch(() => {});
      }
    } catch (err) {
      console.error('[LEVEL XP]', err);
    }
  }

  if (!content.startsWith(prefix)) {
    if (!message.guild) {
      const anonChat = require('./utils/anonymousChat');
      if (anonChat.isInMatch(message.author.id)) {
        return anonChat.handleMessage(client, message);
      }
    }
    return;
  }

  const args = content.slice(prefix.length).trim().split(/\s+/);
  const name = args.shift();
  const command = getCommand(name);
  if (!command) return;

  await runCommand(command, fromMessage(client, message, args));
});

client.on(Events.GuildCreate, async (guild) => {
  await paymentHandler.handleGuildCreate(client, guild);
});

client.on(Events.GuildMemberRemove, (member) => {
  const officialGuildId = client.config.guildId || '1514558105776689252';
  if (member.guild.id === officialGuildId) {
    member.guild.members.cache.delete(member.id);
    console.log(`[NERO] Member ${member.user?.tag || member.id} (${member.id}) keluar dari server resmi. Akses gratis bot langsung dicabut secara realtime.`);
  }
});

const activeMenus = new Map();

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    const db = require('./utils/db');
    if (db.isUserBanned(interaction.user.id)) {
      if (interaction.isRepliable()) {
        await interaction.reply({ content: '❌ Kamu telah di-banned dari menggunakan bot ini.', flags: MessageFlags.Ephemeral }).catch(() => {});
      }
      return;
    }

    if (await paymentHandler.handleInteraction(client, interaction)) {
      return;
    }

    const ticketManager = require('./utils/ticketManager');
    if (await ticketManager.handleTicketInteraction(client, interaction)) {
      return;
    }

    if (interaction.isButton()) {
      if (interaction.customId.startsWith('anon_owner_ban_')) {
        const targetId = interaction.customId.split('_').pop();
        db.banUser(targetId);
        await interaction.reply(`✅ User <@${targetId}> (${targetId}) telah di-banned permanen dari bot.`);
        return;
      }
      if (interaction.customId.startsWith('anon_owner_tolak_')) {
        const targetId = interaction.customId.split('_').pop();
        await interaction.reply(`✅ Laporan untuk <@${targetId}> (${targetId}) ditolak (tidak di-banned).`);
        return;
      }

      if (interaction.customId.startsWith('anon_')) {
        const anonChat = require('./utils/anonymousChat');
        const id = interaction.customId;

        await interaction.deferUpdate().catch(()=>{});

        if (id === 'anon_search') {
          const res = await anonChat.search(client, interaction.user.id);
          if (res.success && res.success !== 'matched') await interaction.followUp({ content: res.success, flags: MessageFlags.Ephemeral }).catch(()=>{});
          else if (res.error) await interaction.followUp({ content: res.error, flags: MessageFlags.Ephemeral }).catch(()=>{});
        } else if (id === 'anon_next') {
          const res = await anonChat.next(client, interaction.user.id);
          if (res.success && res.success !== 'matched') await interaction.followUp({ content: res.success, flags: MessageFlags.Ephemeral }).catch(()=>{});
          else if (res.error) await interaction.followUp({ content: res.error, flags: MessageFlags.Ephemeral }).catch(()=>{});
        } else if (id === 'anon_stop') {
          const res = await anonChat.stop(client, interaction.user.id);
          if (res.success) await interaction.followUp({ content: res.success, flags: MessageFlags.Ephemeral }).catch(()=>{});
          else if (res.error) await interaction.followUp({ content: res.error, flags: MessageFlags.Ephemeral }).catch(()=>{});
        } else if (id === 'anon_report') {
          const res = await anonChat.getReportMenuPayload(client, interaction.user.id);
          if (res.error) await interaction.followUp({ content: res.error, flags: MessageFlags.Ephemeral }).catch(()=>{});
          else if (res.success) {
            const payload = res.payload;
            payload.flags = MessageFlags.Ephemeral;
            await interaction.followUp(payload).catch(()=>{});
          }
        }
        return;
      }

      if (interaction.customId.startsWith(IDS.menuButton)) {
        const originalUserId = interaction.customId.split('_').pop();
        if (interaction.user.id !== originalUserId) {
          return interaction.reply({ content: '❌ Hanya pemanggil command yang bisa menggunakan tombol ini.', flags: MessageFlags.Ephemeral });
        }
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const payload = buildCommandList(client, originalUserId);
        return await interaction.editReply(payload);
      }
    }

    if (interaction.isStringSelectMenu() && interaction.customId === 'anon_report_reason') {
      const anonChat = require('./utils/anonymousChat');
      await anonChat.submitReport(client, interaction);
      return;
    }

    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'help') {
        const { prefix } = client.config;
        return await interaction.reply({
          content: `👋 Halo! Aku adalah **${client.user.username}**.\n\nPrefix command aku saat ini adalah \`${prefix}\`.\nKetik \`${prefix}menu\` untuk melihat semua daftar command yang tersedia!`,
          flags: MessageFlags.Ephemeral
        });
      }
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith(IDS.categorySelect)) {
      const originalUserId = interaction.customId.split('_').pop();
      if (interaction.user.id !== originalUserId) {
        return interaction.reply({ content: '❌ Hanya pemanggil command yang bisa menggunakan menu ini.', flags: MessageFlags.Ephemeral });
      }

      const categoryName = interaction.values[0];
      const { getCategories } = require('./utils/menu');
      const { toSmallCaps } = require('./utils/format');
      const categoryObj = getCategories(client).find(c => c.name === categoryName);

      if (!categoryObj) {
        return await interaction.reply({ content: '❌ Kategori tidak ditemukan.', flags: MessageFlags.Ephemeral });
      }

      const { prefix } = client.config;
      let text = `❒── 「 ${toSmallCaps(categoryName.toLowerCase() + ' menu')} 」 ──❒\n╭───────────────────────\n`;
      categoryObj.cmds.forEach(cmd => {
        text += `│ ${prefix}${toSmallCaps(cmd.name.toLowerCase())}\n`;
      });
      text += `╰────────────────────────`;

      const { AttachmentBuilder } = require('discord.js');
      const path = require('path');
      const fs = require('fs');
      const bannerPath = path.join(__dirname, 'assets', 'menu.png');
      const files = fs.existsSync(bannerPath) ? [new AttachmentBuilder(bannerPath, { name: 'menu.png' })] : [];

      const menuMessageId = interaction.message.id;
      if (activeMenus.has(menuMessageId)) {
        const oldIds = activeMenus.get(menuMessageId);
        if (oldIds.imgMsgId) {
          interaction.channel.messages.delete(oldIds.imgMsgId).catch(() => {});
        }
        if (oldIds.textMsgId) {
          interaction.channel.messages.delete(oldIds.textMsgId).catch(() => {});
        }
      }

      await interaction.deferUpdate();

      let imgMsgId, textMsgId;
      if (files.length > 0) {
        const replyMsg = await interaction.channel.send({ files: files });
        const textMsg = await interaction.channel.send({ content: text });
        imgMsgId = replyMsg.id;
        textMsgId = textMsg.id;
      } else {
        const replyMsg = await interaction.channel.send({ content: text });
        textMsgId = replyMsg.id;
      }
      activeMenus.set(menuMessageId, { imgMsgId, textMsgId });

      return;
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith(IDS.select)) {
      const command = getCommand(interaction.values[0]);

      if (!command) {
        return await interaction.reply({
          content: '❌ Command itu sudah tidak ada. Coba panggil menu lagi.',
          flags: MessageFlags.Ephemeral,
        });
      }

      if (command.args) {
        const payload = buildCommandInfo(client, command);
        payload.flags |= MessageFlags.Ephemeral;
        await interaction.reply(payload);
      } else {
        await runCommand(command, fromInteraction(client, interaction));
      }

      if (interaction.message && !interaction.message.flags.has(MessageFlags.Ephemeral)) {
        interaction.message.edit({ components: interaction.message.components }).catch(() => {});
      }
    }
  } catch (err) {
    console.error('[NERO] Error interaction:', err);
    const msg = { content: '⚠️ Terjadi error, coba lagi nanti.', flags: MessageFlags.Ephemeral };
    if (interaction.isRepliable()) {
      (interaction.replied || interaction.deferred ? interaction.followUp(msg) : interaction.reply(msg)).catch(() => {});
    }
  }
});

process.on('unhandledRejection', (err) => console.error('[NERO] Unhandled rejection:', err));
process.on('uncaughtException', (err) => console.error('[NERO] Uncaught exception:', err));

client.on(Events.GuildMemberAdd, async (member) => {
  try {
    if (!(await paymentHandler.hasGuildAccess(client, member.guild))) return;
    const webDb = require('./website/db');
    let guildConfig = null;
    try { guildConfig = await webDb.getGuildConfig(member.guild.id); } catch(e){}

    let welcomeConfig = JSON.parse(JSON.stringify(client.config.welcome));
    if (guildConfig && guildConfig.welcomeChannelId) {
       welcomeConfig.channelId = guildConfig.welcomeChannelId;
       if (guildConfig.welcomeBackgroundUrl) welcomeConfig.backgroundUrl = guildConfig.welcomeBackgroundUrl;
       if (guildConfig.welcomeMessage) welcomeConfig.message = guildConfig.welcomeMessage;

       welcomeConfig.colors = {
         overlayMain: guildConfig.colorOverlayMain || welcomeConfig.colors.overlayMain,
         overlayBorder: guildConfig.colorOverlayBorder || welcomeConfig.colors.overlayBorder,
         bandColor: guildConfig.colorBand || welcomeConfig.colors.bandColor,
         textWelcome: guildConfig.colorTextWelcome || welcomeConfig.colors.textWelcome,
         textUsername: guildConfig.colorTextUsername || welcomeConfig.colors.textUsername,
         textMemberCount: guildConfig.colorTextMemberCount || welcomeConfig.colors.textMemberCount,
         textGuildName: guildConfig.colorTextGuildName || welcomeConfig.colors.textGuildName,
         borderGuildIconOuter: guildConfig.colorBorderGuildIconOuter || welcomeConfig.colors.borderGuildIconOuter
       };
    }

    if (!welcomeConfig || !welcomeConfig.channelId) return;

    const channel = member.guild.channels.cache.get(welcomeConfig.channelId);
    if (!channel) return;

    const generateWelcomeCard = require('./assets/welcome/welcomeCard.js');
    const { AttachmentBuilder } = require('discord.js');

    const defaultAvatar = 'https://i.ibb.co/1s8T3sY/48f7ce63c7aa.jpg';
    const defaultIcon = 'https://i.ibb.co/G5mJZxs/rin.jpg';
    const bgUrl = welcomeConfig.backgroundUrl || 'https://i.ibb.co/4YBNyvP/images-76.jpg';

    const buffer = await generateWelcomeCard({
      username: member.user.username,
      guildName: member.guild.name,
      avatar: member.user.displayAvatarURL({ extension: 'png', size: 512 }) || defaultAvatar,
      guildIcon: member.guild.iconURL({ extension: 'png', size: 512 }) || defaultIcon,
      background: bgUrl,
      memberCount: member.guild.memberCount,
      style: welcomeConfig.colors
    });

    const attachment = new AttachmentBuilder(buffer, { name: 'welcome-card.jpg' });

    let welcomeMessage = welcomeConfig.message || `ᴡᴇʟᴄᴏᴍᴇ {user} ʏᴀᴀ! 🫶🏻\n\nᴊᴀɴɢᴀɴ ʟᴜᴘᴀ ʏᴜᴋ sᴀʟɪɴɢ sᴀᴘᴀ ᴅᴀɴ ᴋᴇɴᴀʟᴀɴ ᴅᴇɴɢᴀɴ ᴍᴇᴍʙᴇʀ ʟᴀɪɴɴʏᴀ!\nsᴇᴍᴏɢᴀ ʙᴇᴛᴀʜ ᴅᴀɴ sᴇʀᴜ-sᴇʀᴜᴀɴ ʙᴀʀᴇɴɢ ᴋɪᴛᴀ ♡`;
    welcomeMessage = welcomeMessage.replace('{user}', `<@${member.user.id}>`);

    await channel.send({
      content: welcomeMessage,
      files: [attachment]
    });
  } catch (err) {
    console.error('[NERO] Gagal mengirim welcome message:', err);
  }
});

client.on(Events.GuildMemberRemove, async (member) => {
  try {
    if (!(await paymentHandler.hasGuildAccess(client, member.guild))) return;
    const webDb = require('./website/db');
    let guildConfig = null;
    try { guildConfig = await webDb.getGuildConfig(member.guild.id); } catch(e){}

    if (!guildConfig || !guildConfig.goodbyeEnabled || !guildConfig.goodbyeChannelId) return;

    const channel = member.guild.channels.cache.get(guildConfig.goodbyeChannelId);
    if (!channel) return;

    const generateWelcomeCard = require('./assets/welcome/welcomeCard.js');
    const { AttachmentBuilder } = require('discord.js');

    const defaultAvatar = 'https://i.ibb.co/1s8T3sY/48f7ce63c7aa.jpg';
    const defaultIcon = 'https://i.ibb.co/G5mJZxs/rin.jpg';
    const bgUrl = guildConfig.goodbyeBackgroundUrl || 'https://i.ibb.co/4YBNyvP/images-76.jpg';

    const buffer = await generateWelcomeCard({
      username: member.user.username,
      guildName: member.guild.name,
      avatar: member.user.displayAvatarURL({ extension: 'png', size: 512 }) || defaultAvatar,
      guildIcon: member.guild.iconURL({ extension: 'png', size: 512 }) || defaultIcon,
      background: bgUrl,
      memberCount: member.guild.memberCount,
      type: 'goodbye',
      style: {
        overlayMain: guildConfig.colorOverlayMain,
        overlayBorder: guildConfig.colorOverlayBorder,
        bandColor: guildConfig.colorBand,
        textWelcome: guildConfig.colorTextWelcome,
        textUsername: guildConfig.colorTextUsername,
        textMemberCount: guildConfig.colorTextMemberCount,
        textGuildName: guildConfig.colorTextGuildName,
        borderGuildIconOuter: guildConfig.colorBorderGuildIconOuter
      }
    });

    const attachment = new AttachmentBuilder(buffer, { name: 'goodbye-card.jpg' });
    let msg = guildConfig.goodbyeMessage || `Selamat jalan {user} dari **{server.name}**!`;
    msg = msg.replace('{user}', `<@${member.user.id}>`).replace('{server.name}', member.guild.name);

    await channel.send({ content: msg, files: [attachment] });
  } catch (err) {
    console.error('[NERO] Gagal mengirim goodbye message:', err);
  }
});

client.on(Events.GuildBanAdd, async (ban) => {
  try {
    if (!(await paymentHandler.hasGuildAccess(client, ban.guild))) return;
    const webDb = require('./website/db');
    let guildConfig = null;
    try { guildConfig = await webDb.getGuildConfig(ban.guild.id); } catch(e){}

    if (!guildConfig || !guildConfig.banEnabled || !guildConfig.banChannelId) return;

    const channel = ban.guild.channels.cache.get(guildConfig.banChannelId);
    if (!channel) return;

    const generateWelcomeCard = require('./assets/welcome/welcomeCard.js');
    const { AttachmentBuilder } = require('discord.js');

    const defaultAvatar = 'https://i.ibb.co/1s8T3sY/48f7ce63c7aa.jpg';
    const defaultIcon = 'https://i.ibb.co/G5mJZxs/rin.jpg';
    const bgUrl = guildConfig.banBackgroundUrl || 'https://i.ibb.co/4YBNyvP/images-76.jpg';

    const buffer = await generateWelcomeCard({
      username: ban.user.username,
      guildName: ban.guild.name,
      avatar: ban.user.displayAvatarURL({ extension: 'png', size: 512 }) || defaultAvatar,
      guildIcon: ban.guild.iconURL({ extension: 'png', size: 512 }) || defaultIcon,
      background: bgUrl,
      memberCount: ban.guild.memberCount,
      type: 'ban',
      style: {
        overlayMain: guildConfig.colorOverlayMain,
        overlayBorder: guildConfig.colorOverlayBorder,
        bandColor: guildConfig.colorBand,
        textWelcome: guildConfig.colorTextWelcome,
        textUsername: guildConfig.colorTextUsername,
        textMemberCount: guildConfig.colorTextMemberCount,
        textGuildName: guildConfig.colorTextGuildName,
        borderGuildIconOuter: guildConfig.colorBorderGuildIconOuter
      }
    });

    const attachment = new AttachmentBuilder(buffer, { name: 'ban-card.jpg' });
    let msg = guildConfig.banMessage || `{user} telah dibanned dari **{server.name}**!`;
    msg = msg.replace('{user}', `<@${ban.user.id}>`).replace('{server.name}', ban.guild.name);

    await channel.send({ content: msg, files: [attachment] });
  } catch (err) {
    console.error('[NERO] Gagal mengirim ban message:', err);
  }
});

client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
  try {
    if (!(await paymentHandler.hasGuildAccess(client, newMember.guild))) return;
    const oldStatus = oldMember.premiumSince;
    const newStatus = newMember.premiumSince;
    if (!(!oldStatus && newStatus)) return;

    const webDb = require('./website/db');
    let guildConfig = null;
    try { guildConfig = await webDb.getGuildConfig(newMember.guild.id); } catch(e){}

    if (!guildConfig || !guildConfig.nitroEnabled || !guildConfig.nitroChannelId) return;

    const channel = newMember.guild.channels.cache.get(guildConfig.nitroChannelId);
    if (!channel) return;

    const generateWelcomeCard = require('./assets/welcome/welcomeCard.js');
    const { AttachmentBuilder } = require('discord.js');

    const defaultAvatar = 'https://i.ibb.co/1s8T3sY/48f7ce63c7aa.jpg';
    const defaultIcon = 'https://i.ibb.co/G5mJZxs/rin.jpg';
    const bgUrl = guildConfig.nitroBackgroundUrl || 'https://i.ibb.co/4YBNyvP/images-76.jpg';

    const buffer = await generateWelcomeCard({
      username: newMember.user.username,
      guildName: newMember.guild.name,
      avatar: newMember.user.displayAvatarURL({ extension: 'png', size: 512 }) || defaultAvatar,
      guildIcon: newMember.guild.iconURL({ extension: 'png', size: 512 }) || defaultIcon,
      background: bgUrl,
      memberCount: newMember.guild.premiumSubscriptionCount || 1,
      type: 'nitro',
      style: {
        overlayMain: guildConfig.colorOverlayMain,
        overlayBorder: guildConfig.colorOverlayBorder,
        bandColor: guildConfig.colorBand,
        textWelcome: guildConfig.colorTextWelcome,
        textUsername: guildConfig.colorTextUsername,
        textMemberCount: guildConfig.colorTextMemberCount,
        textGuildName: guildConfig.colorTextGuildName,
        borderGuildIconOuter: guildConfig.colorBorderGuildIconOuter
      }
    });

    const attachment = new AttachmentBuilder(buffer, { name: 'nitro-card.jpg' });
    let msg = guildConfig.nitroMessage || `Terima kasih {user} telah melakukan boost di **{server.name}**!`;
    msg = msg.replace('{user}', `<@${newMember.user.id}>`).replace('{server.name}', newMember.guild.name);

    await channel.send({ content: msg, files: [attachment] });
  } catch (err) {
    console.error('[NERO] Gagal mengirim nitro boost message:', err);
  }
});

require('./utils/voiceManager').init(client);

const guardVoicePath = path.join(__dirname, 'data', 'guard-voice-channels.json');
client.guardVoiceChannels = new Map();
client.musicQueues = new Map();
client.clearMusicQueue = (guildId) => {
  const queue = client.musicQueues?.get(guildId);
  if (!queue) return false;
  queue.stopped = true;
  queue.songs = [];
  if (queue.player) {
    try { queue.player.stop(true); } catch {}
  }
  client.musicQueues.delete(guildId);
  return true;
};
client.loadGuardVoiceChannels = () => {
  try {
    const saved = JSON.parse(fs.readFileSync(guardVoicePath, 'utf8'));
    client.guardVoiceChannels = new Map(Object.entries(saved));
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('[penjaga] Gagal membaca data channel:', error);
  }
};
client.saveGuardVoiceChannels = () => {
  fs.mkdirSync(path.dirname(guardVoicePath), { recursive: true });
  fs.writeFileSync(guardVoicePath, JSON.stringify(Object.fromEntries(client.guardVoiceChannels), null, 2));
};
client.joinGuardVoiceChannel = async (guildId) => {
  const channelId = client.guardVoiceChannels.get(guildId);
  if (!channelId) return null;

  const activeQueue = client.musicQueues?.get(guildId);
  if (activeQueue && (activeQueue.playing || activeQueue.songs?.length > 0)) {
    return null;
  }

  const { getVoiceConnection, joinVoiceChannel } = require('@discordjs/voice');
  const existing = getVoiceConnection(guildId);
  if (existing?.joinConfig.channelId === channelId) return existing;
  if (existing) existing.destroy();

  const guild = client.guilds.cache.get(guildId);
  const channel = guild?.channels.cache.get(channelId);
  if (!guild || !channel || !channel.isVoiceBased()) {
    client.guardVoiceChannels.delete(guildId);
    client.saveGuardVoiceChannels();
    console.warn(`[penjaga] Channel ${channelId} tidak ditemukan di server ${guildId}; konfigurasi dihapus.`);
    return null;
  }

  const connection = joinVoiceChannel({
    channelId,
    guildId,
    adapterCreator: guild.voiceAdapterCreator,
    selfDeaf: true,
  });
  connection.on('stateChange', (oldState, newState) => {
    if (oldState.status !== newState.status) {
      console.log(`[penjaga] Voice ${guildId}: ${oldState.status} -> ${newState.status}`);
    }
  });
  connection.on('error', (error) => {
    console.error(`[penjaga] Error koneksi voice di server ${guildId}:`, error);
  });
  return connection;
};
client.setGuardVoiceChannel = async (guild, channelId) => {
  client.guardVoiceChannels.set(guild.id, channelId);
  client.saveGuardVoiceChannels();
  return client.joinGuardVoiceChannel(guild.id);
};
client.stopGuardVoiceChannel = async (guildId) => {
  const wasGuarding = client.guardVoiceChannels.has(guildId);
  client.guardVoiceChannels.delete(guildId);
  client.saveGuardVoiceChannels();

  const { getVoiceConnection } = require('@discordjs/voice');
  const connection = getVoiceConnection(guildId);
  if (connection && !client.musicQueues?.has(guildId)) {
    connection.destroy();
  }
  return wasGuarding;
};

client.once(Events.ClientReady, async () => {
  client.loadGuardVoiceChannels();
  for (const guildId of client.guardVoiceChannels.keys()) {
    await client.joinGuardVoiceChannel(guildId).catch(error => {
      console.error(`[penjaga] Gagal join voice di server ${guildId}:`, error);
    });
  }
  setInterval(() => levelManager.flushActiveVoiceXp(), 60 * 1000).unref();
});

client.on(Events.VoiceStateUpdate, (oldState, newState) => {
  try {
    levelManager.handleVoiceStateXp(oldState, newState);
  } catch (err) {
    console.error('[LEVEL VOICE XP]', err);
  }

  const { getVoiceConnection } = require('@discordjs/voice');

  // Bersihkan antrean musik jika bot keluar/di-kick dari voice channel
  if (oldState.id === client.user?.id && oldState.channelId && !newState.channelId) {
    client.clearMusicQueue(oldState.guild.id);
    return;
  }

  const channel = oldState.channel;
  if (!channel) return;

  const connection = getVoiceConnection(channel.guild.id);

  if (!connection || connection.joinConfig.channelId !== channel.id) return;
  if (client.guardVoiceChannels?.get(channel.guild.id) === channel.id) return;

  const nonBots = channel.members.filter(m => !m.user.bot);

  if (nonBots.size === 0) {
    setTimeout(() => {
      const currentChannel = oldState.guild.channels.cache.get(channel.id);
      if (currentChannel) {
        const stillEmpty = currentChannel.members.filter(m => !m.user.bot).size === 0;
        if (stillEmpty && connection.state.status !== 'destroyed') {
          client.clearMusicQueue(channel.guild.id);
          connection.destroy();
        }
      }
    }, 15000);
  }
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
});

require('./website/server')(client);

client.login(config.token);

