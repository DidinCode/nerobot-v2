# 🤖 Nero Bot

Bot Discord serbaguna (bukan bot voice) pakai **discord.js v14**, prefix command, dan panel menu ala VoiceMaster:

- **Dropdown** berisi semua command → **otomatis terdeteksi** dari folder `commands/`
- Tombol **📜 MENU** → tampilkan daftar semua command
- Tombol **👑 OWNER** → menuju profil Discord owner

---

## 📦 Cara Install

1. Install **Node.js 18+** → https://nodejs.org
2. Buka terminal di folder ini lalu jalankan:
   ```bash
   npm install
   ```
3. Buka `config.js`, lalu isi:
   ```js
   token: 'token_bot_kamu',
   clientId: 'application_id_bot',
   ownerId: 'id_discord_kamu',
   guildId: 'id_server_kamu',
   prefix: '!',
   ```
4. Di [Discord Developer Portal](https://discord.com/developers/applications) → pilih bot → **Bot** →
   aktifkan **MESSAGE CONTENT INTENT** (wajib untuk prefix command).
5. Invite bot (OAuth2 → URL Generator → scope `bot` → permission `Administrator` atau sesuai kebutuhan).
6. Jalankan bot:
   ```bash
   npm start
   ```
7. Ketik `!menu` di server 🎉

### Menjalankan di VPS Ubuntu dengan PM2

1. Push source code ke repository GitHub **Private**. `config.js` dan file database lokal diabaikan Git; jangan tambahkan paksa dengan `git add -f`.
2. Hubungkan ke VPS melalui SSH, lalu siapkan Node.js 18+ dan Git.
3. Clone repository, salin `config.js` yang sudah diisi rahasia ke folder hasil clone, lalu jalankan:
   ```bash
   cd ~/nero-bot
   npm ci
   npm install -g pm2
   npm run pm2:start
   pm2 save
   pm2 startup
   ```
4. `pm2 startup` menampilkan satu perintah `sudo` khusus VPS. Jalankan perintah yang ditampilkan, lalu jalankan `pm2 save` lagi.
5. Cek proses dan log dengan `pm2 status` dan `pm2 logs nero-bot`.

Untuk memasang pembaruan setelah push dari komputer:
   ```bash
   cd ~/nero-bot
   git pull
   npm ci
   pm2 restart nero-bot --update-env
   pm2 save
   ```

Pastikan repository Private. File `config.js` memuat token dan API key; jika pernah dipublikasikan, ganti token/kunci itu sebelum deploy.

---

## 📁 Struktur Folder

```
nero-bot/
├── assets/nero.jpg        # gambar thumbnail menu
├── commands/              # ⬅️ taruh command di sini (sub-folder = kategori)
│   ├── fun/
│   ├── general/
│   ├── info/
│   ├── moderation/
│   ├── owner/
│   └── utility/
├── events/                # ready, messageCreate, interactionCreate
├── handlers/              # loader command & event otomatis
├── utils/                 # menu builder, context, dll
├── config.js              # SEMUA setingan: token, id, prefix, warna, emoji (RAHASIA)
└── index.js
```

---

## ➕ Cara Tambah Command

Buat file baru di `commands/<kategori>/namacommand.js`:

```js
module.exports = {
  name: 'halo',                 // wajib
  aliases: ['hi'],              // opsional
  description: 'Bot menyapa',   // tampil di menu
  usage: 'halo',
  emoji: '👋',                  // emoji di dropdown
  // args: true,                // true = butuh argumen (di dropdown cuma tampil cara pakai)
  // permissions: ['ManageMessages'],
  // guildOnly: true,
  // ownerOnly: true,
  // hidden: true,              // sembunyikan dari menu
  // cooldown: 5,
  async execute(ctx) {
    await ctx.reply(`Halo ${ctx.author}! 👋`);
  },
};
```

Lalu **restart bot** atau ketik `!reload` (khusus owner) → command langsung muncul di dropdown menu.
Bikin folder baru (misal `commands/anime/`) = kategori baru otomatis. Emoji kategori bisa diatur di `config.js`.

> `ctx` bisa dipakai dari chat **maupun** dari dropdown: `ctx.reply()`, `ctx.send()`, `ctx.author`,
> `ctx.guild`, `ctx.channel`, `ctx.args`, `ctx.prefix`, `ctx.client`.

---

## 📜 Command Bawaan

| Kategori | Command |
|---|---|
| 🏠 General | `menu` (help), `ping` |
| ℹ️ Info | `botinfo`, `serverinfo`, `userinfo`, `avatar` |
| 🎮 Fun | `8ball`, `coinflip`, `roll`, `choose` |
| 🛠️ Utility | `poll`, `calc`, `say` |
| 🛡️ Moderation | `clear`, `kick`, `ban` |
| 👑 Owner | `reload` |
