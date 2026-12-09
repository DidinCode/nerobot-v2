(function() {
    const translations = {
        id: {

            "nav.dashboard": "Dashboard",
            "nav.servers": "Server Discord",
            "nav.profile": "Profil Anda",
            "nav.admin": "Admin Panel",
            "nav.privacy": "Privacy Policy",
            "nav.tos": "Terms of Service",
            "nav.settings": "Pengaturan",
            "nav.logout": "Logout",
            "nav.login": "Login",

            "topbar.profile": "Profil Pengguna",
            "topbar.dashboard": "Dashboard",
            "topbar.theme": "Toggle Tema",
            "topbar.lang": "Ganti Bahasa (ID / EN)",
            "topbar.search_placeholder": "Cari apa saja...",
            "topbar.online": "Online",

            "dash.greeting_sub": "Dashboard untuk mengatur dan memantau Nero Bot di server kalian.",
            "dash.stat_servers": "Total Server Terhubung",
            "dash.stat_users": "Total Pengguna / Member",
            "dash.stat_commands": "Command Bot Aktif",
            "dash.stat_ping": "Gateway Ping & Latensi",
            "dash.live_status": "Status Live",
            "dash.chart_title": "Trafik Penggunaan Command",
            "dash.chart_sub": "Statistik pemanggilan command 7 hari terakhir",
            "dash.chart_sync": "Sinkronisasi Realtime",
            "dash.uptime_title": "Kesehatan & Uptime Bot",
            "dash.uptime_desc": "Proses node.js berjalan stabil tanpa kendala memori.",
            "dash.queue_title": "Tugas Antrean Otomatis",
            "dash.queue_desc": "Semua antrean broadcast & welcome terkirim instan.",
            "dash.queue_status": "Optimal",
            "dash.activity_title": "Aktivitas Terbaru",
            "dash.activity_feed": "Realtime Feed",
            "dash.activity_spam": "Menyaring pesan spam otomatis",
            "dash.activity_just_now": "Baru saja",
            "dash.activity_sub": "Pembayaran donasi server terverifikasi",
            "dash.activity_hour_ago": "1 jam lalu",
            "dash.activity_welcome": "Kartu sambutan otomatis terkirim",
            "dash.activity_hours_ago": "2 jam lalu",
            "dash.schedule_title": "Jadwal & Rutinitas Bot Nero",
            "dash.schedule_auto": "Otomatis",
            "dash.schedule_backup": "Auto-Backup Database SQLite • 06:30 - 07:15",
            "dash.schedule_sync": "Sinkronisasi Guild & Cek Izin Bot • 07:30 - 08:15",
            "dash.schedule_bc": "Jadwal Broadcast & Pembersihan Cache • 08:30 - 09:15",
            "dash.servers_title": "Server Discord Anda",
            "dash.servers_sub": "Pilih server untuk mengonfigurasi welcome message dan kustomisasi banner sambutan.",
            "dash.servers_active": "Server Aktif",
            "dash.servers_manage": "Kelola Server",
            "dash.servers_empty_title": "Belum Ada Server Terdeteksi",
            "dash.servers_empty_desc": "Pastikan akun Discord Anda adalah pemilik server atau Anda telah diberikan akses konfigurasi oleh admin bot.",
            "dash.social_title": "Komunitas & Media Sosial",
            "dash.social_sub": "Kunjungi channel resmi dan bergabunglah dengan komunitas Nero Bot.",
            "dash.join_discord": "Gabung Discord",
            "dash.follow_tiktok": "Follow TikTok",
            "dash.sub_youtube": "Subscribe YouTube",
            "dash.visit_web": "Kunjungi Web",

            "dash.cat_title": "Kategori Command Populer",
            "dash.cat_month": "Bulan Ini",
            "dash.cat_total": "TOTAL EKSEKUSI",
            "dash.cat_mod": "Moderasi",
            "dash.cat_voice": "Voice",
            "dash.cat_util": "Utilitas",
            "dash.cat_games": "Games",
            "dash.cluster_title": "Node.js Cluster Health",
            "dash.cluster_uptime": "UPTIME 7D",
            "dash.cluster_mem": "HEAP MEM",
            "dash.tele_title": "TELEMETRI & KESEHATAN SISTEM KLASTER NERO",
            "dash.tele_sub": "Monitoring performa node, penggunaan memori, dan buffer antrean secara realtime.",
            "dash.tele_nodes": "5 Active Telemetry Nodes",
            "dash.tele_cpu": "CPU Core Load",
            "dash.tele_cpu_sub": "Node.js V8 Process",
            "dash.tele_mem": "Memory Allocation",
            "dash.tele_mem_sub": "Heap Optimal & Stable",
            "dash.tele_queue": "Queue Buffer",
            "dash.tele_queue_sub": "Instant Event Dispatch",
            "dash.tele_api": "API Success Rate",
            "dash.tele_api_sub": "Safe Rate Limit Quota",
            "dash.tele_sla": "SLA Reliability",
            "dash.tele_sla_sub": "99.98% Gateway Health",

            "profile.title": "Pengaturan Profil & Akun",
            "profile.subtitle": "Kelola data akun login, ubah password akun Anda, dan sesuaikan preferensi bahasa antarmuka.",
            "profile.info_title": "Informasi Akun",
            "profile.info_desc": "Data identitas Discord dan peran akun login Anda.",
            "profile.linked_discord": "Discord ID Terhubung",
            "profile.role": "Hak Akses (Role)",
            "profile.username": "Username Login",
            "profile.username_placeholder": "Masukkan username baru",
            "profile.username_help": "Gunakan username ini untuk login ke dashboard web.",
            "profile.btn_save_username": "Simpan Perubahan Username",

            "profile.password_title": "Keamanan & Ubah Password",
            "profile.password_desc": "Perbarui password akun Anda secara mandiri untuk keamanan.",
            "profile.current_password": "Password Saat Ini",
            "profile.current_password_placeholder": "Masukkan password lama Anda",
            "profile.new_password": "Password Baru (Minimal 6 karakter)",
            "profile.new_password_placeholder": "Masukkan password baru",
            "profile.confirm_password": "Konfirmasi Password Baru",
            "profile.confirm_password_placeholder": "Ulangi password baru Anda",
            "profile.btn_save_password": "Perbarui Password Akun",
            "profile.security_notice": "Catatan Keamanan: Password Anda diamankan dengan enkripsi bcrypt yang kuat. Jangan berikan password kepada siapapun.",

            "profile.lang_title": "Preferensi Bahasa (Language)",
            "profile.lang_desc": "Pilih bahasa tampilan untuk antarmuka website dashboard.",
            "profile.lang_id_title": "Bahasa Indonesia",
            "profile.lang_id_desc": "Tampilan seluruh website dalam Bahasa Indonesia",
            "profile.lang_en_title": "English (US)",
            "profile.lang_en_desc": "Switch entire website interface to English",

            "server.welcome": "Atur Welcome",
            "server.welcome_sub": "Pesan sambutan & canvas",
            "server.announcement": "Pengumuman",
            "server.announcement_sub": "Kirim pengumuman resmi",
            "server.structure": "Kelola Letak",
            "server.structure_sub": "Struktur saluran Discord",
            "server.bot": "Atur Bot",
            "server.bot_sub": "Nama bot & profil server",
            "server.connected": "Terhubung",
            "server.btn_category": "+ Kategori",
            "server.btn_channel": "+ Saluran",
            "server.drag_hint": "Tahan & geser (drag & drop) atau gunakan tombol panah ▲ ▼ untuk mengatur urutan posisi saluran di Discord.",
            "server.save_welcome": "Simpan Konfigurasi Welcome",
            "server.save_announcement": "Simpan Pengaturan Saja",
            "server.send_announcement": "Kirim Pengumuman Sekarang",
            "server.save_bot": "Simpan Pengaturan Bot",

            "admin.title": "Panel Administrasi & Pengaturan",
            "admin.subtitle": "Kelola pengguna, panel tautan dashboard, serta broadcast pesan ke semua server.",
            "admin.links_title": "Pengaturan Tautan & Panel Dashboard",
            "admin.links_desc": "Kustomisasi link media sosial dan banner pengumuman yang muncul di dashboard.",
            "admin.btn_save_links": "Simpan Pengaturan Dashboard",
            "admin.broadcast_title": "Kirim Broadcast Global ke Semua Server",
            "admin.broadcast_btn": "Kirim Broadcast Sekarang"
        },
        en: {

            "nav.dashboard": "Dashboard",
            "nav.servers": "Discord Servers",
            "nav.profile": "My Profile",
            "nav.admin": "Admin Panel",
            "nav.privacy": "Privacy Policy",
            "nav.tos": "Terms of Service",
            "nav.settings": "Settings",
            "nav.logout": "Logout",
            "nav.login": "Login",

            "topbar.profile": "User Profile",
            "topbar.dashboard": "Dashboard",
            "topbar.theme": "Toggle Theme",
            "topbar.lang": "Switch Language (ID / EN)",
            "topbar.search_placeholder": "Search anything...",
            "topbar.online": "Online",

            "dash.greeting_sub": "Control panel to configure and monitor Nero Bot across all your servers.",
            "dash.stat_servers": "Total Connected Servers",
            "dash.stat_users": "Total Members / Users",
            "dash.stat_commands": "Active Bot Commands",
            "dash.stat_ping": "Gateway Ping & Latency",
            "dash.live_status": "Live Status",
            "dash.chart_title": "Command Usage Traffic",
            "dash.chart_sub": "Command invocation statistics over the past 7 days",
            "dash.chart_sync": "Realtime Sync",
            "dash.uptime_title": "Bot Health & Uptime",
            "dash.uptime_desc": "Node.js process running stable with healthy memory.",
            "dash.queue_title": "Automated Task Queue",
            "dash.queue_desc": "All broadcast & welcome queues dispatched immediately.",
            "dash.queue_status": "Optimal",
            "dash.activity_title": "Recent Activity",
            "dash.activity_feed": "Realtime Feed",
            "dash.activity_spam": "Filtered spam message automatically",
            "dash.activity_just_now": "Just now",
            "dash.activity_sub": "Server donation verified successfully",
            "dash.activity_hour_ago": "1 hour ago",
            "dash.activity_welcome": "Welcome banner dispatched automatically",
            "dash.activity_hours_ago": "2 hours ago",
            "dash.schedule_title": "Nero Bot Schedule & Routines",
            "dash.schedule_auto": "Automated",
            "dash.schedule_backup": "Auto-Backup SQLite Database • 06:30 - 07:15",
            "dash.schedule_sync": "Guild Sync & Permission Audit • 07:30 - 08:15",
            "dash.schedule_bc": "Broadcast Schedule & Cache Cleanup • 08:30 - 09:15",
            "dash.servers_title": "Your Discord Servers",
            "dash.servers_sub": "Select a server to customize welcome messages and greeting banner canvases.",
            "dash.servers_active": "Active Servers",
            "dash.servers_manage": "Manage Server",
            "dash.servers_empty_title": "No Servers Detected Yet",
            "dash.servers_empty_desc": "Ensure your Discord account owns a server or you have been granted access by the bot administrator.",
            "dash.social_title": "Community & Social Links",
            "dash.social_sub": "Visit official channels and join the vibrant Nero Bot community.",
            "dash.join_discord": "Join Discord",
            "dash.follow_tiktok": "Follow TikTok",
            "dash.sub_youtube": "Subscribe YouTube",
            "dash.visit_web": "Visit Website",

            "dash.cat_title": "Popular Command Categories",
            "dash.cat_month": "This Month",
            "dash.cat_total": "TOTAL EXECUTIONS",
            "dash.cat_mod": "Moderation",
            "dash.cat_voice": "Voice",
            "dash.cat_util": "Utilities",
            "dash.cat_games": "Games",
            "dash.cluster_title": "Node.js Cluster Health",
            "dash.cluster_uptime": "7D UPTIME",
            "dash.cluster_mem": "HEAP MEM",
            "dash.tele_title": "NERO CLUSTER SYSTEM HEALTH & TELEMETRY",
            "dash.tele_sub": "Realtime monitoring for node performance, memory usage, and queue buffers.",
            "dash.tele_nodes": "5 Active Telemetry Nodes",
            "dash.tele_cpu": "CPU Core Load",
            "dash.tele_cpu_sub": "Node.js V8 Process",
            "dash.tele_mem": "Memory Allocation",
            "dash.tele_mem_sub": "Heap Optimal & Stable",
            "dash.tele_queue": "Queue Buffer",
            "dash.tele_queue_sub": "Instant Event Dispatch",
            "dash.tele_api": "API Success Rate",
            "dash.tele_api_sub": "Safe Rate Limit Quota",
            "dash.tele_sla": "SLA Reliability",
            "dash.tele_sla_sub": "99.98% Gateway Health",

            "profile.title": "Profile & Account Settings",
            "profile.subtitle": "Manage login credentials, update password, and customize interface language preferences.",
            "profile.info_title": "Account Information",
            "profile.info_desc": "Your Discord identity and system access role details.",
            "profile.linked_discord": "Connected Discord ID",
            "profile.role": "Access Role",
            "profile.username": "Login Username",
            "profile.username_placeholder": "Enter your new username",
            "profile.username_help": "Use this username to log in to the web dashboard.",
            "profile.btn_save_username": "Save Username Changes",

            "profile.password_title": "Security & Change Password",
            "profile.password_desc": "Update your dashboard login password independently for better security.",
            "profile.current_password": "Current Password",
            "profile.current_password_placeholder": "Enter your current password",
            "profile.new_password": "New Password (Min. 6 characters)",
            "profile.new_password_placeholder": "Enter new password",
            "profile.confirm_password": "Confirm New Password",
            "profile.confirm_password_placeholder": "Re-enter your new password",
            "profile.btn_save_password": "Update Account Password",
            "profile.security_notice": "Security Notice: Your password is safe and encrypted using strong bcrypt hashing.",

            "profile.lang_title": "Language Preferences",
            "profile.lang_desc": "Choose your preferred interface language for the web dashboard.",
            "profile.lang_id_title": "Bahasa Indonesia",
            "profile.lang_id_desc": "Display dashboard interface in Indonesian",
            "profile.lang_en_title": "English (US)",
            "profile.lang_en_desc": "Display dashboard interface in English",

            "server.welcome": "Welcome Setup",
            "server.welcome_sub": "Greeting message & canvas",
            "server.announcement": "Announcements",
            "server.announcement_sub": "Broadcast official news",
            "server.structure": "Channel Layout",
            "server.structure_sub": "Discord channel hierarchy",
            "server.bot": "Bot Settings",
            "server.bot_sub": "Bot nickname & server profile",
            "server.connected": "Connected",
            "server.btn_category": "+ Category",
            "server.btn_channel": "+ Channel",
            "server.drag_hint": "Drag and drop or use arrow buttons ▲ ▼ to adjust channel order in Discord.",
            "server.save_welcome": "Save Welcome Configuration",
            "server.save_announcement": "Save Settings Only",
            "server.send_announcement": "Send Announcement Now",
            "server.save_bot": "Save Bot Settings",

            "admin.title": "Administration & Settings Panel",
            "admin.subtitle": "Manage users, configure dashboard panel links, and broadcast messages to all servers.",
            "admin.links_title": "Dashboard Links & Panel Settings",
            "admin.links_desc": "Customize social media links and announcement banner displayed on the dashboard.",
            "admin.btn_save_links": "Save Dashboard Settings",
            "admin.broadcast_title": "Send Global Broadcast to All Servers",
            "admin.broadcast_btn": "Send Broadcast Now"
        }
    };

    function getCurrentLanguage() {
        return localStorage.getItem('nero_lang') || 'id';
    }

    function showLanguageToast(lang) {
        let toast = document.getElementById('nero-lang-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'nero-lang-toast';
            toast.className = 'lang-toast-notification';
            document.body.appendChild(toast);
        }
        const msg = lang === 'en' ? '🇺🇸 Language switched to English' : '🇮🇩 Bahasa diubah ke Bahasa Indonesia';
        toast.innerHTML = `<i class="ph ph-translate" style="font-size: 16px;"></i> <span>${msg}</span>`;
        toast.classList.add('show');
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => {
            toast.classList.remove('show');
        }, 2200);
    }

    function updateDynamicGreeting(lang) {
        const greetingH1 = document.getElementById('dynamic-greeting');
        if (!greetingH1) return;
        const username = greetingH1.getAttribute('data-username') || '';
        const now = new Date();
        const hour = now.getHours();
        let text = '';
        if (lang === 'en') {
            if (hour >= 4 && hour < 12) text = 'Good Morning';
            else if (hour >= 12 && hour < 17) text = 'Good Afternoon';
            else if (hour >= 17 && hour < 21) text = 'Good Evening';
            else text = 'Good Night';
        } else {
            if (hour >= 4 && hour < 11) text = 'Selamat Pagi';
            else if (hour >= 11 && hour < 15) text = 'Selamat Siang';
            else if (hour >= 15 && hour < 18) text = 'Selamat Sore';
            else text = 'Selamat Malam';
        }
        greetingH1.textContent = `${text}${username ? ', ' + username : ''}!`;
    }

    function applyTranslations(lang, showToast = false) {
        const dict = translations[lang] || translations.id;
        document.documentElement.setAttribute('lang', lang);

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key]) {
                if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    if (el.hasAttribute('placeholder')) el.placeholder = dict[key];
                } else {
                    el.textContent = dict[key];
                }
            }
        });

        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (dict[key]) {
                el.placeholder = dict[key];
            }
        });

        document.querySelectorAll('[data-i18n-title]').forEach(el => {
            const key = el.getAttribute('data-i18n-title');
            if (dict[key]) {
                el.title = dict[key];
            }
        });

        const topbarLangBadge = document.getElementById('topbar-lang-badge');
        if (topbarLangBadge) {
            topbarLangBadge.textContent = lang === 'en' ? 'EN' : 'ID';
        }

        document.querySelectorAll('.lang-choice-card').forEach(card => {
            if (card.getAttribute('data-lang') === lang) {
                card.classList.add('active');
            } else {
                card.classList.remove('active');
            }
        });

        updateDynamicGreeting(lang);

        if (showToast) {
            showLanguageToast(lang);
        }

        window.dispatchEvent(new CustomEvent('neroLanguageChanged', { detail: { lang } }));
    }

    function setLanguage(lang) {
        if (lang !== 'id' && lang !== 'en') lang = 'id';
        localStorage.setItem('nero_lang', lang);
        applyTranslations(lang, true);
    }

    function toggleLanguage() {
        const current = getCurrentLanguage();
        const next = current === 'en' ? 'id' : 'en';
        setLanguage(next);
    }

    window.neroI18n = {
        setLanguage,
        toggleLanguage,
        getCurrentLanguage,
        t: (key) => {
            const lang = getCurrentLanguage();
            return (translations[lang] && translations[lang][key]) || (translations.id && translations.id[key]) || key;
        }
    };
    window.setLanguage = setLanguage;
    window.toggleLanguage = toggleLanguage;

    document.addEventListener('DOMContentLoaded', () => {
        const current = getCurrentLanguage();
        applyTranslations(current, false);

        const topbarBtn = document.getElementById('topbar-lang-btn');
        if (topbarBtn) {
            topbarBtn.addEventListener('click', (e) => {
                e.preventDefault();
                toggleLanguage();
            });
        }
    });
})();
