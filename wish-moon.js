import * as THREE from 'three';

// The press-and-hold control owns the progress; this scene only visualizes it.
const button = document.querySelector('#wish-moon');
if (button) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const progress = () => Math.max(0, Math.min(1, Number.parseFloat(button.style.getPropertyValue('--progress')) || 0));
  const surface = document.createElement('span');
  surface.className = 'wish-moon-surface';
  surface.setAttribute('aria-hidden', 'true');
  surface.style.cssText = 'display:block;position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:50%';
  button.appendChild(surface);
  let render = () => {};
  let visible = () => !document.hidden && button.getClientRects().length > 0;
  let lastTime = 0;
  let easedProgress = progress();

  function fallback() {
    surface.style.background = "radial-gradient(circle at 65% 35%,transparent 15%,rgba(5,9,20,.28) 100%), center / cover url('./moon-texture.jpg'), #9caec7";
    surface.style.boxShadow = 'inset 25px 0 45px rgba(5,9,20,.65)';
    const shade = document.createElement('span');
    shade.style.cssText = 'position:absolute;inset:0;border-radius:50%;background:rgba(5,9,20,.58);transition:opacity .2s;pointer-events:none';
    surface.appendChild(shade);
    render = value => { shade.style.opacity = String(1 - value * .9); };
    render(progress());
  }

  try {
    const renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true, powerPreference:'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none';
    surface.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
    camera.position.z = 4.45;
    const material = new THREE.MeshStandardMaterial({ color:0xd5dce8, roughness:1 });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), material);
    moon.rotation.z = -.07;
    scene.add(moon);
    const ambient = new THREE.AmbientLight(0x849ec8, .32);
    const sunlight = new THREE.DirectionalLight(0xffefd9, 2.15);
    scene.add(ambient, sunlight);
    new THREE.TextureLoader().load('./moon-texture.jpg', texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      material.map = texture;
      material.bumpMap = texture;
      material.bumpScale = .035;
      material.needsUpdate = true;
    });
    function resize() {
      const width = surface.clientWidth, height = surface.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = camera.aspect < 1 ? 4.45 / camera.aspect : 4.45;
      camera.updateProjectionMatrix();
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(surface);
    else window.addEventListener('resize', resize);
    window.addEventListener('story-scene', event => { if (event.detail?.scene === 4) resize(); });
    resize();
    render = (value, dt) => {
      sunlight.position.set(4 * (1 - value), .65, 1.25 + value * 4);
      sunlight.intensity = 2.15 + value * 1.1;
      ambient.intensity = .32 + value * .35;
      if (!reducedMotion.matches) moon.rotation.y += dt * .025;
      renderer.render(scene, camera);
    };
  } catch (error) {
    surface.replaceChildren();
    fallback();
  }
  function animate(now) {
    requestAnimationFrame(animate);
    if (!visible()) { lastTime = 0; return; }
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 0;
    lastTime = now;
    const target = progress();
    easedProgress = reducedMotion.matches ? target : easedProgress + (target - easedProgress) * (1 - Math.exp(-7 * dt));
    render(easedProgress, dt);
  }
  requestAnimationFrame(animate);
}
