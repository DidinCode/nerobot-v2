const { AttachmentBuilder } = require('discord.js');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const assets = require('@putuofc/assetsku');
const fetch = require('node-fetch');

try {
    GlobalFonts.registerFromPath(assets.font.get('ARRIAL'), 'Arial');
    GlobalFonts.registerFromPath(assets.font.get('OCR'), 'Ocr');
    GlobalFonts.registerFromPath(assets.font.get('SIGN'), 'Sign');
} catch (e) {
    console.warn('[NERO KTP] Gagal mendaftarkan font:', e.message);
}

module.exports = {
    name: 'ktp',
    aliases: ['ektp', 'fakektp', 'ktpgen'],
    category: 'maker',
    description: 'Membuat simulasi kartu e-KTP Indonesia (Fake e-KTP Generator)',
    async execute(ctx) {
        if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
            await ctx.interaction.deferReply();
        }

        const text = ctx.args.join(' ').trim();
        const usedPrefix = ctx.prefix || '!';
        const command = this.name;

        const toSmallCaps = (str) => {
            const map = { a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ',A:'ᴀ',B:'ʙ',C:'ᴄ',D:'ᴅ',E:'ᴇ',F:'ꜰ',G:'ɢ',H:'ʜ',I:'ɪ',J:'ᴊ',K:'ᴋ',L:'ʟ',M:'ᴍ',N:'ɴ',O:'ᴏ',P:'ᴘ',Q:'ǫ',R:'ʀ',S:'s',T:'ᴛ',U:'ᴜ',V:'ᴠ',W:'ᴡ',X:'x',Y:'ʏ',Z:'ᴢ' };
            return typeof str === 'string' ? str.replace(/[a-zA-Z]/g, c => map[c] || c) : str;
        };

        const m = {
            reply: (msg) => ctx.source === 'interaction' ? ctx.interaction.editReply(toSmallCaps(msg)) : ctx.reply(toSmallCaps(msg)),
            sender: ctx.author.id,
            pushName: ctx.author.username,
            chat: ctx.channel?.id,
            react: async (emoji) => {
                try { if (ctx.message?.react) await ctx.message.react(emoji); } catch(e) {}
            }
        };

        const conn = {
            sendFile: async (chat, buffer, filename, caption) => {
                const msgOpt = { files: [new AttachmentBuilder(buffer, { name: filename })] };
                if (caption) msgOpt.content = toSmallCaps(caption);
                return ctx.source === 'interaction' ? ctx.interaction.editReply(msgOpt) : ctx.reply(msgOpt);
            }
        };

        const hasAttachment = ctx.message?.attachments?.size > 0;
        if (!text && !hasAttachment) {
            return m.reply(
                `*🪪 CARA PENGGUNAAN FITUR !KTP*\n\n` +
                `*1. Format Lengkap (Pemisah tanda |):*\n` +
                `${usedPrefix + command} Provinsi|Kota|NIK|Nama|TTL|Jenis Kelamin|Golongan Darah|Alamat|RT/RW|Kel/Desa|Kecamatan|Agama|Status|Pekerjaan|Kewarganegaraan|Masa Berlaku|Tanggal Terbuat\n\n` +
                `*Contoh:* \n` +
                `${usedPrefix + command} JAWA BARAT|BANDUNG|3201012304950001|Ahmad Subagyo|Bandung, 12-05-1995|Laki-laki|O|Jl. Merdeka No. 45|003/005|Cihampelas|Coblong|Islam|Belum Kawin|Karyawan Swasta|WNI|SEUMUR HIDUP|12-05-2023\n\n` +
                `*2. Format Praktis (Otomatis):*\n` +
                `${usedPrefix + command} Budi Santoso\n` +
                `_(Field lainnya akan otomatis dibuatkan data realistis)_\n\n` +
                `💡 *Pas Foto:* Lampirkan gambar / foto langsung saat mengetik command, atau bot akan otomatis memakai foto profil Discord kamu!`
            );
        }

        let waitMsg = null;
        try {
            waitMsg = await ctx.reply('⏳ **Sedang memproses dan mencetak e-KTP, mohon tunggu sebentar...**');
            await m.react('⏳');
        } catch (e) {}

        try {

            const now = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            const todayStr = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;

            const generateNik = () => {
                const prefix = '3171';
                const randomMiddle = Math.floor(100000 + Math.random() * 900000);
                const randomSuffix = String(Math.floor(1 + Math.random() * 9999)).padStart(4, '0');
                return `${prefix}${randomMiddle}${randomSuffix}`;
            };

            let data = {};
            if (text.includes('|')) {
                const parts = text.split('|').map(s => s.trim());
                data = {
                    provinsi: parts[0] || 'DKI JAKARTA',
                    kota: parts[1] || 'JAKARTA SELATAN',
                    nik: (parts[2] && parts[2].length === 16) ? parts[2] : generateNik(),
                    nama: parts[3] || ctx.author.username || 'WARGA NEGARA',
                    ttl: parts[4] || 'JAKARTA, 01-01-2000',
                    jenis_kelamin: parts[5] || 'LAKI-LAKI',
                    golongan_darah: parts[6] || 'O',
                    alamat: parts[7] || 'JL. SUDIRMAN NO. 10',
                    rt_rw: parts[8] || '001/002',
                    kel_desa: parts[9] || 'KUNINGAN',
                    kecamatan: parts[10] || 'SETIABUDI',
                    agama: parts[11] || 'ISLAM',
                    status: parts[12] || 'BELUM KAWIN',
                    pekerjaan: parts[13] || 'KARYAWAN SWASTA',
                    kewarganegaraan: parts[14] || 'WNI',
                    masa_berlaku: parts[15] || 'SEUMUR HIDUP',
                    terbuat: parts[16] || todayStr,
                    pas_photo: parts[17] || null
                };
            } else {

                const namaInput = text || ctx.author.username || 'WARGA NEGARA';
                data = {
                    provinsi: 'DKI JAKARTA',
                    kota: 'JAKARTA SELATAN',
                    nik: generateNik(),
                    nama: namaInput,
                    ttl: 'JAKARTA, 01-01-2000',
                    jenis_kelamin: 'LAKI-LAKI',
                    golongan_darah: 'O',
                    alamat: 'JL. JENDERAL SUDIRMAN NO. 45',
                    rt_rw: '003/005',
                    kel_desa: 'KUNINGAN TIMUR',
                    kecamatan: 'SETIABUDI',
                    agama: 'ISLAM',
                    status: 'BELUM KAWIN',
                    pekerjaan: 'KARYAWAN SWASTA',
                    kewarganegaraan: 'WNI',
                    masa_berlaku: 'SEUMUR HIDUP',
                    terbuat: todayStr,
                    pas_photo: null
                };
            }

            let photoUrl = null;

            if (ctx.message?.attachments?.size > 0) {
                photoUrl = ctx.message.attachments.first().url;
            }

            if (!photoUrl && ctx.message?.reference?.messageId) {
                try {
                    const replied = await ctx.channel?.messages?.fetch(ctx.message.reference.messageId);
                    if (replied?.attachments?.size > 0) {
                        photoUrl = replied.attachments.first().url;
                    }
                } catch (e) {}
            }

            if (!photoUrl && ctx.message?.mentions?.users?.size > 0) {
                const mentioned = ctx.message.mentions.users.first();
                photoUrl = mentioned.displayAvatarURL({ extension: 'png', size: 512, forceStatic: true });
            }

            if (!photoUrl && data.pas_photo && data.pas_photo.startsWith('http')) {
                photoUrl = data.pas_photo;
            }

            if (!photoUrl) {
                photoUrl = ctx.author.displayAvatarURL({ extension: 'png', size: 512, forceStatic: true });
            }

            let pasPhoto;
            try {
                if (photoUrl) {
                    const res = await fetch(photoUrl);
                    const arrayBuf = await res.arrayBuffer();
                    pasPhoto = await loadImage(Buffer.from(arrayBuf));
                }
            } catch (err) {
                console.warn('[KTP] Gagal memuat foto dari URL, membuat placeholder:', err.message);
            }

            if (!pasPhoto) {
                const dummyCanvas = createCanvas(180, 240);
                const dCtx = dummyCanvas.getContext('2d');
                dCtx.fillStyle = '#CCCCCC';
                dCtx.fillRect(0, 0, 180, 240);
                pasPhoto = dummyCanvas;
            }

            const template = await loadImage(assets.image.get('TEMPLATE'));
            const width = 850;
            const height = 530;
            const radius = 20;

            const canvas = createCanvas(width, height);
            const ctxCanvas = canvas.getContext('2d');

            ctxCanvas.fillStyle = '#F0F0F0';
            ctxCanvas.beginPath();
            ctxCanvas.moveTo(radius, 0);
            ctxCanvas.lineTo(width - radius, 0);
            ctxCanvas.quadraticCurveTo(width, 0, width, radius);
            ctxCanvas.lineTo(width, height - radius);
            ctxCanvas.quadraticCurveTo(width, height, width - radius, height);
            ctxCanvas.lineTo(radius, height);
            ctxCanvas.quadraticCurveTo(0, height, 0, height - radius);
            ctxCanvas.lineTo(0, radius);
            ctxCanvas.quadraticCurveTo(0, 0, radius, 0);
            ctxCanvas.closePath();
            ctxCanvas.fill();

            ctxCanvas.drawImage(template, 0, 0, width, height);

            ctxCanvas.fillStyle = 'black';
            ctxCanvas.font = 'bold 25px Arial';
            ctxCanvas.textAlign = 'center';
            ctxCanvas.fillText(`PROVINSI ${data.provinsi.toUpperCase()}`, width / 2, 45);
            ctxCanvas.fillText(`${data.kota.toUpperCase()}`, width / 2, 75);

            ctxCanvas.textAlign = 'left';
            ctxCanvas.font = '35px Ocr';
            ctxCanvas.fillText(data.nik, 205, 140);

            ctxCanvas.font = 'bold 20px Arial';
            const valueX = 225;
            ctxCanvas.fillText(data.nama.toUpperCase(), valueX, 180);
            ctxCanvas.fillText(data.ttl.toUpperCase(), valueX, 205);
            ctxCanvas.fillText(data.jenis_kelamin.toUpperCase(), valueX, 230);
            ctxCanvas.fillText(data.golongan_darah.toUpperCase(), 550, 230);
            ctxCanvas.fillText(data.alamat.toUpperCase(), valueX, 255);
            ctxCanvas.fillText(data.rt_rw.toUpperCase(), valueX, 282);
            ctxCanvas.fillText(data.kel_desa.toUpperCase(), valueX, 307);
            ctxCanvas.fillText(data.kecamatan.toUpperCase(), valueX, 332);
            ctxCanvas.fillText(data.agama.toUpperCase(), valueX, 358);
            ctxCanvas.fillText(data.status.toUpperCase(), valueX, 383);
            ctxCanvas.fillText(data.pekerjaan.toUpperCase(), valueX, 409);
            ctxCanvas.fillText(data.kewarganegaraan.toUpperCase(), valueX, 434);
            ctxCanvas.fillText(data.masa_berlaku.toUpperCase(), valueX, 459);

            const photoX = 635;
            const photoY = 150;
            const photoWidth = 180;
            const photoHeight = 240;

            const photoCanvas = createCanvas(photoWidth, photoHeight);
            const photoCtx = photoCanvas.getContext('2d');

            photoCtx.fillStyle = '#FF0000';
            photoCtx.fillRect(0, 0, photoWidth, photoHeight);

            const aspectRatio = pasPhoto.width / pasPhoto.height;
            let srcWidth, srcHeight, srcX, srcY;

            if (aspectRatio > photoWidth / photoHeight) {
                srcHeight = pasPhoto.height;
                srcWidth = srcHeight * (photoWidth / photoHeight);
                srcX = (pasPhoto.width - srcWidth) / 2;
                srcY = 0;
            } else {
                srcWidth = pasPhoto.width;
                srcHeight = srcWidth * (photoHeight / photoWidth);
                srcX = 0;
                srcY = (pasPhoto.height - srcHeight) / 2;
            }

            photoCtx.drawImage(pasPhoto, srcX, srcY, srcWidth, srcHeight, 0, 0, photoWidth, photoHeight);
            ctxCanvas.drawImage(photoCanvas, photoX, photoY, photoWidth, photoHeight);

            ctxCanvas.textAlign = 'center';
            ctxCanvas.font = '16px Arial';
            ctxCanvas.fillText(data.kota.toUpperCase(), photoX + photoWidth / 2, photoY + photoHeight + 35);
            ctxCanvas.fillText(data.terbuat, photoX + photoWidth / 2, photoY + photoHeight + 60);

            const signName = (data.nama || 'Warga').split(' ')[0];
            ctxCanvas.font = '36px Sign';
            ctxCanvas.fillText(signName, photoX + photoWidth / 2, photoY + photoHeight + 110);

            const buffer = await canvas.encode('png');

            await m.react('✅');
            await conn.sendFile(
                m.chat,
                buffer,
                'ktp.png',
                `🪪 *KARTU TANDA PENDUDUK (E-KTP)*\n` +
                `• *Nama:* ${data.nama}\n` +
                `• *NIK:* ${data.nik}\n` +
                `• *Kota:* ${data.kota}`
            );
            if (waitMsg && waitMsg.delete) {
                try { await waitMsg.delete(); } catch (e) {}
            }
        } catch (err) {
            console.error('[KTP ERROR]:', err);
            await m.react('❌');
            if (waitMsg && waitMsg.edit) {
                try { await waitMsg.edit('❌ Terjadi kesalahan saat membuat e-KTP: ' + (err.message || err)); } catch (e) {}
            } else {
                return m.reply('Terjadi kesalahan saat membuat e-KTP: ' + (err.message || err));
            }
        }
    }
};
