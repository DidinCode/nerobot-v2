const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  MessageFlags,
  AttachmentBuilder
} = require('discord.js');
const db = require('./db');
const gomerch = require('./gomerch');
const { toSmallCaps } = require('./format');
const config = require('../config');

const IDS = {
  PAY_DM: 'pay_dm_btn',
  PAY_GUILD: 'pay_guild_btn',
  FREE_GUILD: 'free_guild_btn',
  CLOSE_GUILD: 'close_guild_btn',
  MODAL_PAY_DM: 'modal_pay_dm',
  MODAL_PAY_GUILD: 'modal_pay_guild',
  INPUT_AMOUNT: 'input_amount',
  CHECK_STATUS: 'check_status_btn',
  REPORT: 'report_btn',
  OWNER: 'owner_btn',
  APPROVE_FREE: 'approve_free_btn',
  REJECT_FREE: 'reject_free_btn'
};

function formatText(str) {
  return toSmallCaps(str);
}

async function isMemberOfOfficialServer(client, userId) {
  if (!userId) return false;
  if (userId === client.config.ownerId) return true;

  const officialGuildId = client.config.guildId || '1514558105776689252';
  const officialGuild = client.guilds.cache.get(officialGuildId) || await client.guilds.fetch(officialGuildId).catch(() => null);
  if (!officialGuild) return false;

  try {

    const member = await officialGuild.members.fetch({ user: userId, force: true }).catch(() => null);
    if (!member) {
      officialGuild.members.cache.delete(userId);
      return false;
    }
    return true;
  } catch (err) {
    officialGuild.members.cache.delete(userId);
    return false;
  }
}

async function hasGuildAccess(client, guild) {
  if (!guild) return false;
  const officialGuildId = client.config.guildId || '1514558105776689252';
  if (guild.id === officialGuildId) return true;
  if (db.isGuildPaid(guild.id) || db.isGuildVerified(guild.id)) return true;

  const ownerId = guild.ownerId || (await guild.fetch().catch(() => null))?.ownerId;
  return isMemberOfOfficialServer(client, ownerId);
}

async function generateQrisPayload(finalAmount, type, id, client, baseAmount, uniqueCode) {
  const qrUrl = gomerch.getQrisUrl(finalAmount);
  const response = await fetch(qrUrl);
  const contentType = response.headers.get('content-type');

  if (contentType && contentType.includes('application/json')) {
    const errorData = await response.json();
    console.error('[QRIS Error]', errorData);
    return {
      content: formatText(`gagal memuat qris: ${errorData.error || 'cek config.js (pastikan staticQr sudah diisi dengan benar).'}`),
      components: []
    };
  }

  const buffer = await response.arrayBuffer();
  const attachment = new AttachmentBuilder(Buffer.from(buffer), { name: 'qris.png' });

  const em = client.config.gomerch.emojis || {};
  const btnCheck = new ButtonBuilder().setCustomId(`${IDS.CHECK_STATUS}_${type}_${id}`).setLabel(formatText('check')).setStyle(ButtonStyle.Success);
  if (em.check) btnCheck.setEmoji(em.check);

  const btnReport = new ButtonBuilder().setCustomId(IDS.REPORT).setLabel(formatText('report')).setStyle(ButtonStyle.Danger);
  if (em.report) btnReport.setEmoji(em.report);

  const btnOwner = new ButtonBuilder().setCustomId(IDS.OWNER).setLabel(formatText('owner')).setStyle(ButtonStyle.Primary);
  if (em.owner) btnOwner.setEmoji(em.owner);

  const row = new ActionRowBuilder().addComponents(btnCheck, btnReport, btnOwner);

  const timeoutMins = client.config.gomerch.timeoutMins || 10;
  const nominalMsg = uniqueCode
    ? `silahkan scan qris dibawah ini dengan nominal rp ${finalAmount.toLocaleString('id-ID')} (pokok rp ${baseAmount.toLocaleString('id-ID')} + kode unik rp ${uniqueCode})\n\npenting: transfer harus tepat sesuai nominal diatas agar terbaca otomatis!`
    : `silahkan scan qris dibawah ini dengan nominal rp ${finalAmount.toLocaleString('id-ID')}`;

  return {
    content: formatText(`${nominalMsg}\n\nwaktu pembayaran : ${timeoutMins} menit\n\njika sudah membayar klik tombol check.`),
    files: [attachment],
    components: [row]
  };
}

async function handleMessageCreate(client, message) {
  if (message.author.bot) return false;

  const { prefix } = client.config;
  const isCommand = message.content.trim().startsWith(prefix) || new RegExp(`^<@!?${client.user.id}>`).test(message.content.trim());
  const officialGuildId = client.config.guildId || '1514558105776689252';
  const inviteLink = client.config.inviteLink || 'https://discord.gg/e8DApnaTr';

  if (!message.guild) {
    if (message.author.id === client.config.ownerId) return false;

    const isPaid = db.isUserPaid ? db.isUserPaid(message.author.id) : false;
    let hasAccess = isPaid;

    if (!hasAccess) {

      hasAccess = await isMemberOfOfficialServer(client, message.author.id);
    }

    if (!hasAccess) {
      const em = client.config.anonymous?.emojis || client.config.gomerch.emojis || {};
      const btnJoin = new ButtonBuilder().setLabel(formatText('join server resmi')).setStyle(ButtonStyle.Link).setURL(inviteLink);
      const btnBayar = new ButtonBuilder().setCustomId(IDS.PAY_DM).setLabel(formatText('bayar')).setStyle(ButtonStyle.Primary);
      if (em.bayar) btnBayar.setEmoji(em.bayar);

      const row = new ActionRowBuilder().addComponents(btnJoin, btnBayar);
      const minPay = client.config.anonymous?.minPay || 1000;

      await message.reply({
        content: formatText(`halo! untuk menggunakan bot secara pribadi (termasuk anonymous chat) secara gratis, kamu wajib bergabung ke server resmi kami:\n`) + inviteLink + formatText(`\n\njika kamu keluar dari server resmi, bot otomatis tidak bisa digunakan detik itu juga secara realtime!`),
        components: [row]
      });
      return true;
    }
    return false;
  }

  try {
    const webDb = require('../website/db');
    const gConfig = await webDb.getGuildConfig(message.guild.id);
    if (gConfig && gConfig.botEnabled === 0) {
      if (isCommand) {
        await message.reply('⚠️ Bot sedang dinonaktifkan di server ini melalui Dashboard Web.').catch(() => {});
        return true;
      }
      return false;
    }
  } catch(e) {
    console.error('[paymentHandler] webDb error:', e);
  }

  if (!isCommand) return false;

  if (message.guild.id === officialGuildId) return false;
  if (message.author.id === client.config.ownerId) return false;

  const isGuildPaid = db.isGuildPaid ? db.isGuildPaid(message.guild.id) : false;
  const isGuildVerified = db.isGuildVerified ? db.isGuildVerified(message.guild.id) : false;
  if (isGuildPaid || isGuildVerified) return false;

  const guildOwnerId = message.guild.ownerId || (await message.guild.fetch().catch(() => null))?.ownerId;
  const isOwnerJoined = await isMemberOfOfficialServer(client, guildOwnerId);
  if (!isOwnerJoined) {
    const em = client.config.gomerch.emojis || {};
    const btnJoin = new ButtonBuilder().setLabel(formatText('join server resmi')).setStyle(ButtonStyle.Link).setURL(inviteLink);
    const btnBayar = new ButtonBuilder().setCustomId(IDS.PAY_GUILD).setLabel(formatText('bayar donasi')).setStyle(ButtonStyle.Success);
    if (em.bayar) btnBayar.setEmoji(em.bayar);
    const row = new ActionRowBuilder().addComponents(btnJoin, btnBayar);

    let notice = '';
    if (message.author.id === guildOwnerId) {
      notice = formatText('kamu adalah owner server ini. untuk mengaktifkan bot secara gratis di server ini, kamu wajib bergabung ke server resmi kami:\n') + inviteLink + formatText('\n\nbegitu kamu bergabung, bot otomatis aktif detik itu juga secara realtime! jika kamu keluar dari server resmi, akses bot otomatis langsung dicabut.');
    } else {
      notice = formatText('server ini belum aktif. owner server (<@' + guildOwnerId + '>) wajib bergabung ke server resmi kami untuk mendapatkan akses bot gratis:\n') + inviteLink + formatText('\n\nbegitu owner server bergabung, bot otomatis aktif detik itu juga secara realtime!');
    }

    await message.reply({ content: notice, components: [row] });
    return true;
  }

  const isUserJoined = await isMemberOfOfficialServer(client, message.author.id);
  if (!isUserJoined) {
    const btnJoin = new ButtonBuilder().setLabel(formatText('join server resmi')).setStyle(ButtonStyle.Link).setURL(inviteLink);
    const row = new ActionRowBuilder().addComponents(btnJoin);

    await message.reply({
      content: formatText('untuk menggunakan bot ini secara gratis, kamu wajib bergabung ke server resmi kami:\n') + inviteLink + formatText('\n\nsetelah kamu bergabung, kamu langsung bisa menggunakan seluruh fitur bot detik itu juga secara realtime! jika kamu keluar dari server resmi, akses bot otomatis langsung dicabut.'),
      components: [row]
    });
    return true;
  }

  return false;
}

async function handleGuildCreate(client, guild) {
  const officialGuildId = client.config.guildId || '1514558105776689252';
  if (guild.id === officialGuildId) return;

  const isGuildPaid = db.isGuildPaid ? db.isGuildPaid(guild.id) : false;
  const isGuildVerified = db.isGuildVerified ? db.isGuildVerified(guild.id) : false;
  if (isGuildPaid || isGuildVerified) return;

  const inviteLink = client.config.inviteLink || 'https://discord.gg/e8DApnaTr';

  const guildOwnerId = guild.ownerId || (await guild.fetch().catch(() => null))?.ownerId;
  const isOwnerJoined = await isMemberOfOfficialServer(client, guildOwnerId);

  const chatKeywords = ['general', 'chat', 'ngobrol', 'utama', 'public', 'publik', 'main', 'lobby', 'santai'];
  const normalizeName = (name) => {
    if (!name) return '';
    return name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
  };

  const textChannels = guild.channels.cache.filter(
    c => c.isTextBased() && c.permissionsFor(guild.members.me).has('SendMessages')
  );

  let targetChannel = textChannels.find(c => {
    const normName = normalizeName(c.name);
    return chatKeywords.some(keyword => normName.includes(keyword));
  });

  if (!targetChannel) targetChannel = guild.systemChannel;
  if (!targetChannel || !targetChannel.permissionsFor(guild.members.me).has('SendMessages')) {
    targetChannel = textChannels.first();
  }

  if (targetChannel) {
    if (isOwnerJoined) {
      await targetChannel.send({
        content: formatText('terima kasih telah mengundang nero bot!\n\nowner server sudah terverifikasi bergabung di server resmi kami. bot sudah aktif dan dapat langsung digunakan secara realtime!')
      }).catch(() => {});
      return;
    }

    const em = client.config.gomerch.emojis || {};
    const btnJoin = new ButtonBuilder().setLabel(formatText('join server resmi')).setStyle(ButtonStyle.Link).setURL(inviteLink);
    const btnBayar = new ButtonBuilder().setCustomId(IDS.PAY_GUILD).setLabel(formatText('bayar donasi')).setStyle(ButtonStyle.Success);
    if (em.bayar) btnBayar.setEmoji(em.bayar);
    const btnClose = new ButtonBuilder().setCustomId(IDS.CLOSE_GUILD).setLabel(formatText('close')).setStyle(ButtonStyle.Danger);
    if (em.close) btnClose.setEmoji(em.close);

    const row = new ActionRowBuilder().addComponents(btnJoin, btnBayar, btnClose);

    await targetChannel.send({
      content: formatText('terima kasih telah mengundang nero bot!\n\nuntuk menggunakan bot di server ini secara gratis, owner server (<@' + guild.ownerId + '>) wajib bergabung ke server resmi kami:\n') + inviteLink + formatText('\n\nbegitu owner server bergabung, bot otomatis langsung aktif detik itu juga tanpa perlu persetujuan manual!\njika owner server keluar dari server resmi, bot otomatis tidak dapat digunakan secara realtime.'),
      components: [row]
    }).catch(() => {});
  }
}

async function handleInteraction(client, interaction) {
  const officialGuildId = client.config.guildId || '1514558105776689252';
  const inviteLink = client.config.inviteLink || 'https://discord.gg/e8DApnaTr';

  if (interaction.isButton()) {
    const id = interaction.customId;

    if (id === IDS.PAY_DM || id === IDS.PAY_GUILD) {
      const modal = new ModalBuilder()
        .setCustomId(id === IDS.PAY_DM ? IDS.MODAL_PAY_DM : IDS.MODAL_PAY_GUILD)
        .setTitle(formatText('pembayaran'));

      const isDm = id === IDS.PAY_DM;
      const minPay = isDm ? (client.config.anonymous?.minPay || 1000) : 3000;

      const amountInput = new TextInputBuilder()
        .setCustomId(IDS.INPUT_AMOUNT)
        .setLabel(formatText(`nominal (minimal ${minPay})`))
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMinLength(isDm ? 4 : 4)
        .setMaxLength(10);

      modal.addComponents(new ActionRowBuilder().addComponents(amountInput));
      await interaction.showModal(modal);
      return true;
    }

    if (id === 'anon_free_dm') {
      const isUserJoined = await isMemberOfOfficialServer(client, interaction.user.id);
      if (isUserJoined) {
        await interaction.reply({
          content: formatText('kamu sudah bergabung di server resmi! kamu bisa langsung menggunakan fitur bot secara realtime.'),
          flags: MessageFlags.Ephemeral
        });
      } else {
        const btnJoin = new ButtonBuilder().setLabel(formatText('join server resmi')).setStyle(ButtonStyle.Link).setURL(inviteLink);
        const row = new ActionRowBuilder().addComponents(btnJoin);
        await interaction.reply({
          content: formatText('untuk mendapatkan akses gratis, silahkan bergabung dengan server kami melalui link berikut:\n') + inviteLink + formatText('\n\nsetelah bergabung, kamu bisa langsung menggunakan fitur secara otomatis detik itu juga secara realtime!'),
          components: [row],
          flags: MessageFlags.Ephemeral
        });
      }
      return true;
    }

    if (id === IDS.FREE_GUILD) {
      const guildOwnerId = interaction.guild.ownerId || (await interaction.guild.fetch().catch(() => null))?.ownerId;
      const isOwnerJoined = await isMemberOfOfficialServer(client, guildOwnerId);
      const isUserJoined = await isMemberOfOfficialServer(client, interaction.user.id);

      if (isOwnerJoined && isUserJoined) {
        await interaction.reply({
          content: formatText('kamu dan owner server sudah bergabung di server resmi! akses bot gratis aktif.'),
          flags: MessageFlags.Ephemeral
        });
      } else if (!isOwnerJoined) {
        const btnJoin = new ButtonBuilder().setLabel(formatText('join server resmi')).setStyle(ButtonStyle.Link).setURL(inviteLink);
        const row = new ActionRowBuilder().addComponents(btnJoin);
        await interaction.reply({
          content: formatText('owner server ini (<@' + guildOwnerId + '>) belum bergabung ke server resmi:\n') + inviteLink + formatText('\n\nsilahkan minta owner server bergabung terlebih dahulu agar bot otomatis aktif detik itu juga!'),
          components: [row],
          flags: MessageFlags.Ephemeral
        });
      } else {
        const btnJoin = new ButtonBuilder().setLabel(formatText('join server resmi')).setStyle(ButtonStyle.Link).setURL(inviteLink);
        const row = new ActionRowBuilder().addComponents(btnJoin);
        await interaction.reply({
          content: formatText('kamu belum bergabung ke server resmi kami:\n') + inviteLink + formatText('\n\nsilahkan bergabung terlebih dahulu untuk menggunakan bot gratis.'),
          components: [row],
          flags: MessageFlags.Ephemeral
        });
      }
      return true;
    }

    if (id === IDS.CLOSE_GUILD) {
      await interaction.deferUpdate().catch(() => {});
      await interaction.message.delete().catch(() => {});
      return true;
    }

    if (id.startsWith(IDS.CHECK_STATUS)) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const [_, type, targetId] = id.match(/check_status_btn_(dm|guild)_(.+)/);

      const paymentData = db.getPendingPayment(targetId);
      if (!paymentData) {
        return interaction.editReply(formatText('data pembayaran tidak ditemukan atau sudah kadaluarsa.'));
      }

      const statusRes = await gomerch.checkStatus(paymentData.amount, paymentData.createdAt);

      if (statusRes.success && statusRes.status === 'PAID') {
        db.removePendingPayment(targetId);

        const webDb = require('../website/db');
        let webAcc = null;
        try {
           webAcc = await webDb.createUser(interaction.user.id);
        } catch(e) { console.error('Gagal create webDb user', e); }

        if (type === 'dm') {
          db.verifyPaidUser(targetId);
        } else {
          db.verifyPaidGuild(targetId);
          if (webAcc) await webDb.setGuildOwner(targetId, interaction.user.id);
        }

        const originalMsg = interaction.message;
        const attachment = new AttachmentBuilder(originalMsg.attachments.first().url, { name: 'SPOILER_qris.png' });

        await originalMsg.edit({
          content: '✅ Pembayaran berhasil diverifikasi! Terima kasih.',
          files: [attachment],
          components: []
        });

        await interaction.editReply('✅ Berhasil! Akses bot permanen telah dibuka.');

        if (webAcc && !webAcc.exists) {
            await interaction.user.send(
              `🔐 **Akses Dashboard Website**\n\n` +
              `Link: http://localhost:3000\n` +
              `Username: ${webAcc.username}\n` +
              `Password: ${webAcc.password}\n\n` +
              `Simpan data ini baik-baik!`
            ).catch(() => {});
        }
      } else {
        await interaction.editReply(formatText('pembayaran belum terdeteksi. silahkan selesaikan pembayaran terlebih dahulu lalu klik tombol check kembali.'));
      }
      return true;
    }

    if (id.startsWith(IDS.APPROVE_FREE)) {
      const [_, guildId, userId] = id.match(/approve_free_btn_(.+)_(.+)/);
      db.verifyPaidGuild(guildId);

      const guild = client.guilds.cache.get(guildId);
      await interaction.update({
        content: formatText(`akses gratis untuk server ${guild ? guild.name : guildId} telah disetujui.`),
        components: []
      });
      return true;
    }

    if (id.startsWith(IDS.REJECT_FREE)) {
      const [_, guildId, userId] = id.match(/reject_free_btn_(.+)_(.+)/);
      const guild = client.guilds.cache.get(guildId);
      await interaction.update({
        content: formatText(`akses gratis untuk server ${guild ? guild.name : guildId} telah ditolak.`),
        components: []
      });
      return true;
    }

    if (id === IDS.REPORT) {
      await interaction.reply({
        content: formatText('jika mengalami kendala pembayaran, silahkan hubungi owner langsung atau klik tombol owner.'),
        flags: MessageFlags.Ephemeral
      });
      return true;
    }

    if (id === IDS.OWNER) {
      await interaction.reply({
        content: formatText(`silahkan hubungi owner bot: <@${client.config.ownerId}>`),
        flags: MessageFlags.Ephemeral
      });
      return true;
    }
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId === IDS.MODAL_PAY_DM || interaction.customId === IDS.MODAL_PAY_GUILD) {
      const isDm = interaction.customId === IDS.MODAL_PAY_DM;
      const amountStr = interaction.fields.getTextInputValue(IDS.INPUT_AMOUNT);
      const amount = parseInt(amountStr);

      const minPay = isDm ? (client.config.anonymous?.minPay || 1000) : 3000;

      if (isNaN(amount) || amount < minPay) {
        return interaction.reply({
          content: formatText(`nominal tidak valid. minimal pembayaran adalah ${minPay}.`),
          flags: MessageFlags.Ephemeral
        });
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const targetId = isDm ? interaction.user.id : interaction.guildId;
      const uniqueCode = Math.floor(Math.random() * 490) + 10;
      const finalAmount = amount + uniqueCode;

      db.addPendingPayment(targetId, {
        amount: finalAmount,
        baseAmount: amount,
        uniqueCode,
        createdAt: new Date().toISOString()
      });

      const payload = await generateQrisPayload(finalAmount, isDm ? 'dm' : 'guild', targetId, client, amount, uniqueCode);
      await interaction.editReply(payload);
      return true;
    }
  }

  if (interaction.guildId) {
    if (interaction.guildId !== officialGuildId && interaction.user.id !== client.config.ownerId) {
      const isGuildPaid = db.isGuildPaid ? db.isGuildPaid(interaction.guildId) : false;
      const isGuildVerified = db.isGuildVerified ? db.isGuildVerified(interaction.guildId) : false;
      if (!isGuildPaid && !isGuildVerified) {
        const customId = interaction.customId || '';
        if (customId.startsWith('keluar_') || customId.startsWith('cabut_') || customId.startsWith('anon_owner_')) {
          return false;
        }

        const guildOwnerId = interaction.guild.ownerId || (await interaction.guild.fetch().catch(() => null))?.ownerId;
        const isOwnerJoined = await isMemberOfOfficialServer(client, guildOwnerId);

        const isUserJoined = await isMemberOfOfficialServer(client, interaction.user.id);

        if (!isOwnerJoined || !isUserJoined) {
          const btnJoin = new ButtonBuilder().setLabel(formatText('join server resmi')).setStyle(ButtonStyle.Link).setURL(inviteLink);
          const row = new ActionRowBuilder().addComponents(btnJoin);

          let msg = '';
          if (!isOwnerJoined) {
            msg = formatText('owner server ini (<@' + guildOwnerId + '>) belum bergabung ke server resmi nero bot:\n') + inviteLink + formatText('\n\nakses bot di server ini terkunci sampai owner server bergabung secara realtime!');
          } else {
            msg = formatText('kamu wajib bergabung ke server resmi nero bot untuk menggunakan bot ini secara gratis:\n') + inviteLink + formatText('\n\nsetelah bergabung, kamu langsung bisa menggunakan fitur bot secara realtime! jika keluar, akses langsung dicabut detik itu juga.');
          }

          const replyPayload = { content: msg, components: [row], flags: MessageFlags.Ephemeral };
          if (interaction.isRepliable()) {
            if (interaction.replied || interaction.deferred) await interaction.followUp(replyPayload).catch(() => {});
            else await interaction.reply(replyPayload).catch(() => {});
          }
          return true;
        }
      }
    }
  } else {

    if (interaction.user.id !== client.config.ownerId) {
      const isPaid = db.isUserPaid ? db.isUserPaid(interaction.user.id) : false;
      if (!isPaid) {
        const isUserJoined = await isMemberOfOfficialServer(client, interaction.user.id);
        if (!isUserJoined) {
          const btnJoin = new ButtonBuilder().setLabel(formatText('join server resmi')).setStyle(ButtonStyle.Link).setURL(inviteLink);
          const row = new ActionRowBuilder().addComponents(btnJoin);
          const replyPayload = {
            content: formatText('kamu wajib bergabung ke server resmi kami untuk menggunakan fitur bot secara gratis di dm:\n') + inviteLink + formatText('\n\nsetelah bergabung, kamu langsung bisa menggunakan bot secara realtime!'),
            components: [row],
            flags: MessageFlags.Ephemeral
          };
          if (interaction.isRepliable()) {
            if (interaction.replied || interaction.deferred) await interaction.followUp(replyPayload).catch(() => {});
            else await interaction.reply(replyPayload).catch(() => {});
          }
          return true;
        }
      }
    }
  }

  return false;
}

module.exports = {
  handleMessageCreate,
  handleGuildCreate,
  handleInteraction,
  isMemberOfOfficialServer,
  hasGuildAccess
};
