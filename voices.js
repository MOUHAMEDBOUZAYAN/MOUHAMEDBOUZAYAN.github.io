/* Homepage testimonials carousel */
(function () {
  const section = document.getElementById('voices');
  if (!section) return;

  const AUTOPLAY_MS = 6000;
  const TRANSITION_MS = 320;

  const stories = [
    {
      quote: 'Mohamed turned a loose brief into a calm, clear website. The work feels considered, and our team can update it without friction.',
      name: 'Maya Chen',
      role: 'Product Lead',
      rating: 5,
      photo: 'image/testimonials/story-1.jpg',
    },
    {
      quote: 'The details are exceptionally thoughtful. It keeps complex projects clear without making the interface feel heavy, and that has made every client handoff noticeably smoother.',
      name: 'Noah Williams',
      role: 'Creative Director',
      rating: 4.9,
      photo: 'image/testimonials/story-2.jpg',
    },
    {
      quote: 'The collaboration stayed quiet and precise. Every screen had a reason, and the launch landed on the day we agreed.',
      name: 'Amara Okafor',
      role: 'Operations Manager',
      rating: 5,
      photo: 'image/testimonials/story-3.jpg',
    },
  ];

  const $ = (id) => document.getElementById(id);
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pad = (value) => String(value).padStart(2, '0');
  const score = (value) => Number(value).toFixed(1);
  const starPath = '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/>';

  let index = 1;
  let timer = 0;
  let switching = false;
  let hovered = false;
  let focused = false;

  const dots = $('voicesDots');
  dots.innerHTML = stories.map((_, i) =>
    `<button type="button" class="home-voices-dot" data-index="${i}" aria-label="Show story ${pad(i + 1)}"></button>`
  ).join('');

  function storyAt(offset) {
    return stories[(index + offset + stories.length) % stories.length];
  }

  function setPhoto(el, story) {
    el.src = story.photo;
    el.alt = story.name;
  }

  function setStars(el, rating) {
    const filled = Math.round(Math.max(0, Math.min(5, rating)));
    el.innerHTML = Array.from({ length: 5 }, (_, i) =>
      `<svg viewBox="0 0 24 24"${i < filled ? '' : ' class="is-empty"'}>${starPath}</svg>`
    ).join('');
  }

  function paint() {
    const current = storyAt(0);
    const prev = storyAt(-1);
    const next = storyAt(1);

    setPhoto($('voicesPrevPhoto'), prev);
    $('voicesPrevName').textContent = prev.name;
    $('voicesPrevRole').textContent = prev.role;
    $('voicesPrevRating').textContent = score(prev.rating);
    setStars($('voicesPrevStars'), prev.rating);

    setPhoto($('voicesPhoto'), current);
    $('voicesBadge').textContent = pad(index + 1);
    $('voicesQuote').textContent = current.quote;
    $('voicesName').textContent = current.name;
    $('voicesRole').textContent = current.role;
    $('voicesRating').textContent = score(current.rating);
    setStars($('voicesStars'), current.rating);

    setPhoto($('voicesNextPhoto'), next);
    $('voicesNextName').textContent = next.name;
    $('voicesNextRole').textContent = next.role;
    $('voicesNextRating').textContent = score(next.rating);

    dots.querySelectorAll('.home-voices-dot').forEach((dot, i) => {
      dot.classList.toggle('is-active', i === index);
      dot.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
  }

  function go(step, targetIndex) {
    if (switching) return;
    const nextIndex = typeof targetIndex === 'number'
      ? targetIndex
      : (index + step + stories.length) % stories.length;
    if (nextIndex === index) return;

    if (motionQuery.matches) {
      index = nextIndex;
      paint();
      return;
    }

    switching = true;
    const dir = step > 0 ? 1 : -1;
    section.style.setProperty('--voices-out', `${-18 * dir}px`);
    section.style.setProperty('--voices-in', `${18 * dir}px`);
    section.classList.add('is-leaving');

    window.setTimeout(() => {
      index = nextIndex;
      paint();
      section.classList.remove('is-leaving');
      section.classList.add('is-entering');
      void section.offsetWidth;
      section.classList.remove('is-entering');
      window.setTimeout(() => { switching = false; }, TRANSITION_MS);
    }, TRANSITION_MS);
  }

  function syncAutoplay() {
    window.clearInterval(timer);
    timer = 0;
    if (motionQuery.matches || hovered || focused) return;
    timer = window.setInterval(() => go(1), AUTOPLAY_MS);
  }

  section.querySelectorAll('[data-voices-step]').forEach((button) => {
    button.addEventListener('click', () => {
      go(Number(button.dataset.voicesStep));
      syncAutoplay();
    });
  });

  dots.addEventListener('click', (event) => {
    const dot = event.target.closest('[data-index]');
    if (!dot) return;
    const target = Number(dot.dataset.index);
    if (target === index) return;
    go(target > index ? 1 : -1, target);
    syncAutoplay();
  });

  section.addEventListener('mouseenter', () => { hovered = true; syncAutoplay(); });
  section.addEventListener('mouseleave', () => { hovered = false; syncAutoplay(); });
  section.addEventListener('focusin', () => { focused = true; syncAutoplay(); });
  section.addEventListener('focusout', (event) => {
    if (section.contains(event.relatedTarget)) return;
    focused = false;
    syncAutoplay();
  });
  motionQuery.addEventListener?.('change', syncAutoplay);

  stories.forEach((story) => { const img = new Image(); img.src = story.photo; });
  paint();
  syncAutoplay();
})();
