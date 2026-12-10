// The ThatTechBro 3D logo: three card-stock tiles (T, T, B) lit from the top left.
// They tilt toward the pointer, lift on hover, flip when clicked, and fan out as the page scrolls.
// Colours come from the CSS tokens, so the scene always matches the site.
import * as THREE from 'three';

type Tile = {
  mesh: THREE.Mesh;
  base: THREE.Vector3;
  baseRot: number;
  lift: number; liftV: number;
  spin: number; spinV: number; spinTarget: number;
};

const css = getComputedStyle(document.documentElement);

/** Resolve any CSS colour (oklch included) to sRGB through a 1px canvas. */
function cssColor(name: string): THREE.Color {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = css.getPropertyValue(name).trim() || 'gray';
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

function cssString(name: string) {
  return css.getPropertyValue(name).trim();
}

const W = 1, H = 1.2, R = 0.2, DEPTH = 0.2;

function tileShape() {
  const s = new THREE.Shape();
  s.moveTo(R, 0);
  s.lineTo(W - R, 0); s.quadraticCurveTo(W, 0, W, R);
  s.lineTo(W, H - R); s.quadraticCurveTo(W, H, W - R, H);
  s.lineTo(R, H); s.quadraticCurveTo(0, H, 0, H - R);
  s.lineTo(0, R); s.quadraticCurveTo(0, 0, R, 0);
  return s;
}

/** The tile face: paper colour, a fine grain, and the letter in Chillax. */
function faceTexture(letter: string, fill: string, ink: string) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round(512 * H);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, c.width, c.height);
  // grain
  const img = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = ink;
  ctx.font = '600 400px Chillax, ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, c.width / 2, c.height / 2 + 24);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // ExtrudeGeometry cap UVs are the shape's coordinates (0..W, 0..H).
  tex.repeat.set(1 / W, 1 / H);
  return tex;
}

export async function mountLogo(host: HTMLElement) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return; // no WebGL: the CSS tiles stay
  }
  try { await document.fonts.load('600 400px Chillax'); } catch { /* fall back to system face */ }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.15, 5.8);

  // Light from the top left, as on the rest of the site.
  scene.add(new THREE.HemisphereLight(0xffffff, cssColor('--color-paper-3'), 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-3, 4, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 6;
  sun.shadow.camera.left = -4; sun.shadow.camera.right = 4;
  sun.shadow.camera.top = 4; sun.shadow.camera.bottom = -4;
  scene.add(sun);

  // An invisible wall behind the tiles that only shows their shadows.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.16 }));
  wall.position.z = -0.7;
  wall.receiveShadow = true;
  scene.add(wall);

  const geo = new THREE.ExtrudeGeometry(tileShape(), {
    depth: DEPTH, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 5, curveSegments: 16,
  });
  geo.translate(-W / 2, -H / 2, -DEPTH / 2);

  const ink = cssString('--color-ink');
  const paper = cssString('--color-paper');
  const specs = [
    { letter: 'T', fill: '--color-accent', ink, x: -1.25, y: -0.05, rot: -0.12 },
    { letter: 'T', fill: '--color-accent-2', ink: paper, x: 0, y: 0.12, rot: 0.05 },
    { letter: 'B', fill: '--color-accent-3', ink, x: 1.25, y: -0.02, rot: 0.14 },
  ];

  const group = new THREE.Group();
  scene.add(group);
  const tiles: Tile[] = specs.map((s) => {
    const side = new THREE.MeshStandardMaterial({ color: cssColor(s.fill).multiplyScalar(0.82), roughness: 0.9 });
    const face = new THREE.MeshStandardMaterial({ map: faceTexture(s.letter, cssString(s.fill), s.ink), roughness: 0.85 });
    const mesh = new THREE.Mesh(geo, [face, side]);
    mesh.castShadow = true;
    mesh.position.set(s.x, s.y, 0);
    mesh.rotation.z = s.rot;
    group.add(mesh);
    return { mesh, base: mesh.position.clone(), baseRot: s.rot, lift: 0, liftV: 0, spin: 0, spinV: 0, spinTarget: 0 };
  });

  // --- interaction state ---
  const pointer = new THREE.Vector2(0, 0);
  const tilt = { x: 0, y: 0 };
  let hovered: Tile | null = null;
  let scrollT = 0;
  const ray = new THREE.Raycaster();

  function size() {
    const { width, height } = host.getBoundingClientRect();
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    // Keep all three tiles (about 4.2 units wide with margin) in frame on narrow screens.
    const halfV = THREE.MathUtils.degToRad(camera.fov / 2);
    const fitWidth = 4.2 / 2 / (Math.tan(halfV) * camera.aspect);
    camera.position.z = Math.max(5.8, fitWidth);
    camera.updateProjectionMatrix();
  }

  function pick(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(tiles.map((t) => t.mesh))[0];
    return hit ? tiles.find((t) => t.mesh === hit.object) ?? null : null;
  }

  canvas.addEventListener('pointermove', (e) => {
    hovered = pick(e);
    canvas.style.cursor = hovered ? 'pointer' : 'grab';
    wake();
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; pointer.set(0, 0); wake(); });
  canvas.addEventListener('click', (e) => {
    const t = pick(e);
    if (!t) return;
    t.spinTarget += Math.PI * 2;
    t.liftV -= 4;
    if (reduce) { t.spin = t.spinTarget; }
    wake();
  });

  function onScroll() {
    const r = host.getBoundingClientRect();
    scrollT = Math.min(Math.max(-r.top / Math.max(r.height, 1), 0), 1);
    wake();
  }
  addEventListener('scroll', onScroll, { passive: true });

  // --- loop: runs only while on screen and something is still moving ---
  let visible = true;
  let running = false;
  let last = performance.now();
  let settleFrames = 0;
  const clock0 = performance.now();

  function step(now: number) {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    const time = (now - clock0) / 1000;

    // Tilt the whole group toward the pointer (damped).
    const k = reduce ? 1 : 1 - Math.pow(0.001, dt);
    tilt.x += (pointer.y * 0.22 - tilt.x) * k;
    tilt.y += (pointer.x * 0.35 - tilt.y) * k;
    group.rotation.x = -tilt.x + scrollT * 0.5;
    group.rotation.y = tilt.y;

    let moving = Math.abs(pointer.y * 0.22 - tilt.x) + Math.abs(pointer.x * 0.35 - tilt.y) > 0.001;

    tiles.forEach((t, i) => {
      // Spring for the hover lift.
      const target = t === hovered ? 0.35 : 0;
      t.liftV += ((target - t.lift) * 120 - t.liftV * 14) * dt;
      t.lift += t.liftV * dt;
      // Spring for the click flip.
      t.spinV += ((t.spinTarget - t.spin) * 60 - t.spinV * 9) * dt;
      t.spin += t.spinV * dt;
      if (reduce) { t.lift = target; t.liftV = 0; t.spin = t.spinTarget; t.spinV = 0; }

      const bob = reduce ? 0 : Math.sin(time * 1.3 + i * 1.7) * 0.04;
      const fan = scrollT * (i - 1) * 0.9;
      t.mesh.position.set(t.base.x + fan, t.base.y + bob + scrollT * 0.4, t.base.z + t.lift);
      t.mesh.rotation.y = t.spin;
      t.mesh.rotation.z = t.baseRot * (1 + scrollT * 2);
      if (Math.abs(target - t.lift) > 0.001 || Math.abs(t.liftV) > 0.001 || Math.abs(t.spinTarget - t.spin) > 0.001) moving = true;
    });

    renderer.render(scene, camera);

    // Keep the gentle bob going while visible; with reduced motion, stop once settled.
    settleFrames = moving ? 0 : settleFrames + 1;
    if (visible && !document.hidden && (!reduce || settleFrames < 2)) {
      requestAnimationFrame(step);
    } else {
      running = false;
    }
  }

  function wake() {
    if (running || !visible || document.hidden) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(step);
  }

  new ResizeObserver(() => { size(); wake(); }).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(host);
  document.addEventListener('visibilitychange', wake);

  size();
  renderer.render(scene, camera);
  host.classList.add('is-3d');
  wake();

  // First visit: the tiles hop toward you in turn, once, as a hello.
  if (!reduce && document.documentElement.dataset.intro) {
    tiles.forEach((t, i) => setTimeout(() => { t.liftV += 3.4; wake(); }, 450 + i * 110));
  }
}
