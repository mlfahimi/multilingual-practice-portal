(() => {
  'use strict';
  const KEY = 'us-privacy-v3';
  // Earlier versions did not display the new transfer details at first sight.
  try { localStorage.removeItem('us-privacy-v2'); } catch (_) {}
  const VERSION = 3;
  const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
  const dialog = document.querySelector('#privacy-dialog');
  const details = document.querySelector('#privacy-details');
  const choice = document.querySelector('#maps-choice');
  const warning = document.querySelector('#storage-warning');
  const status = document.querySelector('#status');
  const slots = [...document.querySelectorAll('[data-map-slot]')];
  let current = null;
  let timer;
  let returnFocus;
  let storageWorks = true;
  const valid = v => v && v.version === VERSION && typeof v.maps === 'boolean'
    && Number.isFinite(v.savedAt) && v.savedAt <= Date.now() && Date.now() - v.savedAt < MAX_AGE;
  function read() {
    let raw;
    try {
      raw = localStorage.getItem(KEY);
    } catch (_) { storageWorks = false; return null; }
    if (!raw) return null;
    try {
      const value = JSON.parse(raw);
      if (valid(value)) return value;
    } catch (_) { /* Malformed records are not evidence of blocked storage. */ }
    try { localStorage.removeItem(KEY); } catch (_) { storageWorks = false; }
    return null;
  }
  function render() {
    const enabled = current?.maps === true && valid(current);
    slots.forEach(slot => {
      const placeholder = slot.parentElement.querySelector('[data-map-placeholder]');
      placeholder.hidden = enabled;
      if (enabled && !slot.querySelector('iframe')) {
        const frame = document.createElement('iframe');
        frame.title = slot.dataset.title;
        frame.loading = 'lazy';
        frame.referrerPolicy = 'no-referrer';
        // The only optional resource: its URL is assigned only after valid opt-in.
        frame.src = 'https://www.google.com/maps?q=Berlin&output=embed';
        slot.append(frame);
      } else if (!enabled) slot.replaceChildren();
    });
    choice.checked = enabled;
    warning.hidden = storageWorks;
    clearTimeout(timer);
    if (current && valid(current)) {
      timer = setTimeout(expire, Math.min(MAX_AGE - (Date.now() - current.savedAt) + 20, 86400000));
    }
  }
  function open(expanded = false) {
    returnFocus = document.activeElement;
    details.open = expanded;
    choice.checked = current?.maps === true && valid(current);
    warning.hidden = storageWorks;
    if (!dialog.open) dialog.showModal();
  }
  function save(maps) {
    current = {version:VERSION,maps:maps === true,savedAt:Date.now()};
    try { localStorage.setItem(KEY, JSON.stringify(current)); storageWorks = true; }
    catch (_) { storageWorks = false; }
    render();
    status.textContent = storageWorks ? status.dataset.saved : warning.textContent;
    dialog.close();
  }
  function expire() {
    if (current && !valid(current)) {
      current = null;
      try { localStorage.removeItem(KEY); } catch (_) {}
      render();
      if (document.body.dataset.page === 'home') open();
    } else render();
  }
  current = read();
  render();
  document.querySelectorAll('[data-privacy-open]').forEach(b => b.addEventListener('click', () => open(true)));
  dialog.querySelectorAll('[data-consent]').forEach(button => button.addEventListener('click', () => {
    save(button.dataset.consent === 'all' || (button.dataset.consent === 'save' && choice.checked));
  }));
  dialog.addEventListener('cancel', e => { e.preventDefault(); save(false); });
  dialog.addEventListener('close', () => {
    if (returnFocus && returnFocus !== document.body) returnFocus.focus({preventScroll:true});
  });
  window.addEventListener('storage', e => {
    if (e.key === KEY || e.key === null) {
      current = read();
      render();
      if (!current && document.body.dataset.page === 'home') open();
    }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) expire(); });
  window.addEventListener('focus', expire);
  const reset = document.querySelector('[data-reset]');
  reset?.addEventListener('click', () => {
    try { [KEY,'us-theme','us-language'].forEach(key => localStorage.removeItem(key)); } catch (_) {}
    current = null;
    render();
    window.dispatchEvent(new Event('website-preferences-reset'));
    document.querySelector('.reset-status').textContent = reset.dataset.done;
  });
  if (!current && document.body.dataset.page === 'home') open();
})();
