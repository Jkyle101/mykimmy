(() => {
  const button = document.querySelector('#music-toggle');
  const frame = document.querySelector('#background-music');
  if (!button || !frame) return;

  const label = button.querySelector('.sound-label');
  const targetVolume = 38;
  const fadeDuration = 12000;
  let player, ready = false, playing = false, manuallyPaused = false, playRequested = false;
  let fadeTimer = 0, playTimeout = 0;

  function showState(isPlaying) {
    playing = isPlaying;
    button.setAttribute('aria-pressed', String(isPlaying));
    button.setAttribute('aria-label', isPlaying ? 'Pause background music' : 'Play background music');
    button.classList.toggle('playing', isPlaying);
    if (label) label.textContent = isPlaying ? 'SOUND ON' : 'SOUND OFF';
  }
  function stopFade() {
    clearInterval(fadeTimer);
    fadeTimer = 0;
  }
  function fadeIn() {
    stopFade();
    const started = performance.now();
    player.setVolume(0);
    fadeTimer = setInterval(() => {
      if (!playing || !ready) { stopFade(); return; }
      const fraction = Math.min(1, (performance.now() - started) / fadeDuration);
      // A gentle ease lets the first notes arrive quietly.
      player.setVolume(Math.round(targetVolume * fraction * fraction));
      if (fraction >= 1) stopFade();
    }, 150);
  }
  function tryPlay() {
    if (!ready || !playRequested || manuallyPaused || playing) return;
    clearTimeout(playTimeout);
    player.setVolume(0);
    player.unMute();
    player.playVideo();
    // If autoplay is blocked, keep the control honest and let a gesture retry.
    playTimeout = setTimeout(() => {
      if (!playing) showState(false);
    }, 1800);
  }
  function onPlayerState(event) {
    if (event.data === window.YT.PlayerState.PLAYING) {
      if (!playRequested || manuallyPaused) { player.pauseVideo(); return; }
      clearTimeout(playTimeout);
      if (!playing) { showState(true); fadeIn(); }
    } else if (event.data === window.YT.PlayerState.PAUSED || event.data === window.YT.PlayerState.ENDED) {
      stopFade();
      showState(false);
    }
  }

  button.addEventListener('click', () => {
    if (playing) {
      manuallyPaused = true;
      playRequested = false;
      stopFade();
      clearTimeout(playTimeout);
      player.pauseVideo();
      showState(false);
    } else {
      manuallyPaused = false;
      playRequested = true;
      tryPlay();
    }
  });
  // The opening button dispatches this synchronously within its click handler.
  window.addEventListener('start-story-music', () => {
    manuallyPaused = false;
    playRequested = true;
    tryPlay();
  });
  window.addEventListener('reset-story-music', () => {
    playRequested = false;
    manuallyPaused = false;
    stopFade();
    clearTimeout(playTimeout);
    if (ready) player.pauseVideo();
    showState(false);
  });
  // If the player was not ready or playback was blocked, retry only after
  // the listener has asked for music and another real interaction occurs.
  function retryOnGesture(event) {
    if (button.contains(event.target) || !playRequested || manuallyPaused || playing) return;
    tryPlay();
  }
  document.addEventListener('pointerdown', retryOnGesture, {passive:true});
  document.addEventListener('keydown', retryOnGesture);

  const previousReady = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    if (typeof previousReady === 'function') previousReady();
    player = new window.YT.Player(frame, {
      events: {
        onReady: () => { ready = true; tryPlay(); },
        onStateChange: onPlayerState,
        onAutoplayBlocked: () => { clearTimeout(playTimeout); showState(false); },
        onError: () => { stopFade(); clearTimeout(playTimeout); showState(false); }
      }
    });
  };
  if (window.YT && window.YT.Player) window.onYouTubeIframeAPIReady();
  else {
    const api = document.createElement('script');
    api.src = 'https://www.youtube.com/iframe_api';
    api.onerror = () => showState(false);
    document.head.appendChild(api);
  }
  showState(false);
})();
