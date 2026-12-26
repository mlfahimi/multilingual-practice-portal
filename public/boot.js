// Runs before styling: honour only explicit preferences, with a safe fallback.
(() => {
  let theme;
  try { theme = localStorage.getItem('us-theme'); } catch (_) {}
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  if (location.pathname === '/' || location.pathname === '/index.html') {
    try {
      const language = localStorage.getItem('us-language');
      if (language === 'en' || language === 'fa') location.replace('/' + language + '/' + location.hash);
    } catch (_) {}
  }
})();
