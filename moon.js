import * as THREE from 'three';

// A small, self-contained lunar scene. The surrounding interface owns the sizing.
const container = document.querySelector('#moon-canvas');
if (container) {
  const fallback = () => {
    container.style.borderRadius = '50%';
    container.style.background = 'radial-gradient(circle at 72% 36%, #f3e1c5 0%, #aab8cb 26%, #56677e 48%, #172540 68%, #050914 76%)';
    container.style.boxShadow = '0 0 65px rgba(119, 145, 184, .25)';
  };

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
    camera.position.z = 5.4;
    const geometry = new THREE.SphereGeometry(1, 64, 48);
    const material = new THREE.MeshStandardMaterial({ color: 0xc6cbd1, roughness: 1 });
    const moon = new THREE.Mesh(geometry, material);
    moon.rotation.z = -0.07;
    scene.add(moon);
    scene.add(new THREE.AmbientLight(0x6f85a5, 0.38));
    const light = new THREE.DirectionalLight(0xffeed7, 3.2);
    light.position.set(3, 1.2, 1.4);
    scene.add(light);

    new THREE.TextureLoader().load('./moon-texture.jpg', texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      material.map = texture;
      material.bumpMap = texture;
      material.bumpScale = 0.035;
      material.needsUpdate = true;
    });

    function resize() {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Keep the entire sphere visible in non-square containers.
      camera.position.z = camera.aspect < 1 ? 5.4 / camera.aspect : 5.4;
      camera.updateProjectionMatrix();
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(container);
    else window.addEventListener('resize', resize);
    resize();

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let last = 0;
    function animate(now) {
      requestAnimationFrame(animate);
      if (!document.hidden && !reduceMotion.matches && last) moon.rotation.y += Math.min(now - last, 50) * 0.000025;
      last = now;
      if (!document.hidden) renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  } catch (error) {
    fallback();
  }
}
