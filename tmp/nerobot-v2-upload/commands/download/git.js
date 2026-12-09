const { AttachmentBuilder } = require('discord.js');

function toSmallCaps(str) {
  if (!str) return '';
  const map = {
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ',
    'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ',
    's': 's', 't': 'ᴛ', 'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ',
    'A': 'ᴀ', 'B': 'ʙ', 'C': 'ᴄ', 'D': 'ᴅ', 'E': 'ᴇ', 'F': 'ꜰ', 'G': 'ɢ', 'H': 'ʜ', 'I': 'ɪ',
    'J': 'ᴊ', 'K': 'ᴋ', 'L': 'ʟ', 'M': 'ᴍ', 'N': 'ɴ', 'O': 'ᴏ', 'P': 'ᴘ', 'Q': 'ǫ', 'R': 'ʀ',
    'S': 's', 'T': 'ᴛ', 'U': 'ᴜ', 'V': 'ᴠ', 'W': 'ᴡ', 'X': 'x', 'Y': 'ʏ', 'Z': 'ᴢ'
  };
  return str.split('').map(c => map[c] || c).join('');
}

function isUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (err) {
    return false;
  }
}

module.exports = {
  name: 'gitclone',
  aliases: ['git'],
  description: 'Download repository GitHub',
  usage: 'git <link>',
  category: 'download',
  async execute(ctx) {
    try {
      const q = ctx.args[0];
      if (!q) return ctx.reply(toSmallCaps(`contoh: !git linknya`));
      if (!isUrl(q) && !q.includes('github.com')) return ctx.reply(toSmallCaps(`harus berupa link github!`));

      let regex1 = /(?:https|git)(?::\/\/|@)github\.com[\/:]([^\/:]+)\/(.+)/i
      var [, user, repo] = q.match(regex1) || []
      if (!user || !repo) return ctx.reply(toSmallCaps(`link github tidak valid!`));

      repo = repo.replace(/\.git$/, '')
      var url = `https://api.github.com/repos/${user}/${repo}/zipball`

      let filename = `${repo}`;
      try {
        const response = await fetch(url, { method: 'HEAD' });
        const contentDisposition = response.headers.get('content-disposition');
        if (contentDisposition) {
          const match = contentDisposition.match(/attachment;\s*filename=(.*)/);
          if (match) {
            filename = match[1].replace(/\.zip$/, '');
          }
        }
      } catch (e) {}

      const attachment = new AttachmentBuilder(url, { name: filename + '.zip' });
      await ctx.reply({ content: toSmallCaps('berikut adalah repository yang diminta'), files: [attachment] });

    } catch (err) {
      console.log(err);
      ctx.reply(toSmallCaps('terjadi kesalahan saat memproses permintaan'));
    }
  }
};
