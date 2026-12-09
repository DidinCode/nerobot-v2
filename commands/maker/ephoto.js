const { ActionRowBuilder, StringSelectMenuBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags, AttachmentBuilder } = require('discord.js');
const maker = require('mumaker');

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

const ephotoEffects = [
  { id: 'glitchtext', name: 'Glitch Text', url: 'https://en.ephoto360.com/create-digital-glitch-text-effects-online-767.html' },
  { id: 'writetext', name: 'Write Text', url: 'https://en.ephoto360.com/write-text-on-wet-glass-online-589.html' },
  { id: 'advancedglow', name: 'Advanced Glow', url: 'https://en.ephoto360.com/advanced-glow-effects-74.html' },
  { id: 'typographytext', name: 'Typography Text', url: 'https://en.ephoto360.com/create-typography-text-effect-on-pavement-online-774.html' },
  { id: 'pixelglitch', name: 'Pixel Glitch', url: 'https://en.ephoto360.com/create-pixel-glitch-text-effect-online-769.html' },
  { id: 'neonglitch', name: 'Neon Glitch', url: 'https://en.ephoto360.com/create-impressive-neon-glitch-text-effects-online-768.html' },
  { id: 'flagtext', name: 'Flag Text', url: 'https://en.ephoto360.com/nigeria-3d-flag-text-effect-online-free-753.html' },
  { id: 'flag3dtext', name: 'Flag 3D Text', url: 'https://en.ephoto360.com/free-online-american-flag-3d-text-effect-generator-725.html' },
  { id: 'deletingtext', name: 'Deleting Text', url: 'https://en.ephoto360.com/create-eraser-deleting-text-effect-online-717.html' },
  { id: 'blackpinkstyle', name: 'Blackpink Style', url: 'https://en.ephoto360.com/online-blackpink-style-logo-maker-effect-711.html' },
  { id: 'glowingtext', name: 'Glowing Text', url: 'https://en.ephoto360.com/create-glowing-text-effects-online-706.html' },
  { id: 'underwatertext', name: 'Underwater Text', url: 'https://en.ephoto360.com/3d-underwater-text-effect-online-682.html' },
  { id: 'logomaker', name: 'Logo Maker', url: 'https://en.ephoto360.com/free-bear-logo-maker-online-673.html' },
  { id: 'cartoonstyle', name: 'Cartoon Style', url: 'https://en.ephoto360.com/create-a-cartoon-style-graffiti-text-effect-online-668.html' },
  { id: 'papercutstyle', name: 'Papercut Style', url: 'https://en.ephoto360.com/multicolor-3d-paper-cut-style-text-effect-658.html' },
  { id: 'watercolortext', name: 'Watercolor Text', url: 'https://en.ephoto360.com/create-a-watercolor-text-effect-online-655.html' },
  { id: 'effectclouds', name: 'Effect Clouds', url: 'https://en.ephoto360.com/write-text-effect-clouds-in-the-sky-online-619.html' },
  { id: 'blackpinklogo', name: 'Blackpink Logo', url: 'https://en.ephoto360.com/create-blackpink-logo-online-free-607.html' },
  { id: 'gradienttext', name: 'Gradient Text', url: 'https://en.ephoto360.com/create-3d-gradient-text-effect-online-600.html' },
  { id: 'summerbeach', name: 'Summer Beach', url: 'https://en.ephoto360.com/write-in-sand-summer-beach-online-free-595.html' },
  { id: 'luxurygold', name: 'Luxury Gold', url: 'https://en.ephoto360.com/create-a-luxury-gold-text-effect-online-594.html' },
  { id: 'multicoloredneon', name: 'Multicolored Neon', url: 'https://en.ephoto360.com/create-multicolored-neon-light-signatures-591.html' },
  { id: 'sandsummer', name: 'Sand Summer', url: 'https://en.ephoto360.com/write-in-sand-summer-beach-online-576.html' },
  { id: 'galaxywallpaper', name: 'Galaxy Wallpaper', url: 'https://en.ephoto360.com/create-galaxy-wallpaper-mobile-online-528.html' },
  { id: '1917style', name: '1917 Style', url: 'https://en.ephoto360.com/1917-style-text-effect-523.html' },
  { id: 'makingneon', name: 'Making Neon', url: 'https://en.ephoto360.com/making-neon-light-text-effect-with-galaxy-style-521.html' },
  { id: 'royaltext', name: 'Royal Text', url: 'https://en.ephoto360.com/royal-text-effect-online-free-471.html' },
  { id: 'freecreate', name: 'Free Create', url: 'https://en.ephoto360.com/free-create-a-3d-hologram-text-effect-441.html' },
  { id: 'galaxystyle', name: 'Galaxy Style', url: 'https://en.ephoto360.com/create-galaxy-style-free-name-logo-438.html' },
  { id: 'lighteffects', name: 'Light Effects', url: 'https://en.ephoto360.com/create-light-effects-green-neon-online-429.html' }
];

module.exports = {
  name: 'ephoto',
  description: toSmallCaps('membuat text effect ephoto360 keren'),
  category: 'maker',
  emoji: '🎨',
  async execute(ctx) {
    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    const selectMenu1 = new StringSelectMenuBuilder()
      .setCustomId('ephoto_select_1')
      .setPlaceholder(toSmallCaps('pilih efek ephoto (1-25)'))
      .addOptions(
        ephotoEffects.slice(0, 25).map(eff => ({
          label: toSmallCaps(eff.name),
          value: eff.id
        }))
      );

    const selectMenu2 = new StringSelectMenuBuilder()
      .setCustomId('ephoto_select_2')
      .setPlaceholder(toSmallCaps('pilih efek ephoto (26-30)'))
      .addOptions(
        ephotoEffects.slice(25).map(eff => ({
          label: toSmallCaps(eff.name),
          value: eff.id
        }))
      );

    const row1 = new ActionRowBuilder().addComponents(selectMenu1);
    const row2 = new ActionRowBuilder().addComponents(selectMenu2);

    let msgPayload = {
      content: toSmallCaps('🎨 **ephoto360 maker**\nsilakan pilih efek yang ingin kamu buat dari menu di bawah ini!'),
      components: [row1, row2]
    };

    let replyMsg;
    if (ctx.source === 'interaction') {
      replyMsg = await ctx.interaction.editReply(msgPayload);
    } else {
      replyMsg = await ctx.reply(msgPayload);
    }

    const collector = replyMsg.createMessageComponentCollector({ time: 120000 });

    collector.on('collect', async (interaction) => {
      if (interaction.user.id !== ctx.author.id) {
        return interaction.reply({
          content: toSmallCaps('hanya pemanggil command yang bisa menggunakan menu ini!'),
          flags: MessageFlags.Ephemeral
        });
      }

      if (interaction.customId === 'ephoto_select_1' || interaction.customId === 'ephoto_select_2') {
        const selectedId = interaction.values[0];
        const effect = ephotoEffects.find(e => e.id === selectedId);

        if (!effect) return;

        const modal = new ModalBuilder()
          .setCustomId(`ephoto_modal_${selectedId}`)
          .setTitle(toSmallCaps(`buat ${effect.name}`));

        const textInput = new TextInputBuilder()
          .setCustomId('ephoto_text')
          .setLabel(toSmallCaps('masukkan teks'))
          .setPlaceholder(toSmallCaps('teks kamu di sini...'))
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        const actionRow = new ActionRowBuilder().addComponents(textInput);
        modal.addComponents(actionRow);

        await interaction.showModal(modal);

        try {
          const modalSubmit = await interaction.awaitModalSubmit({
            filter: (i) => i.customId === `ephoto_modal_${selectedId}` && i.user.id === ctx.author.id,
            time: 60000
          });

          const userInput = modalSubmit.fields.getTextInputValue('ephoto_text');

          await modalSubmit.deferReply();
          await modalSubmit.editReply({ content: toSmallCaps('⏳ sedang memproses efek gambar, mohon tunggu...') });

          try {
            const result = await maker.ephoto(effect.url, userInput);
            if (result && result.status && result.image) {
              const attachment = new AttachmentBuilder(result.image, { name: `${selectedId}.jpg` });
              await modalSubmit.editReply({
                content: toSmallCaps(`✨ berhasil membuat efek **${effect.name}** untuk teks: **${userInput}**`),
                files: [attachment]
              });
            } else {
              throw new Error('Invalid response');
            }
          } catch (err) {
            console.error('[NERO] Ephoto API Error:', err);
            await modalSubmit.editReply({ content: toSmallCaps('❌ gagal memproses gambar, pastikan teks valid atau coba lagi nanti.') });
          }
        } catch (err) {

        }
      }
    });

    collector.on('end', () => {
      const disabledRow1 = new ActionRowBuilder().addComponents(StringSelectMenuBuilder.from(selectMenu1).setDisabled(true));
      const disabledRow2 = new ActionRowBuilder().addComponents(StringSelectMenuBuilder.from(selectMenu2).setDisabled(true));
      replyMsg.edit({ components: [disabledRow1, disabledRow2] }).catch(() => {});
    });
  }
};
