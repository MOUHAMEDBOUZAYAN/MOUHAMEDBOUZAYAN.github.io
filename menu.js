/* Shared menu: desktop GSAP split / mobile CSS full-screen */
(function () {
  const navbar = document.getElementById('navbar');
  const navToggle = document.getElementById('navToggle');
  const menuClose = document.getElementById('menuClose');
  const overlay = document.getElementById('menuOverlay');
  const menuPanels = document.getElementById('menuPanels');
  const menuBackdrop = document.getElementById('menuBackdrop');
  const panelLeft = document.getElementById('panelLeft');
  const panelRight = document.getElementById('panelRight');

  if (!navbar || !navToggle || !overlay || !panelLeft || !panelRight || !menuPanels) return;
  if (typeof gsap === 'undefined') return;

  let menuOpen = false;
  let scrollLockY = 0;
  let openTl = null;
  let wasMobile = window.matchMedia('(max-width: 900px)').matches;

  function isMobileMenu() {
    return window.matchMedia('(max-width: 900px)').matches;
  }

  function lockScroll() {
    scrollLockY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollLockY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
  }

  function unlockScroll() {
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    document.body.style.overflow = '';
    window.scrollTo(0, scrollLockY);
  }

  function clearMobileInlineTransforms() {
    gsap.set([menuPanels, panelLeft, panelRight], { clearProps: 'transform' });
    if (menuBackdrop) gsap.set(menuBackdrop, { clearProps: 'opacity' });
  }

  function prepareDesktopTimeline() {
    if (openTl) openTl.kill();

    gsap.set(menuPanels, { clearProps: 'transform' });
    if (menuBackdrop) gsap.set(menuBackdrop, { clearProps: 'opacity' });
    gsap.set(panelLeft, { y: '-101%' });
    gsap.set(panelRight, { y: '101%' });
    gsap.set('.menu-panel-head', { opacity: 0 });
    gsap.set('.menu-link', { opacity: 0, y: 20 });
    gsap.set('.menu-contact-title', { opacity: 0, y: 20 });
    gsap.set('.menu-contact-block', { opacity: 0, y: 16 });

    openTl = gsap.timeline({
      paused: true,
      defaults: { ease: 'power4.inOut' },
      onReverseComplete() {
        finishClose();
      },
    });

    openTl
      .set(overlay, { visibility: 'visible' })
      .to(panelLeft, { y: '0%', duration: 0.85 }, 0)
      .to(panelRight, { y: '0%', duration: 0.85 }, 0)
      .to('.menu-panel-head', { opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.38)
      .to('.menu-link', { opacity: 1, y: 0, stagger: 0.07, duration: 0.55, ease: 'power3.out' }, 0.45)
      .to('.menu-contact-title', { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 0.5)
      .to('.menu-contact-block', { opacity: 1, y: 0, stagger: 0.08, duration: 0.45, ease: 'power3.out' }, 0.58);
  }

  function finishClose() {
    overlay.classList.remove('is-open');
    overlay.style.visibility = '';
    overlay.setAttribute('aria-hidden', 'true');
    if (menuBackdrop) menuBackdrop.setAttribute('aria-hidden', 'true');
    navbar.classList.remove('is-hidden');
    document.body.classList.remove('menu-open');
    navToggle.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    unlockScroll();
  }

  function openMenu() {
    if (menuOpen) return;
    menuOpen = true;

    overlay.classList.add('is-open');
    overlay.style.visibility = 'visible';
    overlay.setAttribute('aria-hidden', 'false');
    if (menuBackdrop) menuBackdrop.setAttribute('aria-hidden', 'false');
    navToggle.classList.add('is-open');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');
    lockScroll();

    if (isMobileMenu()) {
      clearMobileInlineTransforms();
    } else {
      navbar.classList.add('is-hidden');
      prepareDesktopTimeline();
      openTl.play(0);
    }
  }

  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;

    if (isMobileMenu()) {
      overlay.classList.remove('is-open');
      navToggle.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
      unlockScroll();
      overlay.setAttribute('aria-hidden', 'true');
      if (menuBackdrop) menuBackdrop.setAttribute('aria-hidden', 'true');
      window.setTimeout(() => {
        if (!menuOpen) overlay.style.visibility = '';
      }, 560);
    } else if (openTl) {
      openTl.reverse();
    } else {
      finishClose();
    }
  }

  navToggle.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    menuOpen ? closeMenu() : openMenu();
  });
  menuClose?.addEventListener('click', closeMenu);
  menuBackdrop?.addEventListener('click', closeMenu);

  document.querySelectorAll('.menu-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') {
        e.preventDefault();
        closeMenu();
        return;
      }
      if (!href.startsWith('#')) {
        e.preventDefault();
        const delay = isMobileMenu() ? 560 : 900;
        closeMenu();
        window.setTimeout(() => {
          sessionStorage.setItem('skipIntro', '1');
          window.location.assign(href);
        }, delay);
        return;
      }
      closeMenu();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) closeMenu();
  });

  window.addEventListener('resize', () => {
    const nowMobile = isMobileMenu();
    if (nowMobile === wasMobile) return;
    wasMobile = nowMobile;
    if (menuOpen) {
      menuOpen = false;
      if (openTl) openTl.kill();
      finishClose();
      clearMobileInlineTransforms();
    }
    if (!nowMobile) prepareDesktopTimeline();
  });

  if (!isMobileMenu()) prepareDesktopTimeline();
})();
