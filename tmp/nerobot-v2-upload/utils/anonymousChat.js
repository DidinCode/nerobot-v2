const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { toSmallCaps } = require('./format');

const waitingList = new Set();
const matches = new Map();

function isInMatch(userId) {
  return matches.has(userId);
}

function isWaiting(userId) {
  return waitingList.has(userId);
}

async function search(client, userId) {
  const msgs = client.config.anonymous?.messages || {};
  if (isInMatch(userId)) {
    return { error: toSmallCaps(msgs.alreadyInMatch || 'kamu sedang dalam obrolan! gunakan !stop untuk berhenti.') };
  }
  if (isWaiting(userId)) {
    return { error: toSmallCaps(msgs.alreadyWaiting || 'kamu sedang mencari partner. mohon tunggu...') };
  }

  if (waitingList.size > 0) {
    const partnerId = [...waitingList][0];
    waitingList.delete(partnerId);

    matches.set(userId, partnerId);
    matches.set(partnerId, userId);

    const em = client.config.anonymous?.emojis || {};
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('anon_next').setLabel(toSmallCaps('next')).setStyle(ButtonStyle.Primary).setEmoji(em.next || '⏭️'),
      new ButtonBuilder().setCustomId('anon_report').setLabel(toSmallCaps('report')).setStyle(ButtonStyle.Danger).setEmoji(em.report || '⚠️'),
      new ButtonBuilder().setCustomId('anon_stop').setLabel(toSmallCaps('stop')).setStyle(ButtonStyle.Secondary).setEmoji(em.stop || '⏹️')
    );

    const matchMsg = toSmallCaps(msgs.matchFound || '🎉 partner ditemukan! silahkan sapa partner kamu.');
    try {
      const user = await client.users.fetch(userId);
      await user.send({ content: matchMsg, components: [row] });
    } catch(e) {}

    try {
      const partner = await client.users.fetch(partnerId);
      await partner.send({ content: matchMsg, components: [row] });
    } catch(e) {}

    return { success: 'matched' };
  } else {
    waitingList.add(userId);
    return { success: toSmallCaps(msgs.searching || '🔍 sedang mencari partner... mohon tunggu.') };
  }
}

async function stop(client, userId) {
  const msgs = client.config.anonymous?.messages || {};
  if (isWaiting(userId)) {
    waitingList.delete(userId);
    return { success: toSmallCaps(msgs.stopWaiting || 'berhenti mencari partner.') };
  }
  if (!isInMatch(userId)) {
    return { error: toSmallCaps(msgs.notInMatch || 'kamu tidak sedang dalam obrolan.') };
  }

  const partnerId = matches.get(userId);
  matches.delete(userId);
  matches.delete(partnerId);

  try {
    const partner = await client.users.fetch(partnerId);
    await partner.send(toSmallCaps(msgs.partnerStopped || '🛑 partner telah mengakhiri obrolan. ketik !start untuk mencari partner baru.'));
  } catch(e) {}

  return { success: toSmallCaps(msgs.stopped || '🛑 obrolan diakhiri. ketik !start untuk mencari partner baru.') };
}

async function next(client, userId) {
  if (isInMatch(userId) || isWaiting(userId)) {
    await stop(client, userId);
  }
  return await search(client, userId);
}

async function getReportMenuPayload(client, userId) {
  const { StringSelectMenuBuilder, MessageFlags } = require('discord.js');
  const msgs = client.config.anonymous?.messages || {};

  if (!isInMatch(userId)) {
    return { error: toSmallCaps(msgs.notInMatch || 'kamu tidak sedang dalam obrolan.') };
  }

  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId('anon_report_reason')
    .setPlaceholder(toSmallCaps('pilih alasan laporan...'))
    .addOptions(
      { label: toSmallCaps('mesum / 18+'), value: 'Mesum / 18+', emoji: '🔞' },
      { label: toSmallCaps('toxic / kasar'), value: 'Toxic / Kasar', emoji: '🤬' },
      { label: toSmallCaps('rasis / sara'), value: 'Rasis / SARA', emoji: '⚠️' },
      { label: toSmallCaps('spam'), value: 'Spam', emoji: '🔁' },
      { label: toSmallCaps('lainnya'), value: 'Lainnya', emoji: '❓' }
    );

  const row = new ActionRowBuilder().addComponents(selectMenu);
  return {
    success: true,
    payload: {
      content: toSmallCaps('silahkan pilih pelanggaran yang dilakukan partner kamu:'),
      components: [row]
    }
  };
}

async function submitReport(client, interaction) {
  const { MessageFlags } = require('discord.js');
  const userId = interaction.user.id;
  const reason = interaction.values[0];
  const msgs = client.config.anonymous?.messages || {};

  if (!isInMatch(userId)) {
    return interaction.reply({ content: toSmallCaps(msgs.notInMatch || 'kamu tidak sedang dalam obrolan.'), flags: MessageFlags.Ephemeral });
  }

  const partnerId = matches.get(userId);
  await stop(client, userId);

  try {
    const owner = await client.users.fetch(client.config.ownerId);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`anon_owner_ban_${partnerId}`).setLabel(toSmallCaps('ban user')).setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(`anon_owner_tolak_${partnerId}`).setLabel(toSmallCaps('tolak')).setStyle(ButtonStyle.Secondary)
    );

    const ownerMsg = toSmallCaps(`⚠️ laporan anonymous chat ⚠️\n\npelapor: <@${userId}> (${userId})\nterlapor: <@${partnerId}> (${partnerId})\nalasan: ${reason}\n\nsilahkan pilih tindakan yang akan diambil:`);

    await owner.send({
      content: ownerMsg,
      components: [row]
    });
  } catch(e) {}

  await interaction.update({ content: toSmallCaps(msgs.reportSuccess || '✅ laporan terkirim ke owner dan obrolan diakhiri.'), components: [] });
}

async function handleMessage(client, message) {
  const partnerId = matches.get(message.author.id);
  if (!partnerId) return;

  try {
    const partner = await client.users.fetch(partnerId);
    const payload = {};

    if (message.content) {
      payload.content = `> ${message.content}`;
    }
    if (message.attachments.size > 0) {
      payload.files = message.attachments.map(a => a.url);
    }

    if (!payload.content && !payload.files) return;

    await partner.send(payload);
  } catch (e) {
    const msgs = client.config.anonymous?.messages || {};
    await stop(client, message.author.id);
    message.reply(toSmallCaps(msgs.sendFailed || '⚠️ tidak dapat mengirim pesan ke partner. obrolan diakhiri.')).catch(()=>{});
  }
}

async function showWelcome(client, userId) {
  const msgs = client.config.anonymous?.messages || {};
  if (isInMatch(userId)) {
    return { error: toSmallCaps(msgs.alreadyInMatch || 'kamu sedang dalam obrolan! gunakan !stop untuk berhenti.') };
  }
  if (isWaiting(userId)) {
    return { error: toSmallCaps(msgs.alreadyWaiting || 'kamu sedang mencari partner. mohon tunggu...') };
  }

  const em = client.config.anonymous?.emojis || {};
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('anon_search').setLabel(toSmallCaps('mulai')).setStyle(ButtonStyle.Success).setEmoji(em.mulai || '▶️'),
    new ButtonBuilder().setCustomId('anon_stop').setLabel(toSmallCaps('stop')).setStyle(ButtonStyle.Secondary).setEmoji(em.stop || '⏹️')
  );

  const welcomeTitle = toSmallCaps(msgs.welcomeTitle || 'selamat datang di anonymous chat!');
  const welcomeDesc = toSmallCaps(msgs.welcomeDesc || 'temukan teman ngobrol baru secara acak dan rahasia.\n\nklik mulai untuk mencari partner.');

  return {
    success: true,
    payload: {
      content: `**${welcomeTitle}**\n${welcomeDesc}`,
      components: [row]
    }
  };
}

module.exports = {
  isInMatch,
  isWaiting,
  search,
  stop,
  next,
  getReportMenuPayload,
  submitReport,
  handleMessage,
  showWelcome
};
