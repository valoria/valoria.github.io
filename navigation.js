'use strict';

// The site works from a domain root, a project subdirectory or a local file.
(() => {
  const root = document.documentElement;
  const select = (selector, parent = document) => parent.querySelector(selector);
  const nav = select('#navigation');
  const menu = select('.menu');
  const theme = select('.theme');

  function iconButton(el, name, label) {
    select('use', el).setAttribute('href', '#' + name);
    el.setAttribute('aria-label', label);
    el.title = label;
  }
  function applyTheme() {
    const dark = root.dataset.theme === 'dark';
    iconButton(theme, dark ? 'sun' : 'moon', dark ? 'Use light theme' : 'Use dark theme');
    select('meta[name="theme-color"]').content = dark ? '#192937' : '#ffffff';
  }
  applyTheme();
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('vz-theme', root.dataset.theme); } catch {}
    applyTheme();
  });

  function setOpen(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    iconButton(menu, open ? 'close' : 'menu', open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && nav.classList.contains('open')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setOpen(false);
      menu.focus();
    }
  });
  select('.bar').addEventListener('focusout', event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  });
  matchMedia('(max-width: 760px)').addEventListener('change', () => setOpen(false));
})();
