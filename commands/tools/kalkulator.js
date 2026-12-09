const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');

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

const calcLayout = [
  [ { id: 'C', label: 'C', style: ButtonStyle.Secondary },
    { id: '(', label: '(', style: ButtonStyle.Secondary },
    { id: ')', label: ')', style: ButtonStyle.Secondary },
    { id: '/', label: '➗', style: ButtonStyle.Secondary } ],
  [ { id: '7', label: '7', style: ButtonStyle.Secondary },
    { id: '8', label: '8', style: ButtonStyle.Secondary },
    { id: '9', label: '9', style: ButtonStyle.Secondary },
    { id: '*', label: '✖', style: ButtonStyle.Secondary } ],
  [ { id: '4', label: '4', style: ButtonStyle.Secondary },
    { id: '5', label: '5', style: ButtonStyle.Secondary },
    { id: '6', label: '6', style: ButtonStyle.Secondary },
    { id: '-', label: '➖', style: ButtonStyle.Secondary } ],
  [ { id: '1', label: '1', style: ButtonStyle.Secondary },
    { id: '2', label: '2', style: ButtonStyle.Secondary },
    { id: '3', label: '3', style: ButtonStyle.Secondary },
    { id: '+', label: '➕', style: ButtonStyle.Secondary } ],
  [ { id: '.', label: '.', style: ButtonStyle.Secondary },
    { id: '0', label: '0', style: ButtonStyle.Secondary },
    { id: 'DEL', label: 'DEL', style: ButtonStyle.Secondary },
    { id: '=', label: '=', style: ButtonStyle.Secondary } ]
];

function buildRows() {
  return calcLayout.map(row => {
    const actionRow = new ActionRowBuilder();
    row.forEach(btn => {
      actionRow.addComponents(
        new ButtonBuilder()
          .setCustomId(`calc_${btn.id}`)
          .setLabel(btn.label)
          .setStyle(btn.style)
      );
    });
    return actionRow;
  });
}

function evaluateExpression(expr) {
  try {

    if (/[^0-9\+\-\*\/\.\(\)]/.test(expr)) return 'Error';

    let result = eval(expr);

    if (!Number.isInteger(result)) {
      result = parseFloat(result.toFixed(10));
    }
    return result.toString();
  } catch (e) {
    return 'Error';
  }
}

module.exports = {
  name: 'kalkulator',
  aliases: ['calc', 'calculator'],
  description: toSmallCaps('Kalkulator interaktif menggunakan tombol'),
  category: 'tools',
  async execute(ctx) {
    const userId = ctx.author.id;
    let expression = '';

    const contentStr = toSmallCaps('🧮 **Kalkulator Nero**\n\n') + `\` 0 \``;

    let msg;
    if (ctx.source === 'interaction') {
      if (!ctx.interaction.deferred && !ctx.interaction.replied) await ctx.interaction.deferReply();
      msg = await ctx.interaction.editReply({ content: contentStr, components: buildRows() });
    } else {
      msg = await ctx.reply({ content: contentStr, components: buildRows() });
    }

    const collector = msg.createMessageComponentCollector({ time: 5 * 60000 });

    collector.on('collect', async (i) => {
      if (i.user.id !== userId) {
        return i.reply({ content: toSmallCaps('Gunakan command !kalkulator sendiri untuk memakai ini!'), flags: MessageFlags.Ephemeral });
      }

      const action = i.customId.replace('calc_', '');
      let justCalculated = false;

      if (action === 'C') {
        expression = '';
      } else if (action === 'DEL') {
        if (expression.length > 0 && expression !== 'Error') {
          expression = expression.slice(0, -1);
        }
      } else if (action === '=') {
        if (expression.trim() !== '') {
          expression = evaluateExpression(expression);
          justCalculated = true;
        }
      } else {
        if (expression === 'Error') expression = '';

        if (expression.length < 50) {
          expression += action;
        }
      }

      const displayExpr = expression || '0';
      const updatedContent = toSmallCaps('🧮 **Kalkulator Nero**\n\n') + `\` ${displayExpr} \``;

      await i.update({ content: updatedContent }).catch(() => {});

      if (justCalculated) {

      }
    });

    collector.on('end', () => {
      const disabledRows = buildRows().map(row => {
        row.components.forEach(c => c.setDisabled(true));
        return row;
      });
      const displayExpr = expression || '0';
      const finalContent = toSmallCaps('🧮 **Kalkulator Nero** (Sesi Habis)\n\n') + `\` ${displayExpr} \``;

      msg.edit({ content: finalContent, components: disabledRows }).catch(() => {});
    });
  }
};
