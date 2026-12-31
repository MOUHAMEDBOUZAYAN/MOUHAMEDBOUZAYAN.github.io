(function initPortfolioShowcase() {
  const section = document.getElementById('showcase');
  const frame = document.getElementById('portfolioFrame');
  if (!section || !frame) return;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function playVideo() {
    const video = frame.querySelector('video');
    if (!video) return;
    video.muted = true;
    video.playsInline = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }

  function start() {
    frame.classList.add('is-ready');
    playVideo();
  }

  function replay() {
    if (motionQuery.matches) return;
    frame.classList.remove('is-ready');
    void frame.offsetWidth;
    frame.classList.add('is-ready');
    playVideo();
  }

  frame.addEventListener('click', (event) => {
    const replayBtn = event.target.closest('[data-showcase-replay]');
    if (replayBtn) {
      replay();
      return;
    }

    const contactBtn = event.target.closest('[data-showcase-contact]');
    if (contactBtn) {
      window.location.href = 'contact.html';
      return;
    }

    const menuBtn = event.target.closest('[data-showcase-menu]');
    if (menuBtn) {
      document.getElementById('navToggle')?.click();
    }
  });

  function startWhenVisible() {
    if (!('IntersectionObserver' in window)) {
      start();
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.28)) {
        start();
        observer.disconnect();
      }
    }, { threshold: [0.28, 0.5] });

    observer.observe(section);
  }

  if (typeof window.whenPreloaderDone === 'function') {
    window.whenPreloaderDone(startWhenVisible);
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startWhenVisible);
  } else {
    startWhenVisible();
  }
})();
