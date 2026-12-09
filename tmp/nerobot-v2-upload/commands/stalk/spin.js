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
  name: 'spin',
  aliases: ['spinterest', 'stalkpin'],
  description: toSmallCaps('Stalk akun Pinterest berdasarkan username'),
  async execute(ctx) {
    const args = ctx.args || [];
    if (!args[0]) {
      return ctx.reply(toSmallCaps('Harap masukkan link profile Pinterest atau username!\nContoh: `!spin jokowi`'));
    }

    let query = args[0];

    if (query.includes('pinterest.com/')) {
       const parts = query.split('?')[0].split('/').filter(p => p !== '');
       query = parts[parts.length - 1];
    }

    query = query.replace('@', '');
    const waitMsg = await ctx.reply(toSmallCaps('⏳ Sedang mencari data Pinterest...'));

    try {
      const response = await axios.get(`https://api.siputzx.my.id/api/stalk/pinterest?q=${query}`);
      const data = response.data;

      if (!data || !data.status || !data.data) {
        return waitMsg.edit(toSmallCaps(`❌ Gagal menemukan akun **${query}** atau API sedang bermasalah.`));
      }

      const user = data.data;
      const stats = user.stats || {};

      const avatarUrl = user.image?.original || user.image?.large || user.image?.medium || 'https://i.ibb.co/6W1YV1w/pinterest-default.png';
      const name = user.full_name || user.username || query;
      const username = user.username || query;
      const bio = user.bio || 'Tidak ada bio.';

      let joinDateStr = '-';
      if (user.created_at) {
         const dateObj = new Date(user.created_at);
         const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
         joinDateStr = `${dateObj.getDate()} ${months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
      }

      let caption = `**${toSmallCaps(name)} (@${toSmallCaps(username)})**\n\n`;
      caption += `👤 **${toSmallCaps('Username:')}** ${toSmallCaps(username)}\n`;
      caption += `🏷️ **${toSmallCaps('Nama:')}** ${toSmallCaps(name)}\n`;
      caption += `👥 **${toSmallCaps('Followers:')}** ${stats.followers || 0}\n`;
      caption += `👤 **${toSmallCaps('Following:')}** ${stats.following || 0}\n`;
      caption += `📌 **${toSmallCaps('Pins:')}** ${stats.pins || 0}\n`;
      caption += `📋 **${toSmallCaps('Boards:')}** ${stats.boards || 0}\n`;
      caption += `📅 **${toSmallCaps('Bergabung:')}** ${toSmallCaps(joinDateStr)}\n\n`;
      caption += `📝 **${toSmallCaps('Bio:')}**\n${toSmallCaps(bio.length > 500 ? bio.slice(0, 497) + '...' : bio)}\n`;

      await ctx.reply({ files: [{ attachment: avatarUrl, name: 'profile.png' }] });
      ctx.channel.send({ content: caption });

      waitMsg.delete().catch(() => {});

    } catch (error) {
      console.error('SPin Error:', error.message);
      let errMsg = '❌ Terjadi kesalahan saat mencoba mendapatkan data Pinterest tersebut.';

      if (error.response && error.response.status === 404) {
        errMsg = `❌ Akun Pinterest **${query}** tidak ditemukan.`;
      } else if (error.response && error.response.status === 400) {
        errMsg = `❌ Username **${query}** tidak valid atau tidak ditemukan.`;
      }
      waitMsg.edit(toSmallCaps(errMsg));
    }
  }
};
