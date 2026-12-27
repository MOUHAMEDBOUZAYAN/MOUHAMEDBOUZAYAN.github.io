(function initPreloader() {
  const queue = [];
  let finished = false;

  window.whenPreloaderDone = function whenPreloaderDone(callback) {
    if (typeof callback !== 'function') return;
    if (finished) {
      callback();
      return;
    }
    queue.push(callback);
  };

  function finish() {
    finished = true;
    document.body.style.overflow = '';
    document.documentElement.classList.add('is-preloaded');
    const overlay = document.getElementById('preloader');
    overlay?.remove();
    queue.splice(0).forEach((callback) => callback());
  }

  function play() {
    const overlay = document.getElementById('preloader');
    const nameEl = document.getElementById('preloaderName');
    const countEl = document.getElementById('preloaderCount');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fromMenu = sessionStorage.getItem('skipIntro') === '1';
    if (fromMenu) sessionStorage.removeItem('skipIntro');

    if (!overlay || reduced || fromMenu) {
      finish();
      return;
    }

    document.body.style.overflow = 'hidden';

    if (typeof gsap === 'undefined') {
      finish();
      return;
    }

    const counter = { value: 0 };
    gsap.to(nameEl, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' });
    gsap.to(counter, {
      value: 100,
      duration: 1.1,
      ease: 'none',
      onUpdate() {
        if (countEl) countEl.textContent = String(Math.round(counter.value));
      },
    });

    gsap.to(overlay, {
      yPercent: -100,
      duration: 0.8,
      delay: 1.5,
      ease: 'power4.inOut',
      onComplete: finish,
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', play);
  } else {
    play();
  }
})();
