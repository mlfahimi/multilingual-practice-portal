(() => {
  'use strict';
  const html = document.documentElement;
  const themeButton = document.querySelector('.theme-toggle');
  const get = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const put = (key, value) => { try { localStorage.setItem(key, value); } catch (_) {} };
  function themeLabels() {
    const dark = html.dataset.theme === 'dark';
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.setAttribute('aria-label', dark ? themeButton.dataset.lightLabel : themeButton.dataset.darkLabel);
    themeButton.title = themeButton.getAttribute('aria-label');
  }
  function applyThemePreference() {
    const choice = get('us-theme');
    html.dataset.theme = choice === 'dark' ? 'dark' : 'light';
    themeLabels();
  }
  themeLabels();
  themeButton.addEventListener('click', () => {
    html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
    put('us-theme', html.dataset.theme);
    themeLabels();
  });
  window.addEventListener('storage', e => { if (e.key === 'us-theme' || e.key === null) applyThemePreference(); });
  window.addEventListener('website-preferences-reset', applyThemePreference);
  const picker = document.querySelector('.language-picker');
  document.querySelectorAll('[data-language]').forEach(a => {
    a.addEventListener('click', () => {
      put('us-language', a.dataset.language);
      if (document.body.dataset.page === 'home') a.hash = location.hash;
    });
  });
  document.addEventListener('click', e => { if (!picker.contains(e.target)) picker.open = false; });
  const menu = document.querySelector('#mobile-menu');
  const menuButton = document.querySelector('.menu-toggle');
  function closeMenu() {
    menu.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', menuButton.dataset.openLabel);
  }
  menuButton.addEventListener('click', () => {
    const opening = menu.hidden;
    menu.hidden = !opening;
    menuButton.setAttribute('aria-expanded', String(opening));
    menuButton.setAttribute('aria-label', opening ? menuButton.dataset.closeLabel : menuButton.dataset.openLabel);
    picker.open = false;
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) closeMenu(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!menu.hidden) { closeMenu(); menuButton.focus(); }
      picker.open = false;
    }
  });
  const header = document.querySelector('.header');
  const scrolled = () => header.classList.toggle('scrolled', window.scrollY > 12);
  window.addEventListener('scroll', scrolled, {passive:true});
  scrolled();
  // Scroll entrances are coordinated with the global motion control in atmosphere.js.
  const gallery = [...document.querySelectorAll('[data-gallery]')];
  const lightbox = document.querySelector('.lightbox');
  if (gallery.length && lightbox) {
    let current = 0;
    let opener;
    const display = index => {
      current = (index + gallery.length) % gallery.length;
      const source = gallery[current].querySelector('img');
      const target = lightbox.querySelector('figure img');
      target.src = source.src;
      target.alt = source.alt;
      lightbox.querySelector('figcaption').textContent = gallery[current].querySelector('.gallery-caption>span').textContent;
      const count = lightbox.querySelector('.lightbox-count');
      count.textContent = `${current + 1} ${count.dataset.of} ${gallery.length}`;
    };
    gallery.forEach((button,i) => button.addEventListener('click', () => {
      opener = button;
      display(i);
      lightbox.showModal();
    }));
    lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('close', () => opener?.focus({preventScroll:true}));
    lightbox.querySelectorAll('[data-gallery-step]').forEach(b => b.addEventListener('click', () => display(current + Number(b.dataset.galleryStep))));
    lightbox.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        display(current + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });
    lightbox.addEventListener('click', e => {
      const r = lightbox.getBoundingClientRect();
      if (e.target === lightbox && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) lightbox.close();
    });
  }
  // Do not pass a referrer when visitors follow an external link.
  document.querySelectorAll('a[href^="https://"]').forEach(a => a.setAttribute('rel','noopener noreferrer'));
})();
