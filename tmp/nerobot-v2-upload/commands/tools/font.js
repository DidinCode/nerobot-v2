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

function toMonospace(text) {
  return text.split('').map(c => {
    let code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(code + 120367);
    if (code >= 97 && code <= 122) return String.fromCodePoint(code + 120361);
    if (code >= 48 && code <= 57) return String.fromCodePoint(code + 120764);
    return c;
  }).join('');
}

function toScript(text) {
  return text.split('').map(c => {
    let code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(code + 119951);
    if (code >= 97 && code <= 122) return String.fromCodePoint(code + 119945);
    return c;
  }).join('');
}

function toFraktur(text) {
  return text.split('').map(c => {
    let code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(code + 120067);
    if (code >= 97 && code <= 122) return String.fromCodePoint(code + 120061);
    return c;
  }).join('');
}

function toDoubleStruck(text) {
  return text.split('').map(c => {
    let code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(code + 120015);
    if (code >= 97 && code <= 122) return String.fromCodePoint(code + 120009);
    if (code >= 48 && code <= 57) return String.fromCodePoint(code + 120744);
    return c;
  }).join('');
}

function toCircled(text) {
  return text.split('').map(c => {
    let code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(code + 9333);
    if (code >= 97 && code <= 122) return String.fromCodePoint(code + 9359);
    if (code >= 49 && code <= 57) return String.fromCodePoint(code + 9263);
    if (code === 48) return '⓪';
    return c;
  }).join('');
}

module.exports = {
  name: 'font',
  aliases: ['fancytext', 'fontgen', 'teksfont'],
  description: toSmallCaps('mengubah teks menjadi gaya font yang unik'),
  category: 'tools',
  emoji: '🔤',
  async execute(ctx) {
    let text = ctx.args.join(' ');
    if (!text) return ctx.reply(toSmallCaps('⚠️ teks tidak boleh kosong! contoh: !font nero bot keren'));

    let replyText = toSmallCaps(`🔤 **hasil font generator untuk: ${text}**\n\n`);
    replyText += `**Small Caps:**\n${toSmallCaps(text)}\n\n`;
    replyText += `**Monospace:**\n${toMonospace(text)}\n\n`;
    replyText += `**Script / Latin:**\n${toScript(text)}\n\n`;
    replyText += `**Fraktur / Gothic:**\n${toFraktur(text)}\n\n`;
    replyText += `**Double Struck:**\n${toDoubleStruck(text)}\n\n`;
    replyText += `**Circled:**\n${toCircled(text)}\n`;

    const payload = { content: replyText };

    if (ctx.source === 'interaction') {
      await ctx.interaction.reply(payload);
    } else {
      await ctx.reply(payload);
    }
  }
};
