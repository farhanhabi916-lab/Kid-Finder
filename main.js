import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Scene, Camera, Renderer ---
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040612);
scene.fog = new THREE.FogExp2(0x040612, 0.008);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  400
);
camera.position.set(11, 7.5, 13);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 2.0;
controls.maxDistance = 42;
controls.maxPolarAngle = Math.PI * 0.85;
controls.target.set(0, 1.4, 0);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0x8aa8ff, 0.7);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.0);
sunLight.position.set(14, 22, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 50;
sunLight.shadow.camera.left = -12;
sunLight.shadow.camera.right = 12;
sunLight.shadow.camera.top = 12;
sunLight.shadow.camera.bottom = -12;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x6e5cff, 0.65);
rimLight.position.set(-12, -6, -10);
scene.add(rimLight);

// --- Space Starfield ---
function createStarfield() {
  const starCount = 1800;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount; i++) {
    const r = 65 + Math.random() * 140;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const tint = 0.75 + Math.random() * 0.25;
    colors[i * 3] = tint;
    colors[i * 3 + 1] = tint;
    colors[i * 3 + 2] = 1.0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.35,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
  });

  const stars = new THREE.Points(geo, mat);
  scene.add(stars);
  return stars;
}
const stars = createStarfield();

// --- Solar System (Sun, Earth, Moon, and all 8 Planets) ---
const solarSystemGroup = new THREE.Group();
solarSystemGroup.position.set(0, 12, -36);
scene.add(solarSystemGroup);

const orbitingPlanets = [];

function buildSolarSystem() {
  // Glowing Sun
  const sunGeo = new THREE.SphereGeometry(3.4, 32, 32);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffc845 });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  solarSystemGroup.add(sunMesh);

  const sunGlow = new THREE.PointLight(0xffd269, 2.5, 90);
  solarSystemGroup.add(sunGlow);

  const planetSpecs = [
    { name: 'Mercury', r: 0.32, dist: 5.5, speed: 0.55, color: 0xa8a8a8 },
    { name: 'Venus', r: 0.52, dist: 7.8, speed: 0.42, color: 0xe3bb76 },
    { name: 'Earth', r: 0.58, dist: 10.6, speed: 0.34, color: 0x3b82f6, hasMoon: true },
    { name: 'Mars', r: 0.42, dist: 13.4, speed: 0.28, color: 0xd95b43 },
    { name: 'Jupiter', r: 1.35, dist: 17.5, speed: 0.18, color: 0xd8a878 },
    { name: 'Saturn', r: 1.1, dist: 22.0, speed: 0.14, color: 0xe6cb8c, hasRing: true },
    { name: 'Uranus', r: 0.78, dist: 26.0, speed: 0.1, color: 0x7de3f4 },
    { name: 'Neptune', r: 0.75, dist: 29.8, speed: 0.08, color: 0x4169e1 },
  ];

  planetSpecs.forEach((p, idx) => {
    const pivot = new THREE.Group();
    pivot.rotation.y = idx * 0.9;
    solarSystemGroup.add(pivot);

    // Subtle orbit ring
    const orbitGeo = new THREE.RingGeometry(p.dist - 0.04, p.dist + 0.04, 64);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.12,
    });
    const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
    orbitRing.rotation.x = Math.PI / 2;
    solarSystemGroup.add(orbitRing);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.r, 24, 24),
      new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.65 })
    );
    mesh.position.x = p.dist;
    pivot.add(mesh);

    if (p.hasRing) {
      const ringGeo = new THREE.RingGeometry(p.r * 1.35, p.r * 2.1, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xd9c296,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.4;
      mesh.add(ring);
    }

    let moonPivot = null;
    if (p.hasMoon) {
      moonPivot = new THREE.Group();
      mesh.add(moonPivot);
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xd9dce6, roughness: 0.85 })
      );
      moon.position.x = 1.15;
      moonPivot.add(moon);
    }

    orbitingPlanets.push({ pivot, speed: p.speed, moonPivot });
  });
}
buildSolarSystem();

// --- Floating Space Island ---
const islandGroup = new THREE.Group();
scene.add(islandGroup);

function buildIsland() {
  const topGeo = new THREE.CylinderGeometry(7.2, 6.6, 0.9, 28);
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x3b8c52,
    roughness: 0.85,
  });
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.y = 0;
  topMesh.receiveShadow = true;
  topMesh.castShadow = true;
  islandGroup.add(topMesh);

  const rockGeo = new THREE.ConeGeometry(6.6, 5.4, 16);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x4b465c,
    roughness: 0.95,
    flatShading: true,
  });
  const rockMesh = new THREE.Mesh(rockGeo, rockMat);
  rockMesh.rotation.x = Math.PI;
  rockMesh.position.y = -3.1;
  rockMesh.castShadow = true;
  islandGroup.add(rockMesh);

  // Floating space pebbles
  const pebbleGeo = new THREE.DodecahedronGeometry(0.35, 0);
  [
    [-8.2, 0.5, 2.2],
    [7.9, -0.6, -2.5],
    [2.5, 1.4, -8.2],
    [-4.2, -1.2, -6.8],
  ].forEach(([x, y, z], idx) => {
    const pebble = new THREE.Mesh(pebbleGeo, rockMat);
    pebble.position.set(x, y, z);
    pebble.scale.setScalar(0.6 + (idx % 3) * 0.35);
    islandGroup.add(pebble);
  });
}
buildIsland();

// --- Flowers & Nature Details on the Island ---
function buildFlowers() {
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2d7a3e });
  const petalColors = [0xff6b9d, 0xffd166, 0x6ec6ff, 0xff9f43, 0xc77dff];
  const flowerSpots = [
    [-4.8, 2.8], [-5.3, 1.4], [-4.2, -2.9], [-5.5, -0.6],
    [4.6, 2.5], [5.2, 0.9], [4.4, -2.6], [3.4, 4.1],
    [-2.5, 4.5], [0.5, 4.9], [2.2, 4.3], [-3.6, 3.8],
  ];

  flowerSpots.forEach(([x, z], idx) => {
    const flower = new THREE.Group();
    flower.position.set(x, 0.45, z);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.38, 6), stemMat);
    stem.position.y = 0.19;
    flower.add(stem);

    const head = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({
        color: petalColors[idx % petalColors.length],
        roughness: 0.5,
      })
    );
    head.position.y = 0.4;
    flower.add(head);

    islandGroup.add(flower);
  });
}
buildFlowers();

// --- Small House Made of Wood and Sticks ---
const houseGroup = new THREE.Group();
houseGroup.position.set(0, 0.45, -0.4);
islandGroup.add(houseGroup);

function buildWoodAndSticksHouse() {
  const stickMat = new THREE.MeshStandardMaterial({ color: 0x7a5030, roughness: 0.88 });
  const plankMat = new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.82 });

  // Wooden floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 4.6), plankMat);
  floor.position.y = 0.07;
  floor.receiveShadow = true;
  houseGroup.add(floor);

  // 4 corner stick posts
  [
    [-3.15, -2.15],
    [3.15, -2.15],
    [-3.15, 2.15],
    [3.15, 2.15],
  ].forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8), stickMat);
    post.position.set(x, 1.8, z);
    post.castShadow = true;
    houseGroup.add(post);
  });

  // Back wall made of horizontal sticks
  for (let i = 0; i < 8; i++) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.4, 8), stickMat);
    stick.rotation.z = Math.PI / 2;
    stick.position.set(0, 0.45 + i * 0.42, -2.15);
    stick.castShadow = true;
    houseGroup.add(stick);
  }

  // Left & Right side stick walls
  [-3.15, 3.15].forEach((x) => {
    for (let i = 0; i < 7; i++) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.3, 8), stickMat);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(x, 0.5 + i * 0.44, 0);
      stick.castShadow = true;
      houseGroup.add(stick);
    }
  });

  // Pitched wooden-stick roof
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.14, 5.0), plankMat);
  roofLeft.position.set(-1.65, 4.15, 0);
  roofLeft.rotation.z = 0.42;
  roofLeft.castShadow = true;
  houseGroup.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.14, 5.0), plankMat);
  roofRight.position.set(1.65, 4.15, 0);
  roofRight.rotation.z = -0.42;
  roofRight.castShadow = true;
  houseGroup.add(roofRight);
}
buildWoodAndSticksHouse();

// --- Library: One Bookshelf inside the House ---
const libraryGroup = new THREE.Group();
libraryGroup.position.set(-1.7, 0.14, -1.35);
houseGroup.add(libraryGroup);

function buildBookshelf() {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.8 });

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.8, 0.12), woodMat);
  back.position.set(0, 1.4, -0.32);
  back.castShadow = true;
  libraryGroup.add(back);

  [-1.08, 1.08].forEach((x) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.72), woodMat);
    side.position.set(x, 1.4, 0);
    side.castShadow = true;
    libraryGroup.add(side);
  });

  [0.08, 0.95, 1.85, 2.74].forEach((y) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.72), woodMat);
    shelf.position.set(0, y, 0);
    shelf.castShadow = true;
    libraryGroup.add(shelf);
  });

  const bookColors = [0xe05a47, 0x4f86f7, 0xf2b705, 0x3fb984, 0xa864e8, 0xff8c42];
  [0.14, 1.01, 1.91].forEach((baseY, rIdx) => {
    let cursorX = -0.9;
    for (let i = 0; i < 8; i++) {
      const w = 0.14 + ((i + rIdx) % 3) * 0.03;
      const h = 0.56 + ((i * 2 + rIdx) % 3) * 0.06;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 0.48),
        new THREE.MeshStandardMaterial({
          color: bookColors[(i + rIdx * 2) % bookColors.length],
          roughness: 0.65,
        })
      );
      book.position.set(cursorX + w / 2, baseY + h / 2, 0.02);
      book.castShadow = true;
      libraryGroup.add(book);
      cursorX += w + 0.03;
      if (cursorX > 0.82) break;
    }
  });
}
buildBookshelf();

// --- Table & Searcher Book beside the Shelf ---
const tableGroup = new THREE.Group();
tableGroup.position.set(0.35, 0.14, -1.15);
houseGroup.add(tableGroup);

let searcherBookMesh;

function buildTableAndBook() {
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x7c5233, roughness: 0.78 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.0), tableMat);
  top.position.set(0, 0.95, 0);
  top.castShadow = true;
  tableGroup.add(top);

  [
    [-0.58, -0.38],
    [0.58, -0.38],
    [-0.58, 0.38],
    [0.58, 0.38],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 0.1), tableMat);
    leg.position.set(lx, 0.46, lz);
    leg.castShadow = true;
    tableGroup.add(leg);
  });

  const bookGroup = new THREE.Group();
  bookGroup.position.set(0, 1.04, 0.04);
  bookGroup.rotation.y = -0.2;

  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.08, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x2a4b8d, roughness: 0.5 })
  );
  cover.castShadow = true;
  bookGroup.add(cover);

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.06, 0.4),
    new THREE.MeshStandardMaterial({
      color: 0xf7efd8,
      emissive: 0x4f7cff,
      emissiveIntensity: 0.2,
    })
  );
  pages.position.y = 0.03;
  bookGroup.add(pages);

  tableGroup.add(bookGroup);
  searcherBookMesh = cover;
}
buildTableAndBook();

// --- 3D TV inside the House ---
const tvGroup = new THREE.Group();
tvGroup.position.set(2.05, 0.14, -1.15);
tvGroup.rotation.y = -0.35;
houseGroup.add(tvGroup);

let tvScreenMesh;

function buildTV() {
  const standMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 0.7), standMat);
  stand.position.y = 0.375;
  stand.castShadow = true;
  tvGroup.add(stand);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.9, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x2c221e, roughness: 0.5 })
  );
  body.position.set(0, 1.25, 0);
  body.castShadow = true;
  tvGroup.add(body);

  tvScreenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 0.72),
    new THREE.MeshBasicMaterial({ color: 0x4f86f7 })
  );
  tvScreenMesh.position.set(0, 1.25, 0.12);
  tvGroup.add(tvScreenMesh);
}
buildTV();

// --- Camera Glide System ---
let cameraGoal = null;

function glideCamera(pos, target) {
  cameraGoal = {
    pos: new THREE.Vector3(...pos),
    target: new THREE.Vector3(...target),
  };
}

// --- Searcher Book Modal ---
const bookModal = document.getElementById('book-modal');
const closeBookBtn = document.getElementById('close-book');
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchStatus = document.getElementById('search-status');

function openBookModal() {
  bookModal.classList.remove('hidden');
  bookModal.setAttribute('aria-hidden', 'false');
  setTimeout(() => searchInput.focus(), 120);
}

function closeBookModal() {
  bookModal.classList.add('hidden');
  bookModal.setAttribute('aria-hidden', 'true');
}

const searchResultBox = document.getElementById('search-result');
const resultImg = document.getElementById('result-img');
const resultTitle = document.getElementById('result-title');
const resultSummary = document.getElementById('result-summary');

async function performBookSearch(query) {
  const trimmed = query.trim();
  if (!trimmed) return;
  searchStatus.textContent = `Searching for "${trimmed}"...`;

  let data = null;
  try {
    const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
    if (res.ok) data = await res.json();
  } catch {
    // Backend not available (e.g., static hosting); fall back to direct Wikipedia CORS API
  }

  if (!data) {
    try {
      const opensearchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&limit=1&format=json&origin=*&search=${encodeURIComponent(trimmed)}`;
      const osRes = await fetch(opensearchUrl);
      const osData = await osRes.json();
      const title = osData[1]?.[0];
      if (title) {
        const sumRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`
        );
        const page = await sumRes.json();
        data = {
          title: page.title || title,
          summary: page.extract || 'No summary available.',
          image: page.thumbnail?.source || null,
        };
      } else {
        data = {
          title: trimmed,
          summary: `No instant summary found for "${trimmed}". Try words like Sun, Earth, Saturn, or Stars!`,
          image: null,
        };
      }
    } catch {
      searchStatus.textContent = 'Could not reach the search service.';
      return;
    }
  }

  resultTitle.textContent = data.title || trimmed;
  resultSummary.textContent = data.summary || 'No summary found.';
  if (data.image) {
    resultImg.src = data.image;
    resultImg.classList.remove('hidden');
  } else {
    resultImg.classList.add('hidden');
  }
  searchResultBox.classList.remove('hidden');
  searchStatus.textContent = '';
}

searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  performBookSearch(searchInput.value);
});

document.querySelectorAll('.topic-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const q = chip.dataset.query || '';
    searchInput.value = q;
    performBookSearch(q);
  });
});

closeBookBtn.addEventListener('click', closeBookModal);
bookModal.querySelector('.book-backdrop').addEventListener('click', closeBookModal);

// --- Kids TV Tutorials Modal + Backend Sync ---
const tvModal = document.getElementById('tv-modal');
const closeTvBtn = document.getElementById('close-tv');
const tvBackdrop = document.getElementById('tv-backdrop');
const subjectListEl = document.getElementById('subject-list');
const topicListEl = document.getElementById('topic-list');
const tvCanvas = document.getElementById('tv-canvas');
const tvCtx = tvCanvas.getContext('2d');
const tvPlayBtn = document.getElementById('tv-play-btn');
const tvNextBtn = document.getElementById('tv-next-btn');
const tvDoneBtn = document.getElementById('tv-done-btn');
const tvProgressBadge = document.getElementById('tv-progress-badge');

let subjectsData = [];
let completedTopics = [];
let currentSubject = null;
let currentTopic = null;
let slideIndex = 0;
let tvPlaying = true;
let tvAnimTime = 0;

const DEFAULT_SUBJECTS = [
  {
    id: 'abc',
    title: 'ABCD Letters',
    icon: '🔤',
    topics: [
      { id: 'a_e', title: 'A to E', items: ['A - Apple 🍎', 'B - Ball ⚽', 'C - Cat 🐱', 'D - Dog 🐶', 'E - Elephant 🐘'] },
      { id: 'f_j', title: 'F to J', items: ['F - Fish 🐟', 'G - Grapes 🍇', 'H - Hat 🎩', 'I - Ice Cream 🍦', 'J - Jellyfish 🪼'] },
      { id: 'k_o', title: 'K to O', items: ['K - Kite 🪁', 'L - Lion 🦁', 'M - Moon 🌙', 'N - Nest 🪺', 'O - Owl 🦉'] },
      { id: 'p_t', title: 'P to T', items: ['P - Penguin 🐧', 'Q - Queen 👑', 'R - Rocket 🚀', 'S - Sun ☀️', 'T - Tiger 🐯'] },
      { id: 'u_z', title: 'U to Z', items: ['U - Umbrella ☂️', 'V - Violin 🎻', 'W - Whale 🐳', 'X - Xylophone 🎵', 'Y - Yo-yo 🪀', 'Z - Zebra 🦓'] },
    ],
  },
  {
    id: 'numbers',
    title: '123 Numbers',
    icon: '🔢',
    topics: [
      { id: 'count_1_5', title: 'Count 1 to 5', items: [1, 2, 3, 4, 5] },
      { id: 'count_6_10', title: 'Count 6 to 10', items: [6, 7, 8, 9, 10] },
    ],
  },
  {
    id: 'math',
    title: 'Math (+ - × ÷)',
    icon: '➕',
    topics: [
      { id: 'plus', title: 'Addition (+)', problems: [{ a: 1, b: 2, op: '+' }, { a: 2, b: 3, op: '+' }, { a: 4, b: 1, op: '+' }] },
      { id: 'minus', title: 'Subtraction (-)', problems: [{ a: 4, b: 1, op: '-' }, { a: 5, b: 2, op: '-' }, { a: 3, b: 1, op: '-' }] },
      { id: 'multiply', title: 'Multiplication (×)', problems: [{ a: 2, b: 3, op: '×' }, { a: 3, b: 2, op: '×' }, { a: 2, b: 4, op: '×' }] },
      { id: 'divide', title: 'Division (÷)', problems: [{ a: 6, b: 2, op: '÷' }, { a: 8, b: 4, op: '÷' }, { a: 9, b: 3, op: '÷' }] },
    ],
  },
];

async function loadTvData() {
  try {
    const [subRes, progRes] = await Promise.all([
      fetch('/api/subjects'),
      fetch('/api/progress'),
    ]);
    if (!subRes.ok) throw new Error('No backend');
    const subJson = await subRes.json();
    const progJson = await progRes.json();
    subjectsData = subJson.subjects || DEFAULT_SUBJECTS;
    completedTopics = progJson.completed || [];
  } catch {
    subjectsData = DEFAULT_SUBJECTS;
    try {
      completedTopics = JSON.parse(localStorage.getItem('space_island_progress') || '[]');
    } catch {
      completedTopics = [];
    }
  }
  if (subjectsData.length > 0 && !currentSubject) {
    selectSubject(subjectsData[0]);
  }
  updateProgressBadge();
}

function updateProgressBadge() {
  tvProgressBadge.textContent = `⭐ Learned: ${completedTopics.length}`;
}

function selectSubject(sub) {
  currentSubject = sub;
  renderSubjects();
  if (sub.topics && sub.topics.length > 0) {
    selectTopic(sub.topics[0]);
  }
}

function selectTopic(topic) {
  currentTopic = topic;
  slideIndex = 0;
  tvAnimTime = 0;
  renderTopics();
}

function renderSubjects() {
  subjectListEl.innerHTML = '';
  subjectsData.forEach((sub) => {
    const btn = document.createElement('button');
    btn.className = `tv-item-btn ${currentSubject?.id === sub.id ? 'active' : ''}`;
    btn.textContent = `${sub.icon} ${sub.title}`;
    btn.onclick = () => selectSubject(sub);
    subjectListEl.appendChild(btn);
  });
}

function renderTopics() {
  topicListEl.innerHTML = '';
  if (!currentSubject) return;
  currentSubject.topics.forEach((topic) => {
    const done = completedTopics.includes(topic.id) ? ' ⭐' : '';
    const btn = document.createElement('button');
    btn.className = `tv-item-btn ${currentTopic?.id === topic.id ? 'active' : ''}`;
    btn.textContent = `${topic.title}${done}`;
    btn.onclick = () => selectTopic(topic);
    topicListEl.appendChild(btn);
  });
}

tvPlayBtn.addEventListener('click', () => {
  tvPlaying = !tvPlaying;
  tvPlayBtn.textContent = tvPlaying ? '⏸ Pause' : '▶ Play';
});

tvNextBtn.addEventListener('click', () => {
  if (!currentTopic) return;
  const len = (currentTopic.items || currentTopic.problems || []).length;
  if (len > 0) {
    slideIndex = (slideIndex + 1) % len;
    tvAnimTime = 0;
  }
});

tvDoneBtn.addEventListener('click', async () => {
  if (!currentTopic) return;
  try {
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topicId: currentTopic.id }),
    });
    const data = await res.json();
    completedTopics = data.completed || completedTopics;
  } catch {
    if (!completedTopics.includes(currentTopic.id)) {
      completedTopics.push(currentTopic.id);
    }
  }
  updateProgressBadge();
  renderTopics();
});

function drawTvAnimation(dt) {
  if (tvModal.classList.contains('hidden') || !currentTopic) return;
  if (tvPlaying) {
    tvAnimTime += dt;
    if (tvAnimTime > 3.5) {
      tvAnimTime = 0;
      const len = (currentTopic.items || currentTopic.problems || []).length;
      if (len > 0) slideIndex = (slideIndex + 1) % len;
    }
  }

  const w = tvCanvas.width;
  const h = tvCanvas.height;
  tvCtx.fillStyle = '#141c38';
  tvCtx.fillRect(0, 0, w, h);

  // Friendly header
  tvCtx.fillStyle = '#9ec5ff';
  tvCtx.font = 'bold 16px Segoe UI, sans-serif';
  tvCtx.textAlign = 'center';
  tvCtx.fillText(`${currentSubject.title} — ${currentTopic.title}`, w / 2, 30);

  const bounce = Math.sin(tvAnimTime * 4) * 8;

  if (currentSubject.id === 'abc') {
    const text = currentTopic.items[slideIndex] || '';
    tvCtx.fillStyle = '#ffd166';
    tvCtx.font = 'bold 54px Segoe UI, sans-serif';
    tvCtx.fillText(text, w / 2, h / 2 + 15 + bounce);
  } else if (currentSubject.id === 'numbers') {
    const num = currentTopic.items[slideIndex] || 1;
    tvCtx.fillStyle = '#6ec6ff';
    tvCtx.font = 'bold 68px Segoe UI, sans-serif';
    tvCtx.fillText(String(num), w / 2, 115 + bounce * 0.5);

    // Animated stars to count
    const cols = Math.min(num, 5);
    for (let i = 0; i < num; i++) {
      const row = Math.floor(i / 5);
      const col = i % 5;
      const sx = w / 2 - ((cols - 1) * 44) / 2 + col * 44;
      const sy = 185 + row * 48 + Math.sin(tvAnimTime * 5 + i) * 4;
      tvCtx.font = '32px Segoe UI, sans-serif';
      tvCtx.fillText('⭐', sx, sy);
    }
  } else if (currentSubject.id === 'math') {
    const prob = currentTopic.problems[slideIndex];
    if (prob) {
      let ans = 0;
      if (prob.op === '+') ans = prob.a + prob.b;
      else if (prob.op === '-') ans = prob.a - prob.b;
      else if (prob.op === '×') ans = prob.a * prob.b;
      else if (prob.op === '÷') ans = prob.a / prob.b;

      tvCtx.fillStyle = '#ff9f43';
      tvCtx.font = 'bold 58px Segoe UI, sans-serif';
      tvCtx.fillText(`${prob.a}  ${prob.op}  ${prob.b}  =  ${ans}`, w / 2, 130 + bounce * 0.5);

      tvCtx.font = '26px Segoe UI, sans-serif';
      tvCtx.fillStyle = '#ffffff';
      if (prob.op === '+') {
        tvCtx.fillText(`${'🍎'.repeat(prob.a)}  +  ${'🍏'.repeat(prob.b)}`, w / 2, 215);
      } else if (prob.op === '-') {
        tvCtx.fillText(`${'🍎'.repeat(prob.a)}  (take away ${prob.b})`, w / 2, 215);
      } else if (prob.op === '×') {
        tvCtx.fillText(`${prob.a} groups of ${'⭐'.repeat(prob.b)}`, w / 2, 215);
      } else if (prob.op === '÷') {
        tvCtx.fillText(`${'🍪'.repeat(prob.a)} shared into ${prob.b} = ${ans} each`, w / 2, 215);
      }
    }
  }
}

function openTvModal() {
  tvModal.classList.remove('hidden');
  tvModal.setAttribute('aria-hidden', 'false');
  loadTvData();
}

function closeTvModal() {
  tvModal.classList.add('hidden');
  tvModal.setAttribute('aria-hidden', 'true');
}

closeTvBtn.addEventListener('click', closeTvModal);
tvBackdrop.addEventListener('click', closeTvModal);

// --- Modular Function Registry (Bottom Bar) ---
const barButtons = document.querySelectorAll('.bar-btn');

function setActiveButton(fnName) {
  barButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.fn === fnName);
  });
}

const functions = {
  library() {
    closeBookModal();
    closeTvModal();
    setActiveButton('library');
    glideCamera([-1.7, 2.0, 2.2], [-1.7, 1.85, -1.75]);
  },
  searcher() {
    closeTvModal();
    setActiveButton('searcher');
    glideCamera([0.8, 2.3, 1.4], [0.35, 1.4, -1.55]);
    openBookModal();
  },
  tv() {
    closeBookModal();
    setActiveButton('tv');
    glideCamera([1.3, 2.0, 1.3], [2.05, 1.6, -1.55]);
    openTvModal();
  },
  overview() {
    closeBookModal();
    closeTvModal();
    setActiveButton('overview');
    glideCamera([11, 7.5, 13], [0, 1.4, 0]);
  },
};

barButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const fn = functions[btn.dataset.fn];
    if (fn) fn();
  });
});

window.addEventListener('keydown', (e) => {
  const isTyping = document.activeElement === searchInput;
  if (e.key === 'Escape') {
    closeBookModal();
    closeTvModal();
    return;
  }
  if (isTyping) return;

  const key = e.key.toLowerCase();
  if (key === '1' || key === 'l') functions.library();
  else if (key === '2' || key === 's') functions.searcher();
  else if (key === '3' || key === 't') functions.tv();
  else if (key === '0' || key === 'r') functions.overview();
});

// Click 3D Book or 3D TV directly
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  cameraGoal = null;
});

canvas.addEventListener('pointerup', (e) => {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  if (searcherBookMesh && raycaster.intersectObject(searcherBookMesh, true).length > 0) {
    functions.searcher();
  } else if (tvScreenMesh && raycaster.intersectObject(tvScreenMesh, true).length > 0) {
    functions.tv();
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Animation Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const elapsed = clock.elapsedTime;

  islandGroup.position.y = Math.sin(elapsed * 0.8) * 0.1;
  stars.rotation.y = elapsed * 0.004;

  // Orbit all Solar System planets + Earth's Moon
  orbitingPlanets.forEach((p) => {
    p.pivot.rotation.y += p.speed * dt;
    if (p.moonPivot) {
      p.moonPivot.rotation.y += 1.6 * dt;
    }
  });

  if (cameraGoal) {
    camera.position.lerp(cameraGoal.pos, 0.08);
    controls.target.lerp(cameraGoal.target, 0.08);
    if (
      camera.position.distanceTo(cameraGoal.pos) < 0.05 &&
      controls.target.distanceTo(cameraGoal.target) < 0.05
    ) {
      cameraGoal = null;
    }
  }

  drawTvAnimation(dt);
  controls.update();
  renderer.render(scene, camera);
}

animate();
