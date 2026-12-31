(function initHomeWorkPreview() {
  const section = document.getElementById('travaux');
  const gallery = document.getElementById('homeWorkTrack');
  const indexEl = document.getElementById('homeWorkIndex');
  const progressEl = document.getElementById('homeWorkProgress');
  if (!section || !gallery || !indexEl || !progressEl) return;

  const cards = [...gallery.querySelectorAll('.home-work-card')];
  if (!cards.length) return;

  const mobileQuery = window.matchMedia('(max-width: 860px)');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const segmentTravel = 87;

  let sectionTop = 0;
  let scrollRange = 1;
  let desired = 0;
  let current = 0;
  let raf = 0;
  let mobile = mobileQuery.matches;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => t * t * (3 - 2 * t);

  function cardLayout(relativeIndex, isMobile) {
    const slots = isMobile
      ? [
          { x: 0, w: 0.68, h: 1, opacity: 1 },
          { x: 0.68, w: 0.19, h: 0.73, opacity: 1 },
          { x: 0.87, w: 0.09, h: 0.49, opacity: 0.82 },
          { x: 0.96, w: 0.055, h: 0.31, opacity: 0.5 },
          { x: 1.015, w: 0.03, h: 0.18, opacity: 0 },
        ]
      : [
          { x: 0, w: 0.498, h: 1, opacity: 1 },
          { x: 0.498, w: 0.218, h: 0.86, opacity: 1 },
          { x: 0.716, w: 0.169, h: 0.68, opacity: 0.88 },
          { x: 0.885, w: 0.113, h: 0.47, opacity: 0.68 },
          { x: 0.998, w: 0.065, h: 0.28, opacity: 0 },
        ];

    if (relativeIndex < 0) {
      const t = clamp(-relativeIndex, 0, 1);
      return {
        left: 0,
        top: -1.08 * smoothstep(t),
        width: slots[0].w,
        height: 1,
        opacity: 1 - t,
        zIndex: 60,
        lift: -1.2 * t,
      };
    }

    if (relativeIndex >= slots.length - 1) {
      const last = slots[slots.length - 1];
      return {
        left: last.x,
        top: (1 - last.h) / 2,
        width: last.w,
        height: last.h,
        opacity: 0,
        zIndex: 1,
        lift: 0,
      };
    }

    const low = Math.floor(relativeIndex);
    const high = Math.min(low + 1, slots.length - 1);
    const t = smoothstep(relativeIndex - low);
    const a = slots[low];
    const b = slots[high];
    const h = mix(a.h, b.h, t);

    return {
      left: mix(a.x, b.x, t),
      top: (1 - h) / 2,
      width: mix(a.w, b.w, t),
      height: h,
      opacity: mix(a.opacity, b.opacity, t),
      zIndex: 40 - low,
      lift: 0,
    };
  }

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function renderCards(progress) {
    const progressPercent = progress / Math.max(1, cards.length - 1);
    const visibleNumber = Math.min(cards.length, Math.floor(progress + 0.5) + 1);

    cards.forEach((card, index) => {
      const img = card.querySelector('img');
      const relative = index - progress;
      const layout = cardLayout(relative, mobile);
      const innerY = clamp(relative, -1, 3) * -2.1 + layout.lift;
      const scale = relative < 0 ? 1.08 + clamp(-relative, 0, 1) * 0.05 : 1.08;

      card.style.left = `${layout.left * 100}%`;
      card.style.top = `${layout.top * 100}%`;
      card.style.width = `${layout.width * 100}%`;
      card.style.height = `${layout.height * 100}%`;
      card.style.opacity = String(layout.opacity);
      card.style.zIndex = String(layout.zIndex);
      card.setAttribute('aria-hidden', layout.opacity < 0.02 ? 'true' : 'false');
      card.tabIndex = layout.opacity < 0.02 ? -1 : 0;

      if (img) {
        img.style.transform = `translate3d(0, ${innerY}%, 0) scale(${scale})`;
      }
    });

    indexEl.textContent = pad(visibleNumber);
    progressEl.style.transform = `translate3d(${progressPercent * segmentTravel * (100 / 13)}%, 0, 0)`;
  }

  function measure() {
    sectionTop = section.getBoundingClientRect().top + window.scrollY;
    scrollRange = Math.max(1, section.offsetHeight - window.innerHeight);
    desired = clamp((window.scrollY - sectionTop) / scrollRange, 0, 1) * (cards.length - 1);
  }

  function render() {
    const reduceMotion = motionQuery.matches;
    current = reduceMotion ? desired : current + (desired - current) * 0.105;
    if (Math.abs(desired - current) < 0.0005) current = desired;
    renderCards(current);

    if (Math.abs(desired - current) >= 0.0005) {
      raf = requestAnimationFrame(render);
    } else {
      raf = 0;
    }
  }

  function onScroll() {
    if (motionQuery.matches) return;
    desired = clamp((window.scrollY - sectionTop) / scrollRange, 0, 1) * (cards.length - 1);
    if (!raf) raf = requestAnimationFrame(render);
  }

  function onResize() {
    mobile = mobileQuery.matches;
    if (motionQuery.matches) return;
    measure();
    current = desired;
    renderCards(current);
  }

  function applyMode() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }

    if (motionQuery.matches) {
      cards.forEach((card) => {
        card.removeAttribute('style');
        card.removeAttribute('aria-hidden');
        card.tabIndex = 0;
        const img = card.querySelector('img');
        if (img) img.style.transform = '';
      });
      return;
    }

    measure();
    current = desired;
    renderCards(current);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  mobileQuery.addEventListener('change', onResize);
  motionQuery.addEventListener('change', applyMode);

  applyMode();
})();
