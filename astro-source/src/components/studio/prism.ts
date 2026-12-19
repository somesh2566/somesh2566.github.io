// Refract hero: a real-time glass prism that splits a white beam into a spectrum.
// Loaded lazily (dynamic import) after first paint. Reacts to pointer and scroll. Pauses off-screen.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const KLEIN = 0x1b2bd6;

const beamVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
// Soft-edged beam: bright core across the width, fades along the length
const beamFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uFadeIn; uniform float uFadeOut;
  varying vec2 vUv;
  void main() {
    float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
    float core = pow(clamp(across, 0.0, 1.0), 2.2);
    float along = smoothstep(0.0, uFadeIn, vUv.x) * (1.0 - smoothstep(1.0 - uFadeOut, 1.0, vUv.x));
    float shimmer = 0.88 + 0.12 * sin(vUv.x * 40.0 - uTime * 2.0);
    gl_FragColor = vec4(uColor * core * shimmer, core * along * uOpacity);
  }
`;

function beam(color: THREE.ColorRepresentation, opacity: number, fadeIn: number, fadeOut: number) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: beamVert,
    fragmentShader: beamFrag,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
      uFadeIn: { value: fadeIn },
      uFadeOut: { value: fadeOut },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  return mat;
}

// Small seeded random, so the dust lands in the same place every visit and matches the pre-rendered poster
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export function mountPrism(canvas: HTMLCanvasElement, host: HTMLElement) {
  // ?prism-still renders the first frame only: scripts/hero-poster.mjs uses it to make the poster images,
  // so the poster everyone sees first is this exact frame and the live 3D fades in with no visible swap.
  const still = new URLSearchParams(location.search).has('prism-still');
  const reduce = still || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(KLEIN);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  // Group everything so the composition can shift on narrow screens
  const rig = new THREE.Group();
  scene.add(rig);

  // Prism: triangular cylinder, tilted into 3D
  const prismGeo = new THREE.CylinderGeometry(1.55, 1.55, 2.2, 3, 1, false);
  const prismMat = new THREE.MeshPhysicalMaterial({
    color: 0xc4ccff,
    metalness: 0,
    roughness: 0,
    transmission: 1,
    thickness: 1.5,
    specularIntensity: 1,
    specularColor: new THREE.Color(0xffffff),
    ior: 1.52,
    dispersion: 9,
    iridescence: 0.35,
    iridescenceIOR: 1.3,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 0.65,
    attenuationColor: new THREE.Color(0x8f9dff),
    attenuationDistance: 2.2,
  });
  const prism = new THREE.Mesh(prismGeo, prismMat);
  prism.rotation.set(-Math.PI / 2, 0, 0); // triangle faces the camera, apex up
  const prismPivot = new THREE.Group();
  prismPivot.add(prism);
  rig.add(prismPivot);

  // Soft glow behind the glass so refraction has something to bend
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 18),
    new THREE.ShaderMaterial({
      vertexShader: beamVert,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - vec2(0.62, 0.52);
          p.x *= 1.7;
          float d = length(p);
          vec3 klein = vec3(0.106, 0.169, 0.839);
          vec3 hot = vec3(0.33, 0.42, 1.0);
          vec3 deep = vec3(0.043, 0.075, 0.40);
          vec3 c = mix(hot, klein, smoothstep(0.0, 0.28, d));
          c = mix(c, deep, smoothstep(0.35, 0.9, d) * 0.55);
          gl_FragColor = vec4(c, 1.0);
        }
      `,
      depthWrite: false,
    })
  );
  glow.position.z = -6;
  scene.add(glow);

  // Thin bright edges to define the glass against the blue
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(prismGeo),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })
  );
  prism.add(edges);

  // Incoming white beam: falls from above the frame (so it never crosses the headline) and ends at the centre of
  // the glass, inside the prism, so its tip is always hidden behind the front face whatever the prism's angle.
  const BEAM_LEN = 2.6; // short, with a long fade-in, so it emerges below the header instead of crossing the menu
  const whiteMat = beam(0xffffff, 1.0, 0.6, 0.02);
  const whiteGeo = new THREE.PlaneGeometry(BEAM_LEN, 0.16);
  whiteGeo.translate(-BEAM_LEN / 2, 0, 0); // local x in [-len, 0]: the end sits at the origin
  const white = new THREE.Mesh(whiteGeo, whiteMat);
  white.position.set(0, 0, -0.6);
  white.rotation.z = Math.atan2(-3.05, 0.45); // pointing down and slightly right, into the left face
  rig.add(white);

  // Outgoing spectrum (right): a fan of coloured beams
  const spectrum = ['#ff3b3b', '#ff8a1f', '#ffd23f', '#3ddc84', '#2fd5ff', '#7a6bff', '#c86bff'];
  const fan = new THREE.Group();
  fan.position.set(0.55, 0.15, -0.4);
  const fanBeams: THREE.Mesh[] = [];
  spectrum.forEach((c, i) => {
    const mat = beam(c, 0.95, 0.02, 0.35);
    const g = new THREE.PlaneGeometry(14, 0.3);
    g.translate(7, 0, 0); // pivot at the prism end
    const m = new THREE.Mesh(g, mat);
    m.userData.base = (i - (spectrum.length - 1) / 2) * 0.085;
    m.rotation.z = -0.12 + m.userData.base;
    fan.add(m);
    fanBeams.push(m);
  });
  rig.add(fan);

  // Dust motes catching the light
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  const rand = seeded(20261216);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (rand() - 0.5) * 16;
    dustPos[i * 3 + 1] = (rand() - 0.5) * 8;
    dustPos[i * 3 + 2] = (rand() - 0.5) * 4 - 1;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.025, transparent: true, opacity: 0.55, depthWrite: false })
  );
  scene.add(dust);

  // Layout: prism sits right of centre on wide screens, centred and higher on narrow ones
  function layout() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const narrow = w / h < 0.9;
    rig.position.set(narrow ? 0.3 : 2.35, narrow ? 1.6 : 0.35, 0);
    rig.scale.setScalar(narrow ? 0.55 : 1);
  }
  layout();

  // Interaction state
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  let scrollP = 0;
  const onPointer = (e: PointerEvent) => {
    target.x = (e.clientX / window.innerWidth - 0.5) * 2;
    target.y = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  const onScroll = () => {
    const r = host.getBoundingClientRect();
    scrollP = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  const t0 = performance.now(); // seconds since start (THREE.Clock is deprecated in r18x)
  let raf = 0;
  let visible = true;

  function frame() {
    const t = (performance.now() - t0) / 1000;
    current.x += (target.x - current.x) * 0.05;
    current.y += (target.y - current.y) * 0.05;

    // Gentle, restrained sway: the triangle always reads as a triangle and the beams always meet its faces
    prismPivot.rotation.y = 0.3 + Math.sin(t * 0.22) * 0.08 + current.x * 0.15 + scrollP * 0.35;
    prismPivot.rotation.x = -0.1 + current.y * 0.08 + Math.sin(t * 0.17) * 0.03;
    prismPivot.rotation.z = Math.sin(t * 0.3) * 0.02;

    const spread = 1 + scrollP * 1.8 + Math.abs(current.x) * 0.4;
    fanBeams.forEach((m, i) => {
      m.rotation.z = -0.12 + (m.userData.base as number) * spread + current.y * 0.05;
      (m.material as THREE.ShaderMaterial).uniforms.uTime.value = t + i * 0.3;
    });
    (white.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    dust.rotation.y = t * 0.02;
    dust.position.y = Math.sin(t * 0.2) * 0.1;

    renderer.render(scene, camera);
  }

  function loop() {
    frame();
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (reduce || raf || !visible || document.hidden) return;
    clock.start();
    loop();
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? start() : stop();
  });
  io.observe(host);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  const ro = new ResizeObserver(() => {
    layout();
    if (!raf) frame();
  });
  ro.observe(host);

  // Compile shaders off the main thread where supported, then first frame and reveal over the SVG poster
  const reveal = () => {
    frame();
    requestAnimationFrame(() => {
      host.classList.add('prism-ready');
      if (still) (window as any).__prismStill = true;
    });
    start();
  };
  renderer.compileAsync(scene, camera).then(reveal, reveal);

  return () => {
    stop();
    io.disconnect();
    ro.disconnect();
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('scroll', onScroll);
    renderer.dispose();
    pmrem.dispose();
  };
}
