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
  name: 'syoutube',
  aliases: ['stalkyt', 'syt'],
  description: toSmallCaps('Stalk channel YouTube berdasarkan username'),
  async execute(ctx) {
    const args = ctx.args || [];
    if (!args[0]) {
      return ctx.reply(toSmallCaps('Harap masukkan link channel YouTube atau username!\nContoh: `!syoutube https://www.youtube.com/@windahbasudara`'));
    }

    let query = args[0];

    if (query.includes('youtube.com/')) {
       const match = query.match(/@([a-zA-Z0-9_.-]+)/);
       if (match) {
         query = match[1];
       } else {
         const parts = query.split('/');
         query = parts[parts.length - 1];
       }
    }

    query = query.replace('@', '');
    const waitMsg = await ctx.reply(toSmallCaps('⏳ Sedang mencari data channel...'));

    try {
      const { data } = await axios.get(`https://api.siputzx.my.id/api/stalk/youtube?username=${query}`);

      if (!data || !data.status || !data.data || !data.data.channel) {
        return waitMsg.edit(toSmallCaps(`❌ Channel dengan username **${query}** tidak ditemukan!`));
      }

      const ch = data.data.channel;
      const avatarUrl = ch.avatarUrl;
      const desc = ch.description || 'Tidak ada deskripsi.';

      let caption = `**${toSmallCaps(ch.username)}**\n\n`;
      if (ch.name) caption += `🏷️ **${toSmallCaps('Nama Channel:')}** ${toSmallCaps(ch.name)}\n`;
      caption += `👥 **${toSmallCaps('Subscribers:')}** ${toSmallCaps(ch.subscriberCount || '0')}\n`;
      caption += `🎥 **${toSmallCaps('Jumlah Video:')}** ${toSmallCaps(ch.videoCount || '0')}\n\n`;
      caption += `📝 **${toSmallCaps('Deskripsi:')}**\n${toSmallCaps(desc.length > 500 ? desc.slice(0, 497) + '...' : desc)}\n`;

      await ctx.reply({ files: [{ attachment: avatarUrl, name: 'avatar.png' }] });
      ctx.channel.send({ content: caption });

      waitMsg.delete().catch(() => {});

    } catch (error) {
      console.error('SYouTube Error:', error.message);
      waitMsg.edit(toSmallCaps('❌ Terjadi kesalahan saat mencoba mendapatkan data YouTube tersebut atau API sedang bermasalah.'));
    }
  }
};
