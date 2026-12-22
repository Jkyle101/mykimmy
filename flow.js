(() => {
  const $ = selector => document.querySelector(selector);
  const scenes = [...document.querySelectorAll('[id^="scene-"]')];
  const reasons = [
    'The way you make ordinary days feel like something special.',
    'Your kindness, and the warmth you bring to everyone around you.',
    'The way your smile makes everything a little brighter.',
    'How I can be completely myself when I am with you.',
    'Because wherever life takes us, my heart feels at home with you.'
  ];
  const phases = [
    ['New Moon', '🌑', 'Every beautiful story begins somewhere. I’m glad mine led to you.'],
    ['Waxing Crescent', '🌒', 'Even the smallest moments with you feel full of possibility.'],
    ['First Quarter', '🌓', 'Whatever comes our way, we can find our way through it together.'],
    ['Waxing Gibbous', '🌔', 'I love watching you grow into everything you are becoming.'],
    ['Full Moon', '🌕', 'You light up my world in ways you may never even know.'],
    ['Waning Gibbous', '🌖', 'I’ll cherish every memory we make beneath this sky.'],
    ['Last Quarter', '🌗', 'On the difficult days, I hope you’ll let me be there for you.'],
    ['Waning Crescent', '🌘', 'Rest, begin again, and know that I’ll love you through it all.']
  ];
  const collected = new Set();
  const visitedPhases = new Set([0]);
  const phaseContinue = $('#phases-continue');
  const phaseProgress = document.createElement('p');
  phaseProgress.className = 'phase-progress';
  phaseProgress.setAttribute('role', 'status');
  phaseContinue.before(phaseProgress);
  phaseContinue.hidden = true;
  function updatePhaseProgress() {
    const complete = visitedPhases.size === phases.length;
    phaseContinue.hidden = !complete;
    phaseProgress.textContent = complete
      ? 'Every phase, together. Your story continues below.'
      : 'Explore every moon phase: ' + visitedPhases.size + ' / ' + phases.length;
  }
  let typingTimer;
  function typeMessage(element, message) {
    clearInterval(typingTimer);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { element.textContent = message; return; }
    let position = 0; element.textContent = '';
    typingTimer = setInterval(() => { element.textContent = message.slice(0, ++position); if (position >= message.length) clearInterval(typingTimer); }, 25);
  }
  let current = 1, phase = 0, holdFrame = 0, holdStart = 0, wishComplete = false;
  const wishMoon = $('#wish-moon');
  const wishProgress = $('#wish-progress');
  const modal = $('#letter-modal');

  let transitioning = false, initialized = false;
  function show(number, onActivate) {
    if (transitioning || (initialized && current === number)) return;
    const oldScene = scenes[current - 1];
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const activate = () => {
    current = number;
    scenes.forEach((scene, index) => {
      const active = index + 1 === number;
      scene.hidden = !active;
      scene.classList.toggle('active', active);
    });
    document.querySelectorAll('[data-progress]').forEach((dot, index) => {
      dot.classList.toggle('active', index + 1 === number);
      if (index + 1 === number) dot.setAttribute('aria-current', 'step');
      else dot.removeAttribute('aria-current');
    });
    const count = $('.progress-count');
    if (count) count.textContent = `${String(number).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
    document.body.dataset.scene = number;
    document.body.classList.toggle('final-active', number === 6);
    window.dispatchEvent(new CustomEvent('story-scene', { detail: { scene: number } }));
    if (number === 6) window.dispatchEvent(new Event('reveal-bouquet'));
    const nextScene = scenes[number - 1];
    if (initialized) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const heading = nextScene.querySelector('h1, h2');
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
      if (!reducedMotion) {
        nextScene.classList.add('scene-entering');
        window.setTimeout(() => nextScene.classList.remove('scene-entering'), 750);
      }
    }
    initialized = true;
    transitioning = false;
    if (onActivate) onActivate();
    };
    if (!initialized || reducedMotion) { activate(); return; }
    transitioning = true;
    oldScene.classList.remove('scene-entering');
    oldScene.classList.add('scene-exiting');
    window.setTimeout(() => { oldScene.classList.remove('scene-exiting'); activate(); }, 500);
  }

  function updatePhase(direction = 0) {
    visitedPhases.add(phase);
    updatePhaseProgress();
    const [name, , message] = phases[phase];
    $('#phase-name').textContent = name;
    $('#phase-symbol').setAttribute('aria-label', name);
    $('#phase-message').textContent = message;
    $('#phase-count').textContent = `${String(phase + 1).padStart(2, '0')} / 08`;
    document.querySelectorAll('.phase-dot[data-phase]').forEach((item, index) => {
      item.classList.toggle('active', index === phase);
      if (index === phase) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    document.body.dataset.phase = String(phase);
    window.dispatchEvent(new CustomEvent('moon-phase', { detail: { phase, direction } }));
  }
  function changePhase(delta) { phase = (phase + delta + phases.length) % phases.length; updatePhase(Math.sign(delta)); }
  document.querySelectorAll('.phase-dot[data-phase]').forEach(button => button.addEventListener('click', () => {
    const selected = Number(button.dataset.phase);
    if (selected === phase) return;
    let delta = (selected - phase + phases.length) % phases.length;
    if (delta > phases.length / 2) delta -= phases.length;
    phase = selected;
    updatePhase(Math.sign(delta));
  }));

  $('#moon-start').addEventListener('click', () => show(2));
  document.querySelectorAll('.star-button').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.index);
    if (!Number.isInteger(index) || !reasons[index]) return;
    collected.add(index);
    button.classList.add('collected');
    button.setAttribute('aria-pressed', 'true');
    typeMessage($('#reason-text'), reasons[index]);
    $('#reason-count').textContent = collected.size;
    $('.heart-lit').style.strokeDashoffset = 100 - collected.size * 20;
    if (collected.size === reasons.length) $('#stars-next').hidden = false;
  }));
  $('#stars-next').addEventListener('click', () => { if (collected.size === reasons.length) show(3); });
  $('#phase-prev').addEventListener('click', () => changePhase(-1));
  $('#phase-next').addEventListener('click', () => changePhase(1));
  phaseContinue.addEventListener('click', () => { if (visitedPhases.size === phases.length) show(4); });
  let touchStartX = null, touchStartY = null;
  $('#scene-3').addEventListener('touchstart', event => {
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
  }, { passive: true });
  $('#scene-3').addEventListener('touchend', event => {
    if (touchStartX === null) return;
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) changePhase(dx < 0 ? 1 : -1);
    touchStartX = touchStartY = null;
  }, { passive: true });

  function paintProgress(value) {
    wishMoon.style.setProperty('--progress', value);
    document.body.style.setProperty('--wish-light', value);
    wishProgress.style.setProperty('--progress', value);
    wishProgress.setAttribute('aria-valuenow', Math.round(value * 100));
  }
  function holdTick(now) {
    if (!holdStart) holdStart = now;
    const progress = Math.min(1, (now - holdStart) / 2500);
    paintProgress(progress);
    if (progress < 1) holdFrame = requestAnimationFrame(holdTick);
    else {
      holdFrame = 0;
      wishComplete = true;
      document.body.classList.add('is-illuminated');
      $('#wish-next').hidden = false;
      wishMoon.setAttribute('aria-label', 'Your wish has lit up the sky');
    }
  }
  function startHold(event) {
    if (wishComplete || holdFrame || (event.type === 'keydown' && (event.repeat || ![' ', 'Enter'].includes(event.key)))) return;
    event.preventDefault();
    if (event.pointerId !== undefined) wishMoon.setPointerCapture(event.pointerId);
    holdStart = 0;
    holdFrame = requestAnimationFrame(holdTick);
  }
  function stopHold(event) {
    if (event.type === 'keyup' && ![' ', 'Enter'].includes(event.key)) return;
    cancelAnimationFrame(holdFrame);
    holdFrame = 0;
    holdStart = 0;
    if (!wishComplete) paintProgress(0);
  }
  wishMoon.addEventListener('pointerdown', startHold);
  wishMoon.addEventListener('pointerup', stopHold);
  wishMoon.addEventListener('pointercancel', stopHold);
  wishMoon.addEventListener('lostpointercapture', stopHold);
  wishMoon.addEventListener('keydown', startHold);
  wishMoon.addEventListener('keyup', stopHold);
  wishMoon.addEventListener('blur', stopHold);
  $('#wish-next').addEventListener('click', () => { if (wishComplete) show(5); });
  $('#gallery-next').addEventListener('click', () => show(6));

  function openLetter() { modal.hidden = false; $('#close-letter').focus(); }
  $('#bouquet-button').addEventListener('click', openLetter);
  let bouquetDown;
  $('#scene').addEventListener('pointerdown', event => { bouquetDown = [event.clientX, event.clientY]; });
  $('#scene').addEventListener('pointerup', event => {
    if (bouquetDown && Math.hypot(event.clientX - bouquetDown[0], event.clientY - bouquetDown[1]) < 8) openLetter();
    bouquetDown = null;
  });
  function closeLetter() { modal.hidden = true; $('#bouquet-button').focus(); }
  $('#close-letter').addEventListener('click', closeLetter);
  modal.addEventListener('click', event => { if (event.target === modal) closeLetter(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modal.hidden) closeLetter(); });
  $('#restart').addEventListener('click', () => {
    modal.hidden = true;
    window.dispatchEvent(new Event('reset-story-music'));
    collected.clear();
    $('.heart-lit').style.strokeDashoffset = 100;
    document.querySelectorAll('.star-button').forEach(button => { button.classList.remove('collected'); button.setAttribute('aria-pressed', 'false'); });
    $('#reason-count').textContent = '0';
    $('#reason-text').textContent = 'Tap a star to discover a reason.';
    $('#stars-next').hidden = true;
    visitedPhases.clear();
    phase = 0; updatePhase();
    wishComplete = false; paintProgress(0);
    document.body.classList.remove('is-illuminated');
    $('#wish-next').hidden = true;
    wishMoon.setAttribute('aria-label', 'Press and hold the moon to illuminate the sky');
    show(1, () => {
      scenes[0].hidden = true;
      $('#opening').hidden = false;
      startOpening();
      $('#opening-title').tabIndex = -1;
      $('#opening-title').focus({ preventScroll: true });
    });
  });
  const sky = document.querySelector('.starfield');
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sky.style.transform = 'translate(' + ((event.clientX / innerWidth - .5) * 12) + 'px,' + ((event.clientY / innerHeight - .5) * 12) + 'px) scale(1.03)';
    }
  }, { passive: true });
  window.addEventListener('pointerdown', event => {
    if (event.target.closest('button, a, .modal') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const star = document.createElement('span'); star.className = 'shooting-star';
    star.style.left = event.clientX + 'px'; star.style.top = event.clientY + 'px';
    document.body.appendChild(star); setTimeout(() => star.remove(), 1000);
  }, { passive: true });
  const opening = $('#opening');
  const enterButton = $('#opening-start');
  const openingParts = [...opening.querySelectorAll('.opening-eyebrow, #opening-title, .opening-lead, .opening-letter p, .opening-invitation')];
  const openingOriginals = openingParts.map(part => part.innerHTML);
  const openingTimers = new Set();
  let openingFrame = 0, entering = false;
  const later = (callback, delay) => {
    const timer = window.setTimeout(() => { openingTimers.delete(timer); callback(); }, delay);
    openingTimers.add(timer);
  };
  function startOpening() {
    openingTimers.forEach(clearTimeout);
    openingTimers.clear();
    cancelAnimationFrame(openingFrame);
    openingParts.forEach((part, index) => { part.innerHTML = openingOriginals[index]; });
    document.body.classList.remove('opening-illuminated', 'opening-typing', 'opening-ready', 'opening-zooming');
    document.body.classList.add('opening-active');
    entering = false;
    enterButton.disabled = true;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      document.body.classList.add('opening-illuminated', 'opening-typing', 'opening-ready');
      enterButton.disabled = false;
      return;
    }
    // Keep the complete text available to assistive technology while the
    // decorative characters appear. The hidden characters retain their space.
    const groups = openingParts.map(part => {
      const fullText = part.id === 'opening-title' ? 'Before the night ends...' : part.textContent;
      const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      const characters = [];
      nodes.forEach(node => {
        const fragment = document.createDocumentFragment();
        for (const character of node.textContent) {
          const span = document.createElement('span');
          span.className = 'typing-char';
          span.setAttribute('aria-hidden', 'true');
          span.textContent = character;
          fragment.appendChild(span);
          characters.push(span);
        }
        node.replaceWith(fragment);
      });
      const accessible = document.createElement('span');
      accessible.className = 'sr-only';
      accessible.textContent = fullText;
      part.appendChild(accessible);
      return characters;
    });
    later(() => document.body.classList.add('opening-illuminated'), 500);
    later(() => {
      document.body.classList.add('opening-typing');
      let group = 0, position = 0, last = 0, pauseUntil = 0;
      function type(now) {
        if (!last) last = now;
        if (now < pauseUntil) { last = now; openingFrame = requestAnimationFrame(type); return; }
        const count = Math.max(1, Math.floor((now - last) / 9));
        last = now;
        const currentGroup = groups[group];
        for (let i = 0; i < count && position < currentGroup.length; i++) currentGroup[position++].classList.add('typed');
        if (position >= currentGroup.length) {
          group++; position = 0; pauseUntil = now + 180;
          if (group === groups.length) {
            openingFrame = 0;
            later(() => { document.body.classList.add('opening-ready'); enterButton.disabled = false; }, 350);
            return;
          }
        }
        openingFrame = requestAnimationFrame(type);
      }
      openingFrame = requestAnimationFrame(type);
    }, 2200);
  }
  function enterStory() {
    if (entering || enterButton.disabled) return;
    entering = true;
    window.dispatchEvent(new Event('start-story-music'));
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.body.classList.add('opening-zooming');
    enterButton.disabled = true;
    const finish = () => {
      opening.hidden = true;
      document.body.classList.remove('opening-active', 'opening-illuminated', 'opening-typing', 'opening-ready', 'opening-zooming');
      scenes[0].hidden = false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      const heading = $('#title-1');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      if (!reducedMotion) {
        scenes[0].classList.add('scene-entering');
        window.setTimeout(() => scenes[0].classList.remove('scene-entering'), 750);
      }
    };
    if (reducedMotion) finish();
    else later(finish, 1500);
  }
  updatePhase();
  show(1);
  scenes[0].hidden = true;
  enterButton.addEventListener('click', enterStory);
  startOpening();
})();

