// Distances are in metres. The room and its contents are real meshes.
import { i as WebGLRenderer, t as PMREMGenerator } from '/_astro/three.module.A4g58PK5.js';
import {
  Co as Scene,
  Yi as PerspectiveCamera,
  Ut as DirectionalLight,
  Nn as HemisphereLight,
  $i as PointLight,
  Zr as Mesh,
  Zi as PlaneGeometry,
  Qr as Basic,
  q as CanvasTexture,
  io as Raycaster,
  Is as Vector2,
} from '/_astro/three.core.C12HbYtg.js';
import { t as GLTFLoader } from '/_astro/GLTFLoader.2IYHVqh-.js';
import { t as RoomEnvironment } from '/_astro/RoomEnvironment.C1lpija6.js';

async function loadCoast() {
  const photo = new Image();
  photo.src = '/lab/lounge/coast.webp';
  await photo.decode();
  const coast = new CanvasTexture(photo);
  coast.colorSpace = 'srgb';
  coast.anisotropy = 4;
  const view = new Basic({ map: coast, toneMapped: false });
  // Project the panorama along sightlines through the glazing. The horizon
  // stays at eye level and the mullions move against the distant headland.
  view.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 pane;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\npane = (modelMatrix * vec4(transformed,1.)).xyz;'
    );
    shader.fragmentShader = 'varying vec3 pane;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 sight = normalize(pane - cameraPosition);
      vec2 azimuth = normalize(sight.xz);
      float u = .5 - .497 * azimuth.y;
      float v = .492 + .66 * sight.y * inversesqrt(1. + .82 * sight.y * sight.y);
      vec3 outside = texture2D(map, vec2(u,v)).rgb;
      // Window light and a soft, warm reflection at oblique angles.
      float grazing = pow(1. - abs(sight.x), 3.);
      float glow = smoothstep(.43, 1., azimuth.y);
      diffuseColor.rgb *= outside * vec3(1.24,1.19,1.13)
        + vec3(1.,.89,.72) * (.012 + .055 * grazing + .025 * glow);
      `
    );
  };
  return view;
}

export async function setup(tour, canvas, progress) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = 1;
  renderer.toneMapping = 7;
  renderer.toneMappingExposure = 1.06;
  const scene = new Scene(),
    camera = new PerspectiveCamera(62, 1, 0.035, 50);
  const pmrem = new PMREMGenerator(renderer),
    environment = new RoomEnvironment();
  scene.environment = pmrem.fromScene(environment, 0.06).texture;
  environment.dispose?.();
  pmrem.dispose();
  scene.environmentIntensity = 0.41;
  const daylight = new HemisphereLight(0xfff7eb, 0xc5a77b, 1.28);
  const sun = new DirectionalLight(0xffe4b5, 3.45);
  sun.position.set(-5.8, 4, 2.5);
  sun.castShadow = true;
  const sh = sun.shadow;
  sh.mapSize.set(2048, 2048);
  Object.assign(sh.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 16 });
  sh.camera.updateProjectionMatrix();
  sh.bias = -0.00024;
  sh.normalBias = 0.008;
  sh.radius = 4;
  const lamp = new PointLight(0xffb868, 6, 6, 2);
  lamp.position.set(0, 2.29, -0.85);
  const fill = new PointLight(0xffd2a6, 2.1, 7, 2);
  fill.position.set(-1.65, 2, 1.35);
  const bounce = new PointLight(0xffe4cb, 2.65, 5, 2);
  bounce.position.set(-0.9, 2.05, 1.25);
  scene.add(sun, daylight, lamp, fill, bounce);
  const [{ scene: model }, coast] = await Promise.all([
    new GLTFLoader().loadAsync('/lab/lounge/alder.glb', progress),
    loadCoast().catch(() => null),
  ]);
  scene.add(model);
  // Room-scale ambient occlusion and indirect light falloff for the fixed furnishings.
  // Coordinates are in the same world space as the geometry. Keep clear of material UVs.
  function applyShade(material) {
    if (material.userData.alder) return;
    material.userData.alder = true;
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 roomPos;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          `
      #include <worldpos_vertex>
      roomPos=(modelMatrix*vec4(transformed,1.)).xyz;
    `,
        );
      shader.fragmentShader =
        'varying vec3 roomPos;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      vec3 pos=roomPos;
      float floorDist=max(0.,pos.y);
      float edge=min(3.7-abs(pos.x),3.25-abs(pos.z));
      float ao=1.;
      if(floorDist<.08){
        ao*=.40+.6*smoothstep(-.07,.65,edge);
        ao*=.44+.56*smoothstep(3.09,3.6,6.5-pos.x);
        ao*=.32+.68*smoothstep(.07,.42,length(max(abs(pos.xz-vec2(0.,-2.9))-vec2(1.14,.16),0.)));
        ao*=.36+.64*smoothstep(.12,.6,length(max(abs(pos.xz-vec2(-1.,2.7))-vec2(1.53,.32),0.)));
        ao*=.48+.52*smoothstep(.0,.65,abs(length(pos.xz-vec2(1.55,-1.5))));
        ao*=.48+.52*smoothstep(.0,.65,abs(length(pos.xz-vec2(-1.52,-1.5))));
        ao*=.34+.66*smoothstep(.0,.41,length(pos.xz-vec2(-2.7,-2.28)));
        ao*=.34+.66*smoothstep(.0,.62,length(pos.xz-vec2(1.66,2.58)));
        ao*=.50+.5*smoothstep(.0,.58,length(pos.xz-vec2(-1.,-.33)));
      }else{
        ao*=.58+.42*smoothstep(.0,.38,floorDist);
        ao*=.72+.28*smoothstep(.0,.23,3.30-pos.y);
        if(pos.x< -3.45){
          // Contact shadows in the recess and grain along the oak rails.
          vec2 trim=abs(pos.zy-vec2(0.,1.58))-vec2(2.53,1.246);
          float edgeDistance=length(max(trim,vec2(0.)));
          if(pos.x< -3.53)
            ao*=.63+.37*smoothstep(.0,.135,edgeDistance);
          if(max(trim.x,trim.y)<.035 && pos.x> -3.54){
            bool rail=abs(pos.y-1.58)>1.19 || abs(pos.y-2.33)<.06;
            vec2 axis=rail?pos.zy:pos.yz;
            float grain=axis.y+.005*sin(axis.x*3.+axis.y*7.)+.002*sin(axis.x*7.+axis.y*25.);
            float fine=1.-smoothstep(.001,.006,fwidth(grain));
            ao*=.97+sin(167.*grain+sin(72.*grain)*2.)*.045+.04*fine*sin(760.*grain);
          }
        }
        if(abs(pos.z)>3.19)ao*=.52+.48*smoothstep(.0,.62,3.7-abs(pos.x));
        if(pos.z< -3.19)ao*=.5+.5*smoothstep(.0,.32,length(max(abs(pos.xy-vec2(0.,1.84))-vec2(.94,.805),0.)));
        if(pos.x>3.18 && pos.z<1.55){
          float shelf=fract((pos.y-.14)*2.);
          ao*=(.39+.61*smoothstep(3.,3.4,6.6-pos.x))*(.64+.36*smoothstep(.0,.19,min(shelf,1.-shelf)));
        }
      }
      ao*=.76+.24*smoothstep(-2.8,1.9,-pos.x);
      outgoingLight*=ao;
      #include <opaque_fragment>
    `,
        );
    };
  }

  const bulbs = [],
    record = [],
    lights = [],
    surfaces = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (o.name === 'Mullion') {
      // Seat the vertical bars in the sill and lintel.
      o.scale.y = .95;
      o.position.y = 1.58;
    }
    if (o.name.startsWith('View')) {
      if (coast) {
        // Keep the surface just behind the frame, even when looking sideways
        // from beside the window. The original distant plane had visible edges.
        o.position.x = -3.74;
        o.material = coast;
      } else {
        o.material = new Basic({ map: o.material.map, toneMapped: false });
      }
      return;
    }
    o.castShadow = !/^(Ceiling|Floor|Plaster|Carpet|Rug|Ribbon|Trim|Lamp|Bulb)/.test(o.name);
    o.receiveShadow = true;
    const mat = o.material;
    if (mat.isMeshStandardMaterial) applyShade(mat);

    if (
      o.name.startsWith('Cushion') ||
      o.name.startsWith('Backrest') ||
      o.name.startsWith('Pillow')
    ) {
      o.material = mat.clone();
      o.material.color.set(o.name.startsWith('Pillow') ? 0xe8cea2 : 0xab4226);
      o.material.map = model.getObjectByName('Rug').material.map;
      o.material.roughness = 0.96;
      o.material.userData.alder = false;
      applyShade(o.material);
    }
    if (mat.map) mat.map.anisotropy = 4;
    if (o.name.startsWith('Cushion') || o.name.startsWith('Backrest'))
      o.material.color.set(0xf7845a);
    if (mat.name === 'Limewash') mat.color.set(0xffe4c1);
    if (mat.name === 'Wool') mat.color.set(0xffeace);
    if (/Lamp|Bulb/.test(o.name)) lights.push(o);
    if (/Player|Vinyl|Platter|Label|Cone|Speaker|Stylus|Needle|Tweeter/.test(o.name))
      record.push(o);
    if (/Floor|Rug|Carpet/.test(o.name)) surfaces.push(o);
    if (o.name === 'Bulb' || mat.name.includes('globe') || mat.name.endsWith('_glass')) {
      o.material = mat.clone();
      o.material.emissive.set(0xffbd62);
      bulbs.push(o.material);
    }
  });
  // A soft occlusion footprint anchors furniture even outside direct sunlight.
  const pad = document.createElement('canvas');
  pad.width = pad.height = 128;
  const pen = pad.getContext('2d'),
    shade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  shade.addColorStop(0, 'rgba(40,17,10,.57)');
  shade.addColorStop(0.51, 'rgba(39,16,10,.31)');
  shade.addColorStop(1, 'rgba(39,16,10,0)');
  pen.fillStyle = shade;
  pen.fillRect(0, 0, 128, 128);
  const map = new CanvasTexture(pad);
  for (const [x, z, w, h, y = 0.032] of [
    [-1.52, -1.51, 1.42, 1.62],
    [1.56, -1.5, 1.42, 1.62],
    [-1.01, -0.33, 1.1, 0.94],
    [0, -2.85, 3.45, 1.32, 0.003],
    [-2.7, -2.28, 1.55, 1.42, 0.004],
    [-1, 2.67, 4.8, 1.54, 0.005],
    [1.66, 2.58, 1.47, 1.42, 0.004],
    [-2.28, -0.65, 0.81, 0.85, 0.005],
  ]) {
    const contact = new Mesh(
      new PlaneGeometry(w, h),
      new Basic({ map, transparent: true, depthWrite: false }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.set(x, y, z);
    scene.add(contact);
  }
  let warm = true;
  const lighting = () => {
    lamp.intensity = warm ? 6.4 : 0;
    fill.intensity = warm ? 2.1 : 0.7;
    bulbs.forEach((m) => (m.emissiveIntensity = warm ? 1.75 : 0));
    tour.querySelector('[data-turn="light"]').setAttribute('aria-pressed', String(warm));
  };
  lighting();
  let audio,
    beat,
    playing = false;
  function music() {
    if (!window.AudioContext) return;
    const button = tour.querySelector('[data-turn="music"]');
    if (!playing) {
      audio ||= new AudioContext();
      audio.resume();
      let bar = 0;
      function chord() {
        const keys = [
          [41, 48, 55, 60, 64],
          [45, 52, 59, 60, 67],
          [38, 45, 53, 57, 60],
          [43, 50, 53, 59, 64],
        ][bar++ % 4];
        keys.forEach((n, i) => {
          const t = audio.currentTime + 0.04 + 0.037 * i,
            osc = audio.createOscillator(),
            gain = audio.createGain();
          osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(0.033, t + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start(t);
          osc.stop(t + 2.7);
        });
      }
      chord();
      beat = setInterval(chord, 1850);
    } else {
      clearInterval(beat);
      audio.close();
      audio = null;
    }
    playing = !playing;
    button.setAttribute('aria-pressed', String(playing));
    button.textContent = playing ? 'Stop music' : 'Play record';
  }
  new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting && playing) music();
  }).observe(canvas);
  window.addEventListener('pagehide', () => {
    if (playing) music();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) music();
  });
  // Walking bounds include the depth of each seat, footrest, sideboard and bench.
  const obstacles = [
    [-1.5, -1.5, 0.8],
    [1.56, -1.5, 0.81],
    [-1.01, -0.33, 0.59],
    [-2.7, -2.28, 0.58],
    [-2.28, -0.65, 0.42],
    [1.66, 2.58, 0.94],
  ];
  let cx = 0,
    cz = 1.65,
    tx = 0,
    tz = 1.65,
    lastYaw = 0;
  function move(x, z) {
    const d = Math.hypot(x - cx, z - cz),
      n = Math.max(1, Math.ceil(d / 0.055));
    tx = cx;
    tz = cz;
    for (let i = 1; i <= n; i++) {
      const a = cx + ((x - cx) * i) / n,
        b = cz + ((z - cz) * i) / n;
      if (
        a < -3.12 ||
        a > 2.94 ||
        b > 2.77 ||
        b < -2.18 ||
        (b > 1.82 && a > -2.97 && a < 0.95) ||
        obstacles.some(([u, v, r]) => Math.hypot(a - u, b - v) < r)
      )
        break;
      tx = a;
      tz = b;
    }
  }
  const ray = new Raycaster();
  function pick(e) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new Vector2(
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      ),
      camera,
    );
    const hit = ray.intersectObject(model, true)[0]?.object;
    if (lights.includes(hit)) lightingToggle();
    else if (record.includes(hit)) music();
    else if (surfaces.includes(hit)) {
      const p = ray.ray.at(
        (0.034 - ray.ray.origin.y) / ray.ray.direction.y,
        ray.ray.origin.clone(),
      );
      move(p.x, p.z);
    }
  }
  function lightingToggle() {
    warm = !warm;
    lighting();
  }
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  let width = 0,
    height = 0;
  return {
    pick,
    music,
    light: lightingToggle,
    home() {
      tx = 0;
      tz = 1.65;
    },
    move(side, fwd) {
      move(
        tx + Math.cos(lastYaw) * side + Math.sin(lastYaw) * fwd,
        tz + Math.sin(lastYaw) * side - Math.cos(lastYaw) * fwd,
      );
    },
    paint(w, h, yaw, pitch, fov, k) {
      if (width !== w || height !== h) {
        renderer.setSize(w, h, false);
        width = w;
        height = h;
      }
      cx += (tx - cx) * k;
      cz += (tz - cz) * k;
      camera.position.set(cx, 1.43, cz);
      camera.rotation.set(pitch, -yaw, 0, 'YXZ');
      lastYaw = yaw;
      camera.aspect = w / h;
      camera.fov = fov;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      return Math.abs(cx - tx) + Math.abs(cz - tz) > 0.001;
    },
  };
}
