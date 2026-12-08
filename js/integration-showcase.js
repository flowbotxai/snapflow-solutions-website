(() => {
  const band = document.querySelector('.sf-software-band');
  const toggle = document.querySelector('.sf-logo-motion-toggle');
  if (!band || !toggle) return;
  toggle.addEventListener('click', () => {
    const paused = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = paused ? 'Resume motion' : 'Pause motion';
    band.classList.toggle('is-paused', paused);
  });
})();
