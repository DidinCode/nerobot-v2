const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');
const bcrypt = require('bcrypt');
const multer = require('multer');
const ffmpegStatic = require('ffmpeg-static');
const webDb = require('./db');
const gomerch = require('../utils/gomerch');
const apiRouter = require('./apiRoutes');
const { API_REGISTRY, CATEGORIES } = require('./apiRegistry');
const appConfig = require('../config');

const audioUploadDir = path.join(os.tmpdir(), 'nero_audio_uploads');
if (!fs.existsSync(audioUploadDir)) {
  try { fs.mkdirSync(audioUploadDir, { recursive: true }); } catch (e) {}
}
const uploadAudio = multer({
  dest: audioUploadDir,
  limits: { fileSize: 100 * 1024 * 1024 }
});

const { Collection } = require('discord.js');

module.exports = (passedClient) => {
  const client = passedClient || {
    config: appConfig,
    guilds: { cache: new Collection(), fetch: async () => null },
    commands: new Collection(),
    users: { cache: new Collection(), fetch: async () => null },
    ws: { ping: 0 },
  };
  const app = express();

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  // Public files are safe to cache briefly; ETags still let browsers revalidate
  // after an asset changes between deployments.
  app.use(express.static(path.join(__dirname, 'public'), {
    maxAge: '1d',
    etag: true,
    lastModified: true
  }));
  app.use('/assets', express.static(path.join(__dirname, '../assets'), {
    maxAge: '1d',
    etag: true,
    lastModified: true
  }));
  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());

  app.use(session({
    secret: process.env.SESSION_SECRET || require('crypto').randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
  }));

  app.use('/api', apiRouter);

  const requireLogin = async (req, res, next) => {
    if (!req.session.user) {
      if (req.originalUrl && req.originalUrl.includes('/bypass-audio')) {
        return next();
      }
      if ((req.originalUrl && req.originalUrl.startsWith('/api/')) || req.xhr) {
        return res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
      }
      return res.redirect('/login');
    }
    if (!req.session.user.avatarUrl && req.session.user.discordId) {
      try {
        const discordUser = await client.users.fetch(req.session.user.discordId);
        if (discordUser) {
          req.session.user.avatarUrl = discordUser.displayAvatarURL({ extension: 'png', size: 256 });
        }
      } catch (e) {
        req.session.user.avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${req.session.user.username}`;
      }
    }
    next();
  };

  const requireAdmin = (req, res, next) => {
    if (!req.session.user || (req.session.user.role !== 'admin' && req.session.user.discordId !== client.config.ownerId)) return res.redirect('/');
    next();
  };

  app.get('/', async (req, res) => {
    if (req.session.user) return res.redirect('/dashboard');

    const totalServers = client.guilds.cache.size;
    const allWebUsers = await webDb.getAllUsers();
    const totalWebUsers = allWebUsers.length;
    const totalCommands = client.commands.size;

    res.render('index', { stats: { servers: totalServers, users: totalWebUsers, commands: totalCommands } });
  });

  app.get('/donate', (req, res) => {
    res.render('donate', { user: req.session.user || null });
  });

  app.get('/tos', (req, res) => {
    res.render('tos', { user: req.session.user || null });
  });

  app.get('/privacy', (req, res) => {
    res.render('privacy', { user: req.session.user || null });
  });

  app.get('/api-docs', async (req, res) => {
    const category = req.query.category || 'All Fitur';
    let userApiKey = '';
    let userHits = 0;
    let userLimit = 100;

    if (req.session && req.session.user) {
      try {
        const dbUser = await webDb.getUser(req.session.user.username);
        if (dbUser) {
          userApiKey = dbUser.apiKey || '';
          userHits = dbUser.apiHits || 0;
          userLimit = dbUser.apiLimit || 100;
          req.session.user.apiKey = userApiKey;
          req.session.user.apiHits = userHits;
          req.session.user.apiLimit = userLimit;
        }
      } catch (e) {}
    }

    let filteredFeatures = API_REGISTRY;
    if (category && category !== 'All Fitur') {
      filteredFeatures = API_REGISTRY.filter(f => f.category.toLowerCase() === category.toLowerCase());
    }

    res.render('api-docs', {
      user: req.session.user || null,
      activePage: category === 'All Fitur' ? 'api-all' : `api-${category.toLowerCase()}`,
      currentCategory: category,
      categories: CATEGORIES,
      features: filteredFeatures,
      allFeatures: API_REGISTRY,
      userApiKey,
      userHits,
      userLimit
    });
  });

  app.get('/login', (req, res) => {
    if (req.session.user) return res.redirect('/dashboard');
    res.render('login', { error: null });
  });

  app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
      const user = await webDb.getUser(username);
      if (!user) return res.render('login', { error: 'Username atau password salah!' });

      const match = await bcrypt.compare(password, user.password);
      if (!match) return res.render('login', { error: 'Username atau password salah!' });

      req.session.user = { id: user.id, discordId: user.discordId, username: user.username, role: user.role };
      try {
        const discordUser = await client.users.fetch(user.discordId);
        if (discordUser) {
          req.session.user.avatarUrl = discordUser.displayAvatarURL({ extension: 'png', size: 256 });
        }
      } catch(e) {}

      res.redirect('/dashboard');
    } catch (err) {
      console.error(err);
      res.render('login', { error: 'Terjadi kesalahan sistem.' });
    }
  });

  app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
  });

  app.get('/auth/discord', (req, res) => {
    const discordAuthUrl = `https://discord.com/api/oauth2/authorize?client_id=${client.config.clientId}&redirect_uri=${encodeURIComponent(client.config.redirectUri)}&response_type=code&scope=identify%20guilds`;
    res.redirect(discordAuthUrl);
  });

  app.get('/auth/discord/callback', async (req, res) => {
    const code = req.query.code;
    if (!code) {
      const oauthError = req.query.error === 'access_denied'
        ? 'Login Discord dibatalkan.'
        : 'Discord tidak mengirim kode login. Silakan coba lagi.';
      return res.render('login', { error: oauthError });
    }

    try {
      const axios = require('axios');
      const params = new URLSearchParams({
        client_id: client.config.clientId,
        client_secret: client.config.clientSecret,
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: client.config.redirectUri
      });

      const tokenResponse = await axios.post('https://discord.com/api/oauth2/token', params.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      const token = tokenResponse.data.access_token;
      const userResponse = await axios.get('https://discord.com/api/users/@me', {
        headers: {
          authorization: `Bearer ${token}`
        }
      });

      const discordUser = userResponse.data;
      const isBotOwner = discordUser.id === client.config.ownerId;

      let user = await webDb.getUserByDiscordId(discordUser.id);
      if (!user) {
        await webDb.createUser(discordUser.id, isBotOwner ? 'admin' : 'user');
        user = await webDb.getUserByDiscordId(discordUser.id);
      } else if (isBotOwner && user.role !== 'admin') {
        await webDb.setUserRoleByDiscordId(discordUser.id, 'admin');
        user.role = 'admin';
      }
      if (!user) throw new Error('Akun Discord berhasil diverifikasi, tetapi akun dashboard gagal dibuat.');

      req.session.user = {
        id: user.id,
        discordId: discordUser.id,
        username: discordUser.username || user.username,
        role: isBotOwner ? 'admin' : user.role,
        avatarUrl: `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png?size=256`
      };

      res.redirect('/dashboard');
    } catch (error) {
      const discordError = error.response?.data?.error;
      const status = error.response?.status;
      console.error('[DISCORD AUTH ERROR]', {
        status: status || null,
        code: discordError || error.code || null,
        description: error.response?.data?.error_description || error.message
      });

      let message = 'Login Discord gagal. Silakan coba lagi.';
      if (discordError === 'invalid_client') {
        message = 'Login Discord gagal: Client ID atau Client Secret tidak cocok dengan aplikasi Discord.';
      } else if (discordError === 'invalid_grant') {
        message = 'Kode login Discord sudah kedaluwarsa atau redirect URL tidak cocok. Mulai login lagi dari tombol Discord.';
      } else if (!error.response && error.code) {
        message = 'Server tidak dapat terhubung ke Discord. Coba lagi sebentar.';
      } else if (!error.response && error.message.includes('Akun Discord berhasil')) {
        message = error.message;
      } else if (status) {
        message = `Login Discord gagal (HTTP ${status}). Silakan coba lagi; jika berulang, periksa pengaturan OAuth Discord.`;
      }
      res.render('login', { error: message });
    }
  });

  app.get('/privacy', (req, res) => {
    res.render('privacy', { user: req.session.user || null, activePage: 'privacy' });
  });

  app.get('/tos', (req, res) => {
    res.render('tos', { user: req.session.user || null, activePage: 'tos' });
  });

  app.get(['/privacy.html', '/privacy-policy'], (req, res) => res.redirect('/privacy'));
  app.get(['/tos.html', '/terms', '/terms-of-service'], (req, res) => res.redirect('/tos'));

  app.get('/donate', (req, res) => {
    res.render('donate', { user: req.session.user || null, activePage: 'donate' });
  });

  app.post('/api/donate/create', async (req, res) => {
    try {
      const amount = parseInt(req.body.amount);
      if (isNaN(amount) || amount < 1000) {
        return res.status(400).json({ success: false, error: 'Minimal nominal donasi adalah Rp 1.000.' });
      }

      const uniqueCode = Math.floor(Math.random() * 490) + 10;
      const finalAmount = amount + uniqueCode;
      const orderId = 'DONATE-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
      const createdAt = new Date().toISOString();

      let discordId = (req.session && req.session.user) ? req.session.user.discordId : (req.body.discordId || null);
      let userId = (req.session && req.session.user) ? req.session.user.id : (req.body.userId || null);

      if (!discordId && req.body.linkedUser && req.body.linkedUser.trim()) {
        try {
          const matchedUser = await new Promise((resolve) => {
            const query = req.body.linkedUser.trim();
            webDb.db.get(`SELECT * FROM users WHERE discordId = ? OR username = ? OR apiKey = ? OR id = ?`, [query, query, query, query], (err, u) => {
              resolve(u || null);
            });
          });
          if (matchedUser) {
            discordId = matchedUser.discordId;
            userId = matchedUser.id;
          }
        } catch (e) {}
      }

      await webDb.createDonation({
        id: orderId,
        donorName: req.body.donorName || (req.session.user ? req.session.user.username : 'Anonim'),
        donorMessage: req.body.donorMessage || '',
        baseAmount: amount,
        uniqueCode,
        finalAmount,
        createdAt,
        discordId,
        userId
      });

      res.json({
        success: true,
        orderId,
        baseAmount: amount,
        uniqueCode,
        finalAmount,
        timeoutSeconds: 600,
        createdAt
      });
    } catch (e) {
      console.error('Error creating donation:', e);
      res.status(500).json({ success: false, error: 'Gagal membuat tagihan donasi.' });
    }
  });

  app.get('/api/donate/qr-image/:orderId', async (req, res) => {
    try {
      const donation = await webDb.getDonation(req.params.orderId);
      if (!donation) {
        return res.status(404).send('Transaksi tidak ditemukan.');
      }

      const qrUrl = gomerch.getQrisUrl(donation.finalAmount);
      const upstream = await fetch(qrUrl);
      const contentType = upstream.headers.get('content-type');

      if (contentType && contentType.includes('application/json')) {
        const errJson = await upstream.json();
        console.error('Gateway QRIS Error:', errJson);
        return res.status(502).json(errJson);
      }

      const arrayBuf = await upstream.arrayBuffer();
      res.set('Content-Type', 'image/png');
      res.send(Buffer.from(arrayBuf));
    } catch (e) {
      console.error('QR image fetch error:', e);
      res.status(500).send('Gagal memuat gambar QRIS.');
    }
  });

  app.get('/api/donate/check/:orderId', async (req, res) => {
    try {
      const donation = await webDb.getDonation(req.params.orderId);
      if (!donation) {
        return res.status(404).json({ success: false, error: 'Data pembayaran tidak ditemukan.' });
      }

      if (donation.status === 'PAID') {
        return res.json({ success: true, status: 'PAID', paidAt: donation.paidAt, unlimitedGranted: false });
      }

      const statusRes = await gomerch.checkStatus(donation.finalAmount, donation.createdAt);
      if (statusRes.success && statusRes.status === 'PAID') {
        await webDb.markDonationPaid(donation.id);

        let unlimitedGranted = false;
        let unlimitedUntil = null;
        let targetUsername = null;

        if (donation.baseAmount >= 5000 || donation.finalAmount >= 5000) {
          const targetUserIdentifier = donation.discordId || donation.userId || (donation.donorName && donation.donorName !== 'Anonim' ? donation.donorName : null);
          if (targetUserIdentifier) {
            const grantRes = await webDb.grantUnlimitedApi(targetUserIdentifier, 30);
            if (grantRes && grantRes.success) {
              unlimitedGranted = true;
              unlimitedUntil = grantRes.unlimitedUntil;
              targetUsername = grantRes.user.username;
              console.log(`[DONATE AUTO-UNLIMITED] Berhasil memberikan Unlimited API 30 hari ke ${targetUsername} (${grantRes.user.discordId}) untuk donasi Rp ${donation.finalAmount}`);
            }
          }
        }

        return res.json({
          success: true,
          status: 'PAID',
          paidAt: new Date().toISOString(),
          unlimitedGranted,
          unlimitedUntil,
          username: targetUsername
        });
      }

      res.json({ success: true, status: 'PENDING' });
    } catch (e) {
      console.error('Check donation error:', e);
      res.status(500).json({ success: false, error: 'Gagal mengecek status pembayaran.' });
    }
  });

  app.use('/tools', requireLogin);
  app.use('/api/tools', requireLogin);
  app.use('/api/crypto', requireLogin);
  app.get('/tools', (req, res) => res.redirect('/tools/dns-lookup'));

  app.get('/tools/check-ip', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'check-ip',
      activePage: 'tool-ip',
      activeTab: '',
      pageTitle: 'Check IP',
      pageHeading: 'Check & Lookup IP',
      pageSubheading: 'Cek alamat IP publik Anda, ISP, lokasi negara, dan reverse DNS.'
    });
  });

  app.get('/tools/qr-generator', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'qr-generator',
      activePage: 'tool-qr',
      activeTab: '',
      pageTitle: 'QR Code Generator',
      pageHeading: 'QR Code Generator',
      pageSubheading: 'Generate QR Code dinamis dan instan untuk teks, link website, WiFi, atau kontak.'
    });
  });

  app.get('/tools/charcode', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'charcode',
      activePage: 'tool-charcode',
      activeTab: '',
      pageTitle: 'Text To Charcode',
      pageHeading: 'Text To Charcode',
      pageSubheading: 'Konversi teks menjadi representasi charcode atau sebaliknya.'
    });
  });

  app.get('/tools/hash-identifier', (req, res) => {
    res.redirect('/tools/decode-hash');
  });

  app.get('/tools/html-escape', requireLogin, (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'html-escape',
      activePage: 'tool-htmlescape',
      activeTab: '',
      pageTitle: 'Html Escape',
      pageHeading: 'HTML Escape & Unescape',
      pageSubheading: 'Encode dan Decode entitas HTML dengan mudah.'
    });
  });

  app.get('/tools/live-coding', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'live-coding',
      activePage: 'tool-livecoding',
      activeTab: '',
      pageTitle: 'Live Coding',
      pageHeading: 'Live Coding',
      pageSubheading: 'Ruang untuk live coding (Segera Hadir).'
    });
  });

  app.get('/tools/php-obfuscator', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'php-obfuscator',
      activePage: 'tool-phpobfuscator',
      activeTab: '',
      pageTitle: 'PHP Obfuscator',
      pageHeading: 'PHP Obfuscator',
      pageSubheading: 'Obfuscate dan amankan kode PHP Anda.'
    });
  });

  app.get('/tools/encrypt-decrypt', (req, res) => {
    res.redirect('/tools/text-encryption');
  });

  app.get('/tools/hash-generator', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'hash-generator',
      activePage: 'tool-hash-gen',
      activeTab: '',
      pageTitle: 'Hash Generator',
      pageHeading: 'Cryptographic Hash & HMAC Generator',
      pageSubheading: 'Hitung checksum hash SHA-256, SHA-512, SHA-3, MD5, SHA-1, RIPEMD-160, dan HMAC secara instan.'
    });
  });

  app.get('/tools/encoder-decoder', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'encoder-decoder',
      activePage: 'tool-encoder-decoder',
      activeTab: '',
      pageTitle: 'Encoder & Decoder',
      pageHeading: 'Multi-Format Encoder & Decoder',
      pageSubheading: 'Konversi dua arah instan teks ke Base64, Hexadecimal, URL encode, HTML Entities, Binary, dan ROT13.'
    });
  });

  app.get('/tools/bypass-music', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'bypass-music',
      activePage: 'tool-bypass-music',
      activeTab: '',
      pageTitle: 'Bypass Music',
      pageHeading: 'Bypass Music',
      pageSubheading: 'Modifikasi tempo, pitch preservation, equalizer 5-band, dan pemrosesan audio anti-deteksi secara instan.'
    });
  });

  function appendAtempoFilters(filters, speed) {
    let s = Math.max(0.25, Math.min(4.0, speed));
    if (Math.abs(s - 1.0) < 0.005) return;
    while (s > 2.0) {
      filters.push('atempo=2.0');
      s /= 2.0;
    }
    while (s < 0.5) {
      filters.push('atempo=0.5');
      s /= 0.5;
    }
    if (Math.abs(s - 1.0) >= 0.005) {
      filters.push(`atempo=${s.toFixed(4)}`);
    }
  }

  app.post('/api/tools/bypass-audio/process', uploadAudio.single('audio'), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'Tidak ada file audio yang diunggah.' });
    }

    const inputPath = req.file.path;
    const outputPath = path.join(os.tmpdir(), `nero_bypassed_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.mp3`);

    try {
      const speed = Math.max(0.25, Math.min(4.0, parseFloat(req.body.speed) || 1.0));
      const preservePitch = req.body.preservePitch === 'true' || req.body.preservePitch === true;
      const pitch = Math.max(-24, Math.min(24, parseFloat(req.body.pitch) || 0.0));
      const eq60 = Math.max(-24, Math.min(24, parseFloat(req.body.eq60) || 0.0));
      const eq250 = Math.max(-24, Math.min(24, parseFloat(req.body.eq250) || 0.0));
      const eq1k = Math.max(-24, Math.min(24, parseFloat(req.body.eq1k) || 0.0));
      const eq4k = Math.max(-24, Math.min(24, parseFloat(req.body.eq4k) || 0.0));
      const eq12k = Math.max(-24, Math.min(24, parseFloat(req.body.eq12k) || 0.0));
      const hpf = Math.max(0, Math.min(20000, parseFloat(req.body.hpf) || 0));
      const vol = Math.max(0, Math.min(200, parseFloat(req.body.volume) || 100)) / 100;
      const dither = req.body.dither || 'off';

      const filters = [];

      if (Math.abs(eq60) >= 0.1) filters.push(`equalizer=f=60:t=q:w=1:g=${eq60.toFixed(1)}`);
      if (Math.abs(eq250) >= 0.1) filters.push(`equalizer=f=250:t=q:w=1:g=${eq250.toFixed(1)}`);
      if (Math.abs(eq1k) >= 0.1) filters.push(`equalizer=f=1000:t=q:w=1:g=${eq1k.toFixed(1)}`);
      if (Math.abs(eq4k) >= 0.1) filters.push(`equalizer=f=4000:t=q:w=1:g=${eq4k.toFixed(1)}`);
      if (Math.abs(eq12k) >= 0.1) filters.push(`equalizer=f=12000:t=q:w=1:g=${eq12k.toFixed(1)}`);

      if (hpf > 10) {
        filters.push(`highpass=f=${Math.round(hpf)}`);
      }

      if (preservePitch) {
        if (Math.abs(pitch) >= 0.1) {
          const pRatio = Math.pow(2, pitch / 12);
          filters.push(`asetrate=44100*${pRatio.toFixed(6)},aresample=44100`);
          const effectiveSpeed = speed / pRatio;
          appendAtempoFilters(filters, effectiveSpeed);
        } else {
          appendAtempoFilters(filters, speed);
        }
      } else {
        const totalRate = speed * Math.pow(2, pitch / 12);
        filters.push(`asetrate=44100*${totalRate.toFixed(6)},aresample=44100`);
      }

      if (dither === 'subtle') {
        filters.push('lowpass=f=19500');
      } else if (dither === 'high') {
        filters.push('lowpass=f=18500');
      }

      if (Math.abs(vol - 1.0) >= 0.01) {
        filters.push(`volume=${vol.toFixed(2)}`);
      }

      filters.push('alimiter=limit=0.98');

      const ffmpegArgs = ['-y', '-i', inputPath];
      if (filters.length > 0) {
        ffmpegArgs.push('-filter:a', filters.join(','));
      }
      ffmpegArgs.push('-vn', '-c:a', 'libmp3lame', '-b:a', '192k', outputPath);

      await new Promise((resolve, reject) => {
        execFile(ffmpegStatic, ffmpegArgs, { timeout: 120000 }, (error, stdout, stderr) => {
          if (error) return reject(error);
          resolve();
        });
      });

      const origName = req.body.originalName || 'audio';
      const cleanBase = origName.replace(/\.[^/.]+$/, "").replace(/(_bypassed)+$/gi, "");
      const downloadFilename = `${cleanBase}_bypassed.mp3`;

      res.download(outputPath, downloadFilename, (err) => {
        try { if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath); } catch (e) {}
        try { if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath); } catch (e) {}
      });
    } catch (err) {
      console.error('Audio bypass process error:', err);
      try { if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath); } catch (e) {}
      try { if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath); } catch (e) {}
      res.status(500).json({ error: 'Gagal memproses audio dengan FFmpeg: ' + err.message });
    }
  });

  app.get('/tools/hash-identifier', (req, res) => {
    res.redirect('/tools/decode-hash');
  });

  app.get('/tools', (req, res) => {
    res.redirect('/tools/dns-lookup');
  });

  app.get('/tools/dns-lookup', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'dns-lookup',
      activePage: 'tool-dns-lookup',
      activeTab: '',
      pageTitle: 'DNS Lookup',
      pageHeading: 'DNS Record Lookup',
      pageSubheading: 'Periksa DNS record domain seperti A, AAAA, MX, TXT, CNAME, NS, dan SOA secara instan.'
    });
  });

  app.get('/tools/dns-propagation', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'dns-propagation',
      activePage: 'tool-dns-propagation',
      activeTab: '',
      pageTitle: 'DNS Propagation Checker',
      pageHeading: 'DNS Propagation Checker',
      pageSubheading: 'Pantau propagasi DNS domain ke berbagai DNS resolver global terkemuka secara realtime.'
    });
  });

  app.get('/tools/http-headers', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'http-headers',
      activePage: 'tool-http-headers',
      activeTab: '',
      pageTitle: 'HTTP Headers Checker',
      pageHeading: 'HTTP Response Headers Checker',
      pageSubheading: 'Analisis response headers website, status code, cache policy, dan audit header keamanan.'
    });
  });

  app.get('/tools/ssl-checker', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'ssl-checker',
      activePage: 'tool-ssl-checker',
      activeTab: '',
      pageTitle: 'SSL Certificate Checker',
      pageHeading: 'SSL / TLS Certificate Checker',
      pageSubheading: 'Cek masa berlaku sertifikat SSL/TLS, issuer, hostname, SANs, protokol, dan fingerprint.'
    });
  });

  app.get('/tools/speed-test', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'speed-test',
      activePage: 'tool-speed-test',
      activeTab: '',
      pageTitle: 'Internet Speed Test',
      pageHeading: 'Internet Speed Test',
      pageSubheading: 'Ukur performa koneksi internet Anda: Download, Upload, Latensi (Ping), dan Jitter.'
    });
  });

  app.get('/tools/subnet-calculator', (req, res) => {
    res.render('tools', {
      user: req.session.user || null,
      activeTool: 'subnet-calculator',
      activePage: 'tool-subnet-calc',
      activeTab: '',
      pageTitle: 'IP Subnet Calculator',
      pageHeading: 'IP Subnet & CIDR Calculator',
      pageSubheading: 'Hitung subnet mask, network address, broadcast, usable host range, dan subnet bitmap.'
    });
  });

  const dnsPromises = require('dns').promises;
  const tls = require('tls');

  app.get('/api/tools/dns-lookup', async (req, res) => {
    try {
      let domain = (req.query.domain || '').trim().toLowerCase();
      domain = domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/:\d+$/, '');
      if (!domain) return res.status(400).json({ success: false, error: 'Domain tidak boleh kosong.' });

      const type = (req.query.type || 'ALL').toUpperCase();
      const records = {};

      const fetchRecord = async (fn, key) => {
        try {
          records[key] = await fn(domain);
        } catch (e) {
          records[key] = [];
        }
      };

      const tasks = [];
      if (type === 'ALL' || type === 'A') tasks.push(fetchRecord(d => dnsPromises.resolve4(d), 'A'));
      if (type === 'ALL' || type === 'AAAA') tasks.push(fetchRecord(d => dnsPromises.resolve6(d), 'AAAA'));
      if (type === 'ALL' || type === 'MX') tasks.push(fetchRecord(d => dnsPromises.resolveMx(d), 'MX'));
      if (type === 'ALL' || type === 'TXT') tasks.push(fetchRecord(d => dnsPromises.resolveTxt(d).then(r => r.map(c => c.join(' '))), 'TXT'));
      if (type === 'ALL' || type === 'CNAME') tasks.push(fetchRecord(d => dnsPromises.resolveCname(d), 'CNAME'));
      if (type === 'ALL' || type === 'NS') tasks.push(fetchRecord(d => dnsPromises.resolveNs(d), 'NS'));
      if (type === 'ALL' || type === 'SOA') tasks.push(fetchRecord(d => dnsPromises.resolveSoa(d).then(r => [r]), 'SOA'));
      if (type === 'ALL' || type === 'CAA') tasks.push(fetchRecord(d => dnsPromises.resolveCaa(d), 'CAA'));

      await Promise.all(tasks);

      const hasAny = Object.values(records).some(arr => arr && arr.length > 0);
      res.json({
        success: true,
        domain,
        type,
        hasRecords: hasAny,
        records
      });
    } catch (err) {
      res.status(500).json({ success: false, error: 'Gagal melakukan DNS Lookup: ' + err.message });
    }
  });

  app.get('/api/tools/dns-propagation', async (req, res) => {
    try {
      let domain = (req.query.domain || '').trim().toLowerCase();
      domain = domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/:\d+$/, '');
      if (!domain) return res.status(400).json({ success: false, error: 'Domain tidak boleh kosong.' });

      const type = (req.query.type || 'A').toUpperCase();

      const servers = [
        { name: 'Google DNS', ip: '8.8.8.8', location: 'Global Anycast', flag: '🇺🇸' },
        { name: 'Cloudflare', ip: '1.1.1.1', location: 'Global Anycast', flag: '⚡' },
        { name: 'Quad9', ip: '9.9.9.9', location: 'Zurich / Global', flag: '🛡️' },
        { name: 'Cisco OpenDNS', ip: '208.67.222.222', location: 'Anycast Tier-1', flag: '🌐' },
        { name: 'AdGuard DNS', ip: '94.140.14.14', location: 'Cyprus / EU', flag: '🛡️' },
        { name: 'Alibaba Cloud', ip: '223.5.5.5', location: 'Hangzhou / Asia', flag: '🇨🇳' },
        { name: 'DNS.WATCH', ip: '84.200.69.80', location: 'Frankfurt / EU', flag: '🇩🇪' },
        { name: 'Level3 / Lumen', ip: '4.2.2.1', location: 'US Anycast', flag: '🇺🇸' }
      ];

      const results = await Promise.all(servers.map(async s => {
        const start = Date.now();
        try {
          const resolver = new dnsPromises.Resolver({ timeout: 2500, tries: 1 });
          resolver.setServers([s.ip]);
          let records = [];
          if (type === 'A') records = await resolver.resolve4(domain);
          else if (type === 'AAAA') records = await resolver.resolve6(domain);
          else if (type === 'MX') records = (await resolver.resolveMx(domain)).map(m => `${m.exchange} (Prio ${m.priority})`);
          else if (type === 'NS') records = await resolver.resolveNs(domain);
          else if (type === 'CNAME') records = await resolver.resolveCname(domain);
          else if (type === 'TXT') records = (await resolver.resolveTxt(domain)).map(t => t.join(' '));
          else records = await resolver.resolve4(domain);

          const latencyMs = Date.now() - start;
          return {
            ...s,
            status: records.length > 0 ? 'OK' : 'NODATA',
            records,
            latencyMs
          };
        } catch (e) {
          const latencyMs = Date.now() - start;
          return {
            ...s,
            status: e.code === 'ETIMEOUT' ? 'TIMEOUT' : 'NODATA',
            records: [],
            latencyMs,
            error: e.code || e.message
          };
        }
      }));

      res.json({ success: true, domain, type, results });
    } catch (err) {
      res.status(500).json({ success: false, error: 'Gagal mengecek propagasi DNS: ' + err.message });
    }
  });

  app.get('/api/tools/http-headers', async (req, res) => {
    try {
      let rawUrl = (req.query.url || '').trim();
      if (!rawUrl) return res.status(400).json({ success: false, error: 'URL website tidak boleh kosong.' });
      if (!/^https?:\/\//i.test(rawUrl)) rawUrl = 'https://' + rawUrl;

      const method = (req.query.method || 'GET').toUpperCase() === 'HEAD' ? 'HEAD' : 'GET';
      const parsed = new URL(rawUrl);

      const start = Date.now();
      const response = await fetch(parsed.toString(), {
        method,
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Nero-Bot-Network/1.0',
          'Accept': '*/*'
        },
        signal: AbortSignal.timeout(9000)
      });
      const latencyMs = Date.now() - start;

      const headersList = [];
      const headersMap = {};
      for (const [key, value] of response.headers.entries()) {
        headersList.push({ name: key, value });
        headersMap[key.toLowerCase()] = value;
      }

      const securityHeaders = [
        {
          key: 'strict-transport-security',
          name: 'Strict-Transport-Security (HSTS)',
          present: !!headersMap['strict-transport-security'],
          value: headersMap['strict-transport-security'] || null,
          importance: 'Kritis - Enkripsi HTTPS wajib'
        },
        {
          key: 'content-security-policy',
          name: 'Content-Security-Policy (CSP)',
          present: !!headersMap['content-security-policy'],
          value: headersMap['content-security-policy'] || null,
          importance: 'Kritis - Mencegah XSS & Script Injection'
        },
        {
          key: 'x-frame-options',
          name: 'X-Frame-Options',
          present: !!headersMap['x-frame-options'],
          value: headersMap['x-frame-options'] || null,
          importance: 'Tinggi - Proteksi Clickjacking'
        },
        {
          key: 'x-content-type-options',
          name: 'X-Content-Type-Options',
          present: !!headersMap['x-content-type-options'],
          value: headersMap['x-content-type-options'] || null,
          importance: 'Tinggi - Mencegah MIME sniffing'
        },
        {
          key: 'referrer-policy',
          name: 'Referrer-Policy',
          present: !!headersMap['referrer-policy'],
          value: headersMap['referrer-policy'] || null,
          importance: 'Sedang - Kontrol kebocoran URL referrer'
        },
        {
          key: 'permissions-policy',
          name: 'Permissions-Policy',
          present: !!headersMap['permissions-policy'],
          value: headersMap['permissions-policy'] || null,
          importance: 'Sedang - Proteksi izin fitur browser'
        }
      ];

      const passCount = securityHeaders.filter(s => s.present).length;
      let securityGrade = 'F';
      if (passCount >= 5) securityGrade = 'A+';
      else if (passCount === 4) securityGrade = 'A';
      else if (passCount === 3) securityGrade = 'B';
      else if (passCount === 2) securityGrade = 'C';
      else if (passCount === 1) securityGrade = 'D';

      res.json({
        success: true,
        url: response.url || parsed.toString(),
        status: response.status,
        statusText: response.statusText,
        protocol: parsed.protocol,
        latencyMs,
        headers: headersList,
        securityGrade,
        securityHeaders,
        passCount,
        totalSecurity: securityHeaders.length
      });
    } catch (err) {
      res.status(500).json({ success: false, error: 'Gagal mengambil HTTP headers: ' + err.message });
    }
  });

  app.get('/api/tools/ssl-checker', async (req, res) => {
    try {
      let host = (req.query.host || req.query.domain || '').trim().toLowerCase();
      host = host.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
      let port = 443;
      if (host.includes(':')) {
        const parts = host.split(':');
        host = parts[0];
        port = parseInt(parts[1]) || 443;
      }
      if (!host) return res.status(400).json({ success: false, error: 'Hostname tidak boleh kosong.' });

      let responded = false;
      const sendResp = (status, payload) => {
        if (responded || res.headersSent) return;
        responded = true;
        try { socket.destroy(); } catch (e) {}
        res.status(status).json(payload);
      };

      const socket = tls.connect({
        host,
        port,
        servername: host,
        rejectUnauthorized: false,
        timeout: 6000
      }, () => {
        try {
          const cert = socket.getPeerCertificate(true);
          const authorized = socket.authorized;
          const authError = socket.authorizationError;
          const protocol = socket.getProtocol();
          const cipher = socket.getCipher();

          if (!cert || !cert.valid_to) {
            return sendResp(400, { success: false, error: 'Tidak dapat membaca sertifikat SSL dari host ini.' });
          }

          const validTo = new Date(cert.valid_to);
          const now = new Date();
          const diffMs = validTo.getTime() - now.getTime();
          const daysRemaining = Math.floor(diffMs / (1000 * 60 * 60 * 24));
          const isExpired = daysRemaining < 0;

          let sans = [];
          if (cert.subjectaltname) {
            sans = cert.subjectaltname.split(',').map(s => s.trim().replace(/^DNS:/, ''));
          }

          sendResp(200, {
            success: true,
            host,
            port,
            valid: authorized && !isExpired,
            isExpired,
            daysRemaining,
            authorized,
            authError: authError ? String(authError) : null,
            protocol,
            cipher: cipher ? cipher.name : null,
            subject: cert.subject ? {
              CN: cert.subject.CN || host,
              O: cert.subject.O || '-',
              C: cert.subject.C || '-'
            } : {},
            issuer: cert.issuer ? {
              O: cert.issuer.O || cert.issuer.CN || '-',
              CN: cert.issuer.CN || '-',
              C: cert.issuer.C || '-'
            } : {},
            validFrom: cert.valid_from,
            validTo: cert.valid_to,
            serialNumber: cert.serialNumber,
            fingerprint256: cert.fingerprint256 || cert.fingerprint,
            sans
          });
        } catch (parseErr) {
          sendResp(500, { success: false, error: 'Gagal memproses sertifikat: ' + parseErr.message });
        }
      });

      socket.on('error', (err) => {
        sendResp(500, { success: false, error: 'Koneksi TLS gagal: ' + err.message });
      });

      socket.on('timeout', () => {
        sendResp(500, { success: false, error: 'Waktu koneksi SSL habis (timeout 6 detik).' });
      });
    } catch (err) {
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: 'Gagal mengecek sertifikat SSL: ' + err.message });
      }
    }
  });

  app.get('/api/tools/speed-test/ping', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.status(200).send('pong');
  });

  app.get('/api/tools/speed-test/download', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Content-Type', 'application/octet-stream');
    const sizeMb = Math.min(Math.max(parseInt(req.query.sizeMb) || 4, 1), 25);
    const chunk = Buffer.alloc(64 * 1024, 0x41);
    const totalChunks = (sizeMb * 1024 * 1024) / chunk.length;
    res.setHeader('Content-Length', sizeMb * 1024 * 1024);
    for (let i = 0; i < totalChunks; i++) {
      res.write(chunk);
    }
    res.end();
  });

  app.post('/api/tools/speed-test/upload', (req, res) => {
    let received = 0;
    const start = Date.now();
    req.on('data', chunk => { received += chunk.length; });
    req.on('end', () => {
      const durationMs = Date.now() - start;
      res.setHeader('Cache-Control', 'no-store');
      res.json({ success: true, bytesReceived: received, durationMs });
    });
  });

  const cryptoModule = require('crypto');

  const HASH_COMMON_WORDS = [
    'password', '123456', '12345678', '123456789', 'admin', 'qwerty', '12345', '1234',
    'iloveyou', 'secret', 'welcome', 'root', 'toor', 'monkey', 'dragon', 'football',
    'letmein', 'master', 'sunshine', 'princess', 'solo', 'starwars', 'access', 'nero',
    'nerobot', 'discord', 'administrator', 'pass123', 'p@ssword', 'test', 'testing',
    'hello', 'world', 'helloworld', 'login', 'security', 'secure', 'crypto', 'shadow',
    'superman', 'batman', 'matrix', 'default', 'guest', 'user', 'moderator', 'system',
    'database', 'server', 'internet', 'network', 'wifi', 'router', 'changeit', 'hunter2',
    '000000', '111111', '666666', '888888', '999999', '123123', 'abc123', 'password123',
    'Admin123', 'P@ssw0rd', 'Root123', 'Secret123', 'Indonesia', 'jakarta', 'merdeka'
  ];

  app.post('/api/crypto/text', (req, res) => {
    try {
      const { algorithm = 'aes-256-gcm', mode = 'encrypt', text = '', password = '', publicKey = '', privateKey = '' } = req.body || {};
      if (!text) return res.status(400).json({ success: false, error: 'Teks input tidak boleh kosong.' });

      const startTime = process.hrtime.bigint();

      if (algorithm === 'aes-256-gcm') {
        if (!password) return res.status(400).json({ success: false, error: 'Password / Passphrase diperlukan untuk AES-256-GCM.' });

        if (mode === 'encrypt') {
          const salt = cryptoModule.randomBytes(16);
          const iv = cryptoModule.randomBytes(12);
          const key = cryptoModule.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
          const cipher = cryptoModule.createCipheriv('aes-256-gcm', key, iv);
          let enc = cipher.update(text, 'utf8', 'hex');
          enc += cipher.final('hex');
          const tag = cipher.getAuthTag();
          const combined = salt.toString('hex') + ':' + iv.toString('hex') + ':' + tag.toString('hex') + ':' + enc;
          const durationMs = Number(process.hrtime.bigint() - startTime) / 1000000;

          return res.json({
            success: true,
            algorithm: 'AES-256-GCM',
            mode: 'encrypt',
            ciphertext: enc,
            salt: salt.toString('hex'),
            iv: iv.toString('hex'),
            tag: tag.toString('hex'),
            combined,
            durationMs: durationMs.toFixed(2)
          });
        } else {

          let saltHex, ivHex, tagHex, encHex;
          const parts = text.trim().split(':');
          if (parts.length === 4) {
            [saltHex, ivHex, tagHex, encHex] = parts;
          } else {
            return res.status(400).json({ success: false, error: 'Format ciphertext tidak valid. Gunakan format salt:iv:tag:ciphertext' });
          }

          const salt = Buffer.from(saltHex, 'hex');
          const iv = Buffer.from(ivHex, 'hex');
          const tag = Buffer.from(tagHex, 'hex');
          const key = cryptoModule.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
          const decipher = cryptoModule.createDecipheriv('aes-256-gcm', key, iv);
          decipher.setAuthTag(tag);
          let dec = decipher.update(encHex, 'hex', 'utf8');
          dec += decipher.final('utf8');
          const durationMs = Number(process.hrtime.bigint() - startTime) / 1000000;

          return res.json({
            success: true,
            algorithm: 'AES-256-GCM',
            mode: 'decrypt',
            plaintext: dec,
            durationMs: durationMs.toFixed(2)
          });
        }
      } else if (algorithm === 'chacha20-poly1305') {
        if (!password) return res.status(400).json({ success: false, error: 'Password diperlukan untuk ChaCha20-Poly1305.' });

        if (mode === 'encrypt') {
          const salt = cryptoModule.randomBytes(16);
          const nonce = cryptoModule.randomBytes(12);
          const key = cryptoModule.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
          const cipher = cryptoModule.createCipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 });
          let enc = cipher.update(text, 'utf8', 'hex');
          enc += cipher.final('hex');
          const tag = cipher.getAuthTag();
          const combined = salt.toString('hex') + ':' + nonce.toString('hex') + ':' + tag.toString('hex') + ':' + enc;
          const durationMs = Number(process.hrtime.bigint() - startTime) / 1000000;

          return res.json({
            success: true,
            algorithm: 'ChaCha20-Poly1305',
            mode: 'encrypt',
            ciphertext: enc,
            salt: salt.toString('hex'),
            nonce: nonce.toString('hex'),
            tag: tag.toString('hex'),
            combined,
            durationMs: durationMs.toFixed(2)
          });
        } else {

          const parts = text.trim().split(':');
          if (parts.length !== 4) {
            return res.status(400).json({ success: false, error: 'Format ciphertext tidak valid. Gunakan format salt:nonce:tag:ciphertext' });
          }
          const [saltHex, nonceHex, tagHex, encHex] = parts;
          const salt = Buffer.from(saltHex, 'hex');
          const nonce = Buffer.from(nonceHex, 'hex');
          const tag = Buffer.from(tagHex, 'hex');
          const key = cryptoModule.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
          const decipher = cryptoModule.createDecipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 });
          decipher.setAuthTag(tag);
          let dec = decipher.update(encHex, 'hex', 'utf8');
          dec += decipher.final('utf8');
          const durationMs = Number(process.hrtime.bigint() - startTime) / 1000000;

          return res.json({
            success: true,
            algorithm: 'ChaCha20-Poly1305',
            mode: 'decrypt',
            plaintext: dec,
            durationMs: durationMs.toFixed(2)
          });
        }
      } else if (algorithm === 'rsa') {
        if (mode === 'encrypt') {
          if (!publicKey) return res.status(400).json({ success: false, error: 'RSA Public Key (PEM) diperlukan untuk enkripsi.' });

          const buffer = Buffer.from(text, 'utf8');
          let resultBase64 = '';
          let isEnvelope = false;

          if (buffer.length <= 190) {
            const enc = cryptoModule.publicEncrypt({
              key: publicKey,
              padding: cryptoModule.constants.RSA_PKCS1_OAEP_PADDING,
              oaepHash: 'sha256'
            }, buffer);
            resultBase64 = enc.toString('base64');
          } else {

            isEnvelope = true;
            const aesKey = cryptoModule.randomBytes(32);
            const iv = cryptoModule.randomBytes(12);
            const cipher = cryptoModule.createCipheriv('aes-256-gcm', aesKey, iv);
            let encPayload = cipher.update(buffer);
            encPayload = Buffer.concat([encPayload, cipher.final()]);
            const tag = cipher.getAuthTag();

            const encKey = cryptoModule.publicEncrypt({
              key: publicKey,
              padding: cryptoModule.constants.RSA_PKCS1_OAEP_PADDING,
              oaepHash: 'sha256'
            }, aesKey);

            const envelope = JSON.stringify({
              mode: 'envelope',
              encKey: encKey.toString('base64'),
              iv: iv.toString('base64'),
              tag: tag.toString('base64'),
              data: encPayload.toString('base64')
            });
            resultBase64 = Buffer.from(envelope).toString('base64');
          }

          const durationMs = Number(process.hrtime.bigint() - startTime) / 1000000;
          return res.json({
            success: true,
            algorithm: 'RSA-OAEP' + (isEnvelope ? ' + AES-256 Hybrid' : ''),
            mode: 'encrypt',
            ciphertext: resultBase64,
            isEnvelope,
            durationMs: durationMs.toFixed(2)
          });
        } else {

          if (!privateKey) return res.status(400).json({ success: false, error: 'RSA Private Key (PEM) diperlukan untuk dekripsi.' });

          let isEnvelope = false;
          let envelopeObj = null;
          try {
            const raw = Buffer.from(text.trim(), 'base64').toString('utf8');
            if (raw.startsWith('{') && raw.includes('"encKey"')) {
              envelopeObj = JSON.parse(raw);
              if (envelopeObj.mode === 'envelope') isEnvelope = true;
            }
          } catch (e) {}

          let decryptedText = '';
          if (isEnvelope && envelopeObj) {
            const aesKey = cryptoModule.privateDecrypt({
              key: privateKey,
              padding: cryptoModule.constants.RSA_PKCS1_OAEP_PADDING,
              oaepHash: 'sha256'
            }, Buffer.from(envelopeObj.encKey, 'base64'));

            const decipher = cryptoModule.createDecipheriv('aes-256-gcm', aesKey, Buffer.from(envelopeObj.iv, 'base64'));
            decipher.setAuthTag(Buffer.from(envelopeObj.tag, 'base64'));
            let dec = decipher.update(Buffer.from(envelopeObj.data, 'base64'), null, 'utf8');
            dec += decipher.final('utf8');
            decryptedText = dec;
          } else {
            const decrypted = cryptoModule.privateDecrypt({
              key: privateKey,
              padding: cryptoModule.constants.RSA_PKCS1_OAEP_PADDING,
              oaepHash: 'sha256'
            }, Buffer.from(text.trim(), 'base64'));
            decryptedText = decrypted.toString('utf8');
          }

          const durationMs = Number(process.hrtime.bigint() - startTime) / 1000000;
          return res.json({
            success: true,
            algorithm: 'RSA-OAEP',
            mode: 'decrypt',
            plaintext: decryptedText,
            durationMs: durationMs.toFixed(2)
          });
        }
      } else {
        return res.status(400).json({ success: false, error: 'Algoritma tidak didukung.' });
      }
    } catch (err) {
      res.status(500).json({
        success: false,
        error: 'Operasi kriptografi gagal: ' + (err.message.includes('bad decrypt') || err.message.includes('auth tag') ? 'Password salah atau data terkorupsi / dimanipulasi.' : err.message)
      });
    }
  });

  app.post('/api/crypto/rsa-generate', (req, res) => {
    try {
      const bits = parseInt(req.body.bits) === 4096 ? 4096 : 2048;
      cryptoModule.generateKeyPair('rsa', {
        modulusLength: bits,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
      }, (err, publicKey, privateKey) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.json({
          success: true,
          bits,
          format: 'PKCS#8 / SPKI PEM',
          publicKey,
          privateKey
        });
      });
    } catch (err) {
      res.status(500).json({ success: false, error: 'Gagal membuat pasangan kunci RSA: ' + err.message });
    }
  });

  app.post('/api/crypto/hash', (req, res) => {
    try {
      const { text = '', secret = '' } = req.body || {};
      if (typeof text !== 'string') return res.status(400).json({ success: false, error: 'Teks input diperlukan.' });

      const algos = ['md5', 'sha1', 'sha256', 'sha512', 'sha3-256', 'sha3-512', 'ripemd160'];
      const results = {};

      for (const algo of algos) {
        if (secret) {
          results[algo] = cryptoModule.createHmac(algo.replace('-', ''), secret).update(text, 'utf8').digest('hex');
        } else {
          results[algo] = cryptoModule.createHash(algo).update(text, 'utf8').digest('hex');
        }
      }

      res.json({
        success: true,
        isHmac: Boolean(secret),
        textLength: text.length,
        hashes: results
      });
    } catch (err) {
      res.status(500).json({ success: false, error: 'Gagal menghitung hash: ' + err.message });
    }
  });

  app.post('/api/crypto/hash-lookup', (req, res) => {
    try {
      const rawHash = (req.body.hash || '').trim().toLowerCase();
      if (!rawHash) return res.status(400).json({ success: false, error: 'Nilai hash tidak boleh kosong.' });

      const len = rawHash.length;
      const isHex = /^[0-9a-f]+$/i.test(rawHash);
      const candidates = [];

      if (rawHash.startsWith('$2a$') || rawHash.startsWith('$2b$') || rawHash.startsWith('$2y$')) {
        candidates.push({ name: 'bcrypt', confidence: 'Tinggi (99%)', category: 'Password KDF' });
      } else if (rawHash.startsWith('$argon2id$') || rawHash.startsWith('$argon2i$')) {
        candidates.push({ name: 'Argon2', confidence: 'Tinggi (99%)', category: 'Memory-Hard KDF' });
      } else if (isHex) {
        if (len === 32) {
          candidates.push({ name: 'MD5', confidence: 'Sangat Tinggi (90%)', category: 'Legacy Hash' });
          candidates.push({ name: 'NTLM', confidence: 'Sedang (60%)', category: 'Windows Auth Hash' });
          candidates.push({ name: 'MD4', confidence: 'Rendah (30%)', category: 'Legacy Hash' });
        } else if (len === 40) {
          candidates.push({ name: 'SHA-1', confidence: 'Sangat Tinggi (90%)', category: 'Standard Hash' });
          candidates.push({ name: 'RIPEMD-160', confidence: 'Sedang (50%)', category: 'Cryptographic Hash' });
        } else if (len === 56) {
          candidates.push({ name: 'SHA-224', confidence: 'Tinggi (85%)', category: 'SHA-2 Family' });
          candidates.push({ name: 'SHA3-224', confidence: 'Sedang (50%)', category: 'SHA-3 Family' });
        } else if (len === 64) {
          candidates.push({ name: 'SHA-256', confidence: 'Sangat Tinggi (95%)', category: 'Modern Standard' });
          candidates.push({ name: 'SHA3-256', confidence: 'Tinggi (70%)', category: 'Keccak Family' });
          candidates.push({ name: 'BLAKE2s', confidence: 'Sedang (40%)', category: 'High Speed Hash' });
        } else if (len === 96) {
          candidates.push({ name: 'SHA-384', confidence: 'Tinggi (90%)', category: 'SHA-2 Family' });
          candidates.push({ name: 'SHA3-384', confidence: 'Sedang (50%)', category: 'SHA-3 Family' });
        } else if (len === 128) {
          candidates.push({ name: 'SHA-512', confidence: 'Sangat Tinggi (95%)', category: 'Modern Standard' });
          candidates.push({ name: 'SHA3-512', confidence: 'Tinggi (70%)', category: 'Keccak Family' });
          candidates.push({ name: 'Whirlpool', confidence: 'Rendah (30%)', category: 'Wide-Pipe Hash' });
        } else {
          candidates.push({ name: 'Unknown Hex (' + len + ' Karakter)', confidence: 'Rendah', category: 'Custom / Salted' });
        }
      } else {
        candidates.push({ name: 'Non-Hex Format', confidence: 'Rendah', category: 'Base64 / Salted String' });
      }

      let matchedWord = null;
      let matchedAlgo = null;

      if (isHex && [32, 40, 64, 128].includes(len)) {
        const testAlgos = len === 32 ? ['md5'] : (len === 40 ? ['sha1', 'ripemd160'] : (len === 64 ? ['sha256', 'sha3-256'] : ['sha512', 'sha3-512']));

        for (const word of HASH_COMMON_WORDS) {
          for (const algo of testAlgos) {
            try {
              const h = cryptoModule.createHash(algo).update(word, 'utf8').digest('hex');
              if (h === rawHash) {
                matchedWord = word;
                matchedAlgo = algo.toUpperCase();
                break;
              }
            } catch (e) {}
          }
          if (matchedWord) break;
        }
      }

      res.json({
        success: true,
        hash: rawHash,
        length: len,
        isHex,
        candidates,
        reversed: Boolean(matchedWord),
        plaintext: matchedWord,
        matchedAlgorithm: matchedAlgo,
        dictionaryChecked: HASH_COMMON_WORDS.length
      });
    } catch (err) {
      res.status(500).json({ success: false, error: 'Gagal menganalisis hash: ' + err.message });
    }
  });

  app.get('/listserver', requireLogin, async (req, res) => {
    try {
      const isBotOwner = req.session.user.discordId === client.config.ownerId;
      let serversData = [];

      if (isBotOwner || req.session.user.role === 'admin') {
          serversData = client.guilds.cache.map(guild => ({
              guildId: guild.id,
              name: guild.name,
              icon: guild.iconURL({ extension: 'png' })
          }));
      } else {
          const dbServers = await webDb.getServersByOwner(req.session.user.discordId);
          const dbGuildIds = dbServers.map(s => s.guildId);
          const botGuildsUserOwns = client.guilds.cache.filter(g => g.ownerId === req.session.user.discordId);

          const allGuildIds = new Set([...dbGuildIds, ...botGuildsUserOwns.map(g => g.id)]);

          allGuildIds.forEach(guildId => {
              const guild = client.guilds.cache.get(guildId);
              serversData.push({
                  guildId: guildId,
                  name: guild ? guild.name : 'Unknown Server',
                  icon: guild ? guild.iconURL({ extension: 'png' }) : null
              });
          });
      }

      const config = require('../config.js');
      const settings = await webDb.getSystemSettings();
      res.render('listserver', {
        user: req.session.user,
        servers: serversData,
        page: 'servers',
        version: config.version || '2.0.0',
        siteName: config.siteName || 'Nero Bot',
        settings
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Error loading servers');
    }
  });

  app.get('/servers', (req, res) => {
    res.redirect('/listserver');
  });

  app.get('/dashboard', requireLogin, async (req, res) => {
    try {
      const isBotOwner = req.session.user.discordId === client.config.ownerId;
      let serversData = [];

      if (isBotOwner || req.session.user.role === 'admin') {
          serversData = client.guilds.cache.map(guild => ({
              guildId: guild.id,
              name: guild.name,
              icon: guild.iconURL({ extension: 'png' })
          }));
      } else {
          const dbServers = await webDb.getServersByOwner(req.session.user.discordId);
          const dbGuildIds = dbServers.map(s => s.guildId);
          const botGuildsUserOwns = client.guilds.cache.filter(g => g.ownerId === req.session.user.discordId);

          const allGuildIds = new Set([...dbGuildIds, ...botGuildsUserOwns.map(g => g.id)]);

          allGuildIds.forEach(guildId => {
              const guild = client.guilds.cache.get(guildId);
              serversData.push({
                  guildId: guildId,
                  name: guild ? guild.name : 'Unknown Server',
                  icon: guild ? guild.iconURL({ extension: 'png' }) : null
              });
          });
      }

      const totalServers = client.guilds.cache.size;
      const totalMembers = client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0);
      const totalCommands = client.commands.size;
      const settings = await webDb.getSystemSettings();

      let apiStats = { hits: 0, limit: 100, remaining: 100, apiKey: '', isUnlimited: false, unlimitedUntil: null };
      try {
        const dbUser = await webDb.getUser(req.session.user.username);
        if (dbUser) {
          const isUnlimited = (dbUser.apiLimit === -1) || (dbUser.apiUnlimitedUntil && new Date(dbUser.apiUnlimitedUntil).getTime() > Date.now());
          apiStats = {
            hits: dbUser.apiHits || 0,
            limit: isUnlimited ? 'Unlimited' : (dbUser.apiLimit || 100),
            remaining: isUnlimited ? 'Unlimited' : Math.max(0, (dbUser.apiLimit || 100) - (dbUser.apiHits || 0)),
            isUnlimited,
            unlimitedUntil: dbUser.apiUnlimitedUntil || null,
            apiKey: dbUser.apiKey || ''
          };
          req.session.user.apiKey = dbUser.apiKey;
          req.session.user.apiLimit = dbUser.apiLimit;
          req.session.user.apiUnlimitedUntil = dbUser.apiUnlimitedUntil;
        }
      } catch (e) {}

      res.render('dashboard', {
          user: req.session.user,
          servers: serversData,
          client,
          stats: {
              servers: totalServers,
              users: totalMembers,
              commands: totalCommands
          },
          apiStats,
          settings
      });
    } catch (err) {
      console.error(err);
      res.send('Terjadi kesalahan');
    }
  });

  app.get('/server/:id', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    try {
      let config = await webDb.getGuildConfig(guildId);
      if (!config) {
        config = {
          guildId,
          welcomeChannelId: '',
          welcomeBackgroundUrl: '',
          welcomeMessage: '',
          welcomeFont: 'Plus Jakarta Sans',
          colorOverlayMain: '#1A1C20',
          colorOverlayBorder: '#2b2d31',
          colorBand: '#111214',
          colorTextWelcome: '#ffffff',
          colorTextUsername: '#ffffff',
          colorTextMemberCount: '#ffffff',
          colorTextGuildName: '#ffffff',
          colorBorderGuildIconOuter: '#111214',
          announcementJoin: 0,
          announcementLeave: 0,
          announcementBan: 0,
          announcementBoost: 0,
          announcementChannelId: '',
          announcementFont: 'Inter',
          botBio: ''
        };
      }

      if (config.ownerId !== req.session.user.discordId && req.session.user.role !== 'admin') {
        return res.status(403).send('Forbidden');
      }

      const guild = client.guilds.cache.get(guildId);
      if (!guild) return res.send('Bot tidak ada di server tersebut.');

      await guild.channels.fetch().catch(() => {});

      const { ChannelType } = require('discord.js');
      const botMember = await guild.members.fetchMe().catch(() => null);

      const categories = guild.channels.cache
        .filter(c => c.type === ChannelType.GuildCategory)
        .sort((a, b) => a.position - b.position)
        .map(c => ({
          id: c.id,
          name: c.name,
          position: c.position,
          channels: guild.channels.cache
            .filter(ch => ch.parentId === c.id)
            .sort((a, b) => a.position - b.position)
            .map(ch => ({
              id: ch.id,
              name: ch.name,
              type: ch.type,
              position: ch.position,
              isText: ch.isTextBased(),
              isVoice: ch.isVoiceBased()
            }))
        }));

      const unparentedChannels = guild.channels.cache
        .filter(c => !c.parentId && c.type !== ChannelType.GuildCategory)
        .sort((a, b) => a.position - b.position)
        .map(ch => ({
          id: ch.id,
          name: ch.name,
          type: ch.type,
          position: ch.position,
          isText: ch.isTextBased(),
          isVoice: ch.isVoiceBased()
        }));

      const textChannels = guild.channels.cache
        .filter(c => c.isTextBased())
        .sort((a, b) => a.position - b.position)
        .map(c => ({ id: c.id, name: c.name }));

      await guild.roles.fetch().catch(() => {});
      const roles = guild.roles.cache
        .filter(r => !r.managed && r.id !== guild.id)
        .sort((a, b) => b.position - a.position)
        .map(r => ({ id: r.id, name: r.name, color: r.hexColor }));

      const { PermissionFlagsBits } = require('discord.js');
      const hasManageChannels = botMember
        ? (botMember.permissions.has(PermissionFlagsBits.ManageChannels) || botMember.permissions.has(PermissionFlagsBits.Administrator))
        : false;
      const hasManageRoles = botMember
        ? (botMember.permissions.has(PermissionFlagsBits.ManageRoles) || botMember.permissions.has(PermissionFlagsBits.Administrator))
        : false;

      const tab = req.query.tab || 'welcome';
      const success = req.query.success || null;
      const error = req.query.error || null;

      res.render('server', {
        user: req.session.user,
        config,
        guild,
        categories,
        unparentedChannels,
        channels: textChannels,
        roles,
        botMember,
        hasManageChannels,
        hasManageRoles,
        currentTab: tab,
        success,
        error
      });
    } catch (err) {
      console.error(err);
      res.send('Terjadi kesalahan');
    }
  });

  app.post('/server/:id', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    try {
      let config = await webDb.getGuildConfig(guildId);
      if (config && config.ownerId !== req.session.user.discordId && req.session.user.role !== 'admin') {
        return res.status(403).send('Forbidden');
      }

      await webDb.saveGuildConfig(guildId, req.body);
      res.redirect(`/server/${guildId}?tab=welcome&success=Pengaturan welcome berhasil disimpan!`);
    } catch (err) {
      console.error(err);
      res.redirect(`/server/${guildId}?tab=welcome&error=Gagal menyimpan pengaturan welcome.`);
    }
  });

  app.post('/server/:id/bot', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    try {
      let config = await webDb.getGuildConfig(guildId);
      if (config && config.ownerId !== req.session.user.discordId && req.session.user.role !== 'admin') {
        return res.status(403).send('Forbidden');
      }

      const guild = client.guilds.cache.get(guildId);
      if (guild) {
        const botMember = await guild.members.fetchMe().catch(() => null);
        if (botMember && req.body.botNickname !== undefined) {
          const newNick = req.body.botNickname.trim();
          await botMember.setNickname(newNick || null).catch((e) => {
            console.warn('[BOT NICKNAME UPDATE ERROR]:', e.message);
          });
        }
      }

      await webDb.saveGuildConfig(guildId, { botBio: req.body.botBio || '' });
      res.redirect(`/server/${guildId}?tab=bot&success=Profil & Nama Bot berhasil diperbarui!`);
    } catch (err) {
      console.error(err);
      res.redirect(`/server/${guildId}?tab=bot&error=Gagal memperbarui bot: ${err.message}`);
    }
  });

  app.post('/server/:id/announcement', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    try {
      let config = await webDb.getGuildConfig(guildId);
      if (config && config.ownerId !== req.session.user.discordId && req.session.user.role !== 'admin') {
        return res.status(403).send('Forbidden');
      }

      const announcementJoin = req.body.announcementJoin ? 1 : 0;
      const announcementLeave = req.body.announcementLeave ? 1 : 0;
      const announcementBan = req.body.announcementBan ? 1 : 0;
      const announcementBoost = req.body.announcementBoost ? 1 : 0;
      const announcementChannelId = req.body.announcementChannelId || '';
      const announcementFont = req.body.announcementFont || 'Inter';

      await webDb.saveGuildConfig(guildId, {
        announcementJoin,
        announcementLeave,
        announcementBan,
        announcementBoost,
        announcementChannelId,
        announcementFont
      });

      if (req.body.action === 'send' && req.body.announcementMessage && announcementChannelId) {
        const guild = client.guilds.cache.get(guildId);
        if (guild) {
          const targetCh = guild.channels.cache.get(announcementChannelId);
          if (targetCh && targetCh.isTextBased()) {
            let rawText = req.body.announcementMessage ? req.body.announcementMessage.replace(/\r\n/g, '\n') : '';
            let text = rawText;
            if (announcementFont === 'Space Grotesk' || announcementFont === 'Small Caps') {
              const { toSmallCaps } = require('../utils/format');
              const parts = rawText.split(/(<a?:.+?:\d+>|https?:\/\/\S+)/g);
              text = parts.map(part => {
                if (/^<a?:.+?:\d+>$/.test(part) || /^https?:\/\/\S+$/.test(part)) return part;
                return toSmallCaps(part);
              }).join('');
            }
            await targetCh.send({
              content: `ÃƒÂ°Ã…Â¸Ã¢â‚¬Å“Ã‚Â¢ **ÃƒÂ£Ã¢â€šÂ¬Ã…â€™ ÃƒÂ¡Ã‚Â´Ã‹Å“ÃƒÂ¡Ã‚Â´Ã¢â‚¬Â¡Ãƒâ€°Ã‚Â´Ãƒâ€°Ã‚Â¢ÃƒÂ¡Ã‚Â´Ã…â€œÃƒÂ¡Ã‚Â´Ã‚ÂÃƒÂ¡Ã‚Â´Ã…â€œÃƒÂ¡Ã‚Â´Ã‚ÂÃƒÂ¡Ã‚Â´Ã¢â€šÂ¬Ãƒâ€°Ã‚Â´ sÃƒÂ¡Ã‚Â´Ã¢â‚¬Â¡ÃƒÅ Ã¢â€šÂ¬ÃƒÂ¡Ã‚Â´Ã‚Â ÃƒÂ¡Ã‚Â´Ã¢â‚¬Â¡ÃƒÅ Ã¢â€šÂ¬ ÃƒÂ£Ã¢â€šÂ¬Ã‚Â**\n\n${text}\nÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬\n-# Ãƒâ€°Ã‚Â´ÃƒÂ¡Ã‚Â´Ã¢â‚¬Â¡ÃƒÅ Ã¢â€šÂ¬ÃƒÂ¡Ã‚Â´Ã‚Â ÃƒÅ Ã¢â€žÂ¢ÃƒÂ¡Ã‚Â´Ã‚ÂÃƒÂ¡Ã‚Â´Ã¢â‚¬Âº ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢ ${guild.name} ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢ Font: ${announcementFont}`
            });
            return res.redirect(`/server/${guildId}?tab=announcement&success=Pengumuman berhasil dikirim ke #${targetCh.name}!`);
          }
        }
      }

      res.redirect(`/server/${guildId}?tab=announcement&success=Pengaturan pengumuman berhasil disimpan!`);
    } catch (err) {
      console.error(err);
      res.redirect(`/server/${guildId}?tab=announcement&error=Gagal memproses pengumuman: ${err.message}`);
    }
  });

  app.post('/server/:id/toggle/:feature', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    const { feature } = req.params;
    const { enabled } = req.body;
    try {
      let config = await webDb.getGuildConfig(guildId);
      if (config && config.ownerId !== req.session.user.discordId && req.session.user.role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const colMap = {
        welcome: 'welcomeEnabled',
        announcement: 'announcementEnabled',
        bot: 'botEnabled',
        structure: 'structureEnabled',
        ticket: 'ticketEnabled'
      };
      const col = colMap[feature];
      if (!col) return res.status(400).json({ error: 'Fitur tidak valid' });

      if (feature === 'ticket') {
        if (enabled) {
          try {
            const ticketManager = require('../utils/ticketManager');
            await ticketManager.setupTicketPanel(client, guildId);
            await webDb.saveGuildConfig(guildId, { ticketEnabled: 1 });
          } catch (setupErr) {
            console.error('[TICKET AUTO SETUP ON TOGGLE ERROR]', setupErr);
            let errorMsg = setupErr.message;
            if (setupErr.code === 50013 || setupErr.message?.includes('Missing Permissions')) {
              errorMsg = 'Bot tidak memiliki izin "Manage Channels" (Kelola Saluran) atau "Administrator" di server Discord Anda! Harap beri izin "Manage Channels" ke role bot di Server Settings Discord.';
            }
            await webDb.saveGuildConfig(guildId, { ticketEnabled: 0 });
            return res.status(400).json({ success: false, error: errorMsg });
          }
        } else {
          await webDb.saveGuildConfig(guildId, { ticketEnabled: 0 });
        }
        return res.json({ success: true, feature, enabled: enabled ? 1 : 0 });
      }

      await webDb.saveGuildConfig(guildId, { [col]: enabled ? 1 : 0 });
      res.json({ success: true, feature, enabled: enabled ? 1 : 0 });
    } catch (err) {
      console.error('[TOGGLE ERROR]', err);
      res.status(500).json({ error: 'Gagal mengubah status fitur: ' + err.message });
    }
  });

  app.post('/server/:id/ticket', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    try {
      let config = await webDb.getGuildConfig(guildId);
      if (config && config.ownerId !== req.session.user.discordId && req.session.user.role !== 'admin') {
        return res.status(403).send('Forbidden');
      }

      const ticketRoleId = req.body.ticketRoleId || '';
      const ticketTitle = (req.body.ticketTitle || 'Bantuan').trim();
      const ticketMessage = (req.body.ticketMessage || 'Untuk membuat tiket, silakan klik tombol Buat Tiket di bawah ini.').trim();
      const ticketCategoryName = (req.body.ticketCategoryName || 'TIKET SUPPORT').trim();
      const ticketChannelName = (req.body.ticketChannelName || 'open-ticket').trim();

      const ticketManager = require('../utils/ticketManager');
      await ticketManager.setupTicketPanel(client, guildId, {
        ticketRoleId,
        ticketTitle,
        ticketMessage,
        ticketCategoryName,
        ticketChannelName
      });

      res.redirect(`/server/${guildId}?tab=ticket&success=Pengaturan tiket berhasil disimpan dan panel tiket telah dipasang di Discord!`);
    } catch (err) {
      console.error('[SAVE TICKET SETTINGS ERROR]', err);
      let errorMsg = err.message;
      if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
        errorMsg = 'Bot tidak memiliki izin "Manage Channels" (Kelola Saluran) atau "Administrator" di server ini! Harap beri izin "Manage Channels" ke role bot di Server Settings Discord.';
      }
      res.redirect(`/server/${guildId}?tab=ticket&error=${encodeURIComponent(errorMsg)}`);
    }
  });

  app.post('/server/:id/category/create', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    try {
      const guild = client.guilds.cache.get(guildId);
      if (!guild) return res.send('Server tidak ditemukan');

      const { ChannelType } = require('discord.js');
      const catName = req.body.name ? req.body.name.trim() : 'Kategori Baru';
      await guild.channels.create({
        name: catName,
        type: ChannelType.GuildCategory
      });

      res.redirect(`/server/${guildId}?tab=structure&success=Kategori "${catName}" berhasil dibuat!`);
    } catch (err) {
      console.error(err);
      res.redirect(`/server/${guildId}?tab=structure&error=Gagal membuat kategori: ${err.message}`);
    }
  });

  app.post('/server/:id/channel/create', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    try {
      const guild = client.guilds.cache.get(guildId);
      if (!guild) return res.send('Server tidak ditemukan');

      const { ChannelType } = require('discord.js');
      const chName = req.body.name ? req.body.name.trim() : 'channel-baru';
      const chType = req.body.type === 'voice' ? ChannelType.GuildVoice : ChannelType.GuildText;
      const parent = req.body.parentId || null;

      await guild.channels.create({
        name: chName,
        type: chType,
        parent: parent
      });

      res.redirect(`/server/${guildId}?tab=structure&success=Channel "${chName}" berhasil dibuat!`);
    } catch (err) {
      console.error(err);
      res.redirect(`/server/${guildId}?tab=structure&error=Gagal membuat channel: ${err.message}`);
    }
  });

  app.post('/server/:id/channel/:channelId/delete', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    try {
      const guild = client.guilds.cache.get(guildId);
      if (!guild) return res.send('Server tidak ditemukan');

      const ch = guild.channels.cache.get(req.params.channelId);
      if (ch) {
        const deletedName = ch.name;
        await ch.delete();
        return res.redirect(`/server/${guildId}?tab=structure&success=Saluran "${deletedName}" berhasil dihapus!`);
      }
      res.redirect(`/server/${guildId}?tab=structure&error=Saluran tidak ditemukan.`);
    } catch (err) {
      console.error(err);
      res.redirect(`/server/${guildId}?tab=structure&error=Gagal menghapus saluran: ${err.message}`);
    }
  });

  app.post('/server/:id/channel/:channelId/move', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    const wantsJson = req.is('application/json');
    try {
      const guild = client.guilds.cache.get(guildId);
      if (!guild) return wantsJson ? res.status(404).json({ success: false, error: 'Server tidak ditemukan' }) : res.send('Server tidak ditemukan');
      if (guild.ownerId !== req.session.user.discordId && req.session.user.role !== 'admin') {
        return wantsJson ? res.status(403).json({ success: false, error: 'Hanya owner server atau admin yang bisa mengubah urutan saluran.' }) : res.status(403).send('Forbidden');
      }

      await guild.channels.fetch().catch(() => {});

      const ch = guild.channels.cache.get(req.params.channelId);
      if (ch) {
        const direction = req.body.direction;
        const { ChannelType } = require('discord.js');

        const siblings = Array.from(guild.channels.cache.values())
          .filter(c => c.parentId === ch.parentId && c.type !== ChannelType.GuildCategory)
          .sort((a, b) => a.position - b.position);

        const currentIndex = siblings.findIndex(s => s.id === ch.id);
        if (currentIndex !== -1) {
          const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
          if (targetIndex >= 0 && targetIndex < siblings.length) {
            const currentPosition = siblings[currentIndex].position;
            const targetPosition = siblings[targetIndex].position;
            await guild.channels.setPositions([
              { channel: siblings[currentIndex].id, position: targetPosition },
              { channel: siblings[targetIndex].id, position: currentPosition }
            ]);
            await guild.channels.fetch().catch(() => {});
            if (wantsJson) return res.json({ success: true });
            return res.redirect(`/server/${guildId}?tab=structure&success=Posisi saluran "${ch.name}" berhasil dipindahkan!`);
          }
        }
        if (wantsJson) return res.status(400).json({ success: false, error: 'Saluran sudah berada di posisi paling atas atau bawah.' });
        return res.redirect(`/server/${guildId}?tab=structure`);
      }
      if (wantsJson) return res.status(404).json({ success: false, error: 'Saluran tidak ditemukan' });
      res.redirect(`/server/${guildId}?tab=structure&error=Saluran tidak ditemukan.`);
    } catch (err) {
      console.error('[MOVE ERROR]', err);
      if (wantsJson) return res.status(500).json({ success: false, error: err.message });
      res.redirect(`/server/${guildId}?tab=structure&error=Gagal mengubah posisi: ${err.message}`);
    }
  });

  app.post('/server/:id/channels/reorder', requireLogin, async (req, res) => {
    const guildId = req.params.id;
    try {
      const guild = client.guilds.cache.get(guildId);
      if (!guild) return res.status(404).json({ error: 'Server tidak ditemukan' });
      if (guild.ownerId !== req.session.user.discordId && req.session.user.role !== 'admin') {
        return res.status(403).json({ error: 'Hanya owner server atau admin yang bisa mengubah urutan saluran.' });
      }

      const { channelId, parentId, orderedIds } = req.body;
      if (!channelId || !Array.isArray(orderedIds) || orderedIds.length === 0) {
        return res.status(400).json({ error: 'Data urutan saluran tidak lengkap.' });
      }

      await guild.channels.fetch().catch(() => {});
      const channel = guild.channels.cache.get(channelId);
      if (!channel) return res.status(404).json({ error: 'Saluran tidak ditemukan.' });

      const { ChannelType } = require('discord.js');
      const targetParentId = parentId || null;
      if (targetParentId) {
        const category = guild.channels.cache.get(targetParentId);
        if (!category || category.type !== ChannelType.GuildCategory) {
          return res.status(400).json({ error: 'Kategori tujuan tidak valid.' });
        }
      }

      const expectedIds = new Set(
        guild.channels.cache
          .filter(c => c.parentId === targetParentId && c.id !== channelId && c.type !== ChannelType.GuildCategory)
          .map(c => c.id)
      );
      expectedIds.add(channelId);
      if (orderedIds.length !== expectedIds.size || orderedIds.some(id => !expectedIds.has(id))) {
        return res.status(400).json({ error: 'Daftar urutan channel sudah berubah. Muat ulang halaman lalu coba lagi.' });
      }

      // Discord accepts only one parent_id change in a bulk channel update.
      // Reparent the dragged channel by itself, then update sibling positions
      // without including any parent fields in the bulk position request.
      if (channel.parentId !== targetParentId) {
        await channel.setParent(targetParentId, { lockPermissions: false });
        await guild.channels.fetch().catch(() => {});
      }

      const siblings = guild.channels.cache
        .filter(c => c.parentId === targetParentId && c.type !== ChannelType.GuildCategory)
        .sort((a, b) => a.position - b.position);
      const slots = siblings.map(c => c.position).sort((a, b) => a - b);
      await guild.channels.setPositions(orderedIds.map((id, idx) => ({ channel: id, position: slots[idx] })));
      await guild.channels.fetch().catch(() => {});
      res.json({ success: true });
    } catch (err) {
      console.error('[REORDER ERROR]', err);
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/settings', requireLogin, (req, res) => {
      res.redirect('/profile');
  });

  app.get('/profile', requireLogin, async (req, res) => {
      const success = req.query.success || null;
      const error = req.query.error || null;
      let isDonor = false;
      try {
          const dbUser = await webDb.getUser(req.session.user.username);
          if (dbUser) {
              req.session.user.apiKey = dbUser.apiKey || '';
              req.session.user.apiHits = dbUser.apiHits || 0;
              req.session.user.apiLimit = dbUser.apiLimit || 100;
              req.session.user.apiUnlimitedUntil = dbUser.apiUnlimitedUntil || null;
              req.session.user.email = dbUser.email || '';
              req.session.user.phone = dbUser.phone || '';
              isDonor = webDb.isEligibleForCustomKey(dbUser);
          } else {
              isDonor = webDb.isEligibleForCustomKey(req.session.user);
          }
      } catch (e) {}
      res.render('profile', { user: req.session.user, isDonor, error, success });
  });

  app.post('/profile/regenerate-key', requireLogin, async (req, res) => {
      try {
          const newKey = await webDb.regenerateApiKey(req.session.user.discordId);
          req.session.user.apiKey = newKey;
          req.session.user.apiHits = 0;
          res.redirect('/profile?success=API Key baru berhasil digenerate!');
      } catch (err) {
          res.redirect('/profile?error=Gagal membuat ulang API Key: ' + err.message);
      }
  });

  app.post('/profile/custom-key', requireLogin, async (req, res) => {
      const { customApiKey } = req.body;
      try {
          const dbUser = await webDb.getUser(req.session.user.username);
          const isEligible = webDb.isEligibleForCustomKey(dbUser || req.session.user);
          if (!isEligible) {
              return res.redirect('/profile?error=Fitur Custom API Key hanya tersedia bagi pengguna yang berdonasi minimal Rp 5.000 (5K) atau memiliki akun Unlimited!');
          }

          if (!customApiKey || !customApiKey.trim()) {
              return res.redirect('/profile?error=Custom API Key tidak boleh kosong!');
          }

          const savedKey = await webDb.setCustomApiKey(req.session.user.discordId, customApiKey);
          req.session.user.apiKey = savedKey;
          res.redirect('/profile?success=Custom API Key berhasil disimpan dan aktif!');
      } catch (err) {
          res.redirect('/profile?error=' + encodeURIComponent(err.message));
      }
  });

  app.post('/profile', requireLogin, async (req, res) => {
      const { username, email, phone } = req.body;
      if (!username || !username.trim()) {
          return res.redirect('/profile?error=Username tidak boleh kosong!');
      }
      try {
          const newUsername = username.trim();
          const newEmail = email ? email.trim() : '';
          const newPhone = phone ? phone.trim() : '';
          await webDb.updateProfile(req.session.user.discordId, newUsername, null, newEmail, newPhone);
          req.session.user.username = newUsername;
          req.session.user.email = newEmail;
          req.session.user.phone = newPhone;
          res.redirect('/profile?success=Profil berhasil diperbarui!');
      } catch (err) {
          res.redirect('/profile?error=Username sudah dipakai atau terjadi kesalahan.');
      }
  });

  app.post('/profile/password', requireLogin, async (req, res) => {
      const { currentPassword, newPassword, confirmPassword } = req.body;
      try {
          if (!currentPassword || !newPassword || !confirmPassword) {
              return res.redirect('/profile?error=Semua kolom password wajib diisi!');
          }
          if (newPassword.length < 6) {
              return res.redirect('/profile?error=Password baru minimal 6 karakter!');
          }
          if (newPassword !== confirmPassword) {
              return res.redirect('/profile?error=Konfirmasi password baru tidak cocok!');
          }

          const userRow = await webDb.getUser(req.session.user.username);
          if (!userRow) {
              return res.redirect('/profile?error=Pengguna tidak ditemukan.');
          }

          const isMatch = await bcrypt.compare(currentPassword, userRow.password);
          if (!isMatch) {
              return res.redirect('/profile?error=Password saat ini salah!');
          }

          await webDb.updatePassword(req.session.user.discordId, newPassword);
          res.redirect('/profile?success=Password berhasil diubah! Silakan gunakan password baru ini untuk login.');
      } catch (err) {
          console.error('[CHANGE PASSWORD ERROR]:', err);
          res.redirect('/profile?error=Gagal mengubah password: ' + err.message);
      }
  });

  const multer = require('multer');
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 }
  });

  const bannerUploadDir = path.join(__dirname, 'public/uploads');
  if (!fs.existsSync(bannerUploadDir)) {
    fs.mkdirSync(bannerUploadDir, { recursive: true });
  }

  const bannerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, bannerUploadDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, 'banner_' + Date.now() + ext);
    }
  });

  const uploadBanner = multer({
    storage: bannerStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      const allowedExts = ['.png', '.jpg', '.jpeg', '.webp'];
      const ext = path.extname(file.originalname).toLowerCase();
      if (allowedExts.includes(ext)) {
        cb(null, true);
      } else {
        cb(new Error('Hanya file gambar (.png, .jpg, .jpeg, .webp) yang diizinkan!'));
      }
    }
  });

  app.get('/admin', requireAdmin, async (req, res) => {
     try {
         const users = await webDb.getAllUsers();
         const settings = await webDb.getSystemSettings();
         if (typeof client.isReady === 'function' && client.isReady()) {
             await client.guilds.fetch().catch((e) => console.warn('[ADMIN GUILD FETCH ERROR]:', e.message));
         }
         const guilds = client.guilds.cache;
         const utilsDb = require('../utils/db');
         const verifiedGuilds = (utilsDb.readDb ? utilsDb.readDb().verifiedGuilds : []) || [];
         const success = req.query.success || null;
         const error = req.query.error || null;
         res.render('admin', { user: req.session.user, users, client, guilds, success, error, settings, verifiedGuilds });
     } catch (e) {
         res.send('Error: ' + e.message);
     }
  });

  app.post('/admin/settings', requireAdmin, async (req, res) => {
    try {
      const { discordLink, tiktokLink, youtubeLink, websiteLink, announcementBanner } = req.body;
      await webDb.updateSystemSettings({
        discordLink: (discordLink || '').trim(),
        tiktokLink: (tiktokLink || '').trim(),
        youtubeLink: (youtubeLink || '').trim(),
        websiteLink: (websiteLink || '').trim(),
        announcementBanner: (announcementBanner || '').trim()
      });
      res.redirect('/admin?success=Pengaturan tautan & panel dashboard berhasil disimpan!');
    } catch (err) {
      console.error('[ADMIN SETTINGS ERROR]', err);
      res.redirect('/admin?error=Gagal menyimpan pengaturan dashboard: ' + err.message);
    }
  });

  app.post('/admin/banner', requireAdmin, (req, res, next) => {
    uploadBanner.single('bannerFile')(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        return res.redirect('/admin?error=Gagal upload banner: ' + err.message);
      } else if (err) {
        return res.redirect('/admin?error=' + err.message);
      }
      next();
    });
  }, async (req, res) => {
    try {
      const { bannerUrl, bannerTitle, bannerDesc, resetBanner } = req.body;
      let finalBannerUrl = undefined;

      if (resetBanner === '1') {
        finalBannerUrl = '';
      } else if (req.file) {
        finalBannerUrl = '/uploads/' + req.file.filename;
      } else if (bannerUrl && bannerUrl.trim()) {
        finalBannerUrl = bannerUrl.trim();
      }

      const updateData = {
        infoBannerTitle: (bannerTitle || '').trim(),
        infoBannerDesc: (bannerDesc || '').trim()
      };
      if (finalBannerUrl !== undefined) {
        updateData.infoBannerUrl = finalBannerUrl;
      }

      await webDb.updateSystemSettings(updateData);
      res.redirect('/admin?success=Banner informasi dashboard berhasil diperbarui!');
    } catch (err) {
      console.error('[BANNER UPDATE ERROR]', err);
      res.redirect('/admin?error=Gagal memperbarui banner: ' + err.message);
    }
  });

  app.post('/admin/broadcast', requireAdmin, (req, res, next) => {
    upload.single('broadcastFile')(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.redirect('/admin?error=Ukuran file terlalu besar! Maksimal 50MB.');
        }
        return res.redirect(`/admin?error=Gagal mengunggah file: ${err.message}`);
      } else if (err) {
        return res.redirect(`/admin?error=Terjadi kesalahan upload: ${err.message}`);
      }
      next();
    });
  }, async (req, res) => {
    try {
      const { caption, footer, photoUrl, fontStyle } = req.body;
      const file = req.file;

      if (!caption && !photoUrl && !file) {
        return res.redirect('/admin?error=Isi minimal pesan caption atau masukkan file/media!');
      }

      const { AttachmentBuilder } = require('discord.js');
      const getAttachments = () => {
        if (file && file.buffer) {
          return [new AttachmentBuilder(file.buffer, { name: file.originalname || 'broadcast-file' })];
        } else if (photoUrl && photoUrl.trim()) {
          return [new AttachmentBuilder(photoUrl.trim(), { name: 'broadcast-image.png' })];
        }
        return [];
      };

      let cleanCaption = caption ? caption.replace(/\r\n/g, '\n').replace(/\r/g, '\n') : '';
      let finalCaption = cleanCaption;

      if (fontStyle === 'smallcaps' && cleanCaption) {
        const { toSmallCaps } = require('../utils/format');
        const parts = cleanCaption.split(/(<a?:.+?:\d+>|https?:\/\/\S+)/g);
        finalCaption = parts.map(part => {
          if (/^<a?:.+?:\d+>$/.test(part) || /^https?:\/\/\S+$/.test(part)) return part;
          return toSmallCaps(part);
        }).join('');
      }

      const formattedCaption = finalCaption && finalCaption.trim() ? `\n\n${finalCaption}` : '';
      const footerText = footer && footer.trim() ? footer.trim() : '© DIDIN CODE - 2026';

      const displayContent = `**「 ʙʀᴏᴀᴅᴄᴀsᴛ 」**${formattedCaption}\n───────────────────────────────\n-# ${footerText}`;

      const guilds = Array.from(client.guilds.cache.values());
      let successCount = 0;
      let failedCount = 0;

      const chatKeywords = ['general', 'chat', 'ngobrol', 'utama', 'public', 'publik', 'main', 'lobby', 'santai', 'bacot', 'lounge', 'obrolan'];
      const ignoreKeywords = ['welcome', 'rules', 'info', 'announcement', 'log', 'intro', 'pengumuman', 'aturan'];

      for (const guild of guilds) {
        try {
          const textChannels = guild.channels.cache.filter(
            c => c.isTextBased() && c.permissionsFor(guild.members.me).has('SendMessages')
          );

          if (textChannels.size === 0) {
            failedCount++;
            continue;
          }

          const normalizeName = (name) => {
            if (!name) return '';
            let norm = name.normalize('NFKD');
            return norm.toLowerCase().replace(/[^a-z0-9]/g, '');
          };

          let targetChannel = textChannels.find(c => {
            const normName = normalizeName(c.name);
            const isIgnored = ignoreKeywords.some(keyword => normName.includes(keyword));
            if (isIgnored) return false;
            return chatKeywords.some(keyword => normName.includes(keyword));
          });

          if (!targetChannel) {
            targetChannel = textChannels.find(c => {
              const normName = normalizeName(c.name);
              return !ignoreKeywords.some(keyword => normName.includes(keyword));
            });
          }

          if (!targetChannel) {
            if (guild.systemChannel && guild.systemChannel.permissionsFor(guild.members.me).has('SendMessages')) {
              targetChannel = guild.systemChannel;
            } else {
              targetChannel = textChannels.first();
            }
          }

          if (targetChannel) {
            const sendOptions = {
              content: `${displayContent} @everyone`,
              allowedMentions: { parse: ['everyone'] }
            };
            const attachments = getAttachments();
            if (attachments.length > 0) {
              sendOptions.files = attachments;
            }

            await targetChannel.send(sendOptions);
            successCount++;
          } else {
            failedCount++;
          }
        } catch (err) {
          console.error(`[ADMIN BROADCAST GUILD ERROR ${guild.name}]:`, err.message);
          failedCount++;
        }
      }

      res.redirect(`/admin?success=Broadcast berhasil dikirim ke ${successCount} server (Gagal: ${failedCount})!`);
    } catch (err) {
      console.error('[ADMIN BROADCAST ERROR]', err);
      res.redirect('/admin?error=Terjadi kesalahan saat memproses broadcast!');
    }
  });

  app.post('/admin/user/:id/password', requireAdmin, async (req, res) => {
    try {
      const { newPassword } = req.body;
      const userId = req.params.id;
      if (!newPassword || newPassword.trim().length < 4) {
        return res.redirect('/admin?error=Password baru minimal 4 karakter!');
      }

      await webDb.updateUserPasswordById(userId, newPassword.trim());
      res.redirect('/admin?success=Password pengguna berhasil diubah!');
    } catch (err) {
      console.error(err);
      res.redirect('/admin?error=Gagal mengubah password pengguna!');
    }
  });

  app.post('/admin/user/:id/api-limit', requireAdmin, async (req, res) => {
    try {
      const userId = req.params.id;
      const { mode, limit, days, resetHits } = req.body;
      await webDb.updateUserApiLimit(userId, {
        mode,
        limit,
        days,
        resetHits: resetHits === 'on' || resetHits === 'true' || resetHits === '1'
      });
      res.redirect('/admin?success=Limit API Key pengguna berhasil diperbarui!');
    } catch (err) {
      console.error('[ADMIN SET API LIMIT ERROR]', err);
      res.redirect('/admin?error=Gagal mengatur limit API pengguna: ' + err.message);
    }
  });

  app.post('/admin/user/:id/delete', requireAdmin, async (req, res) => {
    try {
      const userId = req.params.id;
      if (req.session.user.id == userId) {
        return res.redirect('/admin?error=Anda tidak bisa menghapus akun Anda sendiri!');
      }

      await webDb.deleteUserById(userId);
      res.redirect('/admin?success=Pengguna berhasil dihapus!');
    } catch (err) {
      console.error(err);
      res.redirect('/admin?error=Gagal menghapus pengguna!');
    }
  });

  app.post('/admin/server/:id/leave', requireAdmin, async (req, res) => {
    try {
      const guildId = req.params.id;
      const guild = client.guilds.cache.get(guildId);
      if (!guild) {
        return res.redirect('/admin?error=Server tidak ditemukan dalam bot cache!');
      }

      const guildName = guild.name;
      await guild.leave();
      res.redirect(`/admin?success=Nero Bot berhasil keluar dari server "${guildName}"!`);
    } catch (err) {
      console.error(err);
      res.redirect('/admin?error=Gagal keluar dari server!');
    }
  });

  app.post('/admin/server/:id/access/toggle', requireAdmin, async (req, res) => {
    try {
      const guildId = req.params.id;
      const { action } = req.body;
      const utilsDb = require('../utils/db');
      const guild = client.guilds.cache.get(guildId);
      const guildName = guild ? guild.name : guildId;

      if (action === 'grant') {
        utilsDb.verifyGuild(guildId);
        res.redirect(`/admin?success=Akses gratis berhasil diberikan ke server "${guildName}"!`);
      } else {
        utilsDb.unverifyGuild(guildId);
        res.redirect(`/admin?success=Akses gratis server "${guildName}" telah diberhentikan!`);
      }
    } catch (err) {
      console.error('[ACCESS TOGGLE ERROR]', err);
      res.redirect('/admin?error=Gagal mengubah status akses server: ' + err.message);
    }
  });

  app.post('/admin/server/:id/access', requireAdmin, async (req, res) => {
    try {
      const guildId = req.params.id;
      const { targetDiscordId } = req.body;
      if (!targetDiscordId || !targetDiscordId.trim()) {
        return res.redirect('/admin?error=Discord ID penerima akses tidak boleh kosong!');
      }

      await webDb.setGuildOwner(guildId, targetDiscordId.trim());
      res.redirect(`/admin?success=Akses server berhasil dihubungkan ke Discord ID: ${targetDiscordId.trim()}!`);
    } catch (err) {
      console.error(err);
      res.redirect('/admin?error=Gagal mengatur akses server!');
    }
  });

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`[WEBSITE] Web dashboard & API running at http://localhost:${PORT}`);
  });
};

if (require.main === module) {
  module.exports(null);
}
