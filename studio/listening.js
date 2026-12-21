const field = document.querySelector('.listening-sketches');
if (field) {
  const section = field.closest('section');
  const icons = [...field.querySelectorAll('svg')].map(icon => ({
    icon,
    x: parseFloat(icon.style.getPropertyValue('--x')) / 100,
    y: parseFloat(icon.style.getPropertyValue('--y')) / 100,
  }));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame;

  function reset() {
    cancelAnimationFrame(frame);
    for (const { icon } of icons) {
      icon.style.removeProperty('transform');
      icon.style.removeProperty('opacity');
    }
  }

  function respond({ clientX, clientY }) {
    if (reduced.matches) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const bounds = field.getBoundingClientRect();
      const radius = Math.min(185, bounds.width * 0.29);
      if (!radius) return;
      for (const { icon, x: originX, y: originY } of icons) {
        const dx = clientX - bounds.left - bounds.width * originX;
        const dy = clientY - bounds.top - bounds.height * originY;
        const distance = Math.hypot(dx, dy) / radius;
        const nearby = Math.max(0, 1 - distance ** 2) ** 2;
        const x = dx * nearby * 0.17;
        const y = dy * nearby * 0.17;
        icon.style.transform = `translate(${x}px, ${y}px) rotate(${x * .8}deg) scale(${1 + nearby * .08})`;
        icon.style.opacity = 0.17 + nearby * 0.34;
      }
    });
  }

  section.addEventListener('pointermove', respond);
  section.addEventListener('pointerdown', respond);
  section.addEventListener('pointerleave', reset);
  section.addEventListener('pointercancel', reset);
  section.addEventListener('pointerup', e => {
    if (e.pointerType === 'touch') reset();
  });
  reduced.addEventListener('change', reset);
}
