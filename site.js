document.addEventListener('DOMContentLoaded', () => {
  const navbar = document.querySelector('.navbar');
  const toggle = document.querySelector('.nav-toggle');
  const brand = document.querySelector('.nav-brand');
  const title = document.querySelector('.post-title');
  const links = Array.from(document.querySelectorAll('.nav-links a'));

  // Mobile menu
  toggle.addEventListener('click', () => {
    const open = navbar.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });
  links.forEach((a) => a.addEventListener('click', () => navbar.classList.remove('open')));

  // Dark mode toggle
  document.querySelector('.theme-toggle').addEventListener('click', () => {
    const root = document.documentElement;
    const current = root.getAttribute('data-theme') ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  // Show name in navbar once the page title scrolls out of view
  if (brand && title && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      brand.classList.toggle('visible', !entry.isIntersecting);
    }, { rootMargin: '-56px 0px 0px 0px' }).observe(title);
  }

  // Highlight the nav link for the section in view
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const setActive = () => {
    let current = sections[0];
    sections.forEach((s) => { if (s.getBoundingClientRect().top <= 120) current = s; });
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = sections[sections.length - 1];
    links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + current.id));
  };
  window.addEventListener('scroll', setActive, { passive: true });
  setActive();
});
