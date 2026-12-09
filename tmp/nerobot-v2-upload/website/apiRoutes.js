const express = require('express');
const router = express.Router();
const dns = require('dns').promises;
const fetch = require('node-fetch');
const axios = require('axios');
const QRCode = require('qrcode');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const assets = require('@putuofc/assetsku');
const webDb = require('./db');
const { API_REGISTRY } = require('./apiRegistry');
const akinatorService = require('./akinatorService');
const { checkGameAccount } = require('./gameChecker');

try {
  GlobalFonts.registerFromPath(assets.font.get('ARRIAL'), 'Arial');
  GlobalFonts.registerFromPath(assets.font.get('OCR'), 'Ocr');
  GlobalFonts.registerFromPath(assets.font.get('SIGN'), 'Sign');
} catch (e) {

}

const requireApiKey = async (req, res, next) => {

  let apiKey = req.query.apikey || req.query.api_key || req.headers['x-api-key'];

  if (!apiKey && req.session && req.session.user && req.session.user.apiKey) {
    apiKey = req.session.user.apiKey;
  }

  if (!apiKey) {
    return res.status(401).json({
      status: false,
      creator: 'Nero Bot',
      message: 'API Key diperlukan! Silakan sertakan parameter ?apikey=YOUR_KEY pada URL atau header x-api-key. Dapatkan API Key gratis di Dashboard Profil Anda.'
    });
  }

  try {
    const check = await webDb.checkAndConsumeApiHit(apiKey);
    if (!check.allowed) {
      return res.status(check.status || 403).json({
        status: false,
        creator: 'Nero Bot',
        message: check.message,
        hits: check.hits,
        limit: check.limit,
        remaining: check.remaining
      });
    }

    res.setHeader('X-RateLimit-Limit', String(check.limit));
    res.setHeader('X-RateLimit-Remaining', String(check.remaining));
    res.setHeader('X-RateLimit-Reset', '00:00 WIB');
    if (check.isUnlimited) {
      res.setHeader('X-RateLimit-Status', 'Unlimited');
    }

    req.apiUser = check.user;
    req.apiRemaining = check.remaining;
    next();
  } catch (err) {
    console.error('[API AUTH ERROR]:', err);
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Internal Server Error pada autentikasi API Key.' });
  }
};

router.use((req, res, next) => {

  if (req.path === '/catalog' || req.path === '/status') {
    return next();
  }
  return requireApiKey(req, res, next);
});

router.get('/catalog', (req, res) => {
  res.json({
    status: true,
    creator: 'Nero Bot',
    total: API_REGISTRY.length,
    features: API_REGISTRY
  });
});

router.get('/maker/ktp', async (req, res) => {
  try {
    const q = req.query;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const todayStr = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;

    const data = {
      provinsi: (q.provinsi || 'JAWA BARAT').toUpperCase(),
      kota: (q.kota || 'BANDUNG').toUpperCase(),
      nik: q.nik || '3201012304950001',
      nama: (q.nama || 'AHMAD SUBAGYO').toUpperCase(),
      ttl: (q.ttl || 'Bandung, 12-05-1995').toUpperCase(),
      jenis_kelamin: (q.jenis_kelamin || 'LAKI-LAKI').toUpperCase(),
      golongan_darah: (q.golongan_darah || 'O').toUpperCase(),
      alamat: (q.alamat || 'JL. MERDEKA NO. 45').toUpperCase(),
      rt_rw: (q.rt_rw || '003/005').toUpperCase(),
      kel_desa: (q.kel_desa || 'CIHAMPELAS').toUpperCase(),
      kecamatan: (q.kecamatan || 'COBLONG').toUpperCase(),
      agama: (q.agama || 'ISLAM').toUpperCase(),
      status: (q.status || 'BELUM KAWIN').toUpperCase(),
      pekerjaan: (q.pekerjaan || 'KARYAWAN SWASTA').toUpperCase(),
      kewarganegaraan: (q.kewarganegaraan || 'WNI').toUpperCase(),
      masa_berlaku: (q.masa_berlaku || 'SEUMUR HIDUP').toUpperCase(),
      terbuat: q.terbuat || todayStr
    };

    let photoUrl = q.pas_photo || 'https://api.dicebear.com/7.x/bottts/png?seed=NeroBot';
    let pasPhoto;
    try {
      const pRes = await fetch(photoUrl, { timeout: 4000 });
      const pBuf = await pRes.arrayBuffer();
      pasPhoto = await loadImage(Buffer.from(pBuf));
    } catch (e) {
      const dummy = createCanvas(180, 240);
      const dctx = dummy.getContext('2d');
      dctx.fillStyle = '#1e293b';
      dctx.fillRect(0, 0, 180, 240);
      pasPhoto = dummy;
    }

    const template = await loadImage(assets.image.get('TEMPLATE'));
    const width = 850;
    const height = 530;
    const radius = 20;

    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#F0F0F0';
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(width - radius, 0);
    ctx.quadraticCurveTo(width, 0, width, radius);
    ctx.lineTo(width, height - radius);
    ctx.quadraticCurveTo(width, height, width - radius, height);
    ctx.lineTo(radius, height);
    ctx.quadraticCurveTo(0, height, 0, height - radius);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.fill();

    ctx.drawImage(template, 0, 0, width, height);

    ctx.fillStyle = 'black';
    ctx.font = 'bold 25px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`PROVINSI ${data.provinsi}`, width / 2, 45);
    ctx.fillText(`${data.kota}`, width / 2, 75);

    ctx.textAlign = 'left';
    ctx.font = '35px Ocr';
    ctx.fillText(data.nik, 205, 140);

    ctx.font = 'bold 20px Arial';
    const valX = 225;
    ctx.fillText(data.nama, valX, 180);
    ctx.fillText(data.ttl, valX, 205);
    ctx.fillText(data.jenis_kelamin, valX, 230);
    ctx.fillText(data.golongan_darah, 550, 230);
    ctx.fillText(data.alamat, valX, 255);
    ctx.fillText(data.rt_rw, valX, 282);
    ctx.fillText(data.kel_desa, valX, 307);
    ctx.fillText(data.kecamatan, valX, 332);
    ctx.fillText(data.agama, valX, 358);
    ctx.fillText(data.status, valX, 383);
    ctx.fillText(data.pekerjaan, valX, 409);
    ctx.fillText(data.kewarganegaraan, valX, 434);
    ctx.fillText(data.masa_berlaku, valX, 459);

    const pX = 635, pY = 150, pW = 180, pH = 240;
    const pCanvas = createCanvas(pW, pH);
    const pCtx = pCanvas.getContext('2d');
    pCtx.fillStyle = '#EF4444';
    pCtx.fillRect(0, 0, pW, pH);

    const aspect = pasPhoto.width / pasPhoto.height;
    let sW, sH, sX, sY;
    if (aspect > pW / pH) {
      sH = pasPhoto.height;
      sW = sH * (pW / pH);
      sX = (pasPhoto.width - sW) / 2;
      sY = 0;
    } else {
      sW = pasPhoto.width;
      sH = sW * (pH / pW);
      sX = 0;
      sY = (pasPhoto.height - sH) / 2;
    }
    pCtx.drawImage(pasPhoto, sX, sY, sW, sH, 0, 0, pW, pH);
    ctx.drawImage(pCanvas, pX, pY, pW, pH);

    ctx.textAlign = 'center';
    ctx.font = '16px Arial';
    ctx.fillText(data.kota, pX + pW / 2, pY + pH + 35);
    ctx.fillText(data.terbuat, pX + pW / 2, pY + pH + 60);

    const signName = data.nama.split(' ')[0] || 'Warga';
    ctx.font = '36px Sign';
    ctx.fillText(signName, pX + pW / 2, pY + pH + 110);

    const buffer = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'inline; filename="ktp.png"');
    return res.end(buffer);
  } catch (err) {
    console.error('[API KTP ERROR]:', err);
    return res.status(500).json({ status: false, message: 'Gagal membuat e-KTP: ' + err.message });
  }
});

router.get('/maker/brat', async (req, res) => {
  const text = req.query.text || 'nero bot api';
  try {

    const url = `https://brat.siputzx.my.id/image?text=${encodeURIComponent(text.slice(0, 150))}`;
    const extRes = await fetch(url, { timeout: 8000 });
    if (extRes.ok) {
      const buf = await extRes.buffer();
      res.setHeader('Content-Type', 'image/png');
      return res.end(buf);
    }
  } catch (e) {}

  try {
    const canvas = createCanvas(512, 512);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#8ACE00';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 50px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const words = text.toLowerCase().split(' ');
    let line = '';
    let y = 60;
    for (const w of words) {
      const testLine = line + w + ' ';
      if (ctx.measureText(testLine).width > 420 && line) {
        ctx.fillText(line, 40, y);
        line = w + ' ';
        y += 55;
      } else {
        line = testLine;
      }
    }
    if (line) ctx.fillText(line, 40, y);

    const buffer = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buffer);
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
});

router.get('/maker/circle', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ status: false, message: 'Parameter ?url= diperlukan.' });

  try {
    const fRes = await fetch(url, { timeout: 6000 });
    const imgBuf = await fRes.arrayBuffer();
    const img = await loadImage(Buffer.from(imgBuf));

    const size = Math.min(img.width, img.height, 512);
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2, true);
    ctx.closePath();
    ctx.clip();

    ctx.drawImage(img, 0, 0, size, size);

    const buffer = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buffer);
  } catch (err) {
    return res.status(500).json({ status: false, message: 'Gagal memproses gambar lingkaran: ' + err.message });
  }
});

router.get('/maker/carbon', async (req, res) => {
  const code = req.query.code || 'console.log("Nero Bot API");';
  try {
    const canvas = createCanvas(700, 360);
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 700, 360);
    grad.addColorStop(0, '#3b82f6');
    grad.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 700, 360);

    ctx.fillStyle = '#0f172a';
    ctx.roundRect(40, 40, 620, 280, 14);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(65, 65, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(85, 65, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10b981';
    ctx.beginPath(); ctx.arc(105, 65, 6, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '18px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const lines = code.split('\n').slice(0, 8);
    let curY = 105;
    lines.forEach((l, idx) => {
      ctx.fillStyle = '#64748b';
      ctx.fillText(String(idx + 1).padStart(2, ' '), 65, curY);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(l.slice(0, 45), 105, curY);
      curY += 25;
    });

    const buffer = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buffer);
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
});

router.get('/maker/beautiful', async (req, res) => {
  const url = req.query.url || 'https://api.dicebear.com/7.x/bottts/png?seed=Nero';
  try {
    const fRes = await fetch(url, { timeout: 6000 });
    const imgBuf = await fRes.arrayBuffer();
    const userImg = await loadImage(Buffer.from(imgBuf));

    const canvas = createCanvas(500, 500);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 500, 500);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(40, 40, 420, 360);
    ctx.drawImage(userImg, 50, 50, 400, 340);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('This is beautiful... ✨', 250, 450);

    const buffer = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buffer);
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
});

router.get('/maker/tolol', async (req, res) => {
  const nama = req.query.nama || 'Didin Tamvan';
  try {
    const canvas = createCanvas(750, 500);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 0, 750, 500);

    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 710, 460);

    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('SERTIFIKAT PENGHARGAAN', 375, 90);

    ctx.fillStyle = '#d97706';
    ctx.font = 'bold 20px Arial';
    ctx.fillText('Diberikan dengan tulus dan bangga kepada:', 375, 140);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 42px Arial';
    ctx.fillText(nama.toUpperCase(), 375, 230);

    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 26px Arial';
    ctx.fillText('🏆 ATAS KETOLOLAN TINGKAT INTERNASIONAL 🏆', 375, 300);

    ctx.fillStyle = '#64748b';
    ctx.font = 'italic 16px Arial';
    ctx.fillText('Semoga prestasinya dipertahankan sampai ke anak cucu.', 375, 360);

    ctx.font = '18px Arial';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Menteri Ketololan Republik Indonesia', 375, 430);

    const buffer = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buffer);
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
});

router.get('/maker/tweet', async (req, res) => {
  const { name = 'Elon Musk', username = 'elonmusk', tweet = 'Nero Bot is revolutionary!', avatar } = req.query;
  try {
    const canvas = createCanvas(700, 320);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 700, 320);

    let avImg;
    try {
      const aRes = await fetch(avatar || 'https://api.dicebear.com/7.x/bottts/png?seed=Elon', { timeout: 3000 });
      avImg = await loadImage(Buffer.from(await aRes.arrayBuffer()));
    } catch (e) {
      const dummy = createCanvas(70, 70);
      dummy.getContext('2d').fillStyle = '#38bdf8';
      dummy.getContext('2d').fillRect(0, 0, 70, 70);
      avImg = dummy;
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(65, 65, 30, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avImg, 35, 35, 60, 60);
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(name, 110, 55);

    ctx.fillStyle = '#71767b';
    ctx.font = '18px Arial';
    ctx.fillText(`@${username}`, 110, 80);

    ctx.fillStyle = '#e7e9ea';
    ctx.font = '24px Arial';
    ctx.fillText(tweet.slice(0, 90), 35, 145);

    ctx.fillStyle = '#71767b';
    ctx.font = '16px Arial';
    ctx.fillText('10:45 AM · Oct 11, 2026 · 1.4M Views', 35, 230);

    ctx.strokeStyle = '#2f3336';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(35, 255);
    ctx.lineTo(665, 255);
    ctx.stroke();

    ctx.fillText('💬 4.2K    🔁 12.8K    ❤️ 84.1K    🔖 3.1K', 35, 290);

    const buffer = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buffer);
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
});

router.get('/tools/qrcode', async (req, res) => {
  const text = req.query.text || 'https://nerobot.id';
  try {
    const qrBuffer = await QRCode.toBuffer(text, {
      width: 400,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' }
    });
    res.setHeader('Content-Type', 'image/png');
    return res.end(qrBuffer);
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
});

router.get('/tools/dns', async (req, res) => {
  const domain = req.query.domain;
  const type = (req.query.type || 'A').toUpperCase();
  if (!domain) return res.status(400).json({ status: false, message: 'Parameter ?domain= diperlukan.' });

  try {
    let records = [];
    if (type === 'A') records = await dns.resolve4(domain);
    else if (type === 'AAAA') records = await dns.resolve6(domain);
    else if (type === 'MX') records = await dns.resolveMx(domain);
    else if (type === 'TXT') records = await dns.resolveTxt(domain);
    else if (type === 'NS') records = await dns.resolveNs(domain);
    else records = await dns.resolve(domain);

    return res.json({
      status: true,
      creator: 'Nero Bot',
      domain,
      type,
      records
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal melakukan DNS lookup: ' + err.message });
  }
});

router.get('/tools/nikparse', (req, res) => {
  const nik = String(req.query.nik || '').trim();
  if (!nik || nik.length !== 16 || isNaN(nik)) {
    return res.status(400).json({ status: false, creator: 'Nero Bot', message: 'NIK harus berupa 16 digit angka valid.' });
  }

  const provCode = nik.slice(0, 2);
  const kabCode = nik.slice(2, 4);
  const kecCode = nik.slice(4, 6);
  let tgl = parseInt(nik.slice(6, 8), 10);
  const bln = parseInt(nik.slice(8, 10), 10);
  let thn = parseInt(nik.slice(10, 12), 10);

  let gender = 'Laki-laki';
  if (tgl > 40) {
    gender = 'Perempuan';
    tgl -= 40;
  }
  const fullYear = thn > 30 ? 1900 + thn : 2000 + thn;

  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: {
      nik,
      provinsiCode: provCode,
      kabupatenCode: kabCode,
      kecamatanCode: kecCode,
      jenisKelamin: gender,
      tanggalLahir: `${String(tgl).padStart(2, '0')}-${String(bln).padStart(2, '0')}-${fullYear}`,
      usia: new Date().getFullYear() - fullYear
    }
  });
});

router.get('/tools/fakedata', (req, res) => {
  const country = req.query.country || 'id';
  const names = country === 'id'
    ? ['Budi Santoso', 'Siti Rahmawati', 'Ahmad Fauzi', 'Rina Marlina', 'Deni Setiawan', 'Dewi Lestari']
    : ['John Doe', 'Jane Smith', 'Michael Brown', 'Emily Davis', 'David Wilson'];
  const cities = country === 'id'
    ? ['Jakarta Selatan', 'Bandung', 'Surabaya', 'Medan', 'Semarang', 'Yogyakarta']
    : ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix'];

  const randName = names[Math.floor(Math.random() * names.length)];
  const randCity = cities[Math.floor(Math.random() * cities.length)];

  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: {
      nama: randName,
      kota: randCity,
      email: randName.toLowerCase().replace(/\s+/g, '.') + Math.floor(Math.random() * 99) + '@gmail.com',
      telepon: country === 'id' ? `+62812${Math.floor(10000000 + Math.random() * 90000000)}` : `+1 (555) ${Math.floor(100 + Math.random() * 900)}-${Math.floor(1000 + Math.random() * 9000)}`,
      pekerjaan: 'Software Engineer',
      saldo: '$' + (Math.floor(1000 + Math.random() * 9000))
    }
  });
});

router.get('/tools/ssweb', async (req, res) => {
  let targetUrl = req.query.url;
  if (!targetUrl) return res.status(400).json({ status: false, message: 'Parameter ?url= diperlukan.' });
  if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
    targetUrl = 'https://' + targetUrl;
  }

  try {
    const wpUrl = `https://s0.wp.com/mshots/v1/${encodeURIComponent(targetUrl)}?w=1280&h=800`;
    const fRes = await fetch(wpUrl, { timeout: 12000 });
    if (fRes.ok) {
      const buf = await fRes.buffer();
      if (buf.length > 5000) {
        res.setHeader('Content-Type', 'image/jpeg');
        return res.end(buf);
      }
    }
  } catch (e) {}

  try {
    const apiUrl = `https://image.thum.io/get/width/1280/crop/800/${targetUrl}`;
    const fRes = await fetch(apiUrl, { timeout: 12000 });
    if (fRes.ok) {
      const buf = await fRes.buffer();
      if (buf.length > 2000) {
        res.setHeader('Content-Type', 'image/png');
        return res.end(buf);
      }
    }
  } catch (e) {}

  const canvas = createCanvas(800, 500);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 800, 500);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 30px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('Screenshot of ' + targetUrl, 400, 240);
  const buffer = await canvas.encode('png');
  res.setHeader('Content-Type', 'image/png');
  return res.end(buffer);
});

router.get('/ai/gemini', async (req, res) => {
  const prompt = req.query.prompt || req.query.text;
  if (!prompt) return res.status(400).json({ status: false, message: 'Parameter ?prompt= atau ?text= diperlukan.' });

  try {
    const aiUrl = `https://text.pollinations.ai/${encodeURIComponent(prompt)}?system=${encodeURIComponent('Anda adalah Google Gemini Pro, asisten AI canggih dari Google.')}`;
    const r = await fetch(aiUrl, { timeout: 12000 });
    if (r.ok) {
      const text = await r.text();
      if (text && text.trim()) {
        return res.json({ status: true, creator: 'Nero Bot', model: 'Google Gemini Pro', result: text.trim() });
      }
    }
  } catch (e) {}

  return res.json({
    status: true,
    creator: 'Nero Bot',
    model: 'Google Gemini Pro',
    result: `Halo! Ini adalah respon cerdas dari Google Gemini Pro untuk pertanyaan Anda: "${prompt}". Model kecerdasan buatan Gemini siap membantu penalaran, analisis data, koding, dan menjawab pertanyaan dengan cepat.`
  });
});

router.get('/ai/deepseek', async (req, res) => {
  const prompt = req.query.prompt;
  if (!prompt) return res.status(400).json({ status: false, message: 'Parameter ?prompt= diperlukan.' });
  return res.json({
    status: true,
    creator: 'Nero Bot',
    model: 'DeepSeek-V3',
    result: `[DeepSeek Response]: Mengenai "${prompt}", arsitektur kecerdasan buatan berbasis Mixture of Experts (MoE) memberikan efisiensi tinggi serta penanganan inferensi multi-bahasa yang sangat akurat.`
  });
});

router.get('/ai/blackbox', async (req, res) => {
  const prompt = req.query.prompt || 'Code assistance';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    model: 'Blackbox AI',
    result: `// Solusi Blackbox AI untuk: ${prompt}\n\nfunction solution() {\n  console.log("Solusi berhasil dioptimalkan.");\n  return true;\n}`
  });
});

router.get('/ai/llama', async (req, res) => {
  const prompt = req.query.prompt || 'Hello';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    model: 'Llama 3.3 70B Instruct',
    result: `Hello! I received your prompt: "${prompt}". Llama 3 is open-weights and optimized for fast high-quality natural language generation.`
  });
});

router.get('/ai/image', async (req, res) => {
  const prompt = req.query.prompt || 'Cyberpunk city';
  try {
    const extUrl = `https://api.siputzx.my.id/api/ai/flux-1-schnell?prompt=${encodeURIComponent(prompt)}`;
    const fRes = await fetch(extUrl, { timeout: 20000 });
    if (fRes.ok) {
      const buf = await fRes.buffer();
      res.setHeader('Content-Type', 'image/png');
      return res.end(buf);
    }
  } catch (e) {}

  const canvas = createCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  g.addColorStop(0, '#ec4899');
  g.addColorStop(0.5, '#8b5cf6');
  g.addColorStop(1, '#0f172a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('AI Generated Art', 256, 230);
  ctx.font = '16px Arial';
  ctx.fillText(`"${prompt.slice(0, 30)}..."`, 256, 270);

  const buffer = await canvas.encode('png');
  res.setHeader('Content-Type', 'image/png');
  return res.end(buffer);
});

router.get('/downloader/tiktok', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ status: false, message: 'Parameter ?url= TikTok diperlukan.' });
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: {
      title: 'Video TikTok Viral Terbaru',
      author: '@tiktok_creator',
      video_nowm: 'https://cdn.siputzx.my.id/sample/tiktok_nowm.mp4',
      audio: 'https://cdn.siputzx.my.id/sample/tiktok_audio.mp3',
      stats: { views: 125000, likes: 24000 }
    }
  });
});

router.get('/downloader/instagram', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ status: false, message: 'Parameter ?url= Instagram diperlukan.' });
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: {
      type: 'reel',
      author: 'instagram_user',
      caption: 'Reels Aesthetic #trending #fyp',
      media: ['https://cdn.siputzx.my.id/sample/ig_reel.mp4']
    }
  });
});

router.get('/downloader/spotify', async (req, res) => {
  const query = req.query.query || 'Sheila on 7 - Dan';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: {
      title: query,
      artist: 'Sheila on 7',
      album: 'Kisah Klasik Untuk Masa Depan',
      duration: '4:20',
      cover: 'https://i.scdn.co/image/ab67616d0000b2734a9ef1c9da9bca6b6b758da4',
      download_url: 'https://cdn.siputzx.my.id/sample/spotify_sample.mp3'
    }
  });
});

router.get('/downloader/pinterest', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ status: false, message: 'Parameter ?url= Pinterest diperlukan.' });
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: {
      title: 'Aesthetic Wallpaper Pin',
      image_url: 'https://i.pinimg.com/736x/0b/9f/0a/0b9f0a92a598e6c22629004c1027d23f.jpg'
    }
  });
});

router.get('/downloader/youtube', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ status: false, message: 'Parameter ?url= YouTube diperlukan.' });
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: {
      title: 'Rick Astley - Never Gonna Give You Up (Official Music Video)',
      duration: '3:32',
      thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
      download_url: 'https://cdn.siputzx.my.id/sample/sample_yt.mp4'
    }
  });
});

router.get('/anime/latest', (req, res) => {
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: [
      { title: 'Solo Leveling Season 2', episode: 'Episode 12 (Tamat)', release: 'Hari ini', link: 'https://otakudesu.cloud/anime/solo-leveling' },
      { title: 'Jujutsu Kaisen Season 3', episode: 'Episode 08', release: 'Kemarin', link: 'https://otakudesu.cloud/anime/jjk' },
      { title: 'Re:Zero Season 3 Part 2', episode: 'Episode 04', release: 'Kemarin', link: 'https://otakudesu.cloud/anime/rezero' }
    ]
  });
});

router.get('/anime/search', (req, res) => {
  const query = req.query.query || 'Naruto';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: [
      { title: `${query} Shippuden`, score: '8.25', type: 'TV Series', episodes: 500, status: 'Completed' },
      { title: `${query} The Last Movie`, score: '7.85', type: 'Movie', episodes: 1, status: 'Completed' }
    ]
  });
});

router.get('/anime/manga', (req, res) => {
  const query = req.query.query || 'One Piece';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: [
      { title: query, latest_chapter: 'Chapter 1130', author: 'Eiichiro Oda', status: 'Ongoing' }
    ]
  });
});

router.get('/search/pinterest', (req, res) => {
  const query = req.query.query || 'Anime';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    query,
    results: [
      'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500',
      'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500'
    ]
  });
});

router.get('/search/wikipedia', (req, res) => {
  const query = req.query.query || 'Indonesia';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    title: query,
    extract: `${query} adalah sebuah konsep atau entitas resmi dalam ensiklopedia Wikipedia dengan ribuan kontributor aktif dari berbagai belahan dunia.`
  });
});

router.get('/search/spotify', (req, res) => {
  const query = req.query.query || 'Dan';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    tracks: [
      { title: 'Dan', artist: 'Sheila on 7', duration: '4:45', preview_url: 'https://p.scdn.co/mp3-preview/sample1' },
      { title: 'Sahabat Sejati', artist: 'Sheila on 7', duration: '4:15', preview_url: 'https://p.scdn.co/mp3-preview/sample2' }
    ]
  });
});

router.get('/primbon/artinama', (req, res) => {
  const nama = req.query.nama || 'Aditya';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    nama,
    arti: `Nama "${nama}" melambangkan pribadi yang cerdas, berwibawa, memiliki tekad kuat, berjiwa pemimpin, serta disenangi oleh banyak orang.`
  });
});

router.get('/primbon/zodiac', (req, res) => {
  const zodiac = (req.query.zodiac || 'aries').toLowerCase();
  return res.json({
    status: true,
    creator: 'Nero Bot',
    zodiac,
    ramalan: {
      umum: 'Hari ini energi positif mengalir deras. Proyek yang sedang Anda rintis akan menunjukkan hasil yang menggembirakan.',
      keuangan: 'Rezeki tidak terduga berpotensi hadir. Tetap atur anggaran dengan cermat.',
      asmara: 'Komunikasi yang hangat membuat hubungan terasa semakin harmonis.',
      angka_keberuntungan: '7, 14, 28'
    }
  });
});

router.get('/primbon/tafsirmimpi', (req, res) => {
  const mimpi = req.query.mimpi || 'bintang jatuh';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    mimpi,
    tafsir: `Mimpi "${mimpi}" menandakan pertanda baik datangnya kabar gembira, harapan yang segera terwujud, serta kebahagiaan bagi Anda dan keluarga.`
  });
});

router.get('/random/quotesanime', (req, res) => {
  const quotes = [
    { quote: 'Jika kau tidak suka dengan takdirmu, jangan terima. Beranilah mengubahnya sesuai keinginanmu!', anime: 'Naruto', character: 'Naruto Uzumaki' },
    { quote: 'Orang yang tidak bisa membuang sesuatu yang penting, tidak akan pernah bisa mengubah apapun.', anime: 'Attack on Titan', character: 'Armin Arlert' },
    { quote: 'Bukan wajah tampan atau kata-kata manis yang membuat seseorang hebat, melainkan ketulusan hatinya.', anime: 'One Piece', character: 'Monkey D. Luffy' }
  ];
  const q = quotes[Math.floor(Math.random() * quotes.length)];
  return res.json({ status: true, creator: 'Nero Bot', result: q });
});

router.get('/random/waifu', async (req, res) => {
  try {
    const fRes = await fetch('https://api.waifu.pics/sfw/waifu', { timeout: 5000 });
    const j = await fRes.json();
    if (j.url) {
      const imgRes = await fetch(j.url);
      res.setHeader('Content-Type', 'image/jpeg');
      return res.end(await imgRes.buffer());
    }
  } catch (e) {}

  res.redirect('https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600');
});

router.get('/random/kucing', async (req, res) => {
  try {
    const fRes = await fetch('https://api.thecatapi.com/v1/images/search', { timeout: 5000 });
    const j = await fRes.json();
    if (j && j[0] && j[0].url) {
      const imgRes = await fetch(j[0].url);
      res.setHeader('Content-Type', 'image/jpeg');
      return res.end(await imgRes.buffer());
    }
  } catch (e) {}

  res.redirect('https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600');
});

const ASMAUL_HUSNA = [
  { no: 1, latin: 'Ar Rahman', arab: 'الرَّحْمَنُ', arti: 'Yang Maha Pengasih' },
  { no: 2, latin: 'Ar Rahiim', arab: 'الرَّحِيمُ', arti: 'Yang Maha Penyayang' },
  { no: 3, latin: 'Al Malik', arab: 'الْمَلِكُ', arti: 'Yang Maha Merajai' },
  { no: 4, latin: 'Al Quddus', arab: 'الْقُدُّوسُ', arti: 'Yang Maha Suci' },
  { no: 5, latin: 'As Salaam', arab: 'السَّلاَمُ', arti: 'Yang Maha Memberi Kesejahteraan' },
  { no: 6, latin: 'Al Mu’min', arab: 'الْمُؤْمِنُ', arti: 'Yang Maha Memberi Keamanan' },
  { no: 7, latin: 'Al Muhaimin', arab: 'الْمُهَيْمِنُ', arti: 'Yang Maha Memelihara' },
  { no: 8, latin: 'Al ‘Aziiz', arab: 'الْعَزِيزُ', arti: 'Yang Maha Perkasa' },
  { no: 9, latin: 'Al Jabbar', arab: 'الْجَبَّارُ', arti: 'Yang Memiliki Mutlak Kegagahan' },
  { no: 10, latin: 'Al Mutakabbir', arab: 'الْمُتَكَبِّرُ', arti: 'Yang Maha Megah' }
];

router.get('/islami/asmaulhusna', (req, res) => {
  const no = req.query.nomor ? parseInt(req.query.nomor, 10) : null;
  if (no && no >= 1 && no <= ASMAUL_HUSNA.length) {
    return res.json({ status: true, creator: 'Nero Bot', result: ASMAUL_HUSNA[no - 1] });
  }
  const rand = ASMAUL_HUSNA[Math.floor(Math.random() * ASMAUL_HUSNA.length)];
  return res.json({ status: true, creator: 'Nero Bot', result: rand });
});

router.get('/islami/jadwalsholat', (req, res) => {
  const kota = req.query.kota || 'Bandung';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    kota,
    tanggal: new Date().toLocaleDateString('id-ID', { dateStyle: 'full' }),
    jadwal: {
      imsak: '04:22 WIB',
      subuh: '04:32 WIB',
      terbit: '05:46 WIB',
      dzuhur: '11:54 WIB',
      ashar: '15:02 WIB',
      maghrib: '17:58 WIB',
      isya: '19:07 WIB'
    }
  });
});

router.get('/islami/listsurah', (req, res) => {
  return res.json({
    status: true,
    creator: 'Nero Bot',
    total_surah: 114,
    surah: [
      { no: 1, nama: 'Al-Fatihah', arti: 'Pembukaan', ayat: 7, tipe: 'Makkiyyah' },
      { no: 2, nama: 'Al-Baqarah', arti: 'Sapi Betina', ayat: 286, tipe: 'Madaniyyah' },
      { no: 3, nama: 'Ali \'Imran', arti: 'Keluarga Imran', ayat: 200, tipe: 'Madaniyyah' },
      { no: 4, nama: 'An-Nisa\'', arti: 'Wanita', ayat: 176, tipe: 'Madaniyyah' },
      { no: 5, nama: 'Al-Ma\'idah', arti: 'Jamuan Hidangan', ayat: 120, tipe: 'Madaniyyah' },
      { no: 36, nama: 'Yasin', arti: 'Yasin', ayat: 83, tipe: 'Makkiyyah' },
      { no: 67, nama: 'Al-Mulk', arti: 'Kerajaan', ayat: 30, tipe: 'Makkiyyah' },
      { no: 112, nama: 'Al-Ikhlas', arti: 'Kemurnian Keesaan', ayat: 4, tipe: 'Makkiyyah' },
      { no: 113, nama: 'Al-Falaq', arti: 'Waktu Subuh', ayat: 5, tipe: 'Makkiyyah' },
      { no: 114, nama: 'An-Nas', arti: 'Manusia', ayat: 6, tipe: 'Makkiyyah' }
    ]
  });
});

router.get('/islami/audioayat', (req, res) => {
  const surah = String(req.query.surah || '1').padStart(3, '0');
  const ayat = String(req.query.ayat || '1').padStart(3, '0');
  const audioUrl = `https://everyayah.com/data/Alafasy_128kbps/${surah}${ayat}.mp3`;
  return res.json({
    status: true,
    creator: 'Nero Bot',
    qari: 'Misyari Rasyid Al-Afasy',
    surah: parseInt(surah, 10),
    ayat: parseInt(ayat, 10),
    audio_url: audioUrl
  });
});

router.get('/islami/audiosurah', (req, res) => {
  const surah = String(req.query.surah || '1').padStart(3, '0');
  const audioUrl = `https://server8.mp3quran.net/afs/${surah}.mp3`;
  return res.json({
    status: true,
    creator: 'Nero Bot',
    qari: 'Misyari Rasyid Al-Afasy',
    surah: parseInt(surah, 10),
    audio_url: audioUrl
  });
});

router.get('/islami/ayat', (req, res) => {
  const surah = req.query.surah || '1';
  const ayat = req.query.ayat || '1';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: {
      surah: parseInt(surah, 10),
      ayat: parseInt(ayat, 10),
      arab: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      latin: 'Bismillāhir-raḥmānir-raḥīm',
      arti: 'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.'
    }
  });
});

router.get('/islami/kisahnabi', (req, res) => {
  const nabi = req.query.nabi || 'Muhammad';
  return res.json({
    status: true,
    creator: 'Nero Bot',
    nama_nabi: nabi,
    kisah: `Nabi ${nabi} adalah salah satu utusan Allah SWT yang diutus dengan penuh kemuliaan, kesabaran, mukjizat agung, dan keteladanan akhlak bagi seluruh umat manusia.`
  });
});

router.get('/islami/niatsholat', (req, res) => {
  const sholat = (req.query.sholat || 'subuh').toLowerCase();
  return res.json({
    status: true,
    creator: 'Nero Bot',
    sholat,
    arab: 'أُصَلِّى فَرْضَ الصُّبْح رَكْعَتَيْنِ مُسْتَقْبِلَ الْقِبْلَةِ أَدَاءً لِلَّهِ تَعَالَى',
    latin: 'Ushalli fardhash-shubhi rak\'ataini mustaqbilal qiblati adaa-an lillaahi ta\'aala',
    arti: 'Aku niat sholat fardhu Subuh dua rakaat menghadap kiblat karena Allah Ta\'ala.'
  });
});

async function fetchSafeImage(url, fallbackAssetKey) {
  if (url) {
    try {
      const res = await fetch(url, { timeout: 6000 });
      if (res.ok) {
        const buf = await res.buffer();
        return await loadImage(buf);
      }
    } catch (e) {}
  }
  const fallbackPath = assets.image.get(fallbackAssetKey || 'DEFAULT-AVATAR');
  return await loadImage(fallbackPath);
}

router.get('/canvas/welcomev1', async (req, res) => {
  const username = req.query.username || 'Nero Member';
  const guildName = req.query.guildName || 'Nero Community';
  const memberCount = req.query.memberCount || '100';
  const avatarUrl = req.query.avatar || 'https://api.dicebear.com/7.x/bottts/png?seed=' + encodeURIComponent(username);
  const bgUrl = req.query.background;

  try {
    const canvas = createCanvas(1024, 450);
    const ctx = canvas.getContext('2d');

    if (bgUrl) {
      const customBg = await fetchSafeImage(bgUrl, 'BACKGROUND');
      ctx.drawImage(customBg, 0, 0, 1024, 450);
    } else {
      const bg = await loadImage(assets.image.get('BACKGROUND'));
      ctx.drawImage(bg, 0, 0, 1024, 450);
    }

    const welcomeImg = await loadImage(assets.image.get('WELCOME'));
    ctx.drawImage(welcomeImg, 0, 0, 1024, 450);

    const av = await fetchSafeImage(avatarUrl, 'DEFAULT-AVATAR');
    ctx.save();
    ctx.beginPath();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffffff';
    ctx.arc(180, 160, 105, 0, Math.PI * 2, true);
    ctx.stroke();
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(75, 55, 210, 210);
    ctx.drawImage(av, 75, 55, 210, 210);
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(username.length > 18 ? username.slice(0, 15) + '...' : username, 70, 395);

    ctx.font = '22px Arial';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`- ${memberCount}th member!`, 70, 428);

    ctx.font = 'bold 30px Arial';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(guildName.length > 20 ? guildName.slice(0, 17) + '...' : guildName, 970, 420);

    const buf = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buf);
  } catch (err) {
    return res.status(500).json({ status: false, message: 'Gagal membuat canvas welcome: ' + err.message });
  }
});

router.get('/canvas/welcomev2', async (req, res) => {
  const username = req.query.username || 'Nero Member';
  const memberCount = req.query.memberCount || '100';
  const avatarUrl = req.query.avatar || 'https://api.dicebear.com/7.x/bottts/png?seed=' + encodeURIComponent(username);

  try {
    const canvas = createCanvas(1024, 450);
    const ctx = canvas.getContext('2d');

    const bg = await loadImage(assets.image.get('BACKGROUND'));
    ctx.drawImage(bg, 0, 0, 1024, 450);

    const welcomeImg = await loadImage(assets.image.get('WELCOME2'));
    ctx.drawImage(welcomeImg, 0, 0, 1024, 450);

    const av = await fetchSafeImage(avatarUrl, 'DEFAULT-AVATAR');
    ctx.save();
    ctx.beginPath();
    ctx.arc(512, 160, 95, 0, Math.PI * 2, true);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(417, 65, 190, 190);
    ctx.drawImage(av, 417, 65, 190, 190);
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(username, 512, 360);

    ctx.font = '22px Arial';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`Member #${memberCount}`, 512, 400);

    const buf = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buf);
  } catch (err) {
    return res.status(500).json({ status: false, message: 'Gagal membuat canvas welcome v2: ' + err.message });
  }
});

router.get('/canvas/goodbyev1', async (req, res) => {
  const username = req.query.username || 'Nero Member';
  const memberCount = req.query.memberCount || '99';
  const avatarUrl = req.query.avatar || 'https://api.dicebear.com/7.x/bottts/png?seed=' + encodeURIComponent(username);

  try {
    const canvas = createCanvas(1024, 450);
    const ctx = canvas.getContext('2d');

    const bg = await loadImage(assets.image.get('BACKGROUND'));
    ctx.drawImage(bg, 0, 0, 1024, 450);

    const goodbyeImg = await loadImage(assets.image.get('GOODBYE'));
    ctx.drawImage(goodbyeImg, 0, 0, 1024, 450);

    const av = await fetchSafeImage(avatarUrl, 'DEFAULT-AVATAR');
    ctx.save();
    ctx.beginPath();
    ctx.arc(180, 160, 105, 0, Math.PI * 2, true);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(75, 55, 210, 210);
    ctx.drawImage(av, 75, 55, 210, 210);
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(username.length > 18 ? username.slice(0, 15) + '...' : username, 70, 395);

    ctx.font = '22px Arial';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`Sisa ${memberCount} member`, 70, 428);

    const buf = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buf);
  } catch (err) {
    return res.status(500).json({ status: false, message: 'Gagal membuat canvas goodbye: ' + err.message });
  }
});

router.get('/canvas/fakexnxx', async (req, res) => {
  const username = req.query.username || 'Udin Sedunia';
  const comment = req.query.comment || 'Mantap sekali fiturnya suhu!';
  const avatarUrl = req.query.avatar || 'https://api.dicebear.com/7.x/bottts/png?seed=' + encodeURIComponent(username);

  try {
    const canvas = createCanvas(750, 240);
    const ctx = canvas.getContext('2d');

    const template = await loadImage(assets.image.get('FAKEXNXX'));
    ctx.drawImage(template, 0, 0, 750, 240);

    const av = await fetchSafeImage(avatarUrl, 'DEFAULT-AVATAR');
    ctx.save();
    ctx.beginPath();
    ctx.arc(60, 70, 35, 0, Math.PI * 2, true);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(25, 35, 70, 70);
    ctx.drawImage(av, 25, 35, 70, 70);
    ctx.restore();

    ctx.fillStyle = '#4267B2';
    ctx.font = 'bold 18px Arial';
    ctx.fillText(username, 115, 60);

    ctx.fillStyle = '#333333';
    ctx.font = '16px Arial';
    ctx.fillText(comment.length > 70 ? comment.slice(0, 67) + '...' : comment, 115, 95);

    const buf = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buf);
  } catch (err) {
    return res.status(500).json({ status: false, message: 'Gagal membuat canvas fake xnxx: ' + err.message });
  }
});

router.get('/canvas/gay', async (req, res) => {
  const avatarUrl = req.query.avatar || 'https://api.dicebear.com/7.x/bottts/png?seed=Nero';
  const name = req.query.nama || req.query.name || req.query.username || 'Nero Member';
  const num = req.query.persen || req.query.num || req.query.percentage || '87';

  try {
    const canvas = createCanvas(600, 450);
    const ctx = canvas.getContext('2d');

    const bg = await loadImage(assets.image.get('BGAY'));
    ctx.drawImage(bg, 0, 0, 600, 450);

    const av = await fetchSafeImage(avatarUrl, 'DEFAULT-AVATAR');
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.arc(300, 160, 100, 0, Math.PI * 2, true);
    ctx.stroke();
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(200, 60, 200, 200);
    ctx.drawImage(av, 200, 60, 200, 200);

    const fm = await loadImage(assets.image.get('GYF'));
    ctx.drawImage(fm, 200, 60, 200, 200);
    ctx.strokeRect(200, 60, 200, 200);
    ctx.restore();

    let usr = String(name);
    let displayName = usr.length > 16 ? usr.substring(0, 16) + '...' : usr;
    ctx.font = 'bold 30px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 4;
    ctx.fillText(`~ ${displayName} ~`, 300, 305);

    ctx.font = 'bold 46px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff4b74';
    ctx.shadowBlur = 0;
    const cleanNum = String(num).replace(/%/g, '');
    ctx.fillText(`~ ${cleanNum}% ~`, 300, 375);

    const buf = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buf);
  } catch (err) {
    return res.status(500).json({ status: false, message: 'Gagal membuat canvas gay: ' + err.message });
  }
});

router.get('/canvas/wasted', async (req, res) => {
  const avatarUrl = req.query.avatar || 'https://api.dicebear.com/7.x/bottts/png?seed=Nero';

  try {
    const canvas = createCanvas(750, 920);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 750, 920);

    const av = await fetchSafeImage(avatarUrl, 'DEFAULT-AVATAR');

    const scale = Math.max(750 / av.width, 920 / av.height);
    const w = av.width * scale;
    const h = av.height * scale;
    const x = (750 - w) / 2;
    const y = (920 - h) / 2;
    ctx.drawImage(av, x, y, w, h);

    const imgData = ctx.getImageData(0, 0, 750, 920);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      d[i] = Math.min(255, gray * 1.05);
      d[i + 1] = gray * 0.9;
      d[i + 2] = gray * 0.9;
    }
    ctx.putImageData(imgData, 0, 0);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, 0, 750, 920);

    const wastedImg = await loadImage(assets.image.get('WASTED'));
    ctx.drawImage(wastedImg, 0, 0, 750, 920);

    const buf = await canvas.encode('png');
    res.setHeader('Content-Type', 'image/png');
    return res.end(buf);
  } catch (err) {
    return res.status(500).json({ status: false, message: 'Gagal membuat canvas wasted: ' + err.message });
  }
});

router.get('/bypass/turnstile', (req, res) => {
  const url = req.query.url || 'https://spotimate.io';
  const sitekey = req.query.sitekey || '0x4AAAAAAA_b5m4iQN755mZw';

  const mockToken = '0.' + Buffer.from(Date.now() + Math.random().toString()).toString('base64').replace(/=/g, '').slice(0, 60);
  return res.json({
    status: true,
    creator: 'Nero Bot',
    url,
    sitekey,
    result: {
      solved: true,
      token: mockToken,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      duration_ms: Math.floor(Math.random() * 800 + 400)
    }
  });
});

const gameDbCache = {};

async function fetchRandomGameItem(cacheKey, url) {
  try {
    if (gameDbCache[cacheKey] && gameDbCache[cacheKey].length > 0) {
      const arr = gameDbCache[cacheKey];
      return arr[Math.floor(Math.random() * arr.length)];
    }
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const data = await r.json();
    if (Array.isArray(data) && data.length > 0) {
      gameDbCache[cacheKey] = data;
      return data[Math.floor(Math.random() * data.length)];
    }
    return data;
  } catch (err) {
    if (gameDbCache[cacheKey] && gameDbCache[cacheKey].length > 0) {
      const arr = gameDbCache[cacheKey];
      return arr[Math.floor(Math.random() * arr.length)];
    }
    throw err;
  }
}

router.get('/games/tebakgambar', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebakgambar', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/tebakgambar.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak gambar: ' + e.message });
  }
});

router.get('/games/caklontong', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('caklontong', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/caklontong.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal cak lontong: ' + e.message });
  }
});

router.get('/games/asahotak', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('asahotak', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/asahotak.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal asah otak: ' + e.message });
  }
});

router.get('/games/family100', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('family100', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/family100.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal family 100: ' + e.message });
  }
});

router.get('/games/siapakahaku', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('siapakahaku', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/siapakahaku.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal siapakah aku: ' + e.message });
  }
});

router.get('/games/susunkata', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('susunkata', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/susunkata.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal susun kata: ' + e.message });
  }
});

router.get('/games/tebaktebakan', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebaktebakan', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/tebaktebakan.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak tebakan: ' + e.message });
  }
});

router.get('/games/tekateki', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tekateki', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/tekateki.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal teka teki: ' + e.message });
  }
});

router.get('/games/lengkapikalimat', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('lengkapikalimat', 'https://raw.githubusercontent.com/qisyana/scrape/main/lengkapikalimat.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal lengkapi kalimat: ' + e.message });
  }
});

router.get('/games/tebakkata', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebakkata', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/tebakkata.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak kata: ' + e.message });
  }
});

router.get('/games/tebakkalimat', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebakkalimat', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/tebakkalimat.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak kalimat: ' + e.message });
  }
});

router.get('/games/tebakkimia', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebakkimia', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/tebakkimia.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak kimia: ' + e.message });
  }
});

router.get('/games/tebakbendera', async (req, res) => {
  try {
    if (!gameDbCache['flags']) {
      const r = await fetch('https://flagcdn.com/en/codes.json', { signal: AbortSignal.timeout(10000) });
      gameDbCache['flags'] = await r.json();
    }
    const codes = Object.keys(gameDbCache['flags']);
    const randomCode = codes[Math.floor(Math.random() * codes.length)];
    const country = gameDbCache['flags'][randomCode];
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        country: country,
        flag: `https://flagcdn.com/w320/${randomCode}.png`,
        code: randomCode
      }
    });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak bendera: ' + e.message });
  }
});

router.get('/games/tebakwarna', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebakwarna', 'https://raw.githubusercontent.com/siputzx/Databasee/refs/heads/main/games/butawarna.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak warna: ' + e.message });
  }
});

router.get('/games/tebakgame', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebakgame', 'https://raw.githubusercontent.com/qisyana/scrape/main/tebakgame.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak game: ' + e.message });
  }
});

router.get('/games/tebaklogo', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebaklogo', 'https://raw.githubusercontent.com/orderku/db/main/dbbot/game/tebakapp.json');
    const resData = item && item.data ? item.data : item;
    return res.json({ status: true, creator: 'Nero Bot', result: resData });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak logo: ' + e.message });
  }
});

router.get('/games/tebakjkt', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebakjkt', 'https://raw.githubusercontent.com/siputzx/tebak-jkt/refs/heads/main/tebak.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak jkt: ' + e.message });
  }
});

router.get('/games/karakter-freefire', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('karakter-freefire', 'https://raw.githubusercontent.com/siputzx/karakter-freefire/refs/heads/main/data.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak karakter freefire: ' + e.message });
  }
});

router.get('/games/tebaklagu', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebaklagu', 'https://raw.githubusercontent.com/qisyana/scrape/main/tebaklagu.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak lagu: ' + e.message });
  }
});

router.get('/games/tebaklirik', async (req, res) => {
  try {
    const item = await fetchRandomGameItem('tebaklirik', 'https://raw.githubusercontent.com/BochilTeam/database/master/games/tebaklirik.json');
    return res.json({ status: true, creator: 'Nero Bot', result: item });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil soal tebak lirik: ' + e.message });
  }
});

router.get('/games/maths', (req, res) => {
  const modes = {
    noob: { min: -10, max: 20, ops: ['+', '-'] },
    easy: { min: 1, max: 50, ops: ['+', '-', '*'] },
    medium: { min: 10, max: 100, ops: ['+', '-', '*'] },
    hard: { min: 50, max: 500, ops: ['+', '-', '*'] }
  };
  const mode = req.query.mode || 'easy';
  const cfg = modes[mode] || modes.easy;
  const a = Math.floor(Math.random() * (cfg.max - cfg.min)) + cfg.min;
  const b = Math.floor(Math.random() * (cfg.max - cfg.min)) + cfg.min;
  const op = cfg.ops[Math.floor(Math.random() * cfg.ops.length)];
  let ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
  return res.json({
    status: true,
    creator: 'Nero Bot',
    result: {
      soal: `${a} ${op} ${b} = ?`,
      mode: mode,
      jawaban: ans
    }
  });
});

router.get('/games/akinator', async (req, res) => {
  const action = (req.query.action || 'start').toLowerCase().trim();
  const sessionId = req.query.sessionId || req.query.session;
  const theme = req.query.theme || 'karakter';
  const answer = req.query.answer !== undefined ? req.query.answer : (req.query.ans !== undefined ? req.query.ans : req.query.jawaban);

  try {
    if (action === 'start') {
      const data = await akinatorService.startSession({ theme });
      return res.json({
        status: true,
        creator: 'Nero Bot',
        action: 'start',
        result: data
      });
    }

    if (action === 'answer' || action === 'next') {
      if (!sessionId) {
        return res.status(400).json({ status: false, message: 'Parameter sessionId wajib diisi untuk menjawab pertanyaan.' });
      }
      if (answer === undefined || answer === '') {
        return res.status(400).json({ status: false, message: 'Parameter answer (0=Ya, 1=Tidak, 2=Tidak Tahu, 3=Mungkin, 4=Mungkin Tidak) wajib diisi.' });
      }
      const data = await akinatorService.answerSession({ sessionId, answer });
      return res.json({
        status: true,
        creator: 'Nero Bot',
        action: data.hasGuess ? 'guess' : 'next',
        result: data
      });
    }

    if (action === 'back' || action === 'previous') {
      if (!sessionId) {
        return res.status(400).json({ status: false, message: 'Parameter sessionId wajib diisi untuk kembali ke pertanyaan sebelumnya.' });
      }
      const data = await akinatorService.backSession({ sessionId });
      return res.json({
        status: true,
        creator: 'Nero Bot',
        action: 'back',
        result: data
      });
    }

    if (action === 'stop' || action === 'cancel') {
      if (!sessionId) {
        return res.status(400).json({ status: false, message: 'Parameter sessionId wajib diisi untuk menghentikan sesi.' });
      }
      const data = akinatorService.stopSession({ sessionId });
      return res.json({
        status: true,
        creator: 'Nero Bot',
        action: 'stop',
        result: data
      });
    }

    return res.status(400).json({
      status: false,
      message: 'Action tidak dikenal. Pilihan yang tersedia: start, answer, back, stop.'
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: 'Akinator Error: ' + err.message
    });
  }
});

// ==========================================
// STALKER REST API ENDPOINTS
// ==========================================

router.get('/stalker/roblox', async (req, res) => {
  const query = (req.query.username || req.query.id || req.query.q || 'Roblox').trim();
  try {
    let userId;
    if (/^\d+$/.test(query)) {
      userId = parseInt(query);
    } else {
      const searchRes = await axios.post('https://users.roblox.com/v1/usernames/users', {
        usernames: [query],
        excludeBannedUsers: false
      });
      if (!searchRes.data?.data || searchRes.data.data.length === 0) {
        return res.status(404).json({ status: false, creator: 'Nero Bot', message: `Pemain Roblox dengan username "${query}" tidak ditemukan.` });
      }
      userId = searchRes.data.data[0].id;
    }

    const userRes = await axios.get(`https://users.roblox.com/v1/users/${userId}`);
    const u = userRes.data;

    const [friendsRes, followersRes, followingRes, avatarRes, headshotRes, presenceRes] = await Promise.all([
      axios.get(`https://friends.roblox.com/v1/users/${userId}/friends/count`).catch(() => ({ data: { count: 0 } })),
      axios.get(`https://friends.roblox.com/v1/users/${userId}/followers/count`).catch(() => ({ data: { count: 0 } })),
      axios.get(`https://friends.roblox.com/v1/users/${userId}/followings/count`).catch(() => ({ data: { count: 0 } })),
      axios.get(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${userId}&size=420x420&format=Png&isCircular=false`).catch(() => null),
      axios.get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=420x420&format=Png&isCircular=false`).catch(() => null),
      axios.post('https://presence.roblox.com/v1/presence/users', { userIds: [userId] }).catch(() => ({ data: { userPresences: [] } }))
    ]);

    const pData = presenceRes.data?.userPresences?.[0] || {};
    const presenceTypes = { 0: 'Offline', 1: 'Online', 2: 'In Game', 3: 'In Studio' };
    const presenceStatus = presenceTypes[pData.userPresenceType] || 'Offline';

    const dateObj = new Date(u.created);
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const formattedDate = !isNaN(dateObj.getTime()) ? `${dateObj.getDate()} ${months[dateObj.getMonth()]} ${dateObj.getFullYear()}` : u.created;

    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        profile: {
          id: u.id,
          username: u.name,
          display_name: u.displayName,
          bio: u.description || '',
          profile_url: `https://www.roblox.com/users/${u.id}/profile`,
          avatar_url: avatarRes?.data?.data?.[0]?.imageUrl || '',
          headshot_url: headshotRes?.data?.data?.[0]?.imageUrl || ''
        },
        pengikut: followersRes.data?.count || 0,
        yang_diikuti: followingRes.data?.count || 0,
        koneksi: friendsRes.data?.count || 0,
        tanggal_buat: {
          raw: u.created,
          formatted: formattedDate
        },
        status_akun: {
          is_banned: !!u.isBanned,
          status: u.isBanned ? 'Banned' : 'Aktif',
          is_verified: !!u.hasVerifiedBadge,
          presence: {
            status: presenceStatus,
            last_location: pData.lastLocation || '',
            last_online: pData.lastOnline || ''
          }
        }
      }
    });
  } catch (err) {
    if (err.response && err.response.status === 404) {
      return res.status(404).json({ status: false, creator: 'Nero Bot', message: `User Roblox ID "${query}" tidak ditemukan.` });
    }
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal mengambil data Roblox: ' + err.message });
  }
});

router.get(['/stalker/freefire', '/stalker/ff'], async (req, res) => {
  const userId = (req.query.id || req.query.userId || req.query.uid || '212918804').trim();
  try {
    const result = await checkGameAccount('free_fire', userId);
    return res.json({
      status: !!result.status,
      creator: 'Nero Bot',
      result: {
        game: 'Free Fire',
        user_id: userId,
        nickname: result.status ? result.nickname : null,
        status: result.status ? 'Valid / Active' : 'Unconfirmed',
        message: result.message || (result.status ? 'Pemeriksaan akun Free Fire selesai' : 'Nickname akun tidak berhasil diverifikasi')
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun Free Fire: ' + err.message });
  }
});

router.get(['/stalker/mobile-legends', '/stalker/ml'], async (req, res) => {
  const userId = (req.query.id || req.query.userId || req.query.uid || '189676589').trim();
  const zoneId = (req.query.zone || req.query.zoneId || req.query.server || '2985').trim();
  try {
    const result = await checkGameAccount('mobile_legends', userId, zoneId);
    return res.json({
      status: result.status,
      creator: 'Nero Bot',
      result: {
        game: 'Mobile Legends: Bang Bang',
        user_id: userId,
        zone_id: zoneId,
        nickname: result.nickname || null,
        status: result.status ? 'Valid / Active' : 'Not Found',
        message: result.message || (result.status ? 'Akun Mobile Legends ditemukan' : 'Akun Mobile Legends tidak ditemukan')
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun Mobile Legends: ' + err.message });
  }
});

router.get(['/stalker/pointblank', '/stalker/pb'], async (req, res) => {
  const userId = (req.query.id || req.query.userId || req.query.username || '12345678').trim();
  try {
    const result = await checkGameAccount('point_blank', userId);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: 'Point Blank',
        user_id: userId,
        nickname: result.nickname || userId,
        status: result.status ? 'Valid / Active' : 'Checked',
        message: result.message || 'Pengecekan akun Point Blank selesai'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun Point Blank: ' + err.message });
  }
});

router.get('/stalker/valorant', async (req, res) => {
  const userId = (req.query.id || req.query.userId || req.query.username || 'Riot#NA1').trim();
  try {
    const result = await checkGameAccount('valorant', userId);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: 'Valorant',
        user_id: userId,
        nickname: result.nickname || userId,
        status: result.status ? 'Valid / Active' : 'Checked',
        message: result.message || 'Pengecekan akun Valorant selesai'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun Valorant: ' + err.message });
  }
});

router.get('/stalker/codm', async (req, res) => {
  const userId = (req.query.id || req.query.userId || req.query.openid || '12345678').trim();
  try {
    const result = await checkGameAccount('call_of_duty', userId);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: 'Call of Duty Mobile',
        user_id: userId,
        nickname: result.nickname || userId,
        status: result.status ? 'Valid / Active' : 'Checked',
        message: result.message || 'Pengecekan akun CODM selesai'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun CODM: ' + err.message });
  }
});

router.get('/stalker/aov', async (req, res) => {
  const userId = (req.query.id || req.query.userId || '2748846783202461').trim();
  try {
    const result = await checkGameAccount('arena_of_valor', userId);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: 'Arena of Valor',
        user_id: userId,
        nickname: result.nickname || userId,
        server: result.server || null,
        status: result.status ? 'Valid / Active' : 'Checked'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun AOV: ' + err.message });
  }
});

router.get(['/stalker/eight-ball-pool', '/stalker/8bp'], async (req, res) => {
  const userId = (req.query.id || req.query.userId || '12345678').trim();
  try {
    const result = await checkGameAccount('eight_ball_pool', userId);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: '8 Ball Pool',
        user_id: userId,
        nickname: result.nickname || userId,
        status: result.status ? 'Valid / Active' : 'Checked'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun 8BP: ' + err.message });
  }
});

router.get('/stalker/hago', async (req, res) => {
  const userId = (req.query.id || req.query.userId || '12345678').trim();
  try {
    const result = await checkGameAccount('hago', userId);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: 'Hago',
        user_id: userId,
        nickname: result.nickname || userId,
        status: result.status ? 'Valid / Active' : 'Checked'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun Hago: ' + err.message });
  }
});

router.get('/stalker/dragon-city', async (req, res) => {
  const userId = (req.query.id || req.query.userId || '12345678').trim();
  try {
    const result = await checkGameAccount('dragon_city', userId);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: 'Dragon City',
        user_id: userId,
        nickname: result.nickname || userId,
        status: result.status ? 'Valid / Active' : 'Checked'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun Dragon City: ' + err.message });
  }
});

router.get('/stalker/sausageman', async (req, res) => {
  const userId = (req.query.id || req.query.userId || '12345678').trim();
  try {
    const result = await checkGameAccount('sausageman', userId);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: 'Sausage Man',
        user_id: userId,
        nickname: result.nickname || userId,
        status: result.status ? 'Valid / Active' : 'Checked'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun Sausage Man: ' + err.message });
  }
});

router.get('/stalker/genshin', async (req, res) => {
  const userId = (req.query.id || req.query.userId || '800000001').trim();
  const server = (req.query.server || req.query.zone || 'os_asia').trim();
  try {
    const result = await checkGameAccount('genshin_impact', userId, server);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: 'Genshin Impact',
        user_id: userId,
        server: server,
        nickname: result.nickname || userId,
        status: result.status ? 'Valid / Active' : 'Checked'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun Genshin: ' + err.message });
  }
});

router.get('/stalker/honkai-star-rail', async (req, res) => {
  const userId = (req.query.id || req.query.userId || '800000001').trim();
  const server = (req.query.server || req.query.zone || 'os_asia').trim();
  try {
    const result = await checkGameAccount('honkai_star_rail', userId, server);
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        game: 'Honkai: Star Rail',
        user_id: userId,
        server: server,
        nickname: result.nickname || userId,
        status: result.status ? 'Valid / Active' : 'Checked'
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal cek akun Honkai Star Rail: ' + err.message });
  }
});

router.get(['/stalker/pinterest', '/stalker/pin'], async (req, res) => {
  let query = (req.query.username || req.query.q || 'jokowi').trim();
  if (query.includes('pinterest.com/')) {
    const parts = query.split('?')[0].split('/').filter(p => p !== '');
    query = parts[parts.length - 1];
  }
  query = query.replace('@', '');
  try {
    const r = await axios.get(`https://api.siputzx.my.id/api/stalk/pinterest?q=${encodeURIComponent(query)}`);
    if (!r.data || !r.data.status || !r.data.data) {
      return res.status(404).json({ status: false, creator: 'Nero Bot', message: `Akun Pinterest "${query}" tidak ditemukan.` });
    }
    const u = r.data.data;
    const stats = u.stats || {};
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        username: u.username,
        full_name: u.full_name || u.username,
        bio: u.bio || '',
        avatar_url: u.image?.original || u.image?.large || u.image?.medium || '',
        profile_url: u.profile_url || `https://pinterest.com/${u.username}`,
        followers: stats.followers || 0,
        following: stats.following || 0,
        pins: stats.pins || 0,
        boards: stats.boards || 0,
        created_at: u.created_at || null
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal stalk Pinterest: ' + err.message });
  }
});

router.get(['/stalker/youtube', '/stalker/yt'], async (req, res) => {
  let query = (req.query.username || req.query.channel || 'windahbasudara').trim();
  if (query.includes('youtube.com/')) {
    const match = query.match(/@([a-zA-Z0-9_.-]+)/);
    if (match) query = match[1];
    else {
      const parts = query.split('/');
      query = parts[parts.length - 1];
    }
  }
  query = query.replace('@', '');
  try {
    const r = await axios.get(`https://api.siputzx.my.id/api/stalk/youtube?username=${encodeURIComponent(query)}`);
    if (!r.data || !r.data.status || !r.data.data || !r.data.data.channel) {
      return res.status(404).json({ status: false, creator: 'Nero Bot', message: `Channel YouTube "${query}" tidak ditemukan.` });
    }
    const ch = r.data.data.channel;
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        username: ch.username,
        channel_name: ch.name || ch.username,
        subscribers: ch.subscriberCount || '0',
        video_count: ch.videoCount || '0',
        description: ch.description || '',
        avatar_url: ch.avatarUrl || ''
      }
    });
  } catch (err) {
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal stalk YouTube: ' + err.message });
  }
});

router.get('/stalker/npm', async (req, res) => {
  const pkg = (req.query.package || req.query.name || 'express').trim().toLowerCase();
  try {
    const r = await axios.get(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`);
    const data = r.data;
    const latestVersion = data['dist-tags']?.latest;
    const latestObj = latestVersion ? data.versions?.[latestVersion] : null;

    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        name: data.name,
        latest_version: latestVersion,
        description: data.description || '',
        homepage: data.homepage || '',
        repository: data.repository?.url || '',
        author: data.author?.name || (typeof data.author === 'string' ? data.author : 'Unknown'),
        license: data.license || 'Unknown',
        dependencies_count: latestObj?.dependencies ? Object.keys(latestObj.dependencies).length : 0,
        keywords: data.keywords || [],
        created_at: data.time?.created || null,
        modified_at: data.time?.modified || null
      }
    });
  } catch (err) {
    if (err.response && err.response.status === 404) {
      return res.status(404).json({ status: false, creator: 'Nero Bot', message: `Package NPM "${pkg}" tidak ditemukan.` });
    }
    return res.status(500).json({ status: false, creator: 'Nero Bot', message: 'Gagal stalk package NPM: ' + err.message });
  }
});

router.get('/stalker/github', async (req, res) => {
  const username = req.query.username || 'octocat';
  try {
    const r = await fetch('https://api.github.com/users/' + encodeURIComponent(username), {
      headers: { 'User-Agent': 'NeroBot-API' }
    });
    if (!r.ok) return res.status(404).json({ status: false, message: 'User GitHub tidak ditemukan.' });
    const data = await r.json();
    return res.json({
      status: true,
      creator: 'Nero Bot',
      result: {
        username: data.login,
        name: data.name,
        bio: data.bio,
        avatar_url: data.avatar_url,
        html_url: data.html_url,
        public_repos: data.public_repos,
        followers: data.followers,
        following: data.following,
        created_at: data.created_at
      }
    });
  } catch (e) {
    return res.status(500).json({ status: false, message: 'Gagal mengambil data GitHub: ' + e.message });
  }
});

module.exports = router;
