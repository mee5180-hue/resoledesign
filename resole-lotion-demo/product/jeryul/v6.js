(() => {
  const progress = document.querySelector('.v6-progress > span');
  const endCta = document.querySelector('.v6-shimmer');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const config = JSON.parse(document.getElementById('jeryul-config').textContent);
  const tablists = document.querySelectorAll('.v6-tabs');
  const stages = Array.from(document.querySelectorAll('.v6-depth'));
  const activeStages = new Set();
  const format = new Intl.NumberFormat('ko-KR');
  const countTimers = new Map();
  let scrollFrame = 0;

  if (config.purchaseUrl) {
    const url = new URL(config.purchaseUrl, location.href);
    if (url.protocol === 'https:') document.querySelector('[data-purchase]').href = url.href;
  }

  function activateTab(tabs, index, focus = false) {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    });
    if (focus) tabs[index].focus();
    queueScroll();
  }

  for (const list of tablists) {
    const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
    tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tabs, index));
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      activateTab(tabs, next, true);
    });
    });
  }
  document.documentElement.classList.add('v6-controls');

  function paintScroll() {
    scrollFrame = 0;
    const height = window.innerHeight;
    const max = document.documentElement.scrollHeight - height;
    const ratio = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
    const offsets = motion.matches ? [] : Array.from(activeStages, stage => {
      const bounds = stage.getBoundingClientRect();
      const scale = Math.max(-1, Math.min(1, (bounds.top + bounds.height / 2 - height / 2) / height));
      return [stage, Math.round(scale * 36)];
    });
    progress.style.transform = `scaleX(${ratio})`;
    if (ratio >= .999) endCta?.classList.add('is-visible');
    offsets.forEach(([stage, offset]) => stage.style.setProperty('--depth-y', `${offset}px`));
  }

  function queueScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScroll);
  }

  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll, { passive: true });
  document.querySelectorAll('.qa details').forEach(item => item.addEventListener('toggle', queueScroll));
  if ('ResizeObserver' in window) new ResizeObserver(queueScroll).observe(document.querySelector('main'));

  function finishCounts() {
    for (const [item, frame] of countTimers) {
      cancelAnimationFrame(frame);
      item.firstElementChild.textContent = format.format(Number(item.dataset.count));
    }
    countTimers.clear();
  }

  function animateCount(item) {
    if (motion.matches) return;
    const label = item.firstElementChild;
    const end = Number(item.dataset.count);
    label.style.setProperty('--number-width', `${label.getBoundingClientRect().width}px`);
    const start = performance.now();
    const tick = now => {
      const elapsed = Math.min(1, Math.max(0, (now - start) / 1450));
      const value = Math.round(end * (1 - (1 - elapsed) ** 3));
      label.textContent = format.format(value);
      if (elapsed < 1) countTimers.set(item, requestAnimationFrame(tick));
      else countTimers.delete(item);
    };
    countTimers.set(item, requestAnimationFrame(tick));
  }

  if ('IntersectionObserver' in window) {
    document.querySelectorAll('main > section').forEach(section => {
      section.querySelectorAll('[data-reveal]').forEach((el, index) => {
        el.style.setProperty('--reveal-delay', `${(index % 4) * 180}ms`);
      });
    });
    document.querySelectorAll('[data-chart] dd > i').forEach((el, i) => {
      el.parentElement.style.setProperty('--bar-delay', `${i * 160}ms`);
    });
    document.querySelectorAll('[data-compare] tr').forEach((row, i) => {
      row.style.setProperty('--row-delay', `${i * 140}ms`);
    });
    const revealThreshold = 0.28;
    const revealWindow = {threshold: revealThreshold, rootMargin: '0px 0px -10% 0px'};
    const enter = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < revealThreshold) continue;
        const el = entry.target;
        el.classList.add('is-visible');
        if (el.matches('.v6-count')) animateCount(el);
        enter.unobserve(el);
      }
    }, revealWindow);
    const replay = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= revealThreshold) entry.target.classList.add('is-visible');
      }
    }, revealWindow);
    const reset = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) entry.target.classList.remove('is-visible');
      }
    });
    document.querySelectorAll('[data-chart], [data-draw], .v6-layers, .v6-pillars, .v6-formula, .v6-steps')
      .forEach(item => {
        replay.observe(item);
        reset.observe(item);
      });
    const depth = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) activeStages.add(entry.target);
        else activeStages.delete(entry.target);
      }
      queueScroll();
    });
    document.querySelectorAll('[data-reveal], .v6-count, [data-compare], [data-strike], [data-pulse], #P13_Contents .v6-depth, .v6-shimmer')
      .forEach(item => enter.observe(item));
    stages.forEach(stage => depth.observe(stage));
    if (!motion.matches) document.documentElement.classList.add('v6-enhanced');
  }

  motion.addEventListener('change', () => {
    document.documentElement.classList.toggle('v6-enhanced', !motion.matches && 'IntersectionObserver' in window);
    if (motion.matches) finishCounts();
    queueScroll();
  });
  queueScroll();
})();


/* Preserve autoplay on entry and show a fully static poster in reduced-motion mode. */
(() => {
  const clips = Array.from(document.querySelectorAll('.v6-clip video'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  function sync() {
    for (const clip of clips) {
      clip.muted = true;
      if (reduced.matches || !visible.has(clip)) clip.pause();
      else clip.play().catch(() => {});
    }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      sync();
    }, {threshold:.2});
    clips.forEach(clip => observer.observe(clip));
  } else {
    clips.forEach(clip => visible.add(clip));
  }
  reduced.addEventListener('change', sync);
  sync();
})();
