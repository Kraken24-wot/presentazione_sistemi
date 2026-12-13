import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const VLAN_COLORS = {
  all: 0x38bdf8,
  v10: 0xef4444,
  v20: 0x06b6d4,
  v30: 0x22c55e,
  v40: 0xa855f7,
  wan: 0x3b82f6,
  v50: 0xf59e0b,
  v60: 0xf59e0b,
};

const DEVICE_META = {
  isp:      { name: 'Router-ISP (ISR 4331)',   sub: 'WAN 203.0.113.2 · EXT 198.51.100.1', x: 2.05, y: 3.72, z: -0.35, rack: false, depth: 1.55 },
  extPc:    { name: 'PC-Abbonato-Ext',         sub: '198.51.100.10/24 · Internet',        x: 4.85, y: 3.72, z: 0.15,  rack: false, depth: 0.35 },
  router:   { name: 'Router-Giornale',         sub: 'Cisco ISR 4331 · ROAS + DHCP',       x: 0,    y: 2.38, z: 0,     rack: true,  depth: 1.85 },
  firewall: { name: 'Firewall ASA / DMZ',      sub: 'VLAN 60 · 192.168.60.0/28 (Marzo)',  x: 0,    y: 1.62, z: 0,     rack: true,  depth: 1.75 },
  swCore:   { name: 'SW-Core (2960-24TT)',     sub: 'Trunk 802.1Q · G0/1 + Fa0/22–24',    x: 0,    y: 0.84, z: 0,     rack: true,  depth: 1.80 },
  swDir:    { name: 'SW-Dir-Red (2960-24TT)',  sub: 'VLAN 10 Dir + VLAN 30 Redattori',    x: 0,    y: 0.08, z: 0,     rack: true,  depth: 1.80 },
  swG1:     { name: 'SW-Giornalisti1',         sub: 'VLAN 20 · PC-G01..PC-G16 (16 PC)',   x: 0,    y: -0.68, z: 0,    rack: true,  depth: 1.80 },
  swG2:     { name: 'SW-Giornalisti2',         sub: 'VLAN 20 · PC-G17..PC-G30 (14 PC)',   x: 0,    y: -1.44, z: 0,    rack: true,  depth: 1.80 },
  srvWeb:   { name: 'Server-WebDB',            sub: '192.168.40.10 · HTTP/HTTPS + DBMS',  x: 0,    y: -2.38, z: 0,    rack: true,  depth: 2.05 },
  srvSvc:   { name: 'Server-Servizi',          sub: '192.168.40.11 · DNS · Mail · FTP',   x: 0,    y: -3.38, z: 0,    rack: true,  depth: 2.05 },
  wifiAp:   { name: 'Cisco Wi-Fi 6 AP',        sub: 'VLAN 50 · 192.168.50.0/24 (Pasqua)', x: 3.15, y: 0.95, z: 0.65,  rack: false, depth: 0.30 },
};

const RACK_KEYS = ['router', 'firewall', 'swCore', 'swDir', 'swG1', 'swG2', 'srvWeb', 'srvSvc'];

/* ---------- Procedural brushed-metal front faceplate textures ---------- */
function makeFaceplateTexture({ title, subtitle, accentHex, type }) {
  const w = 1024;
  const h = type === 'server' ? 256 : 148;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Brushed dark metal base
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#2a3444');
  grad.addColorStop(0.5, '#1b2432');
  grad.addColorStop(1, '#121824');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, 0, w, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, h - 3, w, 3);

  ctx.fillStyle = accentHex;
  ctx.fillRect(14, 14, 8, h - 28);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 28px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(title, 36, 48);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, 36, 76);

  if (type === 'router') {
    ctx.fillStyle = '#090d16';
    for (let x = 36; x < 310; x += 14) {
      ctx.fillRect(x, 96, 8, 30);
    }
    const ports = ['G0/0/0', 'G0/0/1', 'G0/0/2', 'SFP0', 'SFP1', 'CON'];
    ports.forEach((lbl, idx) => {
      const px = 420 + idx * 92;
      ctx.fillStyle = '#0a0f1a';
      ctx.strokeStyle = idx < 2 ? accentHex : '#475569';
      ctx.lineWidth = 2;
      ctx.fillRect(px, 42, 66, 52);
      ctx.strokeRect(px, 42, 66, 52);
      ctx.fillStyle = '#d97706';
      for (let p = 0; p < 6; p++) {
        ctx.fillRect(px + 11 + p * 8, 52, 4, 14);
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(lbl, px + 6, 118);
    });
  } else if (type === 'switch') {
    const startX = 370;
    for (let col = 0; col < 12; col++) {
      const groupGap = Math.floor(col / 4) * 14;
      const px = startX + col * 38 + groupGap;
      for (let row = 0; row < 2; row++) {
        const py = 36 + row * 44;
        ctx.fillStyle = '#070b14';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.fillRect(px, py, 30, 32);
        ctx.strokeRect(px, py, 30, 32);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(px + 6, py + 6, 18, 6);
      }
    }
    [0, 1].forEach((u) => {
      const ux = 890 + u * 56;
      ctx.fillStyle = '#060a12';
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2;
      ctx.fillRect(ux, 46, 44, 52);
      ctx.strokeRect(ux, 46, 44, 52);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(`G0/${u + 1}`, ux + 4, 118);
    });
  } else if (type === 'server') {
    for (let i = 0; i < 6; i++) {
      const bx = 36 + i * 114;
      ctx.fillStyle = '#0d1422';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.fillRect(bx, 102, 102, 126);
      ctx.strokeRect(bx, 102, 102, 126);
      ctx.fillStyle = '#05080f';
      for (let r = 0; r < 5; r++) {
        ctx.fillRect(bx + 12, 118 + r * 18, 78, 8);
      }
      ctx.fillStyle = accentHex;
      ctx.fillRect(bx + 12, 208, 28, 10);
    }
    ctx.fillStyle = '#03131f';
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.5;
    ctx.fillRect(744, 102, 248, 126);
    ctx.strokeRect(744, 102, 248, 126);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('ONLINE · RAID5', 762, 146);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, 762, 182);
    ctx.fillStyle = '#22c55e';
    ctx.fillText('STATUS: HEALTHY', 762, 212);
  } else if (type === 'firewall') {
    ctx.fillStyle = '#090d16';
    for (let x = 36; x < 340; x += 14) {
      ctx.fillRect(x, 96, 8, 28);
    }
    const zones = ['WAN OUT', 'DMZ V60', 'LAN IN', 'MGMT'];
    zones.forEach((z, i) => {
      const zx = 430 + i * 135;
      ctx.fillStyle = '#0a0f1a';
      ctx.strokeStyle = i === 1 ? '#f59e0b' : (i === 0 ? '#ef4444' : '#38bdf8');
      ctx.lineWidth = 2.5;
      ctx.fillRect(zx, 40, 114, 62);
      ctx.strokeRect(zx, 40, 114, 62);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(z, zx + 14, 78);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------- Hardware Unit Builders ---------- */
function buildRackUnit({ width = 3.55, height = 0.56, depth = 1.85, title, subtitle, accentHex, type, ledCount = 12, ledColor = 0x22c55e, withRails = true }) {
  const group = new THREE.Group();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1b2333,
    metalness: 0.72,
    roughness: 0.32,
  });

  // Top brushed cover plate with subtle vents
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x161e2c,
    metalness: 0.78,
    roughness: 0.28,
  });

  const faceTex = makeFaceplateTexture({ title, subtitle, accentHex, type });
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    metalness: 0.42,
    roughness: 0.38,
  });

  const materials = [
    chassisMat, chassisMat, topMat, chassisMat,
    faceMat,
    chassisMat,
  ];
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), materials);
  group.add(body);

  // Machined 19" rack-mount front handles/ears (fit cleanly inside the 3.96 outer rail span)
  const earMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.86, roughness: 0.22 });
  const earGeo = new THREE.BoxGeometry(0.11, height * 0.88, 0.07);
  const leftEar = new THREE.Mesh(earGeo, earMat);
  leftEar.position.set(-width / 2 - 0.055, 0, depth / 2 - 0.035);
  const rightEar = leftEar.clone();
  rightEar.position.x = width / 2 + 0.055;
  group.add(leftEar, rightEar);

  // Front pull handles for 2U servers (authentic enterprise blade look!)
  if (type === 'server') {
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.18 });
    const hGeo = new THREE.BoxGeometry(0.05, height * 0.62, 0.12);
    const lh = new THREE.Mesh(hGeo, handleMat);
    lh.position.set(-width / 2 - 0.055, 0, depth / 2 + 0.05);
    const rh = lh.clone();
    rh.position.x = width / 2 + 0.055;
    group.add(lh, rh);
  }

  // Front top accent edge strip (glows brighter when unit is extended/highlighted)
  const edgeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(width * 0.98, 0.026, 0.04), edgeMat);
  edgeStrip.position.set(0, height / 2 + 0.005, depth / 2 - 0.01);
  group.add(edgeStrip);

  // Port status LEDs aligned strictly inside port bank
  const leds = [];
  const ledGeo = new THREE.BoxGeometry(0.072, 0.038, 0.028);
  const startX = type === 'server' ? -0.95 : -0.40;
  const endX = type === 'server' ? 0.55 : width * 0.42;
  for (let i = 0; i < ledCount; i++) {
    const lMat = new THREE.MeshStandardMaterial({
      color: ledColor,
      emissive: ledColor,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(ledGeo, lMat);
    const t = ledCount > 1 ? i / (ledCount - 1) : 0.5;
    const lx = startX + t * (endX - startX);
    const ly = type === 'server' ? height * 0.24 : height * 0.26;
    led.position.set(lx, ly, depth / 2 + 0.015);
    group.add(led);
    leds.push({ mesh: led, mat: lMat, phase: i * 0.65, defaultColor: ledColor });
  }

  // Real telescopic brushed-steel side slide rails (attached in world rack space, stretched dynamically!)
  let rails = null;
  if (withRails) {
    const railMetal = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.92,
      roughness: 0.22,
    });
    const railGeo = new THREE.BoxGeometry(0.06, 0.14, 1.0);
    const leftRail = new THREE.Mesh(railGeo, railMetal);
    const rightRail = new THREE.Mesh(railGeo, railMetal);
    rails = { left: leftRail, right: rightRail, halfX: width / 2 + 0.055 };
  }

  return { group, leds, edgeMat, baseColor: new THREE.Color(accentHex), rails, depth };
}

function buildWifiAp() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.35,
    roughness: 0.28,
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.74, 0.22, 32), bodyMat);
  disc.rotation.x = Math.PI * 0.5;
  group.add(disc);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
  });
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 12, 32), ringMat);
  ledRing.position.z = 0.12;
  group.add(ledRing);

  const waves = [];
  for (let i = 0; i < 3; i++) {
    const wMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const wave = new THREE.Mesh(new THREE.TorusGeometry(0.55 + i * 0.34, 0.018, 8, 40), wMat);
    wave.position.z = 0.22 + i * 0.15;
    group.add(wave);
    waves.push({ mesh: wave, mat: wMat, offset: i / 3 });
  }

  return { group, waves, edgeMat: ringMat, leds: [], depth: 0.3 };
}

function buildExternalPc() {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  const monitor = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.68, 0.09), frameMat);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.56), screenMat);
  screen.position.z = 0.048;
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.10), frameMat);
  stand.position.set(0, -0.44, -0.02);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.32), frameMat);
  base.position.set(0, -0.56, 0.02);
  group.add(monitor, screen, stand, base);
  return { group, edgeMat: screenMat, leds: [], depth: 0.35 };
}

function buildFirewallShield() {
  const group = new THREE.Group();
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    wireframe: true,
    transparent: true,
    opacity: 0.32,
  });
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.08, 6, 1, false), shieldMat);
  shield.rotation.x = Math.PI / 2;
  group.add(shield);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.78,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.03, 12, 6), ringMat);
  group.add(ring);

  return { group, shieldMat, ringMat };
}

/* ---------- Main 3D Stage Controller ---------- */
export function initNetwork3D(container, labelsContainer) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return createNoopController();
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05080f, 0.032);

  const camera = new THREE.PerspectiveCamera(39, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(1.2, 1.4, 15.0);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = true;
  controls.minDistance = 5.5;
  controls.maxDistance = 26;
  controls.enabled = false;

  // Studio NOC Lighting
  scene.add(new THREE.HemisphereLight(0x93c5fd, 0x090e18, 0.90));

  const keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.2);
  keyLight.position.set(6, 10, 12);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x06b6d4, 1.45);
  rimLight.position.set(-9, 5, -7);
  scene.add(rimLight);

  const warmAccent = new THREE.PointLight(0xf59e0b, 1.15, 18);
  warmAccent.position.set(4.5, -2.5, 5.0);
  scene.add(warmAccent);

  // NOC Floor Grid
  const grid = new THREE.GridHelper(36, 36, 0x1e3a5f, 0x0f1b2d);
  grid.position.set(1.2, -4.38, 0);
  scene.add(grid);

  // Master World Root (stays rock-solid — camera orbits smoothly around it!)
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  // 19" Open Steel Rack Cabinet Frame (wide enough that units glide cleanly between posts!)
  const rackFrame = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: 0x111a2c, metalness: 0.86, roughness: 0.34 });
  const postGeo = new THREE.BoxGeometry(0.14, 7.75, 0.14);
  [[-1.98, 1.02], [1.98, 1.02], [-1.98, -1.06], [1.98, -1.06]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, railMat);
    post.position.set(px, -0.52, pz);
    rackFrame.add(post);
  });
  // Side depth cross-bars for industrial rack authenticity
  const braceGeo = new THREE.BoxGeometry(0.08, 0.08, 2.08);
  [-3.85, -1.85, 0.45, 2.85].forEach((by) => {
    [-1.98, 1.98].forEach((bx) => {
      const brace = new THREE.Mesh(braceGeo, railMat);
      brace.position.set(bx, by, -0.02);
      rackFrame.add(brace);
    });
  });
  const capGeo = new THREE.BoxGeometry(4.12, 0.12, 2.24);
  const topCap = new THREE.Mesh(capGeo, railMat);
  topCap.position.set(0, 3.34, -0.02);
  const botCap = new THREE.Mesh(capGeo, railMat);
  botCap.position.set(0, -4.34, -0.02);
  rackFrame.add(topCap, botCap);
  worldRoot.add(rackFrame);

  // Build hardware devices
  const devices = {};

  devices.router = buildRackUnit({
    width: 3.55, height: 0.58, depth: 1.85,
    title: 'CISCO ISR 4331', subtitle: 'ROUTER-GIORNALE · ROAS + DHCP',
    accentHex: '#38bdf8', type: 'router', ledCount: 8, ledColor: 0x38bdf8,
  });

  devices.firewall = buildRackUnit({
    width: 3.55, height: 0.50, depth: 1.75,
    title: 'CISCO ASA / FIREPOWER', subtitle: 'DMZ VLAN 60 · 192.168.60.0/28',
    accentHex: '#f59e0b', type: 'firewall', ledCount: 6, ledColor: 0xf59e0b,
  });

  devices.swCore = buildRackUnit({
    width: 3.55, height: 0.52, depth: 1.80,
    title: 'CATALYST 2960-24TT', subtitle: 'SW-CORE · TRUNK 802.1Q',
    accentHex: '#06b6d4', type: 'switch', ledCount: 14, ledColor: 0x22c55e,
  });

  devices.swDir = buildRackUnit({
    width: 3.55, height: 0.52, depth: 1.80,
    title: 'CATALYST 2960-24TT', subtitle: 'SW-DIR-RED · VLAN 10 & 30',
    accentHex: '#ef4444', type: 'switch', ledCount: 10, ledColor: 0xef4444,
  });

  devices.swG1 = buildRackUnit({
    width: 3.55, height: 0.52, depth: 1.80,
    title: 'CATALYST 2960-24TT', subtitle: 'SW-GIORNALISTI1 · VLAN 20 (16 PC)',
    accentHex: '#06b6d4', type: 'switch', ledCount: 16, ledColor: 0x06b6d4,
  });

  devices.swG2 = buildRackUnit({
    width: 3.55, height: 0.52, depth: 1.80,
    title: 'CATALYST 2960-24TT', subtitle: 'SW-GIORNALISTI2 · VLAN 20 (14 PC)',
    accentHex: '#06b6d4', type: 'switch', ledCount: 14, ledColor: 0x06b6d4,
  });

  devices.srvWeb = buildRackUnit({
    width: 3.55, height: 0.82, depth: 2.05,
    title: 'SERVER-WEBDB (2U)', subtitle: '192.168.40.10 · WEB + DBMS',
    accentHex: '#a855f7', type: 'server', ledCount: 6, ledColor: 0xa855f7,
  });

  devices.srvSvc = buildRackUnit({
    width: 3.55, height: 0.82, depth: 2.05,
    title: 'SERVER-SERVIZI (2U)', subtitle: '192.168.40.11 · DNS · MAIL · FTP',
    accentHex: '#a855f7', type: 'server', ledCount: 6, ledColor: 0x38bdf8,
  });

  devices.isp = buildRackUnit({
    width: 2.85, height: 0.52, depth: 1.55,
    title: 'ROUTER-ISP', subtitle: 'WAN 203.0.113.2 · FTTH',
    accentHex: '#3b82f6', type: 'router', ledCount: 6, ledColor: 0x3b82f6, withRails: false,
  });

  devices.extPc = buildExternalPc();
  devices.wifiAp = buildWifiAp();

  // DMZ Holographic Shield mounted straight in front of Firewall bay
  const dmzShield = buildFirewallShield();
  dmzShield.group.position.set(0, DEVICE_META.firewall.y, 1.35);
  dmzShield.group.scale.setScalar(0.001);
  worldRoot.add(dmzShield.group);

  // Mechanical Spring State per device (position + velocity + stagger delay!)
  const states = {};
  Object.entries(devices).forEach(([key, dev]) => {
    const meta = DEVICE_META[key];
    // Start units flush inside the rack (or tucked behind for first reveal slide-out!)
    dev.group.position.set(meta.x, meta.y, meta.rack ? -0.35 : meta.z);
    if (!meta.rack && (key === 'wifiAp')) {
      dev.group.scale.setScalar(0.001);
    }
    if (key === 'firewall') {
      dev.group.scale.setScalar(0.001);
    }
    worldRoot.add(dev.group);

    if (dev.rails) {
      dev.rails.left.position.set(-dev.rails.halfX, meta.y, 0);
      dev.rails.right.position.set(dev.rails.halfX, meta.y, 0);
      dev.rails.left.visible = false;
      dev.rails.right.visible = false;
      worldRoot.add(dev.rails.left, dev.rails.right);
    }

    states[key] = {
      targetPos: new THREE.Vector3(meta.x, meta.y, meta.z),
      vel: new THREE.Vector3(0, 0, 0),
      targetRotY: 0,
      targetScale: key === 'firewall' || key === 'wifiAp' ? 0.001 : 1,
      visible: key !== 'firewall' && key !== 'wifiAp',
      delay: 0,
      highlighted: false,
    };
  });

  // Floating HTML labels for 3D Inspect mode
  const labelNodes = {};
  if (labelsContainer) {
    Object.entries(DEVICE_META).forEach(([key, meta]) => {
      const el = document.createElement('div');
      el.className = 'label-3d';
      el.innerHTML = `<strong>${meta.name}</strong><span>${meta.sub}</span>`;
      labelsContainer.appendChild(el);
      labelNodes[key] = el;
    });
  }

  /* ---------- Fiber-Optic Patch Cables & 3D Packets ---------- */
  const LINK_DEFS = [
    { id: 'ext',   from: 'extPc',    to: 'isp',    color: 0x60a5fa, side: 0.35 },
    { id: 'wan',   from: 'isp',      to: 'router', color: 0x3b82f6, side: 0.95 },
    { id: 'trunk', from: 'router',   to: 'swCore', color: 0x38bdf8, side: 1.25 },
    { id: 'dir',   from: 'swCore',   to: 'swDir',  color: 0xef4444, side: -1.15 },
    { id: 'g1',    from: 'swCore',   to: 'swG1',   color: 0x06b6d4, side: 1.38 },
    { id: 'g2',    from: 'swCore',   to: 'swG2',   color: 0x06b6d4, side: 1.62 },
    { id: 'web',   from: 'swCore',   to: 'srvWeb', color: 0xa855f7, side: -1.42 },
    { id: 'svc',   from: 'swCore',   to: 'srvSvc', color: 0xa855f7, side: -1.68 },
    { id: 'dmz',   from: 'firewall', to: 'srvWeb', color: 0xf59e0b, side: -1.92 },
    { id: 'wifi',  from: 'swCore',   to: 'wifiAp', color: 0xf59e0b, side: 0.85 },
  ];

  const links = {};
  LINK_DEFS.forEach((def) => {
    const lineGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(28 * 3);
    lineGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: def.id === 'dmz' || def.id === 'wifi' ? 0.0 : 0.44,
    });
    const line = new THREE.Line(lineGeo, lineMat);
    worldRoot.add(line);
    links[def.id] = { ...def, line, mat: lineMat, curve: null, baseOpacity: 0.44 };
  });

  function updateLinkCurve(link) {
    const devA = devices[link.from];
    const devB = devices[link.to];
    const a = devA.group.position;
    const b = devB.group.position;

    const aFrontZ = a.z + (devA.depth || 1.8) * 0.5;
    const bFrontZ = b.z + (devB.depth || 1.8) * 0.5;

    const aPortX = link.from === 'extPc' || link.from === 'wifiAp'
      ? a.x
      : a.x + (link.side > 0 ? 1.32 : -1.32);
    const bPortX = link.to === 'extPc' || link.to === 'wifiAp'
      ? b.x
      : b.x + (link.side > 0 ? 1.32 : -1.32);

    const start = new THREE.Vector3(aPortX, a.y, aFrontZ + 0.04);
    const end = new THREE.Vector3(bPortX, b.y, bFrontZ + 0.04);
    const mid = start.clone().lerp(end, 0.5);
    mid.x += link.side * 0.55;
    mid.z += 0.42;

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    link.curve = curve;

    const pts = curve.getPoints(27);
    const attr = link.line.geometry.attributes.position;
    for (let i = 0; i < pts.length; i++) {
      attr.setXYZ(i, pts[i].x, pts[i].y, pts[i].z);
    }
    attr.needsUpdate = true;
  }

  // Animated 3D Data Packets
  const packets = [];
  const packetGeo = new THREE.SphereGeometry(0.105, 14, 14);
  const haloGeo = new THREE.SphereGeometry(0.21, 12, 12);

  function spawnPacket(linkId, colorHex, reverse = false, speed = 0.88, delay = 0) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const mesh = new THREE.Mesh(packetGeo, mat);
    const haloMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.34 });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    mesh.add(halo);
    mesh.visible = false;
    worldRoot.add(mesh);
    packets.push({ linkId, mesh, haloMat, mat, reverse, speed, t: -delay });
  }

  function spawnPath(hops, colorHex) {
    hops.forEach(([linkId, reverse], idx) => {
      spawnPacket(linkId, colorHex, reverse, 1.08, idx * 0.48);
      spawnPacket(linkId, colorHex, reverse, 1.08, idx * 0.48 + 0.16);
    });
  }

  /* ---------- Rack Slide Helper (strictly mechanical straight-rail motion!) ---------- */
  function slideRackUnit(key, zExtension, delaySec = 0, highlight = true) {
    const meta = DEVICE_META[key];
    const st = states[key];
    if (!meta || !st) return;
    // Rack units ALWAYS stay strictly centered at x=0, y=meta.y, rotY=0 — sliding cleanly on their steel rails!
    st.targetPos.set(meta.x, meta.y, meta.z + zExtension);
    st.targetRotY = 0;
    st.delay = delaySec;
    st.highlighted = highlight;
  }

  /* ---------- Camera & Slide Choreography Presets ---------- */
  let currentSlide = 0;
  let inspectMode = false;
  let explodedMode = false;
  let currentPhase = 'oggi';
  let activeVlan = 'all';
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const camTargetPos = new THREE.Vector3(-0.2, 1.3, 14.5);
  const camTargetLook = new THREE.Vector3(-3.5, -0.5, 0);
  const currentLook = new THREE.Vector3(-3.5, -0.5, 0);

  function resetAllDeviceTargets() {
    Object.entries(DEVICE_META).forEach(([key, meta]) => {
      const st = states[key];
      st.targetPos.set(meta.x, meta.y, meta.z);
      st.targetRotY = key === 'isp' ? -0.18 : (key === 'extPc' ? -0.28 : 0);
      st.delay = 0;
      st.highlighted = false;

      if (devices[key]?.leds) {
        devices[key].leds.forEach((l) => {
          l.mat.color.setHex(l.defaultColor);
          l.mat.emissive.setHex(l.defaultColor);
          l.mat.emissiveIntensity = 1.2;
        });
      }
      if (devices[key]?.edgeMat) {
        devices[key].edgeMat.color.copy(devices[key].baseColor || new THREE.Color(0x38bdf8));
        devices[key].edgeMat.emissive.copy(devices[key].baseColor || new THREE.Color(0x38bdf8));
        devices[key].edgeMat.emissiveIntensity = 0.5;
      }

      if (key === 'firewall') {
        const showFw = currentPhase === 'marzo' || currentPhase === 'pasqua' || activeVlan === 'v60';
        st.visible = showFw;
        st.targetScale = showFw ? 1 : 0.001;
        st.targetPos.set(0, meta.y, showFw ? 1.35 : -0.4);
      } else if (key === 'wifiAp') {
        const showWifi = currentPhase === 'pasqua' || activeVlan === 'v50';
        st.visible = showWifi;
        st.targetScale = showWifi ? 1 : 0.001;
        st.targetPos.set(meta.x, meta.y, showWifi ? 1.15 : -0.5);
        st.targetRotY = -0.25;
      } else {
        st.visible = true;
        st.targetScale = 1;
      }
    });

    Object.values(links).forEach((l) => {
      if (l.id === 'dmz') {
        l.baseOpacity = states.firewall.visible ? 0.78 : 0.0;
      } else if (l.id === 'wifi') {
        l.baseOpacity = states.wifiAp.visible ? 0.78 : 0.0;
      } else {
        l.baseOpacity = 0.38;
      }
    });
  }

  function applySlideChoreography(slideIdx) {
    currentSlide = slideIdx;
    if (!inspectMode) {
      if (slideIdx !== 7) currentPhase = 'oggi';
      if (slideIdx !== 4) activeVlan = 'all';
    }

    resetAllDeviceTargets();

    const isNarrow = window.innerWidth < 1080;
    const xShift = inspectMode || isNarrow ? 0 : -3.75;

    switch (slideIdx) {
      case 0: // Cover: Crisp staggered telescopic rail deploy from top to bottom!
        camTargetPos.set(xShift + 4.3, 1.35, 14.2);
        camTargetLook.set(xShift + 0.35, -0.55, 0.35);
        slideRackUnit('router', 1.45, 0.00, true);
        slideRackUnit('swCore', 0.95, 0.07, true);
        slideRackUnit('swDir',  0.45, 0.13, false);
        slideRackUnit('swG1',   1.05, 0.19, true);
        slideRackUnit('swG2',   0.65, 0.25, false);
        slideRackUnit('srvWeb', 1.30, 0.31, true);
        slideRackUnit('srvSvc', 0.85, 0.37, true);
        spawnPath([['ext', false], ['wan', false], ['trunk', false], ['web', false]], 0x38bdf8);
        break;

      case 1: // Requisiti: 4 operational zones cleanly tiered on their rails
        camTargetPos.set(xShift + 3.9, 0.7, 14.4);
        camTargetLook.set(xShift + 0.25, -0.6, 0.3);
        slideRackUnit('swDir',  0.95, 0.00, true);
        slideRackUnit('swG1',   1.35, 0.08, true);
        slideRackUnit('swG2',   1.35, 0.14, true);
        slideRackUnit('srvWeb', 1.05, 0.22, true);
        slideRackUnit('srvSvc', 1.05, 0.28, true);
        spawnPath([['dir', false], ['g1', false], ['g2', false]], 0x06b6d4);
        break;

      case 2: // Schema grafico: All units neatly docked flush in the rack behind the diagram
        camTargetPos.set(1.2, 0.2, 16.0);
        camTargetLook.set(0, -0.45, 0);
        break;

      case 3: // Hardware choices: Cisco ISR 4331 smoothly slides out on its rails!
        camTargetPos.set(xShift + 4.2, 1.55, 12.2);
        camTargetLook.set(xShift + 0.3, 0.35, 0.6);
        slideRackUnit('router', 1.95, 0.00, true);
        slideRackUnit('swCore', 0.85, 0.10, false);
        slideRackUnit('swG1',   0.55, 0.16, false);
        slideRackUnit('swG2',   0.55, 0.20, false);
        spawnPath([['trunk', false], ['g1', false]], 0x38bdf8);
        break;

      case 4: // Piano IP & VLAN: Clean front-angled view ready for interactive VLAN extraction
        camTargetPos.set(xShift + 3.4, 0.25, 13.8);
        camTargetLook.set(xShift + 0.25, -0.55, 0.25);
        slideRackUnit('router', 0.65, 0.00, false);
        slideRackUnit('swCore', 0.55, 0.05, false);
        slideRackUnit('swDir',  0.55, 0.10, false);
        slideRackUnit('swG1',   0.55, 0.15, false);
        slideRackUnit('swG2',   0.55, 0.20, false);
        break;

      case 5: // WAN Internet Link: Camera climbs smoothly to Router-Giornale <-> Router-ISP <-> PC-Ext
        camTargetPos.set(xShift + 4.9, 3.35, 11.4);
        camTargetLook.set(xShift + 1.55, 2.65, 0.55);
        slideRackUnit('router', 1.65, 0.00, true);
        states.isp.targetPos.set(2.15, 3.62, 0.95);
        states.isp.targetRotY = -0.22;
        states.extPc.targetPos.set(4.85, 3.68, 1.05);
        states.extPc.targetRotY = -0.32;
        links.wan.baseOpacity = 0.95;
        links.ext.baseOpacity = 0.90;
        spawnPath([['ext', false], ['wan', false], ['trunk', false], ['web', false]], 0x3b82f6);
        break;

      case 6: // Servizi di Rete: Both 2U servers + Router glide smoothly out on rails!
        camTargetPos.set(xShift + 4.2, -0.55, 13.4);
        camTargetLook.set(xShift + 0.3, -0.85, 0.5);
        slideRackUnit('router', 1.15, 0.00, true);
        slideRackUnit('swCore', 0.65, 0.06, false);
        slideRackUnit('srvWeb', 1.75, 0.12, true);
        slideRackUnit('srvSvc', 1.75, 0.20, true);
        spawnPath([['trunk', false], ['web', false], ['svc', false]], 0xa855f7);
        break;

      case 7: // Sicurezza & Roadmap
        applyPhase(currentPhase);
        break;

      case 8: // Verifica & Conclusioni: Balanced steady rack presentation
        camTargetPos.set(xShift + 4.1, 0.7, 14.3);
        camTargetLook.set(xShift + 0.3, -0.55, 0.35);
        slideRackUnit('router', 0.95, 0.00, true);
        slideRackUnit('swCore', 0.65, 0.07, false);
        slideRackUnit('srvWeb', 0.95, 0.14, true);
        slideRackUnit('srvSvc', 0.95, 0.20, true);
        spawnPath([['trunk', false], ['g1', false], ['svc', false]], 0x22c55e);
        break;
    }

    if (inspectMode) {
      camTargetPos.set(4.8, 1.15, 15.8);
      camTargetLook.set(0.8, -0.45, 0);
    }
  }

  /* ---------- Interactive API hooks ---------- */
  function focusHardware(hwKey) {
    resetAllDeviceTargets();
    const isNarrow = window.innerWidth < 1080;
    const xShift = inspectMode || isNarrow ? 0 : -3.75;

    if (hwKey === 'router') {
      camTargetPos.set(xShift + 4.4, 2.35, 10.6);
      camTargetLook.set(xShift + 0.35, 1.85, 0.85);
      slideRackUnit('router', 2.05, 0.00, true);
      spawnPath([['wan', true], ['trunk', false]], 0x38bdf8);
    } else if (hwKey === 'switches') {
      camTargetPos.set(xShift + 4.3, 0.25, 11.4);
      camTargetLook.set(xShift + 0.35, -0.30, 0.75);
      ['swCore', 'swDir', 'swG1', 'swG2'].forEach((k, idx) => {
        slideRackUnit(k, 1.45 + (idx === 0 ? 0.30 : (idx % 2) * 0.20), idx * 0.06, true);
      });
      spawnPath([['dir', false], ['g1', false], ['g2', false]], 0x06b6d4);
    } else if (hwKey === 'servers') {
      camTargetPos.set(xShift + 4.4, -1.75, 11.0);
      camTargetLook.set(xShift + 0.35, -2.65, 0.85);
      slideRackUnit('srvWeb', 1.95, 0.00, true);
      slideRackUnit('srvSvc', 1.75, 0.08, true);
      spawnPath([['web', false], ['svc', false]], 0xa855f7);
    }
  }

  function highlightVlan(vlanKey) {
    activeVlan = vlanKey;
    resetAllDeviceTargets();
    const color = VLAN_COLORS[vlanKey] || 0x38bdf8;

    const groupMap = {
      v10: ['router', 'swCore', 'swDir'],
      v20: ['router', 'swCore', 'swG1', 'swG2'],
      v30: ['router', 'swCore', 'swDir'],
      v40: ['router', 'swCore', 'srvWeb', 'srvSvc'],
      wan: ['extPc', 'isp', 'router'],
      v50: ['router', 'swCore', 'wifiAp'],
      v60: ['isp', 'router', 'firewall', 'srvWeb'],
    };

    const targets = groupMap[vlanKey] || RACK_KEYS;
    targets.forEach((k, idx) => {
      if (DEVICE_META[k]?.rack) {
        slideRackUnit(k, 1.55, idx * 0.06, true);
      }
      if (devices[k]?.leds) {
        devices[k].leds.forEach((l) => {
          l.mat.color.setHex(color);
          l.mat.emissive.setHex(color);
          l.mat.emissiveIntensity = 2.4;
        });
      }
      if (devices[k]?.edgeMat) {
        devices[k].edgeMat.color.setHex(color);
        devices[k].edgeMat.emissive.setHex(color);
        devices[k].edgeMat.emissiveIntensity = 1.4;
      }
    });

    const pathMap = {
      v10: [['trunk', false], ['dir', false]],
      v20: [['trunk', false], ['g1', false], ['g2', false]],
      v30: [['trunk', false], ['dir', false]],
      v40: [['trunk', false], ['web', false], ['svc', false]],
      wan: [['ext', false], ['wan', false]],
      v50: [['trunk', false], ['wifi', false]],
      v60: [['wan', false], ['dmz', false]],
    };
    if (pathMap[vlanKey]) spawnPath(pathMap[vlanKey], color);
  }

  function runProtocol(proto) {
    const routes = {
      dhcp: { color: 0x38bdf8, hops: [['g1', true], ['trunk', true], ['trunk', false], ['g1', false]] },
      dns:  { color: 0xa855f7, hops: [['g1', true], ['svc', false], ['svc', true], ['g1', false]] },
      web:  { color: 0x06b6d4, hops: [['ext', false], ['wan', false], ['trunk', false], ['web', false], ['web', true], ['trunk', true], ['wan', true]] },
      mail: { color: 0x22c55e, hops: [['dir', true], ['svc', false], ['svc', true], ['dir', false]] },
      ftp:  { color: 0xf59e0b, hops: [['dir', true], ['svc', false], ['svc', true], ['g2', false]] },
      wan:  { color: 0x3b82f6, hops: [['ext', false], ['wan', false], ['trunk', false], ['web', false], ['web', true], ['trunk', true], ['wan', true], ['ext', true]] },
    };
    const r = routes[proto];
    if (!r) return;
    spawnPath(r.hops, r.color);
  }

  function applyPhase(phase) {
    currentPhase = phase;
    resetAllDeviceTargets();
    const isNarrow = window.innerWidth < 1080;
    const xShift = inspectMode || isNarrow ? 0 : -4.05;
    camTargetPos.set(xShift + 4.4, 1.15, 14.2);
    camTargetLook.set(xShift + 0.65, -0.30, 0.35);

    if (phase === 'oggi') {
      slideRackUnit('router', 1.05, 0.00, true);
      slideRackUnit('swCore', 0.70, 0.07, false);
      slideRackUnit('srvWeb', 1.05, 0.14, true);
      spawnPath([['wan', false], ['trunk', false], ['web', false]], 0x38bdf8);
    } else if (phase === 'marzo') {
      states.firewall.visible = true;
      states.firewall.targetScale = 1.0;
      slideRackUnit('firewall', 1.85, 0.00, true);
      slideRackUnit('srvWeb',   1.55, 0.12, true);
      devices.srvWeb.edgeMat.color.setHex(0xf59e0b);
      devices.srvWeb.edgeMat.emissive.setHex(0xf59e0b);
      devices.srvWeb.edgeMat.emissiveIntensity = 1.4;
      links.dmz.baseOpacity = 0.95;
      spawnPath([['wan', false], ['dmz', false]], 0xf59e0b);
    } else if (phase === 'pasqua') {
      states.firewall.visible = true;
      states.firewall.targetScale = 1.0;
      slideRackUnit('firewall', 1.55, 0.00, true);
      slideRackUnit('srvWeb',   1.25, 0.10, true);
      devices.srvWeb.edgeMat.color.setHex(0xf59e0b);
      devices.srvWeb.edgeMat.emissive.setHex(0xf59e0b);
      devices.srvWeb.edgeMat.emissiveIntensity = 1.25;
      states.wifiAp.visible = true;
      states.wifiAp.targetScale = 1.12;
      states.wifiAp.targetPos.set(3.25, 0.95, 1.65);
      states.wifiAp.targetRotY = -0.32;
      links.dmz.baseOpacity = 0.85;
      links.wifi.baseOpacity = 0.95;
      spawnPath([['trunk', false], ['wifi', false], ['dmz', false]], 0xf59e0b);
    }
  }

  function setInspectMode(enabled) {
    inspectMode = enabled;
    controls.enabled = enabled;
    if (enabled) {
      controls.target.set(0.6, -0.45, 0.2);
      camera.position.set(4.8, 1.15, 16.0);
      camTargetPos.set(4.8, 1.15, 16.0);
      camTargetLook.set(0.6, -0.45, 0.2);
      controls.update();
    } else {
      explodedMode = false;
      applySlideChoreography(currentSlide);
    }
  }

  function toggleExploded() {
    explodedMode = !explodedMode;
    // Clean mechanical staircase drawer-cascade strictly along +Z rails (zero clipping through posts!)
    const cascadeZ = [1.85, 1.55, 1.25, 0.95, 1.35, 1.05, 1.70, 1.20];
    RACK_KEYS.forEach((key, idx) => {
      if (!states[key].visible) return;
      slideRackUnit(key, explodedMode ? cascadeZ[idx] : 0, idx * 0.045, explodedMode);
    });
    return explodedMode;
  }

  function setPaused(p) {
    paused = p;
  }

  /* ---------- Animation Loop (Real Mechanical Spring Physics!) ---------- */
  const clock = new THREE.Clock();
  const projVec = new THREE.Vector3();
  let ambientTimer = 0;

  // Critically-underdamped ball-bearing rack drawer spring constants
  const SPRING_STIFFNESS = 46;
  const SPRING_DAMPING = 11.2;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.04);
    const elapsed = clock.getElapsedTime();

    const smoothRate = paused ? 0.25 : 1 - Math.exp(-6.5 * dt);

    Object.entries(devices).forEach(([key, dev]) => {
      const st = states[key];
      const meta = DEVICE_META[key];

      // Handle stagger delay before releasing the rail lock
      if (st.delay > 0 && !paused) {
        st.delay = Math.max(0, st.delay - dt);
      } else {
        if (paused) {
          dev.group.position.lerp(st.targetPos, 0.25);
          st.vel.set(0, 0, 0);
        } else {
          // True Hooke's law damped spring per axis
          const dx = st.targetPos.x - dev.group.position.x;
          const dy = st.targetPos.y - dev.group.position.y;
          const dz = st.targetPos.z - dev.group.position.z;

          st.vel.x += (dx * SPRING_STIFFNESS - st.vel.x * SPRING_DAMPING) * dt;
          st.vel.y += (dy * SPRING_STIFFNESS - st.vel.y * SPRING_DAMPING) * dt;
          st.vel.z += (dz * SPRING_STIFFNESS - st.vel.z * SPRING_DAMPING) * dt;

          dev.group.position.x += st.vel.x * dt;
          dev.group.position.y += st.vel.y * dt;
          dev.group.position.z += st.vel.z * dt;
        }
      }

      // Smooth Y rotation (always 0 for rack units so they never clip rack posts!)
      dev.group.rotation.x = 0;
      dev.group.rotation.z = 0;
      dev.group.rotation.y += (st.targetRotY - dev.group.rotation.y) * smoothRate;

      // Smooth scale (1.0 for active rack units, 0.001 when hidden)
      const s = dev.group.scale.x + (st.targetScale - dev.group.scale.x) * smoothRate;
      dev.group.scale.setScalar(Math.max(0.0005, s));

      // Update physical telescopic steel side rails!
      if (dev.rails && meta.rack) {
        const extZ = dev.group.position.z;
        const showRails = st.visible && extZ > 0.08;
        dev.rails.left.visible = showRails;
        dev.rails.right.visible = showRails;
        if (showRails) {
          // Span cleanly from rear rack post (z=-0.95) out to front of chassis
          const railBack = -0.95;
          const railFront = extZ + dev.depth * 0.42;
          const railLen = Math.max(0.1, railFront - railBack);
          const railMidZ = (railBack + railFront) * 0.5;
          dev.rails.left.scale.z = railLen;
          dev.rails.right.scale.z = railLen;
          dev.rails.left.position.set(-dev.rails.halfX, dev.group.position.y, railMidZ);
          dev.rails.right.position.set(dev.rails.halfX, dev.group.position.y, railMidZ);
        }
      }

      // Gentle edge glow boost for extracted/highlighted units
      if (dev.edgeMat && meta.rack) {
        const targetGlow = st.highlighted ? 1.25 : 0.45;
        dev.edgeMat.emissiveIntensity += (targetGlow - dev.edgeMat.emissiveIntensity) * smoothRate;
      }

      // Gentle LED activity (< 1.5Hz safe motion)
      if (!paused && dev.leds?.length) {
        dev.leds.forEach((l) => {
          const pulse = 0.75 + 0.55 * Math.sin(elapsed * 2.4 + l.phase);
          l.mat.emissiveIntensity = activeVlan === 'all' ? pulse : Math.max(pulse, 1.35);
        });
      }
    });

    // DMZ holographic shield tracks Firewall drawer cleanly straight ahead
    const showShield = states.firewall.visible;
    const targetShieldScale = showShield ? 1 : 0.0005;
    const sc = dmzShield.group.scale.x + (targetShieldScale - dmzShield.group.scale.x) * smoothRate;
    dmzShield.group.scale.setScalar(sc);
    dmzShield.group.position.set(
      devices.firewall.group.position.x,
      devices.firewall.group.position.y,
      devices.firewall.group.position.z + 1.05
    );
    if (!paused && showShield) {
      dmzShield.group.rotation.z = elapsed * 0.22;
    }

    // Wi-Fi 6 concentric radio waves
    if (!paused && states.wifiAp.visible) {
      devices.wifiAp.waves.forEach((w) => {
        const phase = (elapsed * 0.45 + w.offset) % 1;
        const scale = 0.65 + phase * 1.45;
        w.mesh.scale.setScalar(scale);
        w.mat.opacity = (1 - phase) * 0.55;
      });
    }

    // Smooth camera orbit (rack stays rock-solid; camera glides with a tiny living parallax!)
    if (!inspectMode) {
      const driftX = paused ? 0 : Math.sin(elapsed * 0.32) * 0.28;
      const driftY = paused ? 0 : Math.cos(elapsed * 0.24) * 0.10;
      const desiredCam = new THREE.Vector3(camTargetPos.x + driftX, camTargetPos.y + driftY, camTargetPos.z);
      camera.position.lerp(desiredCam, 1 - Math.exp(-3.8 * dt));
      currentLook.lerp(camTargetLook, 1 - Math.exp(-4.4 * dt));
      camera.lookAt(currentLook);
    } else {
      controls.update();
    }

    // Update flexible fiber patch cables
    Object.values(links).forEach((link) => {
      updateLinkCurve(link);
      link.mat.opacity += (link.baseOpacity - link.mat.opacity) * smoothRate;
    });

    // Ambient fiber packets
    if (!paused) {
      ambientTimer += dt;
      if (ambientTimer > 1.35) {
        ambientTimer = 0;
        const activeLinkIds = ['trunk', 'g1', 'web', 'svc', 'wan'];
        const pick = activeLinkIds[Math.floor(Math.random() * activeLinkIds.length)];
        spawnPacket(pick, links[pick].color, Math.random() > 0.5, 0.72, 0);
      }
    }

    // Advance 3D packets along live curves
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      if (!paused) p.t += dt * p.speed;
      if (p.t < 0) continue;
      if (p.t >= 1) {
        worldRoot.remove(p.mesh);
        p.mat.dispose();
        p.haloMat.dispose();
        packets.splice(i, 1);
        continue;
      }
      const link = links[p.linkId];
      if (!link?.curve || link.baseOpacity < 0.05) {
        p.mesh.visible = false;
        continue;
      }
      const u = p.reverse ? 1 - p.t : p.t;
      const pt = link.curve.getPoint(u);
      p.mesh.position.copy(pt);
      p.mesh.visible = true;
    }

    // Project 3D device labels cleanly in Inspect mode
    if (inspectMode && labelsContainer) {
      const hw = window.innerWidth / 2;
      const hh = window.innerHeight / 2;
      Object.entries(labelNodes).forEach(([key, el]) => {
        if (!states[key].visible) {
          el.classList.add('is-hidden');
          return;
        }
        projVec.copy(devices[key].group.position);
        if (key === 'isp') {
          projVec.x -= 0.4;
          projVec.y += 0.55;
        } else if (key === 'extPc') {
          projVec.x += 0.65;
          projVec.y += 0.2;
        } else if (key === 'wifiAp') {
          projVec.x += 0.9;
          projVec.y += 0.35;
        } else {
          projVec.x += 2.02;
          projVec.z += 0.55;
        }
        worldRoot.localToWorld(projVec);
        projVec.project(camera);
        if (projVec.z > 1) {
          el.classList.add('is-hidden');
          return;
        }
        el.classList.remove('is-hidden');
        const sx = projVec.x * hw + hw;
        const sy = -projVec.y * hh + hh;
        el.style.left = `${sx}px`;
        el.style.top = `${sy}px`;
      });
    }

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (!inspectMode) applySlideChoreography(currentSlide);
  });

  return {
    setSlide: applySlideChoreography,
    focusHardware,
    highlightVlan,
    runProtocol,
    setPhase: applyPhase,
    setInspectMode,
    toggleExploded,
    setPaused,
    isPaused: () => paused,
  };
}

function createNoopController() {
  return {
    setSlide() {},
    focusHardware() {},
    highlightVlan() {},
    runProtocol() {},
    setPhase() {},
    setInspectMode() {},
    toggleExploded: () => false,
    setPaused() {},
    isPaused: () => false,
  };
}
