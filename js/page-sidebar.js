(() => {
  'use strict';
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (!sidebar || !backdrop) return;

  const closeMenu = () => {
    sidebar.classList.remove('mobile-open');
    backdrop.classList.remove('show');
    document.body.classList.remove('menu-open');
  };
  backdrop.addEventListener('click', closeMenu);
  sidebar.querySelector('.sidebar-close')?.addEventListener('click', closeMenu);
  sidebar.querySelectorAll('.module-toggle').forEach(toggle => {
    toggle.addEventListener('click', () => {
      const section = toggle.closest('.nav-module');
      const shouldOpen = !section.classList.contains('open');
      sidebar.querySelectorAll('.nav-module').forEach(module => {
        module.classList.remove('open');
        module.querySelector('.module-toggle')?.setAttribute('aria-expanded', 'false');
      });
      if (shouldOpen) {
        section.classList.add('open');
        toggle.setAttribute('aria-expanded', 'true');
      }
    });
  });
  sidebar.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));

  const currentFile = window.location.pathname.split('/').pop();
  sidebar.querySelectorAll('.module-link, .sub-link').forEach(link => {
    const target = (link.getAttribute('href') || '').split('/').pop();
    if (target && target === currentFile) {
      sidebar.querySelectorAll('.module-link, .sub-link').forEach(item => item.classList.remove('active'));
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
      const section = link.closest('.nav-module');
      if (section) {
        section.classList.add('open');
        section.querySelector('.module-toggle')?.setAttribute('aria-expanded', 'true');
      }
      link.scrollIntoView({ block: 'center', inline: 'nearest' });
    }
  });
  sidebar.querySelector('.sidebar-collapse')?.addEventListener('click', () => {
    document.body.classList.toggle('sidebar-collapsed');
  });
  window.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
})();
