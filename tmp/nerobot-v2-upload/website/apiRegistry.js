

const API_REGISTRY = [

  {
    id: 'maker-ktp',
    category: 'Maker',
    name: 'KTP Generator',
    method: 'GET',
    endpoint: '/api/maker/ktp',
    description: 'Membuat simulasi kartu identitas e-KTP Indonesia dengan template resmi dan pas foto.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'provinsi', type: 'text', required: false, default: 'JAWA BARAT', description: 'Provinsi e-KTP' },
      { name: 'kota', type: 'text', required: false, default: 'BANDUNG', description: 'Kota / Kabupaten' },
      { name: 'nik', type: 'text', required: false, default: '3201012304950001', description: 'NIK 16 digit' },
      { name: 'nama', type: 'text', required: true, default: 'AHMAD SUBAGYO', description: 'Nama lengkap' },
      { name: 'ttl', type: 'text', required: false, default: 'Bandung, 12-05-1995', description: 'Tempat, Tanggal Lahir' },
      { name: 'jenis_kelamin', type: 'select', options: ['LAKI-LAKI', 'PEREMPUAN'], default: 'LAKI-LAKI', description: 'Jenis Kelamin' },
      { name: 'golongan_darah', type: 'select', options: ['A', 'B', 'AB', 'O', '-'], default: 'O', description: 'Golongan Darah' },
      { name: 'alamat', type: 'text', required: false, default: 'JL. MERDEKA NO. 45', description: 'Alamat domisili' },
      { name: 'rt_rw', type: 'text', required: false, default: '003/005', description: 'RT / RW' },
      { name: 'kel_desa', type: 'text', required: false, default: 'CIHAMPELAS', description: 'Kelurahan / Desa' },
      { name: 'kecamatan', type: 'text', required: false, default: 'COBLONG', description: 'Kecamatan' },
      { name: 'agama', type: 'text', required: false, default: 'ISLAM', description: 'Agama' },
      { name: 'status', type: 'text', required: false, default: 'BELUM KAWIN', description: 'Status perkawinan' },
      { name: 'pekerjaan', type: 'text', required: false, default: 'KARYAWAN SWASTA', description: 'Pekerjaan' },
      { name: 'kewarganegaraan', type: 'text', required: false, default: 'WNI', description: 'Kewarganegaraan' },
      { name: 'masa_berlaku', type: 'text', required: false, default: 'SEUMUR HIDUP', description: 'Masa Berlaku' },
      { name: 'terbuat', type: 'text', required: false, default: '12-05-2023', description: 'Tanggal Diterbitkan' },
      { name: 'pas_photo', type: 'text', required: false, default: 'https://api.dicebear.com/7.x/bottts/png?seed=NeroBot', description: 'URL Pas Foto' }
    ]
  },
  {
    id: 'maker-brat',
    category: 'Maker',
    name: 'Brat Generator',
    method: 'GET',
    endpoint: '/api/maker/brat',
    description: 'Membuat stiker atau gambar teks bertema album Brat Charli XCX khas warna hijau neon.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'text', type: 'text', required: true, default: 'nero bot rest api', description: 'Teks yang akan dicetak pada gambar Brat' }
    ]
  },
  {
    id: 'maker-carbon',
    category: 'Maker',
    name: 'Carbon Code Snippet',
    method: 'GET',
    endpoint: '/api/maker/carbon',
    description: 'Mengubah potongan source code pemrograman menjadi gambar cantik bergaya Carbon/Ray.so.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'code', type: 'textarea', required: true, default: 'console.log("Hello, Nero Bot REST API!");', description: 'Kode pemrograman' }
    ]
  },
  {
    id: 'maker-circle',
    category: 'Maker',
    name: 'Circle Avatar',
    method: 'GET',
    endpoint: '/api/maker/circle',
    description: 'Membuat foto profil atau gambar menjadi bundar (circle avatar) dengan latar transparan.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'url', type: 'text', required: true, default: 'https://api.dicebear.com/7.x/bottts/png?seed=NeroBot', description: 'URL gambar yang ingin dibulatkan' }
    ]
  },
  {
    id: 'maker-beautiful',
    category: 'Maker',
    name: 'Beautiful Frame',
    method: 'GET',
    endpoint: '/api/maker/beautiful',
    description: 'Memasang foto atau avatar ke dalam frame "This is beautiful" meme legendaris Gravity Falls.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'url', type: 'text', required: true, default: 'https://api.dicebear.com/7.x/bottts/png?seed=NeroBot', description: 'URL gambar foto' }
    ]
  },
  {
    id: 'maker-tolol',
    category: 'Maker',
    name: 'Sertifikat Tolol',
    method: 'GET',
    endpoint: '/api/maker/tolol',
    description: 'Generator sertifikat penghargaan tolol meme lucu khas Indonesia.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'nama', type: 'text', required: true, default: 'Didin Tamvan', description: 'Nama penerima sertifikat' }
    ]
  },
  {
    id: 'maker-tweet',
    category: 'Maker',
    name: 'Fake Tweet Maker',
    method: 'GET',
    endpoint: '/api/maker/tweet',
    description: 'Membuat simulasi tangkapan layar postingan Twitter / X palsu dengan profil kustom.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'name', type: 'text', required: false, default: 'Elon Musk', description: 'Display name akun' },
      { name: 'username', type: 'text', required: false, default: 'elonmusk', description: 'Handle @username' },
      { name: 'tweet', type: 'text', required: true, default: 'Nero Bot REST API is surprisingly amazing! 🚀', description: 'Isi teks tweet' },
      { name: 'avatar', type: 'text', required: false, default: 'https://api.dicebear.com/7.x/bottts/png?seed=Elon', description: 'URL avatar profil' }
    ]
  },

  {
    id: 'ai-gemini',
    category: 'AI',
    name: 'Google Gemini AI',
    method: 'GET',
    endpoint: '/api/ai/gemini',
    description: 'Model kecerdasan buatan Gemini dari Google untuk menjawab pertanyaan, penalaran, dan koding.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'prompt', type: 'text', required: true, default: 'Jelaskan cara kerja REST API secara sederhana', description: 'Pertanyaan atau prompt AI' }
    ]
  },
  {
    id: 'ai-deepseek',
    category: 'AI',
    name: 'DeepSeek AI Chat',
    method: 'GET',
    endpoint: '/api/ai/deepseek',
    description: 'Model DeepSeek AI LLM canggih untuk percakapan cerdas dan pemecahan masalah teknis.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'prompt', type: 'text', required: true, default: 'Apa keunggulan arsitektur Transformer pada AI?', description: 'Prompt percakapan' }
    ]
  },
  {
    id: 'ai-blackbox',
    category: 'AI',
    name: 'Blackbox AI',
    method: 'GET',
    endpoint: '/api/ai/blackbox',
    description: 'AI asisten pemrograman Blackbox untuk membantu menulis, memperbaiki, dan mengoptimalkan kode.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'prompt', type: 'text', required: true, default: 'Buat fungsi sorting array di JavaScript', description: 'Prompt kode/pertanyaan' }
    ]
  },
  {
    id: 'ai-llama',
    category: 'AI',
    name: 'Meta Llama 3 AI',
    method: 'GET',
    endpoint: '/api/ai/llama',
    description: 'Model open-weight Meta Llama 3 yang sangat cepat dan natural dalam memahami konteks.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'prompt', type: 'text', required: true, default: 'Ceritakan kisah singkat tentang astronot di Mars', description: 'Prompt narasi / obrolan' }
    ]
  },
  {
    id: 'ai-image',
    category: 'AI',
    name: 'AI Image Generator',
    method: 'GET',
    endpoint: '/api/ai/image',
    description: 'Menghasilkan gambar ilustrasi baru secara otomatis dari deskripsi teks (Text to Image).',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'prompt', type: 'text', required: true, default: 'Cyberpunk futuristic city in rain, neon blue lights, highly detailed 8k', description: 'Deskripsi gambar (English disarankan)' }
    ]
  },

  {
    id: 'dl-tiktok',
    category: 'Downloader',
    name: 'TikTok Downloader',
    method: 'GET',
    endpoint: '/api/downloader/tiktok',
    description: 'Mengunduh video TikTok tanpa watermark (HD) dan audio musik MP3 secara instan.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'url', type: 'text', required: true, default: 'https://vt.tiktok.com/ZS6qFqB3k/', description: 'Link video TikTok' }
    ]
  },
  {
    id: 'dl-instagram',
    category: 'Downloader',
    name: 'Instagram Downloader',
    method: 'GET',
    endpoint: '/api/downloader/instagram',
    description: 'Mengunduh foto, video reels, story, dan carousel Instagram dengan resolusi original.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'url', type: 'text', required: true, default: 'https://www.instagram.com/reel/C7gY2xPvzLm/', description: 'Link postingan Instagram' }
    ]
  },
  {
    id: 'dl-spotify',
    category: 'Downloader',
    name: 'Spotify Downloader',
    method: 'GET',
    endpoint: '/api/downloader/spotify',
    description: 'Mencari dan mengunduh lagu Spotify lengkap dengan cover album, artis, dan link MP3 kualitas 320kbps.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'query', type: 'text', required: true, default: 'Sheila on 7 - Dan', description: 'Judul lagu atau link track Spotify' }
    ]
  },
  {
    id: 'dl-pinterest',
    category: 'Downloader',
    name: 'Pinterest Downloader',
    method: 'GET',
    endpoint: '/api/downloader/pinterest',
    description: 'Mengunduh pin gambar HD atau video dari link Pinterest secara cepat.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'url', type: 'text', required: true, default: 'https://pin.it/7x3FwA9', description: 'Link pin Pinterest' }
    ]
  },
  {
    id: 'dl-youtube',
    category: 'Downloader',
    name: 'YouTube Downloader',
    method: 'GET',
    endpoint: '/api/downloader/youtube',
    description: 'Mengunduh audio MP3 atau video MP4 dari tautan YouTube dengan informasi metadata lengkap.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'url', type: 'text', required: true, default: 'https://youtu.be/dQw4w9WgXcQ', description: 'Link video YouTube' },
      { name: 'type', type: 'select', options: ['mp3', 'mp4'], default: 'mp3', description: 'Format file' }
    ]
  },

  {
    id: 'anime-latest',
    category: 'Anime',
    name: 'Otakudesu Latest',
    method: 'GET',
    endpoint: '/api/anime/latest',
    description: 'Mendapatkan daftar anime terbaru yang sedang tayang (ongoing) beserta episode terupdate.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'anime-search',
    category: 'Anime',
    name: 'Otakudesu Search',
    method: 'GET',
    endpoint: '/api/anime/search',
    description: 'Mencari judul anime lengkap dengan sinopsis, genre, status, dan rating.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'query', type: 'text', required: true, default: 'Naruto', description: 'Judul anime yang dicari' }
    ]
  },
  {
    id: 'anime-manga',
    category: 'Anime',
    name: 'Komikindo Manga Search',
    method: 'GET',
    endpoint: '/api/anime/manga',
    description: 'Mencari komik, manga, manhwa, dan manhua terjemahan Bahasa Indonesia di Komikindo.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'query', type: 'text', required: true, default: 'Solo Leveling', description: 'Judul komik/manga' }
    ]
  },

  {
    id: 'tools-qrcode',
    category: 'Tools',
    name: 'QR Code Generator',
    method: 'GET',
    endpoint: '/api/tools/qrcode',
    description: 'Membuat gambar QR Code resolusi tinggi dari teks, tautan website, atau nomor rekening.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'text', type: 'text', required: true, default: 'https://nerobot.id', description: 'Teks atau link yang ingin diubah jadi QR' }
    ]
  },
  {
    id: 'tools-ssweb',
    category: 'Tools',
    name: 'Web Screenshot (SSWeb)',
    method: 'GET',
    endpoint: '/api/tools/ssweb',
    description: 'Mengambil tangkapan layar (screenshot) website secara penuh atau ukuran desktop.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'url', type: 'text', required: true, default: 'https://github.com', description: 'URL website' }
    ]
  },
  {
    id: 'tools-nikparse',
    category: 'Tools',
    name: 'NIK KTP Parser',
    method: 'GET',
    endpoint: '/api/tools/nikparse',
    description: 'Menganalisis dan memvalidasi nomor NIK 16 digit untuk mengetahui provinsi, kota, tanggal lahir, dan usia.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'nik', type: 'text', required: true, default: '3201012304950001', description: '16 digit NIK' }
    ]
  },
  {
    id: 'tools-dns',
    category: 'Tools',
    name: 'DNS Lookup',
    method: 'GET',
    endpoint: '/api/tools/dns',
    description: 'Melihat catatan DNS record domain seperti A, AAAA, MX, TXT, CNAME, dan NS.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'domain', type: 'text', required: true, default: 'google.com', description: 'Nama domain' },
      { name: 'type', type: 'select', options: ['A', 'MX', 'TXT', 'NS', 'AAAA'], default: 'A', description: 'Tipe DNS record' }
    ]
  },
  {
    id: 'tools-fakedata',
    category: 'Tools',
    name: 'Fake Identity Generator',
    method: 'GET',
    endpoint: '/api/tools/fakedata',
    description: 'Menghasilkan data profil identitas fiktif realistis untuk keperluan pengujian software.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'country', type: 'select', options: ['id', 'us'], default: 'id', description: 'Negara identitas' }
    ]
  },

  {
    id: 'search-pinterest',
    category: 'Search',
    name: 'Pinterest Image Search',
    method: 'GET',
    endpoint: '/api/search/pinterest',
    description: 'Mencari gambar estetika berkualitas tinggi dari Pinterest berdasarkan kata kunci.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'query', type: 'text', required: true, default: 'aesthetic anime wallpaper', description: 'Kata kunci pencarian' }
    ]
  },
  {
    id: 'search-wikipedia',
    category: 'Search',
    name: 'Wikipedia Search',
    method: 'GET',
    endpoint: '/api/search/wikipedia',
    description: 'Mencari ensiklopedia dan artikel pengetahuan resmi dari Wikipedia Bahasa Indonesia.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'query', type: 'text', required: true, default: 'Kecerdasan buatan', description: 'Topik ensiklopedia' }
    ]
  },
  {
    id: 'search-spotify',
    category: 'Search',
    name: 'Spotify Track Search',
    method: 'GET',
    endpoint: '/api/search/spotify',
    description: 'Mencari database jutaan lagu di Spotify beserta durasi, artis, dan preview audio.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'query', type: 'text', required: true, default: 'Mangu Danar', description: 'Judul lagu / nama penyanyi' }
    ]
  },

  {
    id: 'primbon-artinama',
    category: 'Primbon',
    name: 'Arti Nama Primbon',
    method: 'GET',
    endpoint: '/api/primbon/artinama',
    description: 'Mencari arti dan makna filosofis mendalam dari nama seseorang menurut primbon Jawa kuno.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'nama', type: 'text', required: true, default: 'Aditya Pratama', description: 'Nama yang ingin diartikan' }
    ]
  },
  {
    id: 'primbon-zodiac',
    category: 'Primbon',
    name: 'Ramalan Zodiak Harian',
    method: 'GET',
    endpoint: '/api/primbon/zodiac',
    description: 'Melihat ramalan peruntungan, cinta, karir, dan keuangan berdasarkan tanda zodiak horoskop.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'zodiac', type: 'select', options: ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'], default: 'aries', description: 'Tanda Zodiak' }
    ]
  },
  {
    id: 'primbon-mimpi',
    category: 'Primbon',
    name: 'Tafsir Arti Mimpi',
    method: 'GET',
    endpoint: '/api/primbon/tafsirmimpi',
    description: 'Mencari tafsir dan arti pertanda dari mimpi yang dialami saat tidur.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'mimpi', type: 'text', required: true, default: 'melihat bintang jatuh', description: 'Objek atau peristiwa dalam mimpi' }
    ]
  },

  {
    id: 'random-quotes',
    category: 'Random',
    name: 'Quotes Anime',
    method: 'GET',
    endpoint: '/api/random/quotesanime',
    description: 'Menampilkan kutipan kata-kata bijak, inspiratif, dan motivasi dari karakter anime terkenal.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'random-waifu',
    category: 'Random',
    name: 'Random Waifu Image',
    method: 'GET',
    endpoint: '/api/random/waifu',
    description: 'Mendapatkan gambar waifu anime acak berkualitas HD untuk wallpaper atau koleksi.',
    status: 'Active',
    isImage: true,
    parameters: []
  },
  {
    id: 'random-cat',
    category: 'Random',
    name: 'Random Foto Kucing',
    method: 'GET',
    endpoint: '/api/random/kucing',
    description: 'Mendapatkan foto kucing lucu dan menggemaskan secara acak.',
    status: 'Active',
    isImage: true,
    parameters: []
  },

  {
    id: 'islami-asmaulhusna',
    category: 'Islami',
    name: 'Asmaul Husna',
    method: 'GET',
    endpoint: '/api/islami/asmaulhusna',
    description: 'Mendapatkan 99 nama-nama Allah (Asmaul Husna) lengkap dengan tulisan Arab, Latin, dan arti Bahasa Indonesia.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'nomor', type: 'number', required: false, default: '1', description: 'Nomor asmaul husna 1-99 (kosongkan untuk acak)' }
    ]
  },
  {
    id: 'islami-audioayat',
    category: 'Islami',
    name: 'Audio Ayat',
    method: 'GET',
    endpoint: '/api/islami/audioayat',
    description: 'Mendapatkan audio murottal merdu ayat tertentu dari Qari Syaikh Misyari Rasyid Al-Afasy.',
    status: 'Active',
    isAudio: true,
    parameters: [
      { name: 'surah', type: 'number', required: true, default: '1', description: 'Nomor surah (1-114)' },
      { name: 'ayat', type: 'number', required: true, default: '1', description: 'Nomor ayat' }
    ]
  },
  {
    id: 'islami-audiosurah',
    category: 'Islami',
    name: 'Audio Surah',
    method: 'GET',
    endpoint: '/api/islami/audiosurah',
    description: 'Mendapatkan audio murottal 1 surah penuh Al-Quran lantunan Misyari Rasyid.',
    status: 'Active',
    isAudio: true,
    parameters: [
      { name: 'surah', type: 'number', required: true, default: '1', description: 'Nomor surah (1-114)' }
    ]
  },
  {
    id: 'islami-ayat',
    category: 'Islami',
    name: 'Ayat Al-Quran',
    method: 'GET',
    endpoint: '/api/islami/ayat',
    description: 'Mengambil teks ayat Al-Quran lengkap dengan terjemahan dan tafsir ringkas.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'surah', type: 'number', required: true, default: '1', description: 'Nomor surah (1-114)' },
      { name: 'ayat', type: 'number', required: true, default: '1', description: 'Nomor ayat' }
    ]
  },
  {
    id: 'islami-jadwalsholat',
    category: 'Islami',
    name: 'Jadwal Sholat',
    method: 'GET',
    endpoint: '/api/islami/jadwalsholat',
    description: 'Menampilkan jadwal waktu sholat (Imsak, Subuh, Terbit, Dzuhur, Ashar, Maghrib, Isya) berdasarkan kota di Indonesia.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'kota', type: 'text', required: true, default: 'Bandung', description: 'Nama kota / kabupaten di Indonesia' }
    ]
  },
  {
    id: 'islami-kisahnabi',
    category: 'Islami',
    name: 'Kisah Nabi',
    method: 'GET',
    endpoint: '/api/islami/kisahnabi',
    description: 'Membaca kisah teladan dan mukjizat 25 Nabi dan Rasul Allah.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'nabi', type: 'text', required: true, default: 'Muhammad', description: 'Nama Nabi (contoh: Adam, Musa, Isa, Muhammad)' }
    ]
  },
  {
    id: 'islami-listsurah',
    category: 'Islami',
    name: 'List Surah',
    method: 'GET',
    endpoint: '/api/islami/listsurah',
    description: 'Menampilkan daftar seluruh 114 Surah dalam Al-Quran beserta jumlah ayat dan tempat turunnya.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'islami-niatsholat',
    category: 'Islami',
    name: 'Niat Sholat',
    method: 'GET',
    endpoint: '/api/islami/niatsholat',
    description: 'Bacaan lafadz niat sholat 5 waktu serta sholat sunnah dalam tulisan Arab, Latin, dan terjemahan.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'sholat', type: 'select', options: ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya', 'tahajud', 'dhuha'], default: 'subuh', description: 'Jenis sholat' }
    ]
  },

  {
    id: 'canvas-welcomev1',
    category: 'Canvas',
    name: 'Canvas Welcome v1',
    method: 'GET',
    endpoint: '/api/canvas/welcomev1',
    description: 'Membuat kartu sambutan (Welcome Card) member baru Discord dengan avatar melingkar dan statistik server.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'username', type: 'text', required: true, default: 'Nero Member', description: 'Nama user' },
      { name: 'guildName', type: 'text', required: false, default: 'Nero Community', description: 'Nama server' },
      { name: 'memberCount', type: 'text', required: false, default: '100', description: 'Urutan member ke-N' },
      { name: 'avatar', type: 'text', required: false, default: 'https://api.dicebear.com/7.x/bottts/png?seed=Nero', description: 'URL avatar user' }
    ]
  },
  {
    id: 'canvas-welcomev2',
    category: 'Canvas',
    name: 'Canvas Welcome v2',
    method: 'GET',
    endpoint: '/api/canvas/welcomev2',
    description: 'Template alternatif kartu selamat datang member baru Discord gaya minimalis modern.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'username', type: 'text', required: true, default: 'Nero Member', description: 'Nama user' },
      { name: 'memberCount', type: 'text', required: false, default: '100', description: 'Urutan member ke-N' },
      { name: 'avatar', type: 'text', required: false, default: 'https://api.dicebear.com/7.x/bottts/png?seed=Nero', description: 'URL avatar user' }
    ]
  },
  {
    id: 'canvas-goodbyev1',
    category: 'Canvas',
    name: 'Canvas Goodbye v1',
    method: 'GET',
    endpoint: '/api/canvas/goodbyev1',
    description: 'Membuat kartu perpisahan member keluar Discord dengan foto profil dan ucapan salam perpisahan.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'username', type: 'text', required: true, default: 'Nero Member', description: 'Nama user' },
      { name: 'memberCount', type: 'text', required: false, default: '99', description: 'Sisa member' },
      { name: 'avatar', type: 'text', required: false, default: 'https://api.dicebear.com/7.x/bottts/png?seed=Nero', description: 'URL avatar user' }
    ]
  },
  {
    id: 'canvas-fakexnxx',
    category: 'Canvas',
    name: 'Fake XNXX Comment',
    method: 'GET',
    endpoint: '/api/canvas/fakexnxx',
    description: 'Membuat meme komentar lucu bergaya antarmuka video XNXX lengkap dengan avatar dan nama.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'username', type: 'text', required: true, default: 'Udin Sedunia', description: 'Nama pengirim komentar' },
      { name: 'comment', type: 'text', required: true, default: 'Mantap sekali fiturnya suhu!', description: 'Isi teks komentar' },
      { name: 'avatar', type: 'text', required: false, default: 'https://api.dicebear.com/7.x/bottts/png?seed=Udin', description: 'URL avatar' }
    ]
  },
  {
    id: 'canvas-gay',
    category: 'Canvas',
    name: 'Gay Card Maker',
    method: 'GET',
    endpoint: '/api/canvas/gay',
    description: 'Membuat kartu Gay Card dengan avatar melingkar, nama kustom, dan persentase tingkat gay.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'avatar', type: 'text', required: true, default: 'https://api.dicebear.com/7.x/bottts/png?seed=Nero', description: 'URL gambar avatar' },
      { name: 'nama', type: 'text', required: false, default: 'Nero Member', description: 'Nama pengguna' },
      { name: 'persen', type: 'text', required: false, default: '87', description: 'Persentase tingkat gay' }
    ]
  },
  {
    id: 'canvas-wasted',
    category: 'Canvas',
    name: 'GTA Wasted Meme',
    method: 'GET',
    endpoint: '/api/canvas/wasted',
    description: 'Membuat efek meme WASTED sinematik khas game Grand Theft Auto di atas foto profil.',
    status: 'Active',
    isImage: true,
    parameters: [
      { name: 'avatar', type: 'text', required: true, default: 'https://api.dicebear.com/7.x/bottts/png?seed=Nero', description: 'URL gambar avatar' }
    ]
  },

  {
    id: 'bypass-turnstile',
    category: 'Bypass',
    name: 'Turnstile Cloudflare Solver',
    method: 'GET',
    endpoint: '/api/bypass/turnstile',
    description: 'Menyelesaikan tantangan verifikasi Cloudflare Turnstile CAPTCHA untuk automasi scraping.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'url', type: 'text', required: true, default: 'https://spotimate.io', description: 'URL website target' },
      { name: 'sitekey', type: 'text', required: true, default: '0x4AAAAAAA_b5m4iQN755mZw', description: 'Turnstile Site Key' }
    ]
  },

  {
    id: 'games-tebakgambar',
    category: 'Games',
    name: 'Tebak Gambar Quiz',
    method: 'GET',
    endpoint: '/api/games/tebakgambar',
    description: 'Mengambil soal acak kuis Tebak Gambar beserta petunjuk visual dan kunci jawaban.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-caklontong',
    category: 'Games',
    name: 'Cak Lontong Teka-Teki',
    method: 'GET',
    endpoint: '/api/games/caklontong',
    description: 'Pertanyaan tebak-tebakan humor khas Cak Lontong dengan jawaban dan penjelasan kocak.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-asahotak',
    category: 'Games',
    name: 'Asah Otak Quiz',
    method: 'GET',
    endpoint: '/api/games/asahotak',
    description: 'Pertanyaan asah otak dan teka-teki logika untuk menguji ketangkasan berpikir.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-family100',
    category: 'Games',
    name: 'Family 100 Survey',
    method: 'GET',
    endpoint: '/api/games/family100',
    description: 'Kuis survei Family 100 dengan berbagai pertanyaan populer dan daftar jawaban terbanyak.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-siapakahaku',
    category: 'Games',
    name: 'Siapakah Aku Quiz',
    method: 'GET',
    endpoint: '/api/games/siapakahaku',
    description: 'Tebak profesi, benda, atau hewan berdasarkan petunjuk ciri-ciri kepribadian atau fisik.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-susunkata',
    category: 'Games',
    name: 'Susun Kata Acak',
    method: 'GET',
    endpoint: '/api/games/susunkata',
    description: 'Permainan menyusun huruf-huruf acak menjadi sebuah kata bermakna sesuai kategori petunjuk.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebaktebakan',
    category: 'Games',
    name: 'Tebak-Tebakan Lucu',
    method: 'GET',
    endpoint: '/api/games/tebaktebakan',
    description: 'Ratusan tebak-tebakan lucu, gokil, dan menghibur untuk seru-seruan bareng teman.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tekateki',
    category: 'Games',
    name: 'Teka-Teki Klasik',
    method: 'GET',
    endpoint: '/api/games/tekateki',
    description: 'Kumpulan teka-teki misteri dan tebak kata klasik dengan teka-teki cerdas.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-lengkapikalimat',
    category: 'Games',
    name: 'Lengkapi Kalimat',
    method: 'GET',
    endpoint: '/api/games/lengkapikalimat',
    description: 'Kuis mengisi titik-titik kalimat atau peribahasa yang belum lengkap.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebakkata',
    category: 'Games',
    name: 'Tebak Kata Clue',
    method: 'GET',
    endpoint: '/api/games/tebakkata',
    description: 'Menebak kata rahasia berdasarkan 3 kata petunjuk atau asosiasi kata.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebakkalimat',
    category: 'Games',
    name: 'Tebak Kalimat & Peribahasa',
    method: 'GET',
    endpoint: '/api/games/tebakkalimat',
    description: 'Tebak peribahasa dan susunan kalimat bahasa Indonesia yang tepat.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebakkimia',
    category: 'Games',
    name: 'Tebak Unsur Kimia',
    method: 'GET',
    endpoint: '/api/games/tebakkimia',
    description: 'Kuis edukatif menebak lambang atau nama unsur tabel periodik kimia.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebakbendera',
    category: 'Games',
    name: 'Tebak Bendera Dunia',
    method: 'GET',
    endpoint: '/api/games/tebakbendera',
    description: 'Menebak nama negara berdasarkan gambar bendera kebangsaan resmi di dunia.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebakwarna',
    category: 'Games',
    name: 'Tes Buta Warna Ishihara',
    method: 'GET',
    endpoint: '/api/games/tebakwarna',
    description: 'Uji ketajaman visual mengenali angka tersembunyi pada pelat lingkaran warna Ishihara.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebakgame',
    category: 'Games',
    name: 'Tebak Judul Game',
    method: 'GET',
    endpoint: '/api/games/tebakgame',
    description: 'Menebak judul game populer berdasarkan cuplikan screenshot gameplay.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebaklogo',
    category: 'Games',
    name: 'Tebak Logo Brand & App',
    method: 'GET',
    endpoint: '/api/games/tebaklogo',
    description: 'Menebak nama brand, aplikasi, atau perusahaan dari cuplikan gambar ikon logonya.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebakjkt',
    category: 'Games',
    name: 'Tebak Member JKT48',
    method: 'GET',
    endpoint: '/api/games/tebakjkt',
    description: 'Kuis tebak nama member JKT48 berdasarkan foto potret member.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-karakter-freefire',
    category: 'Games',
    name: 'Tebak Karakter Free Fire',
    method: 'GET',
    endpoint: '/api/games/karakter-freefire',
    description: 'Menebak nama karakter game Free Fire berdasarkan gambar visual karakter.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebaklagu',
    category: 'Games',
    name: 'Tebak Lagu Audio',
    method: 'GET',
    endpoint: '/api/games/tebaklagu',
    description: 'Menebak judul lagu berdasarkan potongan audio klip mp3 yang diputar.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-tebaklirik',
    category: 'Games',
    name: 'Tebak Lirik Lagu',
    method: 'GET',
    endpoint: '/api/games/tebaklirik',
    description: 'Kuis melanjutkan atau menebak judul lagu dari potongan baris lirik lagunya.',
    status: 'Active',
    isImage: false,
    parameters: []
  },
  {
    id: 'games-maths',
    category: 'Games',
    name: 'Kuis Matematika Kilat',
    method: 'GET',
    endpoint: '/api/games/maths',
    description: 'Latihan hitung cepat aritmatika dengan pilihan tingkat kesulitan (noob, easy, medium, hard).',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'mode', type: 'select', required: false, default: 'easy', options: ['noob', 'easy', 'medium', 'hard'], description: 'Tingkat kesulitan' }
    ]
  },
  {
    id: 'games-akinator',
    category: 'Games',
    name: 'Akinator Jin Penembak Pikiran',
    method: 'GET',
    endpoint: '/api/games/akinator',
    description: 'Game Akinator jin ajaib menebak karakter, hewan, atau benda yang sedang Anda pikirkan. Mendukung aksi start, answer (0=Ya, 1=Tidak, 2=Tidak Tahu, 3=Mungkin, 4=Mungkin Tidak), back, dan stop.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'action', type: 'select', required: true, default: 'start', options: ['start', 'answer', 'back', 'stop'], description: 'Aksi permainan (start, answer, back, stop)' },
      { name: 'theme', type: 'select', required: false, default: 'karakter', options: ['karakter', 'hewan', 'benda'], description: 'Tema permainan saat start: karakter, hewan, benda' },
      { name: 'sessionId', type: 'text', required: false, default: '', description: 'ID sesi permainan dari action=start (wajib untuk answer, back, stop)' },
      { name: 'answer', type: 'select', required: false, default: '0', options: ['0', '1', '2', '3', '4'], description: 'Pilihan jawaban (0=Ya, 1=Tidak, 2=Tidak Tahu, 3=Mungkin, 4=Mungkin Tidak)' }
    ]
  },

  {
    id: 'stalker-roblox',
    category: 'Stalker',
    name: 'Roblox Profile Stalker',
    method: 'GET',
    endpoint: '/api/stalker/roblox',
    description: 'Melihat profil lengkap pemain Roblox termasuk avatar, username, display name, bio, jumlah pengikut (followers), yang diikuti (following), koneksi/teman (friends), tanggal pembuatan akun, status banned, dan status online/presence.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'username', type: 'text', required: true, default: 'Roblox', description: 'Username atau User ID Roblox' }
    ]
  },
  {
    id: 'stalker-freefire',
    category: 'Stalker',
    name: 'Free Fire Account Stalker',
    method: 'GET',
    endpoint: '/api/stalker/freefire',
    description: 'Mengecek dan melihat profil akun Free Fire (FF) berdasarkan Player ID / UID, termasuk validitas akun dan nickname.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '212918804', description: 'Player ID / UID Free Fire' }
    ]
  },
  {
    id: 'stalker-mobile-legends',
    category: 'Stalker',
    name: 'Mobile Legends Stalker',
    method: 'GET',
    endpoint: '/api/stalker/mobile-legends',
    description: 'Mengecek akun dan nickname Mobile Legends: Bang Bang berdasarkan User ID & Zone ID server.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '189676589', description: 'User ID Mobile Legends' },
      { name: 'zone', type: 'text', required: true, default: '2985', description: 'Zone / Server ID Mobile Legends' }
    ]
  },
  {
    id: 'stalker-pointblank',
    category: 'Stalker',
    name: 'Point Blank Stalker',
    method: 'GET',
    endpoint: '/api/stalker/pointblank',
    description: 'Mengecek akun dan nickname game Point Blank (Zepetto) berdasarkan User ID.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '12345678', description: 'User ID Point Blank' }
    ]
  },
  {
    id: 'stalker-valorant',
    category: 'Stalker',
    name: 'Valorant Account Stalker',
    method: 'GET',
    endpoint: '/api/stalker/valorant',
    description: 'Mengecek profil dan akun game Valorant Riot Games berdasarkan Riot ID.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: 'Riot#NA1', description: 'Riot ID Valorant (Username#Tag)' }
    ]
  },
  {
    id: 'stalker-codm',
    category: 'Stalker',
    name: 'Call of Duty Mobile Stalker',
    method: 'GET',
    endpoint: '/api/stalker/codm',
    description: 'Mengecek akun dan nickname game Call of Duty Mobile (CODM) berdasarkan OpenID / UID.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '12345678', description: 'OpenID / UID CODM' }
    ]
  },
  {
    id: 'stalker-aov',
    category: 'Stalker',
    name: 'Arena of Valor Stalker',
    method: 'GET',
    endpoint: '/api/stalker/aov',
    description: 'Mengecek nickname dan server akun game Arena of Valor (AOV) berdasarkan UID.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '2748846783202461', description: 'UID Akun AOV' }
    ]
  },
  {
    id: 'stalker-eight-ball-pool',
    category: 'Stalker',
    name: '8 Ball Pool Stalker',
    method: 'GET',
    endpoint: '/api/stalker/eight-ball-pool',
    description: 'Mengecek akun dan nickname game 8 Ball Pool Miniclip berdasarkan Unique ID.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '12345678', description: 'Unique ID 8 Ball Pool' }
    ]
  },
  {
    id: 'stalker-hago',
    category: 'Stalker',
    name: 'Hago Account Stalker',
    method: 'GET',
    endpoint: '/api/stalker/hago',
    description: 'Mengecek profil dan nickname akun game Hago berdasarkan User ID.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '12345678', description: 'User ID Akun Hago' }
    ]
  },
  {
    id: 'stalker-dragon-city',
    category: 'Stalker',
    name: 'Dragon City Stalker',
    method: 'GET',
    endpoint: '/api/stalker/dragon-city',
    description: 'Mengecek profil dan nickname game Dragon City berdasarkan User ID.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '12345678', description: 'User ID Dragon City' }
    ]
  },
  {
    id: 'stalker-sausageman',
    category: 'Stalker',
    name: 'Sausage Man Stalker',
    method: 'GET',
    endpoint: '/api/stalker/sausageman',
    description: 'Mengecek akun dan karakter game Sausage Man berdasarkan Character ID.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '12345678', description: 'Character ID Sausage Man' }
    ]
  },
  {
    id: 'stalker-genshin',
    category: 'Stalker',
    name: 'Genshin Impact Stalker',
    method: 'GET',
    endpoint: '/api/stalker/genshin',
    description: 'Mengecek akun game Genshin Impact berdasarkan UID dan Server Region.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '800000001', description: 'UID Akun Genshin' },
      { name: 'server', type: 'select', required: true, default: 'os_asia', options: ['os_asia', 'os_usa', 'os_euro', 'os_cht'], description: 'Server Region' }
    ]
  },
  {
    id: 'stalker-honkai-star-rail',
    category: 'Stalker',
    name: 'Honkai: Star Rail Stalker',
    method: 'GET',
    endpoint: '/api/stalker/honkai-star-rail',
    description: 'Mengecek akun game Honkai: Star Rail berdasarkan UID dan Server Region.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'id', type: 'text', required: true, default: '800000001', description: 'UID Akun Honkai Star Rail' },
      { name: 'server', type: 'select', required: true, default: 'os_asia', options: ['os_asia', 'os_usa', 'os_euro', 'os_cht'], description: 'Server Region' }
    ]
  },
  {
    id: 'stalker-pinterest',
    category: 'Stalker',
    name: 'Pinterest Profile Stalker',
    method: 'GET',
    endpoint: '/api/stalker/pinterest',
    description: 'Melihat profil lengkap akun Pinterest termasuk followers, following, pins, boards, avatar, dan bio.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'username', type: 'text', required: true, default: 'jokowi', description: 'Username atau link profil Pinterest' }
    ]
  },
  {
    id: 'stalker-youtube',
    category: 'Stalker',
    name: 'YouTube Channel Stalker',
    method: 'GET',
    endpoint: '/api/stalker/youtube',
    description: 'Melihat statistik channel YouTube termasuk nama channel, subscriber, total video, avatar, dan deskripsi.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'username', type: 'text', required: true, default: 'windahbasudara', description: 'Username channel (@name) atau link YouTube' }
    ]
  },
  {
    id: 'stalker-npm',
    category: 'Stalker',
    name: 'NPM Package Stalker',
    method: 'GET',
    endpoint: '/api/stalker/npm',
    description: 'Melihat detail informasi package dari registri resmi NPM (versi terbaru, author, dependencies, lisensi, repo).',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'package', type: 'text', required: true, default: 'express', description: 'Nama package NPM (contoh: express, axios)' }
    ]
  },
  {
    id: 'stalker-github',
    category: 'Stalker',
    name: 'GitHub Profile Stalker',
    method: 'GET',
    endpoint: '/api/stalker/github',
    description: 'Melihat statistik lengkap profil developer GitHub termasuk followers, repositori publik, dan bio.',
    status: 'Active',
    isImage: false,
    parameters: [
      { name: 'username', type: 'text', required: true, default: 'octocat', description: 'Username akun GitHub' }
    ]
  }
];

module.exports = {
  API_REGISTRY,
  CATEGORIES: ['All Fitur', 'Maker', 'Canvas', 'AI', 'Downloader', 'Anime', 'Tools', 'Bypass', 'Games', 'Stalker', 'Search', 'Primbon', 'Random', 'Islami']
};
