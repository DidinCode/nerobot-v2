
if (!window.__neroBgMusicLoaded && !document.querySelector('script[src*="bg-music.js"]')) {
    const musicScript = document.createElement('script');
    musicScript.src = '/js/bg-music.js';
    document.head.appendChild(musicScript);
}

document.addEventListener('DOMContentLoaded', () => {

    const themeBtn = document.getElementById('theme-toggle');
    const themeIcon = themeBtn ? themeBtn.querySelector('i') : null;
    const currentTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);

    if (themeIcon) {
        themeIcon.className = currentTheme === 'dark' ? 'ph ph-sun' : 'ph ph-moon';
    }

    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            let theme = document.documentElement.getAttribute('data-theme');
            theme = theme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem('theme', theme);
            if (themeIcon) {
                themeIcon.className = theme === 'dark' ? 'ph ph-sun' : 'ph ph-moon';
            }
        });
    }

    const closeSidebar = () => document.getElementById('sidebar')?.classList.remove('open');
    // A browser back/forward cache restore skips DOMContentLoaded. Resetting
    // here prevents the topbar opener from staying hidden after navigation.
    window.addEventListener('pageshow', closeSidebar);

    function toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;
        sidebar.classList.toggle('open');
    }

    if (!window.__themeGlobalEventsBound) {
        window.__themeGlobalEventsBound = true;
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('#topbar-sidebar-toggle, #sidebar-toggle-btn, .sidebar-toggle-trigger');
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();
            toggleSidebar();
        });
        document.addEventListener('keydown', (e) => {
            const sb = document.getElementById('sidebar');
            if (e.key === 'Escape' && sb && sb.classList.contains('open')) {
                sb.classList.remove('open');
            }
        });

        document.addEventListener('click', (e) => {
            const sb = document.getElementById('sidebar');
            if (sb && sb.classList.contains('open') && window.innerWidth <= 768) {
                if (!sb.contains(e.target) && !e.target.closest('#topbar-sidebar-toggle') && !e.target.closest('#sidebar-toggle-btn')) {
                    sb.classList.remove('open');
                }
            }
        });
    }
});

