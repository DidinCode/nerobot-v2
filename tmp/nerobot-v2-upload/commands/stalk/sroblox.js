const { EmbedBuilder } = require('discord.js');
const axios = require('axios');
const config = require('../../config');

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
  name: 'sroblox',
  description: toSmallCaps('Stalk akun Roblox berdasarkan Username atau ID'),
  async execute(ctx) {
    const args = ctx.args || [];
    if (!args[0]) {
      return ctx.reply(toSmallCaps('Harap masukkan username atau ID Roblox yang ingin di-stalk!\nContoh: `!sroblox Builderman`'));
    }

    const query = args[0];
    let userId = null;

    try {

      if (/^\d+$/.test(query)) {
        userId = parseInt(query);
      } else {

        const nameResponse = await axios.post('https://users.roblox.com/v1/usernames/users', {
          usernames: [query],
          excludeBannedUsers: false
        });

        if (nameResponse.data.data.length === 0) {
          return ctx.reply(toSmallCaps(`❌ Pemain dengan username **${query}** tidak ditemukan!`));
        }

        userId = nameResponse.data.data[0].id;
      }

      const userResponse = await axios.get(`https://users.roblox.com/v1/users/${userId}`);
      const userData = userResponse.data;

      const [followersResponse, koneksiResponse, avatarResponse] = await Promise.all([
        axios.get(`https://friends.roblox.com/v1/users/${userId}/followers/count`).catch(() => ({ data: { count: '?' } })),
        axios.get(`https://friends.roblox.com/v1/users/${userId}/friends/count`).catch(() => ({ data: { count: '?' } })),
        axios.get(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${userId}&size=420x420&format=Png&isCircular=false`).catch(() => null)
      ]);

      const followersCount = followersResponse.data.count;
      const koneksiCount = koneksiResponse.data.count;

      let avatarUrl = 'https://tr.rbxcdn.com/30DAY-Avatar-310966282D3529E36976BF6B07B1DC90-Png/420/420/Avatar/Png/noFilter';
      if (avatarResponse && avatarResponse.data.data.length > 0) {
        avatarUrl = avatarResponse.data.data[0].imageUrl;
      }

      const joinDate = new Date(userData.created).toLocaleDateString('id-ID', {
        year: 'numeric', month: 'long', day: 'numeric'
      });

      const bio = userData.description || 'Tidak ada bio.';

      let caption = `**${toSmallCaps(userData.displayName)} (@${toSmallCaps(userData.name)})** ${userData.hasVerifiedBadge ? '☑️' : ''}\n\n`;
      caption += `👤 **${toSmallCaps('Username:')}** ${toSmallCaps(userData.name)}\n`;
      caption += `🏷️ **${toSmallCaps('Display Name:')}** ${toSmallCaps(userData.displayName)}\n`;
      caption += `🆔 **${toSmallCaps('User ID:')}** ${userData.id}\n`;
      caption += `👥 **${toSmallCaps('Followers:')}** ${followersCount}\n`;
      caption += `👤 **${toSmallCaps('Koneksi:')}** ${koneksiCount}\n`;
      caption += `📅 **${toSmallCaps('Tanggal Dibuat:')}** ${toSmallCaps(joinDate)}\n`;
      caption += `🚫 **${toSmallCaps('Status Banned:')}** ${userData.isBanned ? `❌ ${toSmallCaps('Ya (Banned)')}` : `✅ ${toSmallCaps('Tidak (Aman)')}`}\n`;
      caption += `💎 **${toSmallCaps('Premium:')}** ❔ ${toSmallCaps('Tidak Diketahui')}\n\n`;
      caption += `📝 **${toSmallCaps('Bio:')}**\n${toSmallCaps(bio.length > 500 ? bio.slice(0, 497) + '...' : bio)}\n`;

      await ctx.reply({ files: [{ attachment: avatarUrl, name: 'avatar.png' }] });
      ctx.channel.send({ content: caption });

    } catch (error) {
      console.error(error);
      if (error.response && error.response.status === 404) {
        return ctx.reply(toSmallCaps(`❌ Pemain dengan ID **${query}** tidak ditemukan!`));
      }
      ctx.reply(toSmallCaps('❌ Terjadi kesalahan saat mencoba mendapatkan data akun Roblox tersebut.'));
    }
  },
};
