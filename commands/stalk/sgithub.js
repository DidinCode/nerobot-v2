const axios = require('axios');

function toSmallCaps(text) {
  if (!text) return '';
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

module.exports = {
  name: 'sgithub',
  aliases: ['stalkgh', 'sgh'],
  description: toSmallCaps('Stalk akun GitHub berdasarkan username'),
  async execute(ctx) {
    const args = ctx.args || [];
    if (!args[0]) {
      return ctx.reply(toSmallCaps('Harap masukkan username GitHub yang ingin di-stalk!\nContoh: `!sgithub didincode`'));
    }

    const username = args[0].replace('@', '');
    const waitMsg = await ctx.reply(toSmallCaps('⏳ Sedang mencari data GitHub...'));

    try {
      const response = await axios.get(`https://api.github.com/users/${username}`);
      const data = response.data;

      const avatarUrl = data.avatar_url;
      const name = data.name || data.login;
      const bio = data.bio || 'Tidak ada bio.';

      const dateObj = new Date(data.created_at);
      const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const joinDate = `${dateObj.getDate()} ${months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;

      let caption = `**${toSmallCaps(name)} (@${toSmallCaps(data.login)})**\n\n`;
      caption += `👤 **${toSmallCaps('Username:')}** ${toSmallCaps(data.login)}\n`;
      if (data.name) caption += `🏷️ **${toSmallCaps('Nama Asli:')}** ${toSmallCaps(data.name)}\n`;
      caption += `👥 **${toSmallCaps('Followers:')}** ${data.followers}\n`;
      caption += `👤 **${toSmallCaps('Following:')}** ${data.following}\n`;
      caption += `📦 **${toSmallCaps('Public Repos:')}** ${data.public_repos}\n`;
      caption += `📅 **${toSmallCaps('Bergabung:')}** ${toSmallCaps(joinDate)}\n`;
      if (data.location) caption += `📍 **${toSmallCaps('Lokasi:')}** ${toSmallCaps(data.location)}\n`;
      if (data.company) caption += `🏢 **${toSmallCaps('Perusahaan:')}** ${toSmallCaps(data.company)}\n`;

      caption += `\n📝 **${toSmallCaps('Bio:')}**\n${toSmallCaps(bio.length > 500 ? bio.slice(0, 497) + '...' : bio)}\n`;

      await ctx.reply({ files: [{ attachment: avatarUrl, name: 'github-avatar.png' }] });
      ctx.channel.send({ content: caption });

      waitMsg.delete().catch(() => {});

    } catch (error) {
      console.error('SGitHub Error:', error.message);
      let errMsg = '❌ Terjadi kesalahan saat mencoba mendapatkan data GitHub tersebut.';
      if (error.response && error.response.status === 404) {
        errMsg = `❌ Akun GitHub dengan username **${username}** tidak ditemukan!`;
      } else if (error.response && error.response.status === 403) {
        errMsg = '❌ API GitHub terkena limit (Rate Limit). Coba lagi nanti.';
      }
      waitMsg.edit(toSmallCaps(errMsg));
    }
  }
};
