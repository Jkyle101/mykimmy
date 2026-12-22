(() => {
  const gallery = document.querySelector('#scene-5');
  const memories = [...gallery.querySelectorAll('.memory')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    gallery.classList.add('gallery-motion');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .1 });
    memories.forEach(memory => observer.observe(memory));
  }

  let scheduled = false;
  function updateDrift() {
    scheduled = false;
    if (gallery.hidden || reducedMotion.matches) return;
    const center = innerHeight / 2;
    memories.forEach((memory, index) => {
      const rect = memory.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      const distance = (rect.top + rect.height / 2 - center) / innerHeight;
      memory.style.setProperty('--drift', `${Math.max(-18, Math.min(18, distance * (index % 2 ? -16 : 16)))}px`);
    });
  }
  addEventListener('scroll', () => {
    if (!scheduled && !gallery.hidden && !reducedMotion.matches) {
      scheduled = true;
      requestAnimationFrame(updateDrift);
    }
  }, { passive: true });
  gallery.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
    const x = (event.clientX / innerWidth - .5) * 12;
    const y = (event.clientY / innerHeight - .5) * 12;
    memories.forEach((memory, index) => {
      const depth = index % 2 ? -1 : 1;
      memory.style.setProperty('--pointer-x', `${x * depth}px`);
      memory.style.setProperty('--pointer-y', `${y * depth}px`);
    });
  }, { passive: true });
  gallery.addEventListener('pointerleave', () => memories.forEach(memory => {
    memory.style.removeProperty('--pointer-x');
    memory.style.removeProperty('--pointer-y');
  }));
})();
