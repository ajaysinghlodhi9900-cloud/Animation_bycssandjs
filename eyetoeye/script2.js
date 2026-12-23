/**
 * EYE-TO-SOLAR-SYSTEM 3D INTERACTIVE EXPERIENCE
 * Built with Three.js, GSAP, custom GLSL shaders, procedural textures, and Web Audio API.
 */

// =========================================================
// 1. PLANETARY DATA (Exact order requested)
// =========================================================
const PLANET_DATA = [
  {
    name: 'Mercury',
    sanskrit: 'Budh',
    radius: 1.5,
    distance: 22,
    orbitSpeed: 0.24,
    rotationSpeed: 0.008,
    tilt: 0.03,
    type: 'Terrestrial',
    orbit: '88 Earth Days',
    desc: 'A cratered, iron-rich world scorched by the Sun with extreme day-to-night temperature swings.',
    atmosphereColor: 0x999288,
    hasAtmosphere: false,
  },
  {
    name: 'Venus',
    sanskrit: 'Shukra',
    radius: 2.3,
    distance: 32,
    orbitSpeed: 0.17,
    rotationSpeed: -0.004, // Retrograde rotation
    tilt: 3.1,
    type: 'Terrestrial',
    orbit: '225 Earth Days',
    desc: 'Shrouded in thick golden sulfuric clouds creating a runaway greenhouse effect.',
    atmosphereColor: 0xffd08a,
    hasAtmosphere: true,
  },
  {
    name: 'Earth',
    sanskrit: 'Prithvi',
    radius: 2.6,
    distance: 44,
    orbitSpeed: 0.13,
    rotationSpeed: 0.015,
    tilt: 0.41,
    type: 'Terrestrial',
    orbit: '365.25 Days',
    desc: 'Our living blue marble—liquid oceans, drifting cloud systems, continents, and a protective atmosphere.',
    atmosphereColor: 0x4ca6ff,
    hasAtmosphere: true,
    hasClouds: true,
  },
  {
    name: 'Mars',
    sanskrit: 'Mangal',
    radius: 2.0,
    distance: 57,
    orbitSpeed: 0.1,
    rotationSpeed: 0.014,
    tilt: 0.44,
    type: 'Terrestrial',
    orbit: '687 Earth Days',
    desc: 'The rusty Red Planet, home to vast canyons, polar ice caps, and the tallest volcano in the Solar System.',
    atmosphereColor: 0xff7b54,
    hasAtmosphere: true,
  },
  {
    name: 'Jupiter',
    sanskrit: 'Brihaspati',
    radius: 5.8,
    distance: 78,
    orbitSpeed: 0.055,
    rotationSpeed: 0.025,
    tilt: 0.05,
    type: 'Gas Giant',
    orbit: '11.86 Earth Years',
    desc: 'The colossal king of planets, defined by swirling zonal cloud bands and the centuries-old Great Red Spot.',
    atmosphereColor: 0xdcb48a,
    hasAtmosphere: true,
  },
  {
    name: 'Saturn',
    sanskrit: 'Shani',
    radius: 4.9,
    distance: 105,
    orbitSpeed: 0.04,
    rotationSpeed: 0.022,
    tilt: 0.47,
    type: 'Gas Giant',
    orbit: '29.45 Earth Years',
    desc: 'Adorned with an iconic, shimmering system of icy rings spanning hundreds of thousands of kilometers.',
    atmosphereColor: 0xe6d3a3,
    hasAtmosphere: true,
    hasRings: true,
    ringInner: 6.4,
    ringOuter: 11.8,
  },
  {
    name: 'Uranus',
    sanskrit: 'Arun',
    radius: 3.6,
    distance: 132,
    orbitSpeed: 0.028,
    rotationSpeed: -0.016,
    tilt: 1.71, // Extreme axial tilt
    type: 'Ice Giant',
    orbit: '84 Earth Years',
    desc: 'A serene cyan ice giant rotating nearly on its side, encircled by faint, dark rings.',
    atmosphereColor: 0x7ef0ff,
    hasAtmosphere: true,
    hasRings: true,
    ringInner: 4.6,
    ringOuter: 6.2,
    subtleRing: true,
  },
  {
    name: 'Neptune',
    sanskrit: 'Varun',
    radius: 3.5,
    distance: 156,
    orbitSpeed: 0.021,
    rotationSpeed: 0.018,
    tilt: 0.49,
    type: 'Ice Giant',
    orbit: '164.8 Earth Years',
    desc: 'The outermost major planet—a deep azure ice giant swept by the fastest supersonic winds in the Solar System.',
    atmosphereColor: 0x3b72ff,
    hasAtmosphere: true,
  },
];

// =========================================================
// 2. GLOBALS & DOM REFERENCES
// =========================================================
let scene, camera, renderer, clock;
let sunMesh, sunGlowMesh, starField;
const planets = [];
const lookAtTarget = new THREE.Vector3(0, 0, 0);
let activeTimeline = null;
let orbitEnabled = true;

// Audio synthesis state
let audioCtx = null;
let masterGain = null;
let isAudioOn = false;

const dom = {
  loader: document.getElementById('loader'),
  container: document.getElementById('canvas-container'),
  portraitStage: document.getElementById('portrait-stage'),
  portraitWrapper: document.getElementById('portrait-wrapper'),
  eyePortalGlow: document.getElementById('eye-portal-glow'),
  heroCaption: document.getElementById('hero-caption'),
  portalFlash: document.getElementById('portal-flash'),
  planetHud: document.getElementById('planet-hud'),
  planetIndex: document.getElementById('planet-index'),
  planetName: document.getElementById('planet-name'),
  planetSanskrit: document.getElementById('planet-sanskrit'),
  planetDesc: document.getElementById('planet-desc'),
  planetType: document.getElementById('planet-type'),
  planetOrbit: document.getElementById('planet-orbit'),
  journeyStatus: document.getElementById('journey-status'),
  progressFill: document.getElementById('progress-fill'),
  audioBtn: document.getElementById('audio-btn'),
  audioIcon: document.getElementById('audio-icon'),
  audioLabel: document.getElementById('audio-label'),
  replayBtn: document.getElementById('replay-btn'),
};

// =========================================================
// 3. PROCEDURAL HIGH-RES PLANET TEXTURE GENERATORS
//    (Guarantees crisp textures offline with zero broken links)
// =========================================================
function createCanvasTexture(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

function generatePlanetTexture(name) {
  const w = 1024;
  const h = 512;

  switch (name) {
    case 'Mercury':
      return createCanvasTexture(w, h, (ctx) => {
        ctx.fillStyle = '#8b8680';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 650; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const r = 2 + Math.random() * 18;
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(60,56,52,0.45)' : 'rgba(170,165,158,0.35)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      });

    case 'Venus':
      return createCanvasTexture(w, h, (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#c99b5b');
        grad.addColorStop(0.5, '#f2d399');
        grad.addColorStop(1, '#b88446');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
          ctx.fillStyle = `rgba(255, 240, 200, ${0.08 + Math.random() * 0.14})`;
          ctx.fillRect(0, Math.random() * h, w, 6 + Math.random() * 24);
        }
      });

    case 'Earth':
      return createCanvasTexture(w, h, (ctx) => {
        // Deep oceans
        const ocean = ctx.createLinearGradient(0, 0, 0, h);
        ocean.addColorStop(0, '#0f3066');
        ocean.addColorStop(0.5, '#0b5ca8');
        ocean.addColorStop(1, '#0d2c5e');
        ctx.fillStyle = ocean;
        ctx.fillRect(0, 0, w, h);

        // Stylized realistic continents
        ctx.fillStyle = '#2d7a46';
        for (let i = 0; i < 28; i++) {
          const cx = Math.random() * w;
          const cy = 60 + Math.random() * (h - 120);
          const rx = 26 + Math.random() * 78;
          const ry = 18 + Math.random() * 52;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
          // Desert / mountain highlights
          ctx.fillStyle = i % 3 === 0 ? '#a89660' : '#3d9957';
          ctx.beginPath();
          ctx.ellipse(cx + 8, cy - 4, rx * 0.55, ry * 0.5, 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2d7a46';
        }

        // Polar ice caps
        ctx.fillStyle = 'rgba(240, 248, 255, 0.92)';
        ctx.fillRect(0, 0, w, 34);
        ctx.fillRect(0, h - 34, w, 34);
      });

    case 'Mars':
      return createCanvasTexture(w, h, (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#a64d2e');
        grad.addColorStop(0.5, '#d66d42');
        grad.addColorStop(1, '#8c3c22');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 240; i++) {
          ctx.fillStyle = Math.random() > 0.45 ? 'rgba(110, 38, 18, 0.32)' : 'rgba(235, 145, 95, 0.25)';
          ctx.beginPath();
          ctx.ellipse(
            Math.random() * w,
            Math.random() * h,
            6 + Math.random() * 34,
            4 + Math.random() * 14,
            Math.random() * 0.5,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        // Subtle polar caps
        ctx.fillStyle = 'rgba(245, 240, 235, 0.8)';
        ctx.fillRect(0, 0, w, 18);
        ctx.fillRect(0, h - 18, w, 18);
      });

    case 'Jupiter':
      return createCanvasTexture(w, h, (ctx) => {
        const bands = [
          '#9c7c63', '#e2ccb4', '#c99364', '#f0dfd0',
          '#b57c52', '#e8d7c3', '#9d6b47', '#d8b795',
          '#a67352', '#e6d2bc', '#8c6954',
        ];
        const bandH = h / bands.length;
        bands.forEach((color, idx) => {
          ctx.fillStyle = color;
          ctx.fillRect(0, idx * bandH, w, bandH + 2);
        });
        // Turbulence streaks
        for (let i = 0; i < 160; i++) {
          ctx.fillStyle = `rgba(255, 245, 230, ${0.06 + Math.random() * 0.1})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 80 + Math.random() * 180, 2 + Math.random() * 7);
        }
        // Great Red Spot
        ctx.fillStyle = '#c45132';
        ctx.beginPath();
        ctx.ellipse(w * 0.62, h * 0.63, 72, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e07a52';
        ctx.beginPath();
        ctx.ellipse(w * 0.62, h * 0.63, 44, 19, 0, 0, Math.PI * 2);
        ctx.fill();
      });

    case 'Saturn':
      return createCanvasTexture(w, h, (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#c7b58f');
        grad.addColorStop(0.25, '#eadcb9');
        grad.addColorStop(0.5, '#d6be8f');
        grad.addColorStop(0.75, '#e8d8b0');
        grad.addColorStop(1, '#b5a17a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) {
          ctx.fillStyle = `rgba(170, 145, 100, ${0.08 + Math.random() * 0.12})`;
          ctx.fillRect(0, Math.random() * h, w, 2 + Math.random() * 10);
        }
      });

    case 'Uranus':
      return createCanvasTexture(w, h, (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#72d5e0');
        grad.addColorStop(0.5, '#a8f0f5');
        grad.addColorStop(1, '#64c2cf');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      });

    case 'Neptune':
    default:
      return createCanvasTexture(w, h, (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#193b8c');
        grad.addColorStop(0.5, '#2b66e8');
        grad.addColorStop(1, '#132d73');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 65; i++) {
          ctx.fillStyle = `rgba(130, 195, 255, ${0.08 + Math.random() * 0.14})`;
          ctx.fillRect(0, Math.random() * h, w, 3 + Math.random() * 10);
        }
      });
  }
}

function generateCloudTexture() {
  return createCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.12 + Math.random() * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * w,
        Math.random() * h,
        18 + Math.random() * 68,
        8 + Math.random() * 20,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  });
}

function generateRingTexture(subtle = false) {
  return createCanvasTexture(512, 32, (ctx, w, h) => {
    for (let x = 0; x < w; x++) {
      const t = x / w;
      let alpha = Math.sin(t * Math.PI);
      if (t > 0.56 && t < 0.62) alpha *= 0.12; // Cassini Division gap
      alpha *= subtle ? 0.25 : 0.72 + Math.sin(x * 0.7) * 0.18;
      ctx.fillStyle = subtle
        ? `rgba(165, 235, 245, ${alpha})`
        : `rgba(226, 206, 168, ${alpha})`;
      ctx.fillRect(x, 0, 1, h);
    }
  });
}

// =========================================================
// 4. CUSTOM WEBGL GLSL SHADER (Atmospheric Fresnel Glow)
// =========================================================
function createAtmosphereMaterial(hexColor, intensity = 0.65) {
  return new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(hexColor) },
      intensity: { value: intensity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float intensity;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec3 viewDir = normalize(vViewPosition);
        float fresnel = pow(0.68 - dot(vNormal, viewDir), 3.0);
        gl_FragColor = vec4(glowColor, clamp(fresnel * intensity, 0.0, 1.0));
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  });
}

// =========================================================
// 5. THREE.JS SCENE INITIALIZATION
// =========================================================
function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020308);
  clock = new THREE.Clock();

  camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / window.innerHeight,
    0.1,
    1800
  );
  // Starting position in deep space looking toward the Sun
  camera.position.set(0, 14, 190);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  dom.container.appendChild(renderer.domElement);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0x283452, 0.45);
  scene.add(ambientLight);

  const sunLight = new THREE.PointLight(0xfff4d6, 2.8, 520, 0.65);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);

  buildStarfield();
  buildSun();
  buildPlanets();

  window.addEventListener('resize', onWindowResize);
}

function buildStarfield() {
  const starCount = 4200;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount; i++) {
    const r = 240 + Math.random() * 680;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const tint = 0.78 + Math.random() * 0.22;
    colors[i * 3] = tint;
    colors[i * 3 + 1] = tint * (0.94 + Math.random() * 0.06);
    colors[i * 3 + 2] = 1.0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 1.45,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
  });

  starField = new THREE.Points(geo, mat);
  scene.add(starField);
}

function buildSun() {
  const sunGeo = new THREE.SphereGeometry(9.5, 48, 48);
  const sunTex = createCanvasTexture(512, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ff9d2e');
    grad.addColorStop(0.5, '#ffe57a');
    grad.addColorStop(1, '#ff7b00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = 'rgba(255, 255, 220, 0.25)';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const sunMat = new THREE.MeshBasicMaterial({ map: sunTex });
  sunMesh = new THREE.Mesh(sunGeo, sunMat);
  scene.add(sunMesh);

  // Shader corona glow
  const glowGeo = new THREE.SphereGeometry(12.2, 48, 48);
  const glowMat = createAtmosphereMaterial(0xffaa33, 1.35);
  sunGlowMesh = new THREE.Mesh(glowGeo, glowMat);
  scene.add(sunGlowMesh);
}

function buildPlanets() {
  PLANET_DATA.forEach((data, idx) => {
    // Orbit ring path
    const orbitGeo = new THREE.RingGeometry(data.distance - 0.08, data.distance + 0.08, 128);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0x4de8ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.12,
    });
    const orbitLine = new THREE.Mesh(orbitGeo, orbitMat);
    orbitLine.rotation.x = Math.PI / 2;
    scene.add(orbitLine);

    // Group that holds the planet at its orbital radius
    const pivot = new THREE.Group();
    const startAngle = idx * 0.85 + 0.4;
    pivot.position.set(
      Math.cos(startAngle) * data.distance,
      0,
      Math.sin(startAngle) * data.distance
    );
    scene.add(pivot);

    // Planet sphere
    const geo = new THREE.SphereGeometry(data.radius, 48, 48);
    const mat = new THREE.MeshStandardMaterial({
      map: generatePlanetTexture(data.name),
      roughness: data.name === 'Earth' ? 0.6 : 0.82,
      metalness: 0.08,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.z = data.tilt;
    pivot.add(mesh);

    // Earth cloud layer
    let clouds = null;
    if (data.hasClouds) {
      const cloudGeo = new THREE.SphereGeometry(data.radius * 1.022, 40, 40);
      const cloudMat = new THREE.MeshStandardMaterial({
        map: generateCloudTexture(),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      clouds = new THREE.Mesh(cloudGeo, cloudMat);
      pivot.add(clouds);
    }

    // Atmosphere Fresnel glow shader
    if (data.hasAtmosphere) {
      const atmoGeo = new THREE.SphereGeometry(data.radius * 1.09, 40, 40);
      const atmoMat = createAtmosphereMaterial(data.atmosphereColor, 0.85);
      pivot.add(new THREE.Mesh(atmoGeo, atmoMat));
    }

    // Saturn & Uranus rings
    if (data.hasRings) {
      const ringGeo = new THREE.RingGeometry(data.ringInner, data.ringOuter, 96);
      const ringMat = new THREE.MeshBasicMaterial({
        map: generateRingTexture(Boolean(data.subtleRing)),
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2 - data.tilt * 0.55;
      pivot.add(ring);
    }

    planets.push({
      data,
      pivot,
      mesh,
      clouds,
      angle: startAngle,
    });
  });
}

// =========================================================
// 6. AMBIENT SPACE AUDIO (Web Audio API Synthesizer)
// =========================================================
function initAudio() {
  if (audioCtx) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContext();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.0;
  masterGain.connect(audioCtx.destination);

  // Deep cosmic drone chord
  [55, 82.41, 110, 164.81].forEach((freq) => {
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const oscGain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;
    filter.type = 'lowpass';
    filter.frequency.value = 280;
    oscGain.gain.value = 0.09;

    osc.connect(filter);
    filter.connect(oscGain);
    oscGain.connect(masterGain);
    osc.start();
  });
}

dom.audioBtn.addEventListener('click', () => {
  initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  isAudioOn = !isAudioOn;

  masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
  masterGain.gain.linearRampToValueAtTime(isAudioOn ? 0.55 : 0.0, audioCtx.currentTime + 0.6);

  dom.audioIcon.textContent = isAudioOn ? '🔊' : '🔇';
  dom.audioLabel.textContent = isAudioOn ? 'Sound On' : 'Sound Off';
});

// =========================================================
// 7. CINEMATIC GSAP JOURNEY (Eye -> 8 Planets -> Reverse Return)
// =========================================================
function updatePlanetHUD(index) {
  const p = PLANET_DATA[index];
  dom.planetIndex.textContent = `0${index + 1} / 08`;
  dom.planetName.textContent = p.name;
  dom.planetSanskrit.textContent = p.sanskrit;
  dom.planetDesc.textContent = p.desc;
  dom.planetType.textContent = p.type;
  dom.planetOrbit.textContent = p.orbit;
}

function showPlanetHUD(show) {
  gsap.to(dom.planetHud, {
    opacity: show ? 1 : 0,
    y: show ? 0 : 18,
    duration: 0.55,
    ease: 'power2.out',
  });
}

function startJourney() {
  if (activeTimeline) activeTimeline.kill();
  orbitEnabled = true;
  dom.replayBtn.classList.add('hidden');
  showPlanetHUD(false);

  // Reset initial states
  gsap.set(dom.portraitStage, { opacity: 1, visibility: 'visible' });
  gsap.set(dom.portraitWrapper, { scale: 1, opacity: 1 });
  gsap.set(dom.heroCaption, { opacity: 1, y: 0 });
  gsap.set(dom.eyePortalGlow, { opacity: 0, scale: 1 });
  gsap.set(dom.portalFlash, { opacity: 0 });

  camera.position.set(0, 14, 190);
  lookAtTarget.set(0, 0, 0);

  const tl = gsap.timeline({
    onUpdate: () => {
      dom.progressFill.style.width = `${(tl.progress() * 100).toFixed(1)}%`;
    },
    onComplete: () => {
      dom.journeyStatus.textContent = 'Journey Complete — Welcome Back';
      dom.replayBtn.classList.remove('hidden');
    },
  });
  activeTimeline = tl;

  // --- PHASE 1: Smooth zoom into the researcher's eye ---
  tl.call(() => (dom.journeyStatus.textContent = 'Focusing on Researcher Eye...'))
    .to(dom.heroCaption, { opacity: 0, y: 20, duration: 1.0, ease: 'power2.in' }, 0.8)
    .to(
      dom.portraitWrapper,
      {
        scale: 28,
        duration: 4.2,
        ease: 'power3.in',
      },
      0.6
    )
    .to(
      dom.eyePortalGlow,
      {
        opacity: 1,
        scale: 2.8,
        duration: 2.2,
        ease: 'power2.in',
      },
      2.6
    )
    .to(dom.portalFlash, { opacity: 1, duration: 0.55, ease: 'power2.in' }, 4.25)
    .set(dom.portraitStage, { opacity: 0, visibility: 'hidden' })
    .to(dom.portalFlash, { opacity: 0, duration: 1.1, ease: 'power2.out' })
    .call(() => (dom.journeyStatus.textContent = 'Entered the Solar System'));

  // --- PHASE 2: Visit all 8 planets in exact order ---
  // Freeze orbital drift briefly during close-up flybys so camera tracks cleanly
  tl.call(() => (orbitEnabled = false));

  PLANET_DATA.forEach((p, idx) => {
    const planetObj = planets[idx];
    const camOffset = p.radius * 3.4 + 2.8;

    tl.call(() => {
      updatePlanetHUD(idx);
      dom.journeyStatus.textContent = `Approaching ${p.name} (${p.sanskrit})`;
    });

    // Smooth camera fly-to
    tl.to(camera.position, {
      duration: 2.6,
      ease: 'power2.inOut',
      x: () => planetObj.pivot.position.x + camOffset,
      y: () => planetObj.pivot.position.y + p.radius * 0.9,
      z: () => planetObj.pivot.position.z + camOffset * 1.15,
    });
    tl.to(
      lookAtTarget,
      {
        duration: 2.6,
        ease: 'power2.inOut',
        x: () => planetObj.pivot.position.x,
        y: () => planetObj.pivot.position.y,
        z: () => planetObj.pivot.position.z,
      },
      '<'
    );

    tl.call(() => showPlanetHUD(true));
    // Hold to admire surface details & rotation
    tl.to({}, { duration: 2.8 });
    tl.call(() => showPlanetHUD(false));
  });

  // --- PHASE 3: Reverse journey back through the Solar System to the eye ---
  tl.call(() => {
    dom.journeyStatus.textContent = 'Reversing Journey Back to Earth & Eye...';
    orbitEnabled = true;
  });

  tl.to(camera.position, {
    x: 0,
    y: 14,
    z: 190,
    duration: 4.0,
    ease: 'power3.inOut',
  });
  tl.to(
    lookAtTarget,
    {
      x: 0,
      y: 0,
      z: 0,
      duration: 4.0,
      ease: 'power3.inOut',
    },
    '<'
  );

  // Seamless reverse exit out of the pupil back to the original photograph
  tl.to(dom.portalFlash, { opacity: 1, duration: 0.6, ease: 'power2.in' }, '-=0.8')
    .set(dom.portraitStage, { opacity: 1, visibility: 'visible' })
    .set(dom.portraitWrapper, { scale: 28 })
    .to(dom.portalFlash, { opacity: 0, duration: 0.9, ease: 'power2.out' })
    .to(
      dom.portraitWrapper,
      {
        scale: 1,
        duration: 3.4,
        ease: 'power3.out',
      },
      '<'
    )
    .to(
      dom.eyePortalGlow,
      {
        opacity: 0,
        scale: 1,
        duration: 1.6,
        ease: 'power2.out',
      },
      '<'
    )
    .to(dom.heroCaption, { opacity: 1, y: 0, duration: 1.0, ease: 'power2.out' }, '-=1.0');
}

dom.replayBtn.addEventListener('click', startJourney);

// =========================================================
// 8. ANIMATION LOOP & RESPONSIVE RESIZE
// =========================================================
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();

  // Rotate Sun and starfield subtly
  if (sunMesh) sunMesh.rotation.y += 0.002;
  if (starField) starField.rotation.y += 0.0002;

  // Planetary rotation & orbital motion
  planets.forEach((p) => {
    p.mesh.rotation.y += p.data.rotationSpeed;
    if (p.clouds) p.clouds.rotation.y += p.data.rotationSpeed * 1.25;

    if (orbitEnabled) {
      p.angle += p.data.orbitSpeed * delta * 0.45;
      p.pivot.position.x = Math.cos(p.angle) * p.data.distance;
      p.pivot.position.z = Math.sin(p.angle) * p.data.distance;
    }
  });

  camera.lookAt(lookAtTarget);
  renderer.render(scene, camera);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// =========================================================
// 9. BOOTSTRAP
// =========================================================
window.addEventListener('DOMContentLoaded', () => {
  initScene();
  animate();

  // Brief fade-out of loading screen, then automatically launch the journey
  setTimeout(() => {
    dom.loader.classList.add('fade-out');
    setTimeout(startJourney, 600);
  }, 1100);
});