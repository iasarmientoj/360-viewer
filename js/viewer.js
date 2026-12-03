/**
 * Visor de imágenes 360° (equirectangulares) con three.js.
 * Sin dependencias de build: funciona como sitio estático en GitHub Pages.
 */
import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 * Configuración
 * ------------------------------------------------------------------ */
const FOV_MIN = 25;
const FOV_MAX = 100;
const FOV_DEF = 75;
const LAT_LIMIT = 85;          // evita voltear el polo
const AUTOROTATE_SPEED = 0.06; // grados por fotograma
const DAMPING = 0.88;          // inercia al soltar el arrastre

const projects = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
let panoramas = [];            // escenas del proyecto abierto

/* ------------------------------------------------------------------ *
 * Elementos del DOM
 * ------------------------------------------------------------------ */
const $ = (id) => document.getElementById(id);
const canvas    = $('view');
const loaderEl  = $('loader');
const barFill   = $('bar-fill');
const loaderPct = $('loader-pct');
const errorEl   = $('error');
const errorMsg  = $('error-msg');
const hintEl    = $('hint');
const titleEl   = $('title');
const scenesEl  = $('scenes');
const fileEl    = $('file');

/* ------------------------------------------------------------------ *
 * Escena three.js
 * ------------------------------------------------------------------ */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV_DEF, 1, 0.1, 1000);

// Esfera vista desde dentro: se invierte en X para que la textura no salga espejada.
const geometry = new THREE.SphereGeometry(500, 64, 40);
geometry.scale(-1, 1, 1);
const material = new THREE.MeshBasicMaterial({ color: 0x111418 });
const sphere   = new THREE.Mesh(geometry, material);
scene.add(sphere);

const target = new THREE.Vector3();

/* ------------------------------------------------------------------ *
 * Estado de la cámara
 * ------------------------------------------------------------------ */
const state = {
  lon: 0, lat: 0, fov: FOV_DEF,
  velLon: 0, velLat: 0,
  autorotate: false,
  index: -1,
  home: { lon: 0, lat: 0, fov: FOV_DEF }
};

/* ------------------------------------------------------------------ *
 * Carga de texturas
 * ------------------------------------------------------------------ */
let currentTexture = null;
let currentObjectURL = null;
let currentFetch = null;        // permite cancelar la descarga en curso
let loadToken = 0;

function setProgress(p) {
  const pct = Math.round(Math.max(0, Math.min(1, p)) * 100);
  barFill.style.width = pct + '%';
  loaderPct.textContent = pct + '%';
}

function showLoader(show) {
  loaderEl.classList.toggle('hidden', !show);
  if (show) setProgress(0);
}

function showError(message) {
  errorMsg.textContent = message;
  errorEl.classList.remove('hidden');
  showLoader(false);
}

/** Descarga la imagen mostrando progreso real. Devuelve un ImageBitmap. */
async function fetchBitmap(url, onProgress, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('HTTP ' + res.status);

  const total = Number(res.headers.get('content-length')) || 0;
  let blob;

  if (res.body && total) {
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      onProgress(received / total);
    }
    blob = new Blob(chunks, { type: res.headers.get('content-type') || 'image/jpeg' });
  } else {
    blob = await res.blob();
  }
  onProgress(1);
  return createImageBitmap(blob, { imageOrientation: 'flipY' });
}

/** Reduce la imagen si supera el tamaño máximo de textura de la GPU. */
function fitToGPU(bitmap) {
  const max = renderer.capabilities.maxTextureSize;
  if (bitmap.width <= max) return bitmap;

  const scale = max / bitmap.width;
  const cv = document.createElement('canvas');
  cv.width  = max;
  cv.height = Math.round(bitmap.height * scale);
  cv.getContext('2d').drawImage(bitmap, 0, 0, cv.width, cv.height);
  if (bitmap.close) bitmap.close();
  console.warn('Panorámica reescalada a ' + cv.width + 'x' + cv.height +
               ' (máximo de la GPU: ' + max + 'px).');
  return cv;
}

/** Carga alternativa por <img>, para navegadores sin createImageBitmap. */
function loadViaImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload  = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo decodificar la imagen.'));
    img.src = url;
  });
}

function clearTexture() {
  if (!currentTexture) return;
  if (currentTexture.image && currentTexture.image.close) currentTexture.image.close();
  currentTexture.dispose();
  currentTexture = null;
  material.map = null;
  material.color.setHex(0x111418);
  material.needsUpdate = true;
}

async function loadPanorama(url, opts = {}) {
  const token = ++loadToken;
  if (currentFetch) currentFetch.abort();
  currentFetch = new AbortController();
  const signal = currentFetch.signal;
  const onProgress = (p) => { if (token === loadToken) setProgress(p); };
  clearTexture();              // no mostrar la escena anterior durante la carga
  clearHotspots();
  errorEl.classList.add('hidden');
  showLoader(true);

  let source;
  let flipY = false;

  try {
    if (typeof createImageBitmap !== 'function') throw new Error('sin createImageBitmap');
    source = fitToGPU(await fetchBitmap(url, onProgress, signal));
  } catch (err) {
    if (token !== loadToken) return;      // cancelada: no reintentar
    try {
      setProgress(0.5);
      source = await loadViaImage(url);   // reintento simple
      flipY = true;
      setProgress(1);
    } catch (e2) {
      if (token === loadToken) showError(String(err.message || err));
      return;
    }
  }

  if (token !== loadToken) return;        // llegó otra carga más reciente

  const texture = new THREE.Texture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;   // sin mipmaps: ahorra memoria en 8K
  texture.generateMipmaps = false;
  texture.flipY = flipY;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;

  currentTexture = texture;

  material.map = texture;
  material.color.setHex(0xffffff);
  material.needsUpdate = true;

  state.home = {
    lon: Number(opts.lon) || 0,
    lat: Number(opts.lat) || 0,
    fov: Number(opts.fov) || FOV_DEF
  };
  resetView();
  buildHotspots(opts.hotspots);
  buildLinks(opts.links);
  showLoader(false);
}

/* ------------------------------------------------------------------ *
 * Escenas
 * ------------------------------------------------------------------ */
function buildSceneList() {
  scenesEl.innerHTML = '';
  panoramas.forEach((p, i) => {
    const opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = p.title || ('Escena ' + (i + 1));
    scenesEl.appendChild(opt);
  });
  const multiple = panoramas.length > 1;
  scenesEl.classList.toggle('hidden', !multiple);
  $('btn-prev').classList.toggle('hidden', !multiple);
  $('btn-next').classList.toggle('hidden', !multiple);
  $('sep1').classList.toggle('hidden', !multiple);
}

function showScene(i, lookLon) {
  if (!panoramas.length) return;
  state.index = (i + panoramas.length) % panoramas.length;
  const p = panoramas[state.index];
  titleEl.textContent = [currentProject.name, p.title].filter(Boolean).join(' · ');
  scenesEl.value = String(state.index);
  loadPanorama(p.url, lookLon == null ? p : Object.assign({}, p, { lon: lookLon }));
}

/* ------------------------------------------------------------------ *
 * Navegación: #/ (inicio), #/<id> (proyecto) y #/local
 * ------------------------------------------------------------------ */
const LOCAL_ROUTE = '#/local';
let currentProject = null;
let localFile = null;

function releaseObjectURL() {
  if (!currentObjectURL) return;
  URL.revokeObjectURL(currentObjectURL);
  currentObjectURL = null;
}

function showViewer() {
  document.body.classList.remove('at-home');
  resize();
  if (!frameId) animate();
}

function showHome() {
  document.body.classList.add('at-home');
  loadToken++;                              // descarta cargas pendientes
  if (currentFetch) currentFetch.abort();
  clearTexture();
  clearHotspots();
  releaseObjectURL();
  cancelAnimationFrame(frameId);
  frameId = 0;
  pointers.clear();
  canvas.classList.remove('grabbing');
  state.autorotate = false;
  $('btn-auto').classList.remove('active');
  errorEl.classList.add('hidden');
  showLoader(false);
  currentProject = null;
  panoramas = [];
  document.title = 'Visor 360°';
}

/** Muestra una imagen elegida por el usuario (no se sube a ningún servidor). */
function showLocalImage() {
  currentProject = null;
  panoramas = [];
  state.index = -1;
  buildSceneList();
  releaseObjectURL();
  currentObjectURL = URL.createObjectURL(localFile);
  titleEl.textContent = localFile.name;
  document.title = localFile.name + ' · Visor 360°';
  showViewer();
  loadPanorama(currentObjectURL, {});
}

function route() {
  const hash = location.hash;
  if (hash === LOCAL_ROUTE && localFile) {
    showLocalImage();
    return;
  }
  const project = projects.find((p) => hash === '#/' + encodeURIComponent(p.id));
  if (!project || !project.scenes || !project.scenes.length) {
    // Ruta desconocida (o #/local tras recargar): se vuelve al inicio.
    if (hash && hash !== '#/') history.replaceState(null, '', location.pathname + location.search);
    showHome();
    return;
  }
  releaseObjectURL();
  currentProject = project;
  panoramas = project.scenes;
  buildSceneList();
  document.title = project.name + ' · Visor 360°';
  showViewer();
  showScene(0);
}

function openLocalFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  localFile = file;
  if (location.hash === LOCAL_ROUTE) {
    showLocalImage();
    return;
  }
  location.hash = LOCAL_ROUTE;
}

window.addEventListener('hashchange', route);

/* ------------------------------------------------------------------ *
 * Pantalla de inicio
 * ------------------------------------------------------------------ */
function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function addCard(node, cover, name, meta) {
  const body = el('span', 'card-body');
  body.append(el('span', 'card-name', name), el('span', 'card-meta', meta));
  node.append(cover, body);
  const item = document.createElement('li');
  item.appendChild(node);
  $('options').appendChild(item);
}

function buildHome() {
  const open = el('button', 'card local');
  open.type = 'button';
  open.addEventListener('click', () => fileEl.click());
  addCard(open, el('span', 'card-cover', '📂'),
          'Abrir imagen local', 'Una panorámica 360° de tu equipo');
}

/* ------------------------------------------------------------------ *
 * Controles
 * ------------------------------------------------------------------ */
const pointers = new Map();
let pinchStart = 0;
let pinchFov = 0;
let interacted = false;

function markInteraction() {
  if (interacted) return;
  interacted = true;
  hintEl.classList.add('hidden');
}

function zoom(delta) {
  state.fov = THREE.MathUtils.clamp(state.fov + delta, FOV_MIN, FOV_MAX);
  markInteraction();
}

function resetView() {
  state.lon = state.home.lon;
  state.lat = state.home.lat;
  state.fov = THREE.MathUtils.clamp(state.home.fov, FOV_MIN, FOV_MAX);
  state.velLon = 0;
  state.velLat = 0;
}

function pinchDistance() {
  const pts = [...pointers.values()];
  return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
}

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.classList.add('grabbing');
  closeHotspots();
  state.velLon = 0;
  state.velLat = 0;
  if (pointers.size === 2) {
    pinchStart = pinchDistance();
    pinchFov = state.fov;
  }
  markInteraction();
});

canvas.addEventListener('pointermove', (e) => {
  const prev = pointers.get(e.pointerId);
  if (!prev) return;
  const dx = e.clientX - prev.x;
  const dy = e.clientY - prev.y;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size === 2) {
    const d = pinchDistance();
    if (pinchStart > 0 && d > 0) {
      state.fov = THREE.MathUtils.clamp(pinchFov * (pinchStart / d), FOV_MIN, FOV_MAX);
    }
    return;
  }

  // La sensibilidad sigue al zoom para que el arrastre se sienta igual de fino.
  const k = 0.12 * (state.fov / FOV_DEF);
  state.lon -= dx * k;
  state.lat = THREE.MathUtils.clamp(state.lat + dy * k, -LAT_LIMIT, LAT_LIMIT);
  state.velLon = -dx * k;
  state.velLat = dy * k;
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchStart = 0;
  if (pointers.size === 0) canvas.classList.remove('grabbing');
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoom(e.deltaY * 0.05);
}, { passive: false });

canvas.addEventListener('dblclick', () => zoom(-15));

window.addEventListener('keydown', (e) => {
  if (document.body.classList.contains('at-home')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;   // respeta atajos del navegador
  if (e.target && e.target.matches && e.target.matches('input,select,textarea')) return;
  const step = 4 * (state.fov / FOV_DEF);
  switch (e.key) {
    case 'ArrowLeft':  state.lon -= step; markInteraction(); break;
    case 'ArrowRight': state.lon += step; markInteraction(); break;
    case 'ArrowUp':    state.lat = Math.min(state.lat + step, LAT_LIMIT); markInteraction(); break;
    case 'ArrowDown':  state.lat = Math.max(state.lat - step, -LAT_LIMIT); markInteraction(); break;
    case '+': case '=': zoom(-5); break;
    case '-': case '_': zoom(5); break;
    case '0': resetView(); break;
    case 'r': case 'R': toggleAutorotate(); break;
    case 'f': case 'F': toggleFullscreen(); break;
    case 'i': case 'I': toggleHotspots(); break;
    case 'Escape': closeHotspots(); break;
    default: return;
  }
  e.preventDefault();
});

/* ------------------------------------------------------------------ *
 * Interfaz
 * ------------------------------------------------------------------ */
function toggleAutorotate() {
  state.autorotate = !state.autorotate;
  $('btn-auto').classList.toggle('active', state.autorotate);
  markInteraction();
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
}

$('btn-prev').addEventListener('click', () => showScene(state.index - 1));
$('btn-next').addEventListener('click', () => showScene(state.index + 1));
$('btn-in').addEventListener('click', () => zoom(-8));
$('btn-out').addEventListener('click', () => zoom(8));
$('btn-reset').addEventListener('click', resetView);
$('btn-auto').addEventListener('click', toggleAutorotate);
$('btn-full').addEventListener('click', toggleFullscreen);
$('btn-info').addEventListener('click', toggleHotspots);

fileEl.addEventListener('change', () => {
  openLocalFile(fileEl.files[0]);
  fileEl.value = '';
});

scenesEl.addEventListener('change', () => showScene(Number(scenesEl.value)));

document.addEventListener('fullscreenchange', () => {
  $('btn-full').classList.toggle('active', !!document.fullscreenElement);
});

// Arrastrar y soltar una imagen sobre la ventana
['dragenter', 'dragover'].forEach((type) => {
  window.addEventListener(type, (e) => {
    e.preventDefault();
    document.body.classList.add('dropping');
  });
});
window.addEventListener('dragleave', (e) => {
  if (e.relatedTarget) return;
  document.body.classList.remove('dropping');
});
window.addEventListener('drop', (e) => {
  e.preventDefault();
  document.body.classList.remove('dropping');
  if (e.dataTransfer && e.dataTransfer.files) openLocalFile(e.dataTransfer.files[0]);
});

/* ------------------------------------------------------------------ *
 * Puntos de información
 * ------------------------------------------------------------------ */
const hotspotsEl = $('hotspots');
const infoBtn = $('btn-info');
const hsPos = new THREE.Vector3();
const HS_HALF_WIDTH = 110;     // mitad del ancho máximo del cuadro (ver CSS)
let hotspots = [];
let links = [];            // botones que llevan a otra escena del proyecto
let hotspotsOn = true;

/** Vector unitario hacia (lon, lat) en grados. Es el mismo que usa la cámara. */
function setDirection(vec, lon, lat) {
  const phi   = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon);
  return vec.set(
    Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta)
  );
}

function clearHotspots() {
  hotspotsEl.textContent = '';
  hotspots = [];
  links = [];
  infoBtn.classList.add('hidden');
}

function closeHotspots() {
  hotspotsEl.querySelectorAll('.open').forEach((node) => {
    node.classList.remove('open');
    node.firstChild.setAttribute('aria-expanded', 'false');
  });
}

function toggleHotspot(wrap) {
  const wasOpen = wrap.classList.contains('open');
  closeHotspots();
  if (!wasOpen) {
    wrap.classList.add('open');
    wrap.firstChild.setAttribute('aria-expanded', 'true');
  }
  markInteraction();
}

function toggleHotspots() {
  if (!hotspots.length) return;
  hotspotsOn = !hotspotsOn;
  closeHotspots();
  hotspotsEl.classList.toggle('off', !hotspotsOn);
  infoBtn.classList.toggle('active', hotspotsOn);
}

function buildHotspots(list) {
  clearHotspots();
  (Array.isArray(list) ? list : []).forEach((h) => {
    const wrap = document.createElement('div');
    wrap.className = 'hs';

    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'hs-dot';
    dot.setAttribute('aria-label', h.title || 'Información');
    dot.setAttribute('aria-expanded', 'false');
    dot.addEventListener('click', () => toggleHotspot(wrap));

    const tip = document.createElement('div');
    tip.className = 'hs-tip';
    if (h.title) {
      const strong = document.createElement('strong');
      strong.textContent = h.title;
      tip.appendChild(strong);
    }
    tip.appendChild(document.createTextNode(h.text || ''));

    wrap.append(dot, tip);
    hotspotsEl.appendChild(wrap);
    hotspots.push({ el: wrap, dir: setDirection(new THREE.Vector3(), Number(h.lon) || 0, Number(h.lat) || 0) });
  });

  infoBtn.classList.toggle('hidden', !hotspots.length);
  infoBtn.classList.toggle('active', hotspotsOn);
  hotspotsEl.classList.toggle('off', !hotspotsOn);
}

/** Botones de navegación: { lon, lat, go: 'id-de-escena', label, toLon (opcional) } */
function buildLinks(list) {
  (Array.isArray(list) ? list : []).forEach((l) => {
    const target = panoramas.findIndex((p) => p.id === l.go);
    if (target < 0) return;
    const wrap = document.createElement('div');
    wrap.className = 'hs nav';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-btn';
    const label = l.label || panoramas[target].title || '';
    btn.setAttribute('aria-label', 'Ir a ' + label);
    btn.innerHTML = '<span class="nav-arrow">➜</span>';
    if (label) {
      const span = document.createElement('span');
      span.className = 'nav-label';
      span.textContent = label;
      btn.appendChild(span);
    }
    btn.addEventListener('click', () => showScene(target, l.toLon));
    wrap.appendChild(btn);
    hotspotsEl.appendChild(wrap);
    links.push({ el: wrap, dir: setDirection(new THREE.Vector3(), Number(l.lon) || 0, Number(l.lat) || 0) });
  });
}

/** Coloca cada punto sobre la pantalla; se oculta si queda detrás o fuera de la vista. */
function updateHotspots() {
  placeList(links, false);
  if (hotspotsOn) placeList(hotspots, true);
}

function placeList(list, withTip) {
  if (!list.length) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;

  for (const hs of list) {
    hsPos.copy(hs.dir).multiplyScalar(100).project(camera);   // la cámara está en el origen
    const visible = hsPos.z < 1 && Math.abs(hsPos.x) < 1.05 && Math.abs(hsPos.y) < 1.05;
    hs.el.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) continue;

    const x = (hsPos.x * 0.5 + 0.5) * w;
    const y = (-hsPos.y * 0.5 + 0.5) * h;
    hs.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';

    if (!withTip) continue;
    // El cuadro no se sale de la pantalla: se desplaza o pasa debajo del punto.
    const lo = HS_HALF_WIDTH + 8 - x;
    const hi = w - HS_HALF_WIDTH - 8 - x;
    hs.el.style.setProperty('--sx', (lo > 0 ? lo : hi < 0 ? hi : 0).toFixed(1) + 'px');
    hs.el.classList.toggle('below', y < 130);
  }
}

/** Mayús + clic sobre la imagen copia las coordenadas para añadir un punto nuevo. */
canvas.addEventListener('click', (e) => {
  if (!e.shiftKey) return;
  const rect = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector3(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1,
    0.5
  );
  const d = ndc.unproject(camera).normalize();
  const lat = Math.round(THREE.MathUtils.radToDeg(Math.asin(d.y)));
  const lon = Math.round((THREE.MathUtils.radToDeg(Math.atan2(d.z, d.x)) + 360) % 360);
  const snippet = '{ lon: ' + lon + ', lat: ' + lat + ", title: '', text: '' }";
  console.log(snippet);
  if (navigator.clipboard) navigator.clipboard.writeText(snippet).catch(() => {});
  hintEl.textContent = 'lon ' + lon + ' · lat ' + lat + ' (copiado)';
  hintEl.classList.remove('hidden');
});

/* ------------------------------------------------------------------ *
 * Bucle de render
 * ------------------------------------------------------------------ */
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

let frameId = 0;               // 0 = render detenido (pantalla de inicio)

function animate() {
  frameId = requestAnimationFrame(animate);

  if (pointers.size === 0) {
    if (Math.abs(state.velLon) > 0.01 || Math.abs(state.velLat) > 0.01) {
      state.lon += state.velLon;
      state.lat = THREE.MathUtils.clamp(state.lat + state.velLat, -LAT_LIMIT, LAT_LIMIT);
      state.velLon *= DAMPING;
      state.velLat *= DAMPING;
    } else if (state.autorotate) {
      state.lon += AUTOROTATE_SPEED;
    }
  }

  camera.lookAt(setDirection(target, state.lon, state.lat));

  if (Math.abs(camera.fov - state.fov) > 0.01) {
    camera.fov += (state.fov - camera.fov) * 0.2;   // zoom suavizado
    camera.updateProjectionMatrix();
  }

  renderer.render(scene, camera);
  updateHotspots();
}

/* ------------------------------------------------------------------ *
 * Arranque
 * ------------------------------------------------------------------ */
buildHome();
route();
