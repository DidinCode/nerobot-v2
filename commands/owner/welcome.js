const { AttachmentBuilder } = require('discord.js');
const generateWelcomeCard = require('../../assets/welcome/welcomeCard.js');
const config = require('../../config.js');

module.exports = {
  name: 'welcome',
  aliases: ['testwelcome'],
  description: 'Test kirim welcome card (Owner Only)',
  usage: 'welcome',
  emoji: '👋',
  ownerOnly: true,
  hidden: true,
  async execute(ctx) {

    await ctx.reply('⏳ Sedang memproses gambar canvas...');

    try {

      const user = ctx.author || ctx.user || ctx.member?.user;
      const guild = ctx.guild;

      const bgUrl = config.welcome?.backgroundUrl || 'https://i.ibb.co/4YBNyvP/images-76.jpg';
      const defaultAvatar = 'https://i.ibb.co/1s8T3sY/48f7ce63c7aa.jpg';
      const defaultIcon = 'https://i.ibb.co/G5mJZxs/rin.jpg';

      const buffer = await generateWelcomeCard({
        username: user?.username || 'GUEST',
        guildName: guild?.name || 'ANIME CLUB',
        avatar: user?.displayAvatarURL({ extension: 'png', size: 512 }) || defaultAvatar,
        guildIcon: guild?.iconURL({ extension: 'png', size: 512 }) || defaultIcon,
        background: bgUrl,
        memberCount: guild?.memberCount || 150,
        style: config.welcome?.colors
      });

      const attachment = new AttachmentBuilder(buffer, { name: 'welcome-card.jpg' });

      let welcomeMessage = config.welcome?.message || `ᴡᴇʟᴄᴏᴍᴇ {user} ʏᴀᴀ! 🫶🏻\n\nᴊᴀɴɢᴀɴ ʟᴜᴘᴀ ʏᴜᴋ sᴀʟɪɴɢ sᴀᴘᴀ ᴅᴀɴ ᴋᴇɴᴀʟᴀɴ ᴅᴇɴɢᴀɴ ᴍᴇᴍʙᴇʀ ʟᴀɪɴɴʏᴀ!\nsᴇᴍᴏɢᴀ ʙᴇᴛᴀʜ ᴅᴀɴ sᴇʀᴜ-sᴇʀᴜᴀɴ ʙᴀʀᴇɴɢ ᴋɪᴛᴀ ♡`;

      welcomeMessage = welcomeMessage.replace('{user}', `<@${user?.id || 'User'}>`);

      await ctx.reply({
        content: welcomeMessage,
        files: [attachment]
      });

    } catch (err) {
      console.error("Gagal membuat welcome card:", err);
      await ctx.reply('❌ Terjadi kesalahan saat memproses gambar.');
    }
  },
};
