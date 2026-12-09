const {
  ContainerBuilder,
  TextDisplayBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  EmbedBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
} = require('discord.js');
const { getThumbnail, getBanner, getSpacer } = require('./thumbnail');
const { capitalize, truncate, toSmallCaps } = require('./format');
const IDS = {
  select: 'nero_select',
  menuButton: 'nero_btn_menu',
  categorySelect: 'nero_cat_select',
};
const text = (content) => new TextDisplayBuilder().setContent(content);
const separator = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large);

function getCategories(client) {
  const map = new Map();
  for (const cmd of client.commands.values()) {
    if (cmd.hidden) continue;
    if (!map.has(cmd.category)) map.set(cmd.category, []);
    map.get(cmd.category).push(cmd);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, cmds]) => ({ name, cmds: cmds.sort((a, b) => a.name.localeCompare(b.name)) }));
}
function categoryLabel(client, name) {
  const emoji = client.config.categoryEmojis[name] || '📁';
  return `${emoji} ${capitalize(name)}`;
}
function buildCategorySelect(client, userId) {
  const categories = getCategories(client);
  const options = categories.map((cat) => {
    return new StringSelectMenuOptionBuilder()
      .setLabel(toSmallCaps(cat.name))
      .setValue(cat.name)
      .setDescription(toSmallCaps(`List menu kategori ${cat.name}`));
  });
  const menu = new StringSelectMenuBuilder()
    .setCustomId(`${IDS.categorySelect}_${userId}`)
    .setPlaceholder(toSmallCaps('Pilih Kategori Menu'))
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(options);

  return [new ActionRowBuilder().addComponents(menu)];
}

function buildButtonRow(client, userId) {
  const { ownerId, ownerLink, donateLink, bot } = client.config;
  const ownerUrl = ownerLink || (ownerId ? `https://discord.com/users/${ownerId}` : 'https://discord.com');
  const donateUrl = donateLink || 'https://sociabuzz.com/';
  const btnMenu = new ButtonBuilder().setCustomId(`${IDS.menuButton}_${userId}`).setLabel('ᴍᴇɴᴜ').setStyle(ButtonStyle.Primary);
  const btnDonate = new ButtonBuilder().setLabel('ᴅᴏɴᴀᴛᴇ').setStyle(ButtonStyle.Link).setURL(donateUrl);
  const btnOwner = new ButtonBuilder().setLabel('ᴏᴡɴᴇʀ').setStyle(ButtonStyle.Link).setURL(ownerUrl);
  if (bot.btnMenuEmoji) btnMenu.setEmoji(bot.btnMenuEmoji);
  if (bot.btnDonateEmoji) btnDonate.setEmoji(bot.btnDonateEmoji);
  if (bot.btnOwnerEmoji) btnOwner.setEmoji(bot.btnOwnerEmoji);
  return new ActionRowBuilder().addComponents(btnMenu, btnDonate, btnOwner);
}

function buildMainMenu(ctx) {
  const { client, author: user } = ctx;
  const { bot } = client.config;
  const thumb = getThumbnail(client);
  const { version: botVersion } = require('../package.json');
  const uptime = process.uptime();
  const minutes = Math.floor(uptime / 60);
  const seconds = Math.floor(uptime % 60);
  const device = 'Discord Client';
  const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  let userDevice = 'Tidak diketahui / Offline';
  if (ctx.member?.presence?.clientStatus) {
    const statuses = Object.keys(ctx.member.presence.clientStatus);
    if (statuses.length > 0) {
      userDevice = statuses.map(s => s === 'mobile' ? 'HP' : s === 'desktop' ? 'PC' : 'Web').join(', ');
    }
  }
  const createdDate = user.createdAt ? user.createdAt.toLocaleDateString('id-ID') : '-';
  const container = new ContainerBuilder()
    .setAccentColor(bot.color || '#2b2d31')
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          text(
            [
              `## **ᴍᴇɴᴜ - ɴᴇʀᴏ ʙᴏᴛ**`,
              `Bot serbaguna yang\nsiap membantu menjaga\ndan menemani servermu.`
            ].join('\n')
          )
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(thumb.url).setDescription(bot.name))
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      text(
        [
          `### **[ ɪɴꜰᴏʀᴍᴀꜱɪ ᴜꜱᴇʀ ]**`,
          `**ɴᴀᴍᴀ:** **${user}**`,
          `**ɴᴏᴍᴏʀ ᴜꜱᴇʀ:** \`${user.id}\``,
          `**ᴅᴇᴠɪᴄᴇ:** ${userDevice}`,
          `**ᴀᴋᴜɴ ᴅɪʙᴜᴀᴛ:** ${createdDate}`,
          `**ᴛᴀɴɢɢᴀʟ:** ${today}`,
          `### **[ ɪɴꜰᴏʀᴍᴀꜱɪ ʙᴏᴛ ]**`,
          `**ʙᴏᴛɴᴀᴍᴇ:** **${bot.name}**`,
          `**ᴍᴏᴅᴇ:** **ᴘᴜʙʟɪᴄ**`,
          `**ꜱᴘᴇᴇᴅ:** ${client.ws.ping}ᴍꜱ`,
          `**ʀᴜɴᴛɪᴍᴇ:** ${minutes} ᴍᴇɴɪᴛ ${seconds} ᴅᴇᴛɪᴋ`,
          `**ᴅᴇᴠɪᴄᴇ:** ${device}`,
          `**ᴠᴇʀꜱɪ:** ${botVersion}`
        ].join('\n')
      )
    );
  container
    .addSeparatorComponents(separator())
    .addActionRowComponents(buildButtonRow(client, user.id))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(text(`-# © **ᴅɪᴅɪɴ ᴄᴏᴅᴇ - 𝟤𝟢𝟤𝟨**`));
  return { components: [container], files: thumb.files, flags: MessageFlags.IsComponentsV2 };
}

function buildCommandList(client, userId) {
  const { bot } = client.config;

  const desc = `**「 ғɪᴛᴜʀ ɴᴇʀᴏ ʙᴏᴛ 」**
**ヤ ɴᴇʀᴏ ʙᴏᴛ ᴀᴅᴀʟᴀʜ ʙᴏᴛ ᴍᴜʟᴛɪғᴜɴɢsɪ.**
**ヤ ᴛᴇʀᴅᴀᴘᴀᴛ ʙᴇʀʙᴀɢᴀɪ ғɪᴛᴜʀ ᴜɴᴛᴜᴋ ᴘᴇɴɢɢᴜɴᴀ.**
**ヤ ᴘɪʟɪʜ ᴍᴇɴᴜ ᴅɪʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ ғɪᴛᴜʀ.**

╭─────────────────
│ **「 ✎ 𝚃𝙷𝙰𝙽𝙺 𝙵𝙾𝚁 」**
│ **ヤ ᴘᴇɴʏᴇᴅɪᴀ ᴍᴏᴅᴜʟᴇs**
│ **ヤ ᴅɪᴅɪɴ ᴘᴇᴅɪᴀ ( ᴅᴇᴠ )**
│ **ヤ ᴀʜᴍᴀᴅ ( xʏᴢ )**
│ **ヤ ᴘᴀʀᴀ ᴄʀᴇᴀᴛᴏʀ ʙᴏᴛ**
│
│ **🖤⃝☪️ ᴛᴇʀɪᴍᴀ ᴋᴀsɪʜ ᴜɴᴛᴜᴋ ᴅᴜᴋᴜɴɢᴀɴɴʏᴀ**
│ **ヤ ᴛᴇʀᴜs ᴅᴜᴋᴜɴɢ ᴘᴇɴɢᴇᴍʙᴀɴɢᴀɴ ʙᴏᴛ ɪɴɪ**
│ **ヤ ᴊᴀɴɢᴀɴ ʟᴜᴘᴀ ᴜɴᴛᴜᴋ ᴍᴇɴɢʜᴀʀɢᴀɪ ᴘᴀʀᴀ ᴄʀᴇᴀᴛᴏʀ**
╰─────────────────`;

  const spacer = getSpacer();

  const embed = new EmbedBuilder()
    .setColor(bot.color || '#2b2d31')
    .setDescription(desc);

  if (spacer.url) embed.setImage(spacer.url);

  const rows = buildCategorySelect(client, userId);

  return { embeds: [embed], components: rows, files: spacer.files };
}

function buildCommandInfo(client, cmd) {
  const { prefix, bot } = client.config;
  const info = [
    `## ${cmd.emoji || '▫️'} ${prefix}${cmd.name}`,
    toSmallCaps(cmd.description || 'Tanpa deskripsi'),
    '',
    `**Kategori:** ${categoryLabel(client, cmd.category)}`,
    `**Cara pakai:** \`${prefix}${cmd.usage || cmd.name}\``,
    cmd.aliases.length ? `**Alias:** ${cmd.aliases.map((a) => `\`${a}\``).join(', ')}` : null,
    cmd.permissions?.length ? `**Izin:** ${cmd.permissions.map((p) => `\`${p}\``).join(', ')}` : null,
  ].filter((l) => l !== null);
  const container = new ContainerBuilder()
    .setAccentColor(bot.color)
    .addTextDisplayComponents(text(info.join('\n')))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(text('-# Command ini butuh argumen, ketik langsung di chat sesuai cara pakai di atas ya.'));
  return { components: [container], flags: MessageFlags.IsComponentsV2 };
}
module.exports = { IDS, getCategories, buildMainMenu, buildCommandList, buildCommandInfo };
