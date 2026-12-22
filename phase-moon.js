import * as THREE from 'three';

// A single textured sphere keeps the moon's surface continuous while the sun
// travels around it, revealing the different phases of the same moon.
const container = document.querySelector('#phase-symbol');
if (container) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2;
  const initialPhase = Number(document.body.dataset.phase) || 0;
  let currentAngle = ((initialPhase % 8) + 8) % 8 * TAU / 8;
  let targetAngle = currentAngle;
  let lastTime = 0;
  let renderMoon = () => {};

  function fallback(phase) {
    const n = ((phase % 8) + 8) % 8;
    // Keep a recognizable lunar disc even on devices without WebGL.
    const shadows = [
      'inset 0 0 0 100px rgba(5,9,20,.92)',
      'inset 27px 0 15px 7px rgba(5,9,20,.92)',
      'inset 45px 0 0 rgba(5,9,20,.9)',
      'inset 20px 0 15px rgba(5,9,20,.82)',
      'inset 0 0 16px rgba(23,37,64,.35)',
      'inset -20px 0 15px rgba(5,9,20,.82)',
      'inset -45px 0 0 rgba(5,9,20,.9)',
      'inset -27px 0 15px 7px rgba(5,9,20,.92)'
    ];
    container.style.background = "center / cover url('./moon-texture.jpg'), #b8c2d1";
    container.style.borderRadius = '50%';
    container.style.boxShadow = `${shadows[n]}, 0 0 28px rgba(119,145,184,.25)`;
  }

  try {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.z = 4.5;
    const material = new THREE.MeshStandardMaterial({color:0xd7dce4, roughness:1});
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), material);
    moon.rotation.z = -0.07;
    scene.add(moon);
    scene.add(new THREE.AmbientLight(0x8296b8, .13));
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.5);
    scene.add(sun);
    new THREE.TextureLoader().load('./moon-texture.jpg', texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      material.map = texture;
      material.bumpMap = texture;
      material.bumpScale = .035;
      material.needsUpdate = true;
    });

    const resize = () => {
      const {clientWidth: width, clientHeight: height} = container;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = camera.aspect < 1 ? 4.5 / camera.aspect : 4.5;
      camera.updateProjectionMatrix();
    };
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(container);
    else window.addEventListener('resize', resize);
    window.addEventListener('story-scene', event => { if (event.detail?.scene === 3) resize(); });
    resize();
    renderMoon = () => {
      sun.position.set(Math.sin(currentAngle) * 5, 0.08, -Math.cos(currentAngle) * 5);
      renderer.render(scene, camera);
    };
    function animate(now) {
      requestAnimationFrame(animate);
      if (document.hidden || !container.getClientRects().length) { lastTime = 0; return; }
      const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 0;
      lastTime = now;
      if (reducedMotion.matches) currentAngle = targetAngle;
      else currentAngle += (targetAngle - currentAngle) * (1 - Math.exp(-3.8 * dt));
      renderMoon();
    }
    requestAnimationFrame(animate);
  } catch (error) {
    // Preserve phase changes when WebGL is unavailable.
    container.querySelector('canvas')?.remove();
    renderMoon = () => fallback(Math.round(targetAngle / (TAU / 8)));
    renderMoon();
  }

  window.addEventListener('moon-phase', event => {
    const phase = Number(event.detail?.phase);
    if (!Number.isFinite(phase)) return;
    const normalized = ((Math.round(phase) % 8) + 8) % 8;
    const next = normalized * TAU / 8;
    const currentTarget = ((targetAngle % TAU) + TAU) % TAU;
    let delta = ((next - currentTarget + Math.PI * 3) % TAU) - Math.PI;
    // Previous and next remain continuous across the eighth/first boundary.
    if (event.detail.direction > 0 && delta < 0) delta += TAU;
    if (event.detail.direction < 0 && delta > 0) delta -= TAU;
    targetAngle += delta;
    if (reducedMotion.matches) currentAngle = targetAngle;
    renderMoon();
  });
}
