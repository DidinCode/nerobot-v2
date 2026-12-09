
(function () {
  'use strict';

  if (window.__neroBgMusicLoaded) return;
  window.__neroBgMusicLoaded = true;

  const MUSIC_SRC = '/assets/music.mp3';
  const TARGET_VOLUME = 0.4;
  const KEY_PLAYING = 'nero_bgm_playing';
  const KEY_TIME = 'nero_bgm_time';
  const KEY_TS = 'nero_bgm_ts';
  const KEY_ENDED = 'nero_bgm_ended';

  if (sessionStorage.getItem(KEY_ENDED) === 'true') {
    return;
  }

  let audio = window.__neroBgAudio;
  if (!audio) {
    audio = new Audio(MUSIC_SRC);
    audio.preload = 'auto';
    audio.volume = TARGET_VOLUME;
    audio.loop = false;
    window.__neroBgAudio = audio;

    audio.addEventListener('ended', function () {
      sessionStorage.setItem(KEY_ENDED, 'true');
      sessionStorage.removeItem(KEY_PLAYING);
      sessionStorage.removeItem(KEY_TIME);
      sessionStorage.removeItem(KEY_TS);
    });

    audio.addEventListener('timeupdate', function () {
      if (!audio.paused && !audio.ended) {
        sessionStorage.setItem(KEY_TIME, audio.currentTime.toString());
        sessionStorage.setItem(KEY_TS, Date.now().toString());
      }
    });
  }

  function startOrResumeAudio(seekToSaved) {
    if (sessionStorage.getItem(KEY_ENDED) === 'true') return;

    audio.volume = TARGET_VOLUME;

    if (seekToSaved) {
      const savedTime = parseFloat(sessionStorage.getItem(KEY_TIME) || '0');
      const savedTs = parseFloat(sessionStorage.getItem(KEY_TS) || '0');
      let targetTime = savedTime;

      if (savedTs && savedTime > 0) {
        const elapsed = (Date.now() - savedTs) / 1000;
        if (elapsed > 0 && elapsed < 6) {
          targetTime += elapsed;
        }
      }

      if (targetTime > 0 && Math.abs(audio.currentTime - targetTime) > 0.4) {
        try {
          audio.currentTime = targetTime;
        } catch (e) {}
      }
    }

    const promise = audio.play();
    if (promise !== undefined) {
      promise
        .then(function () {
          sessionStorage.setItem(KEY_PLAYING, 'true');
        })
        .catch(function () {

        });
    }
  }

  if (sessionStorage.getItem(KEY_PLAYING) === 'true') {
    startOrResumeAudio(true);
  }

  function handleUserGesture() {
    if (sessionStorage.getItem(KEY_ENDED) === 'true') return;
    if (audio.paused) {
      startOrResumeAudio(false);
    }
  }

  ['click', 'pointerdown', 'keydown', 'touchstart'].forEach(function (evt) {
    window.addEventListener(evt, handleUserGesture, { capture: true, passive: true });
  });

  function saveState() {
    if (!audio.paused && !audio.ended) {
      sessionStorage.setItem(KEY_PLAYING, 'true');
      sessionStorage.setItem(KEY_TIME, audio.currentTime.toString());
      sessionStorage.setItem(KEY_TS, Date.now().toString());
    }
  }

  window.addEventListener('beforeunload', saveState);
  window.addEventListener('pagehide', saveState);

  function shouldIntercept(anchor) {
    if (!anchor || !anchor.href) return false;
    if (anchor.target && anchor.target !== '_self' && anchor.target !== '') return false;
    if (anchor.hasAttribute('download')) return false;
    if (anchor.hasAttribute('data-no-pjax')) return false;

    const href = anchor.getAttribute('href') || '';
    if (href.startsWith('#') || href.startsWith('javascript:')) return false;

    try {
      const url = new URL(anchor.href, window.location.origin);
      if (url.origin !== window.location.origin) return false;

      if (
        url.pathname.startsWith('/auth/') ||
        url.pathname === '/logout' ||
        url.pathname.startsWith('/api') ||
        url.pathname === '/tools' ||
        url.pathname.startsWith('/admin')
      ) {
        return false;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  async function pjaxNavigate(targetUrl, push) {
    try {
      const res = await fetch(targetUrl);
      if (!res.ok) {
        window.location.href = targetUrl;
        return;
      }

      const html = await res.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');

      document.title = doc.title;

      const currentHrefs = new Set(
        Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(l => l.href)
      );
      doc.querySelectorAll('link[rel="stylesheet"]').forEach(l => {
        if (!currentHrefs.has(l.href)) {
          const newLink = document.createElement('link');
          newLink.rel = 'stylesheet';
          newLink.href = l.href;
          document.head.appendChild(newLink);
        }
      });

      doc.querySelectorAll('head style').forEach(s => {
        const newStyle = document.createElement('style');
        newStyle.textContent = s.textContent;
        document.head.appendChild(newStyle);
      });

      const newTheme = doc.documentElement.getAttribute('data-theme');
      if (newTheme) {
        document.documentElement.setAttribute('data-theme', newTheme);
      }
      document.body.className = doc.body.className;

      document.body.innerHTML = doc.body.innerHTML;

      if (push) {
        window.history.pushState({ pjax: true, url: targetUrl }, '', targetUrl);
      }
      window.scrollTo(0, 0);

      const scripts = Array.from(doc.querySelectorAll('script'));
      scripts.forEach(s => {
        if (s.src && s.src.includes('bg-music.js')) return;
        const newScript = document.createElement('script');
        Array.from(s.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
        if (s.innerHTML) newScript.textContent = s.innerHTML;
        document.body.appendChild(newScript);
      });

      document.dispatchEvent(new Event('DOMContentLoaded'));
      window.dispatchEvent(new Event('load'));
    } catch (err) {
      console.warn('[PJAX] Navigation fallback:', err);
      window.location.href = targetUrl;
    }
  }

  document.addEventListener('click', function (e) {
    handleUserGesture();

    const anchor = e.target.closest('a');
    if (anchor && shouldIntercept(anchor)) {
      e.preventDefault();
      pjaxNavigate(anchor.href, true);
    }
  });

  window.addEventListener('popstate', function () {
    pjaxNavigate(window.location.href, false);
  });

  document.addEventListener('submit', async function (e) {
    handleUserGesture();

    const form = e.target;
    if (form.hasAttribute('data-no-pjax') || form.enctype === 'multipart/form-data') {
      return;
    }

    const action = form.getAttribute('action') || window.location.href;
    const method = (form.method || 'GET').toUpperCase();

    try {
      const url = new URL(action, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (url.pathname.startsWith('/api') || url.pathname.startsWith('/admin')) return;

      e.preventDefault();

      let fetchOptions = { method, redirect: 'follow' };
      if (method === 'POST') {
        const formData = new FormData(form);
        fetchOptions.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
        fetchOptions.body = new URLSearchParams(formData);
      }

      const res = await fetch(action, fetchOptions);
      const targetUrl = res.url || action;
      const html = await res.text();

      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');

      document.title = doc.title;
      const newTheme = doc.documentElement.getAttribute('data-theme');
      if (newTheme) {
        document.documentElement.setAttribute('data-theme', newTheme);
      }
      document.body.className = doc.body.className;
      document.body.innerHTML = doc.body.innerHTML;

      window.history.pushState({ pjax: true, url: targetUrl }, '', targetUrl);
      window.scrollTo(0, 0);

      const scripts = Array.from(doc.querySelectorAll('script'));
      scripts.forEach(s => {
        if (s.src && s.src.includes('bg-music.js')) return;
        const newScript = document.createElement('script');
        Array.from(s.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
        if (s.innerHTML) newScript.textContent = s.innerHTML;
        document.body.appendChild(newScript);
      });

      document.dispatchEvent(new Event('DOMContentLoaded'));
      window.dispatchEvent(new Event('load'));
    } catch (err) {
      console.warn('[PJAX Form] Fallback:', err);
      form.submit();
    }
  });
})();
