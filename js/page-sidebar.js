(() => {
  'use strict';

  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const menuButton = document.getElementById('pageMenuToggle');
  if (!sidebar || !backdrop) return;

  const closeMenu = () => {
    sidebar.classList.remove('mobile-open');
    backdrop.classList.remove('show');
    document.body.classList.remove('menu-open');
  };

  const openMenu = () => {
    sidebar.classList.add('mobile-open');
    backdrop.classList.add('show');
    document.body.classList.add('menu-open');
  };

  menuButton?.addEventListener('click', () => {
    sidebar.classList.contains('mobile-open') ? closeMenu() : openMenu();
  });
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

  sidebar.querySelectorAll('.sub-link').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  const currentFile = window.location.pathname.split('/').pop();
  const currentLink = [...sidebar.querySelectorAll('.sub-link')]
    .find(link => link.getAttribute('href')?.split('/').pop() === currentFile);
  if (currentLink) {
    const section = currentLink.closest('.nav-module');
    section?.classList.add('open');
    section?.querySelector('.module-toggle')?.setAttribute('aria-expanded', 'true');
    currentLink.classList.add('active');
    currentLink.setAttribute('aria-current', 'page');
    currentLink.scrollIntoView({ block: 'center', inline: 'nearest' });
  }

  sidebar.querySelector('.sidebar-collapse')?.addEventListener('click', () => {
    document.body.classList.toggle('sidebar-collapsed');
  });

  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
})();