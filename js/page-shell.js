/* ST G-ERP shared module-page shell interactions. All shell markup lives in each HTML page. */
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const body = document.body;

  $('#menuToggle')?.addEventListener('click', () => {
    const sidebar = $('#sidebar');
    const backdrop = $('#sidebarBackdrop');
    if (!sidebar || !backdrop) return;
    if (window.innerWidth >= 992) {
      const hidden = body.classList.toggle('sidebar-hidden');
      try { localStorage.setItem('st-sidebar-hidden', hidden ? '1' : '0'); } catch (_) {}
      return;
    }
    const open = sidebar.classList.toggle('mobile-open');
    backdrop.classList.toggle('show', open);
    body.classList.toggle('menu-open', open);
  });

  const setTheme = theme => {
    body.dataset.theme = theme;
    document.querySelectorAll('[data-theme-choice]').forEach(item =>
      item.classList.toggle('active', item.dataset.themeChoice === theme));
  };
  document.querySelectorAll('[data-theme-choice]').forEach(button => {
    button.addEventListener('click', () => {
      setTheme(button.dataset.themeChoice);
      try { localStorage.setItem('st-theme', button.dataset.themeChoice); } catch (_) {}
    });
  });
  try {
    const saved = localStorage.getItem('st-theme');
    if (saved) setTheme(saved);
    if (localStorage.getItem('st-sidebar-hidden') === '1') body.classList.add('sidebar-hidden');
  } catch (_) {}

  $('#fullscreenBtn')?.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (error) { console.warn('Fullscreen is unavailable:', error); }
  });

  // runs for both button and Esc key
  document.addEventListener('fullscreenchange', () => {
    const button = $('#fullscreenBtn');
    const active = !!document.fullscreenElement;

    // full screen: hide sidebar; exit: bring back the saved state
    let saved = false;
    try { saved = localStorage.getItem('st-sidebar-hidden') === '1'; } catch (_) {}
    body.classList.toggle('sidebar-hidden', active || saved);

    if (!button) return;
    button.setAttribute('aria-pressed', String(active));
    button.title = active ? 'Exit full screen' : 'Enter full screen';
    button.setAttribute('aria-label', button.title);
    button.innerHTML = active ? '<i class="fa-solid fa-compress"></i>' : '<i class="fa-solid fa-expand"></i>';
  });

  $('#printBtn')?.addEventListener('click', () => window.print());
  const toast = message => {
    const el = document.createElement('div');
    el.className = 'fs-toast';
    el.setAttribute('role', 'status');
    el.textContent = message;
    body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => el.remove(), 2800);
  };

  $('#logoutBtn')?.addEventListener('click', () => {
    if (!window.confirm('Are you sure you want to logout?')) return;
    try { sessionStorage.removeItem('st-erp-demo-session'); } catch (_) {}
    window.location.href = '../login.html';
  });

  // Exports the page's first table as CSV (opens in Excel)
  $('#exportBtn')?.addEventListener('click', () => {
    const table = $('.main-area table');
    if (!table) return toast('No data to export on this page yet.');
    const csv = [...table.rows].map(row => [...row.cells]
      .map(cell => `"${cell.innerText.trim().replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `${$('#pageTitle')?.textContent.trim() || 'ST-ERP'}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  /* ===== Search popup (same design as dashboard) ===== */
  body.insertAdjacentHTML('beforeend', `
    <div class="cmdk" id="cmdk" hidden>
      <div class="cmdk-box" role="dialog" aria-modal="true" aria-label="Search pages">
        <div class="cmdk-head">
          <input id="cmdkInput" autocomplete="off" placeholder="Jump to… (type a screen or report name)"/>
          <button type="button" class="cmdk-close" aria-label="Close search"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="cmdk-list" id="cmdkList"></div>
        <div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
      </div>
    </div>`);
  const box = $('#cmdk'), input = $('#cmdkInput'), list = $('#cmdkList');
  const pages = [...document.querySelectorAll('#sidebar .module-link, #sidebar .sub-link')];
  let active = 0;

  const mark = index => {
    const items = list.querySelectorAll('button');
    if (!items.length) return;
    active = (index + items.length) % items.length;
    items.forEach((item, i) => item.classList.toggle('is-active', i === active));
    items[active].scrollIntoView({ block: 'nearest' });
  };
  const render = () => {
    const words = input.value.trim().toLowerCase().split(/\s+/);
    list.textContent = '';
    pages.forEach(page => {
      const name = page.textContent.trim();
      const group = page.closest('.nav-module')?.dataset.navModule || '';
      if (!words.every(word => `${name} ${group}`.toLowerCase().includes(word))) return;
      const item = document.createElement('button');
      item.type = 'button';
      item.innerHTML = '<i></i><span></span><small></small>';
      item.querySelector('i').className = page.querySelector('i').className;
      item.querySelector('span').textContent = name;
      item.querySelector('small').textContent = group;
      item.addEventListener('click', () => { window.location.href = page.href; });
      list.appendChild(item);
    });
    if (!list.children.length) list.innerHTML = '<p class="cmdk-empty">No matching page. Try another name.</p>';
    mark(0);
  };
  const openSearch = () => {
    box.hidden = false;
    body.classList.add('cmdk-open');
    input.value = '';
    render();
    input.focus();
  };
  const closeSearch = () => {
    box.hidden = true;
    body.classList.remove('cmdk-open');
  };

  $('#searchBtn')?.addEventListener('click', openSearch);
  box.querySelector('.cmdk-close').addEventListener('click', closeSearch);
  box.addEventListener('click', event => { if (event.target === box) closeSearch(); });
  input.addEventListener('input', render);
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); mark(active + 1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); mark(active - 1); }
    if (event.key === 'Enter') { event.preventDefault(); list.querySelector('.is-active')?.click(); }
  });
  window.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); openSearch();
    }
    if (event.key === 'Escape') closeSearch();
  });

  /* ===== Mobile bottom navigation ===== */
  const items = [
    ['home', 'house', 'Home'], ['searchBtn', 'magnifying-glass', 'Search'],
    ['printBtn', 'print', 'Print'], ['exportBtn', 'file-excel', 'Excel'],
    ['logoutBtn', 'right-from-bracket', 'Logout'], ['menuToggle', 'bars-staggered', 'Menu']
  ];
  body.insertAdjacentHTML('beforeend', `<nav class="bottom-nav" aria-label="Mobile quick actions">${
    items.map(([id, icon, label]) =>
      `<button type="button" data-target="${id}"><i class="fa-solid fa-${icon}"></i><span>${label}</span></button>`).join('')
  }</nav>`);
  $('.bottom-nav').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.target === 'home') window.location.href = '../index.html';
    else document.getElementById(button.dataset.target)?.click();
  });
})();