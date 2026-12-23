import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// BEYOND THE EYE — cinematic 3D journey
const $ = (selector) => document.querySelector(selector);
const canvas = $("#universe");
const loading = $("#loading");
const startButton = $("#startJourney");
const returnButton = $("#returnHome");
const landing = $("#landing");
const portal = $("#eyePortal");
const progressBar = $("#progressBar");
const progressValue = $("#progressValue");
const chapterNumber = $("#chapterNumber");
const chapterTitle = $("#chapterTitle");
const chapterDescription = $("#chapterDescription");
const topStatus = $("#topStatus");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer, scene, camera, clock;
let journeyProgress = 0;
let journeyFrom = 0;
let journeyTo = 1;
let journeyStart = 0;
let journeyDuration = 46000;
let isAnimatingJourney = false;
let journeyMode = "idle";
let rafId = 0;
let audioContext = null;
let ambientOscillator = null;
let ambientGain = null;

const chapters = [
  { at: 0.00, number: "CHAPTER 01 / THE THRESHOLD", title: "Beyond the iris", description: "The familiar becomes infinite.", status: "PASSING THROUGH THE IRIS" },
  { at: 0.13, number: "CHAPTER 02 / STARDUST", title: "A field of stars", description: "A thousand distant suns drift past.", status: "CROSSING THE STELLAR FIELD" },
  { at: 0.32, number: "CHAPTER 03 / NEW WORLDS", title: "Worlds in motion", description: "Planets, rings, and their quiet gravity.", status: "ENTERING A PLANETARY SYSTEM" },
  { at: 0.53, number: "CHAPTER 04 / THE GALAXY", title: "A spiral of light", description: "Countless stars gather into a single shape.", status: "TRAVERSING A SPIRAL GALAXY" },
  { at: 0.76, number: "CHAPTER 05 / THE DEEP", title: "Beyond the known", description: "The cosmic web stretches into the dark.", status: "APPROACHING DEEP SPACE" },
  { at: 0.94, number: "THE RETURN / HOME", title: "Everywhere, then here", description: "The journey folds back into a single gaze.", status: "RETURNING TO ORIGIN" }
];

function makeStars(count, spread, zMin, zMax, size, color) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const base = new THREE.Color(color);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);
    const tint = base.clone().lerp(new THREE.Color("#ffffff"), Math.random() * 0.55);
    colors[i * 3] = tint.r; colors[i * 3 + 1] = tint.g; colors[i * 3 + 2] = tint.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, opacity: .9, sizeAttenuation: true, depthWrite: false });
  return new THREE.Points(geometry, material);
}

function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(.12, "rgba(175,220,255,.8)");
  g.addColorStop(.38, "rgba(100,130,255,.2)");
  g.addColorStop(1, "rgba(20,30,80,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makePlanet(radius, color, x, y, z, ring = false) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const geometry = new THREE.SphereGeometry(radius, 48, 48);
  const material = new THREE.MeshStandardMaterial({ color, roughness: .82, metalness: .08 });
  const planet = new THREE.Mesh(geometry, material);
  group.add(planet);
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.08, 40, 40),
    new THREE.MeshBasicMaterial({ color: "#83c9ed", transparent: true, opacity: .10, side: THREE.BackSide })
  );
  group.add(atmosphere);
  if (ring) {
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(radius * 1.35, radius * 2.05, 96),
      new THREE.MeshBasicMaterial({ color: "#c6b38f", side: THREE.DoubleSide, transparent: true, opacity: .65 })
    );
    ringMesh.rotation.x = Math.PI * .36;
    group.add(ringMesh);
  }
  scene.add(group);
  return group;
}

function makeGalaxy() {
  const count = 18000;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const colorA = new THREE.Color("#f6d6a5");
  const colorB = new THREE.Color("#8c83e8");
  const colorC = new THREE.Color("#7ed9dd");
  for (let i = 0; i < count; i++) {
    const arm = Math.floor(Math.random() * 4);
    const radius = Math.pow(Math.random(), .62) * 23;
    const spin = radius * .22;
    const angle = arm * Math.PI / 2 + spin + (Math.random() - .5) * .42;
    const spread = (Math.random() - .5) * (1.2 + radius * .07);
    positions[i * 3] = Math.cos(angle) * radius + spread;
    positions[i * 3 + 1] = Math.sin(angle) * radius * .55 + spread * .55;
    positions[i * 3 + 2] = (Math.random() - .5) * (1.1 + radius * .07);
    const col = colorA.clone().lerp(colorB, Math.min(1, radius / 25)).lerp(colorC, Math.random() * .22);
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size: .075, vertexColors: true, transparent: true, opacity: .95, depthWrite: false }));
  points.position.set(0, 0, -158);
  points.rotation.x = -.28;
  scene.add(points);
  return points;
}

function makeCosmicWeb() {
  const group = new THREE.Group();
  group.position.z = -225;
  const nodePositions = [];
  const linePositions = [];
  const nodes = [];
  for (let i = 0; i < 110; i++) {
    const x = (Math.random() - .5) * 62;
    const y = (Math.random() - .5) * 42;
    const z = (Math.random() - .5) * 34;
    nodePositions.push(x, y, z);
    nodes.push(new THREE.Vector3(x, y, z));
  }
  for (let i = 0; i < nodes.length; i++) {
    const nearest = nodes.map((p, j) => ({ j, d: p.distanceTo(nodes[i]) })).filter(o => o.j !== i).sort((a,b) => a.d-b.d).slice(0, 3);
    nearest.forEach(({j}) => {
      if (j > i) linePositions.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
    });
  }
  const nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute("position", new THREE.Float32BufferAttribute(nodePositions, 3));
  const nodeMat = new THREE.PointsMaterial({ map: makeGlowTexture(), color: "#9acde9", size: 1.5, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending });
  group.add(new THREE.Points(nodeGeo, nodeMat));
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePositions, 3));
  group.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: "#6586c0", transparent: true, opacity: .22 })));
  scene.add(group);
  return group;
}

function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#03040a");
  scene.fog = new THREE.FogExp2("#03040a", .0023);
  camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 900);
  camera.position.set(0, 0, 12);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  clock = new THREE.Clock();

  scene.add(new THREE.AmbientLight("#9da8d5", 1.15));
  const keyLight = new THREE.PointLight("#b7e7ff", 180, 90);
  keyLight.position.set(-5, 5, -45); scene.add(keyLight);
  const warmLight = new THREE.PointLight("#d9a9ff", 120, 100);
  warmLight.position.set(8, -4, -155); scene.add(warmLight);

  scene.add(makeStars(8500, 100, -280, 35, .12, "#b8c9ed"));
  scene.add(makeStars(1800, 65, -245, -15, .23, "#9bdde0"));

  // Dust clouds around the planetary region.
  const dust = makeStars(3600, 34, -93, -58, .18, "#e6b9a0");
  dust.position.set(0, 0, 0);
  scene.add(dust);

  makePlanet(4.5, "#a87958", 8, -2, -78, true);
  makePlanet(2.3, "#426c9b", -7, 3, -92, false);
  makePlanet(1.15, "#c78d62", 2, 7, -105, false);
  makePlanet(.72, "#b8b5a4", -11, -5, -112, false);
  const galaxy = makeGalaxy();
  const web = makeCosmicWeb();

  // Distant luminous galaxy clusters.
  for (let i = 0; i < 12; i++) {
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: i % 2 ? "#9b9cff" : "#8dd9e5", transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.set((Math.random() - .5) * 55, (Math.random() - .5) * 32, -185 - Math.random() * 85);
    glow.scale.set(12 + Math.random() * 15, 12 + Math.random() * 15, 1);
    scene.add(glow);
  }

  window.addEventListener("resize", onResize);
  renderer.setAnimationLoop(render);
  loading.classList.add("done");
}

function onResize() {
  if (!renderer || !camera) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
}

function updateChapter(progress) {
  let chapter = chapters[0];
  for (const item of chapters) if (progress >= item.at) chapter = item;
  chapterNumber.textContent = chapter.number;
  chapterTitle.textContent = chapter.title;
  chapterDescription.textContent = chapter.description;
  topStatus.textContent = chapter.status;
}

function easeInOutCubic(t) {
  return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function beginMotion(target, mode) {
  journeyFrom = journeyProgress;
  journeyTo = target;
  journeyStart = performance.now();
  journeyMode = mode;
  isAnimatingJourney = true;
  const distance = Math.abs(journeyTo - journeyFrom);
  journeyDuration = Math.max(9000, 46000 * distance);
  document.body.classList.toggle("is-returning", mode === "return");
  document.body.classList.toggle("is-traveling", mode === "forward");
  if (mode === "forward") {
    portal.style.transition = "transform 2.8s cubic-bezier(.65,0,.9,1), opacity 1.4s ease";
    portal.style.opacity = "1";
    portal.style.transform = "translate(-50%,-50%) scale(1)";
    window.setTimeout(() => {
      portal.style.transform = "translate(-50%,-50%) scale(34)";
      portal.style.opacity = "0";
    }, 150);
    landing.style.transform = "scale(1.06)";
  } else {
    portal.style.transition = "none";
    portal.style.opacity = "0";
  }
}

function render() {
  const elapsed = clock.getElapsedTime();
  if (isAnimatingJourney) {
    const t = Math.min(1, (performance.now() - journeyStart) / journeyDuration);
    const eased = easeInOutCubic(t);
    journeyProgress = journeyFrom + (journeyTo - journeyFrom) * eased;
    if (t >= 1) {
      journeyProgress = journeyTo;
      isAnimatingJourney = false;
      if (journeyMode === "return") finishReturn();
      if (journeyMode === "forward") {
        // A completed forward pass pauses in the deep field until the user returns.
        updateChapter(1);
        chapterNumber.textContent = "THE DEEP / THE EDGE OF EVERYTHING";
        chapterTitle.textContent = "No final horizon";
        chapterDescription.textContent = "Take a moment. Then return to the first point of light.";
        returnButton.textContent = "↶ RETURN TO ORIGIN";
      }
    }
  }

  const travelZ = 12 - journeyProgress * 258;
  camera.position.z = travelZ;
  camera.position.x = Math.sin(journeyProgress * Math.PI * 2) * (journeyProgress * 1.5);
  camera.position.y = Math.sin(journeyProgress * Math.PI * 3) * (journeyProgress * .8);
  camera.rotation.z = Math.sin(journeyProgress * Math.PI * 2) * .018;
  camera.rotation.x = Math.sin(elapsed * .12) * .004;
  camera.fov = 62 + Math.sin(journeyProgress * Math.PI) * 4;
  camera.updateProjectionMatrix();

  // Progress is intentionally capped before the final landing return.
  const displayProgress = Math.min(100, Math.round(journeyProgress * 100));
  progressBar.style.width = `${displayProgress}%`;
  progressValue.textContent = `${String(displayProgress).padStart(2, "0")}%`;
  if (journeyMode !== "return") updateChapter(journeyProgress);

  // Gentle motion in the galaxy and dust field.
  scene.children.forEach((object) => {
    if (object.isPoints && object.position.z < -140) object.rotation.z = elapsed * .012;
  });
  renderer.render(scene, camera);
}

function finishReturn() {
  document.body.classList.remove("is-traveling", "is-returning");
  landing.style.transform = "";
  landing.style.opacity = "";
  portal.style.transition = "none";
  portal.style.transform = "translate(-50%,-50%) scale(.01)";
  portal.style.opacity = "0";
  progressBar.style.width = "0%";
  progressValue.textContent = "00%";
  topStatus.textContent = "AN IMMERSIVE COSMIC EXPERIENCE";
  chapterNumber.textContent = chapters[0].number;
  chapterTitle.textContent = chapters[0].title;
  chapterDescription.textContent = chapters[0].description;
  journeyMode = "idle";
}

function startJourney() {
  if (journeyMode !== "idle" || isAnimatingJourney) return;
  beginMotion(1, "forward");
}

function returnHome() {
  if (journeyMode === "idle" || isAnimatingJourney) return;
  beginMotion(0, "return");
}

function toggleAmbientSound() {
  const soundState = $("#soundState");
  const button = $("#soundToggle");
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = new AudioContextClass();
    ambientOscillator = audioContext.createOscillator();
    ambientGain = audioContext.createGain();
    ambientOscillator.type = "sine";
    ambientOscillator.frequency.value = 55;
    ambientGain.gain.value = 0;
    ambientOscillator.connect(ambientGain);
    ambientGain.connect(audioContext.destination);
    ambientOscillator.start();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  const isOn = button.getAttribute("aria-pressed") !== "true";
  button.setAttribute("aria-pressed", String(isOn));
  soundState.textContent = isOn ? "ON" : "OFF";
  ambientGain.gain.setTargetAtTime(isOn ? 0.025 : 0, audioContext.currentTime, .4);
}

startButton.addEventListener("click", startJourney);
returnButton.addEventListener("click", returnHome);
$("#soundToggle").addEventListener("click", toggleAmbientSound);
$("#homeLink").addEventListener("click", (event) => {
  event.preventDefault();
  if (journeyMode !== "idle" && !isAnimatingJourney) returnHome();
});

try {
  initScene();
} catch (error) {
  console.error("WebGL initialization failed:", error);
  loading.innerHTML = '<span>THIS EXPERIENCE NEEDS A WEBGL-CAPABLE BROWSER</span>';
}

