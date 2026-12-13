import { initNetwork3D } from './scene3d.js';

const stage3dEl = document.getElementById('stage3d');
const labels3dEl = document.getElementById('labels3d');
const net3d = initNetwork3D(stage3dEl, labels3dEl);

const slides = Array.from(document.querySelectorAll('.slide'));
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const counter = document.getElementById('counter');
const progressFill = document.getElementById('progressFill');
const slideDotsEl = document.getElementById('slideDots');
const fsBtn = document.getElementById('fsBtn');
const printBtn = document.getElementById('printBtn');
const inspectBtn = document.getElementById('inspectBtn');
const motionBtn = document.getElementById('motionBtn');
const activeSlideChip = document.getElementById('activeSlideChip');

let current = 0;
let isInspect = false;

/* ---------- Slide Dots ---------- */
slides.forEach((_, idx) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'slide-dot';
  dot.setAttribute('aria-label', `Vai alla slide ${idx + 1}`);
  dot.addEventListener('click', () => showSlide(idx));
  slideDotsEl.appendChild(dot);
});
const dotBtns = Array.from(slideDotsEl.querySelectorAll('.slide-dot'));

function showSlide(index) {
  const nextIdx = Math.max(0, Math.min(slides.length - 1, index));
  const dirClass = nextIdx >= current ? 'dir-next' : 'dir-prev';
  current = nextIdx;

  slides.forEach((s, i) => {
    s.classList.remove('active', 'dir-next', 'dir-prev');
    if (i === current) {
      s.classList.add('active', dirClass);
    }
  });

  dotBtns.forEach((d, i) => d.classList.toggle('active', i === current));
  counter.textContent = `${current + 1} / ${slides.length}`;
  progressFill.style.width = `${((current + 1) / slides.length) * 100}%`;
  prevBtn.disabled = current === 0;
  nextBtn.disabled = current === slides.length - 1;
  if (activeSlideChip) {
    activeSlideChip.textContent = `SLIDE 0${current + 1}/0${slides.length}`;
  }

  // Dim 3D stage on Slide 3 so the full topology diagram pops cleanly
  document.body.classList.toggle('dim-3d', current === 2 && !isInspect);

  net3d.setSlide(current);
  history.replaceState(null, '', `#slide-${current + 1}`);
}

prevBtn.addEventListener('click', () => showSlide(current - 1));
nextBtn.addEventListener('click', () => showSlide(current + 1));
printBtn.addEventListener('click', () => window.print());

fsBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
});

/* ---------- 3D Inspect Mode & Motion Pause ---------- */
function toggleInspect(force) {
  isInspect = typeof force === 'boolean' ? force : !isInspect;
  document.body.classList.toggle('inspect-mode', isInspect);
  document.body.classList.toggle('dim-3d', current === 2 && !isInspect);
  inspectBtn.classList.toggle('is-active', isInspect);
  inspectBtn.textContent = isInspect ? 'Torna alle Slide' : '3D Inspect';
  net3d.setInspectMode(isInspect);
}

inspectBtn.addEventListener('click', () => toggleInspect());
document.getElementById('exitInspectBtn')?.addEventListener('click', () => toggleInspect(false));

const explodeBtn = document.getElementById('explode3dBtn');
explodeBtn?.addEventListener('click', () => {
  const on = net3d.toggleExploded();
  explodeBtn.classList.toggle('active', on);
});

document.querySelectorAll('[data-inspect-phase]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const phase = btn.dataset.inspectPhase;
    net3d.setPhase(phase);
    document.querySelectorAll('[data-inspect-phase]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

function syncMotionLabel() {
  const paused = net3d.isPaused();
  motionBtn.textContent = paused ? 'Avvia 3D' : 'Pausa 3D';
}
syncMotionLabel();
motionBtn.addEventListener('click', () => {
  net3d.setPaused(!net3d.isPaused());
  syncMotionLabel();
});

/* ---------- Slide 3: Pan & Zoom Diagram + Native <dialog> Lightbox ---------- */
function attachPanZoom(stageEl, imgEl, zoomLabelEl) {
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let dragging = false;
  let startX = 0;
  let startY = 0;

  function render() {
    imgEl.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    if (zoomLabelEl) zoomLabelEl.textContent = `${Math.round(scale * 100)}%`;
  }

  function setZoom(nextScale) {
    scale = Math.max(0.85, Math.min(4.2, nextScale));
    if (scale <= 1.01) {
      tx = 0;
      ty = 0;
    }
    render();
  }

  stageEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    setZoom(scale * factor);
  }, { passive: false });

  stageEl.addEventListener('pointerdown', (e) => {
    dragging = true;
    startX = e.clientX - tx;
    startY = e.clientY - ty;
    stageEl.setPointerCapture?.(e.pointerId);
  });

  stageEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    tx = e.clientX - startX;
    ty = e.clientY - startY;
    render();
  });

  const endDrag = () => { dragging = false; };
  stageEl.addEventListener('pointerup', endDrag);
  stageEl.addEventListener('pointercancel', endDrag);

  return {
    zoomIn: () => setZoom(scale * 1.25),
    zoomOut: () => setZoom(scale * 0.8),
    reset: () => { scale = 1; tx = 0; ty = 0; render(); },
  };
}

const inlinePZ = attachPanZoom(
  document.getElementById('diagramStage'),
  document.getElementById('diagramImg'),
  document.getElementById('zoomPct')
);
document.getElementById('zoomInBtn')?.addEventListener('click', inlinePZ.zoomIn);
document.getElementById('zoomOutBtn')?.addEventListener('click', inlinePZ.zoomOut);
document.getElementById('zoomResetBtn')?.addEventListener('click', inlinePZ.reset);

const schemaDialog = document.getElementById('schemaDialog');
const modalPZ = attachPanZoom(
  document.getElementById('modalDiagramStage'),
  document.getElementById('modalDiagramImg'),
  document.getElementById('modalZoomPct')
);
document.getElementById('openSchemaModalBtn')?.addEventListener('click', () => {
  modalPZ.reset();
  schemaDialog.showModal();
});
document.getElementById('modalZoomIn')?.addEventListener('click', modalPZ.zoomIn);
document.getElementById('modalZoomOut')?.addEventListener('click', modalPZ.zoomOut);
document.getElementById('modalZoomReset')?.addEventListener('click', modalPZ.reset);

// Fallback light-dismiss for browsers without native dialog closedby="any"
if (schemaDialog && !('closedBy' in HTMLDialogElement.prototype)) {
  const isOutside = (e, dlg) => {
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  schemaDialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e, schemaDialog); });
  schemaDialog.addEventListener('pointerup', (e) => { if (pressedOutside && isOutside(e, schemaDialog)) schemaDialog.close(); });
}

/* ---------- Slide 4: Interactive 3D Hardware Focus Cards ---------- */
const hwCards = Array.from(document.querySelectorAll('.hw-card'));
hwCards.forEach((card) => {
  const activate = () => {
    hwCards.forEach((c) => c.classList.toggle('is-selected', c === card));
    net3d.focusHardware(card.dataset.hw);
  };
  card.addEventListener('click', activate);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate();
    }
  });
});

/* ---------- Slide 5: Interactive VLAN Matrix ---------- */
const vlanRows = Array.from(document.querySelectorAll('.vlan-row'));
const vlanStatus = document.getElementById('vlanStatus');
const resetVlanBtn = document.getElementById('resetVlanBtn');

const VLAN_INFO = {
  v10: 'VLAN 10 Direzione · 192.168.10.0/24 → Porte SW-Dir-Red Fa0/1–2 illuminate',
  v20: 'VLAN 20 Giornalisti · 192.168.20.0/24 → SW-Giornalisti1 (16 PC) + SW-Giornalisti2 (14 PC)',
  v30: 'VLAN 30 Redattori · 192.168.30.0/24 → Porte SW-Dir-Red Fa0/3–5 illuminate',
  v40: 'VLAN 40 Sala Server · 192.168.40.0/24 → SW-Core Fa0/1–2 ↔ Server-WebDB & Server-Servizi',
  wan: 'WAN FTTH /30 · 203.0.113.0/30 → Router-Giornale ↔ Router-ISP ↔ PC-Abbonato-Ext',
  v50: 'VLAN 50 Wireless (Pasqua) · 192.168.50.0/24 → Cisco Wi-Fi 6 AP attivato in 3D',
  v60: 'VLAN 60 DMZ (Marzo) · 192.168.60.0/28 → Firewall ASA + Scudo DMZ attivati in 3D',
};

vlanRows.forEach((row) => {
  row.addEventListener('click', () => {
    const key = row.dataset.vlan;
    vlanRows.forEach((r) => r.classList.toggle('is-active', r === row));
    net3d.highlightVlan(key);
    if (vlanStatus) vlanStatus.textContent = VLAN_INFO[key] || '';
  });
});

resetVlanBtn?.addEventListener('click', () => {
  vlanRows.forEach((r) => r.classList.remove('is-active'));
  net3d.setSlide(4);
  if (vlanStatus) vlanStatus.textContent = 'Clicca una riga VLAN per evidenziare porte e pacchetti in 3D';
});

/* ---------- Slide 6: WAN External Subscriber Simulator ---------- */
const wanSimBtn = document.getElementById('wanSimBtn');
const wanTraceEl = document.getElementById('wanTrace');

wanSimBtn?.addEventListener('click', () => {
  net3d.runProtocol('wan');
  wanTraceEl.innerHTML = `
    <div class="trace-line"><span class="hop">[1] PC-Abbonato-Ext (198.51.100.10)</span> → DNS Query <code>www.corrierelocale.it</code> → <code>192.168.40.11</code></div>
    <div class="trace-line"><span class="hop">[2] Router-ISP (203.0.113.2)</span> → Link FTTH <code>/30</code> → <span class="hop">Router-Giornale (203.0.113.1)</span> → Trunk 802.1Q</div>
    <div class="trace-line"><span class="hop">[3] Server-WebDB (192.168.40.10:80)</span> → <span class="ok">HTTP 200 OK</span> · Pagina <code>index.html</code> + <code>abbonati.html</code> ricevuta!</div>
  `;
});

/* ---------- Slide 7: 5-Protocol Live Traffic Simulator ---------- */
const svcTiles = Array.from(document.querySelectorAll('.svc-tile'));
const svcTraceEl = document.getElementById('svcTrace');
const svcTraceTitle = document.getElementById('svcTraceTitle');

const PROTO_LOGS = {
  dhcp: {
    title: 'TRACCIA LIVE · DHCP (UDP 67/68)',
    lines: [
      '<span class="hop">[DISCOVER]</span> PC-G01 (VLAN 20) → SW-Giornalisti1 → SW-Core → <code>Router-Giornale G0/0/0.20</code>',
      '<span class="hop">[OFFER / ACK]</span> Pool <code>VLAN20_GIORNALISTI</code> assegna IP <code>192.168.20.11/24</code>',
      '<span class="ok">[OK]</span> Default Gateway <code>192.168.20.1</code> · DNS Server <code>192.168.40.11</code> configurati automaticamente.',
    ],
  },
  dns: {
    title: 'TRACCIA LIVE · DNS (UDP/TCP 53)',
    lines: [
      '<span class="hop">[QUERY]</span> PC-G01 (192.168.20.11) → SW-Core → <code>Server-Servizi (192.168.40.11:53)</code>',
      '<span class="hop">[LOOKUP]</span> Record A <code>www.corrierelocale.it</code> · CNAME <code>smtp/pop → mail.corrierelocale.it</code>',
      '<span class="ok">[ANSWER]</span> Risolto in <code>192.168.40.10</code> (WebDB) / <code>192.168.40.11</code> (Servizi) in 1.2 ms.',
    ],
  },
  web: {
    title: 'TRACCIA LIVE · WEB & DB (TCP 80/443)',
    lines: [
      '<span class="hop">[GET /]</span> PC-Abbonato-Ext (198.51.100.10) → WAN <code>/30</code> → Router-Giornale → <code>Server-WebDB (.40.10)</code>',
      '<span class="hop">[PORTALE]</span> Caricata sintesi pubblica (<code>index.html</code>) + area autenticata <code>abbonati.html</code>',
      '<span class="ok">[200 OK]</span> Risposta servita correttamente sia da rete interna che da Internet.',
    ],
  },
  mail: {
    title: 'TRACCIA LIVE · EMAIL (SMTP 25 / POP3 110)',
    lines: [
      '<span class="hop">[SMTP TX]</span> PC-Direttore (<code>direttore@corrierelocale.it</code>) → SW-Dir-Red → <code>Server-Servizi (.40.11:25)</code>',
      '<span class="hop">[MAILBOX]</span> Messaggio archiviato per <code>redattore1@corrierelocale.it</code>',
      '<span class="ok">[POP3 RX]</span> PC-Red1 (VLAN 30) scarica la mail su porta 110 — consegna verificata!',
    ],
  },
  ftp: {
    title: 'TRACCIA LIVE · FTP REDAZIONE (TCP 20/21)',
    lines: [
      '<span class="hop">[AUTH]</span> PC-Red1 → <code>ftp.corrierelocale.it (192.168.40.11:21)</code> · Utente <code>redazione</code>',
      '<span class="hop">[ACL RUOLI]</span> <code>redazione/direttore</code> = <code>RWDNL</code> · <code>giornalista</code> = <code>RWNL</code> (no delete!)',
      '<span class="ok">[226 OK]</span> Upload bozze &amp; foto completato in sicurezza logica.',
    ],
  },
};

svcTiles.forEach((tile) => {
  tile.addEventListener('click', () => {
    const proto = tile.dataset.proto;
    svcTiles.forEach((t) => t.classList.toggle('is-running', t === tile));
    net3d.runProtocol(proto);
    const info = PROTO_LOGS[proto];
    if (info && svcTraceEl) {
      svcTraceTitle.textContent = info.title;
      svcTraceEl.innerHTML = info.lines.map((l) => `<div class="trace-line">${l}</div>`).join('');
    }
  });
});

/* ---------- Slide 8: Roadmap Phase Switcher (Oggi / Marzo / Pasqua) ---------- */
const phaseBtns = Array.from(document.querySelectorAll('.phase-btn'));
const roadmapCards = Array.from(document.querySelectorAll('.roadmap-card'));

function selectPhase(phase) {
  phaseBtns.forEach((b) => b.classList.toggle('active', b.dataset.phase === phase));
  net3d.setPhase(phase);

  roadmapCards.forEach((card) => {
    const target = card.dataset.phaseCard;
    card.classList.remove('is-emphasized', 'is-muted');
    if (phase === 'oggi') {
      if (target === 'base') card.classList.add('is-emphasized');
    } else if (phase === 'marzo') {
      if (target === 'marzo') card.classList.add('is-emphasized');
      if (target === 'pasqua') card.classList.add('is-muted');
    } else if (phase === 'pasqua') {
      if (target === 'pasqua' || target === 'marzo') card.classList.add('is-emphasized');
    }
  });
}

phaseBtns.forEach((btn) => {
  btn.addEventListener('click', () => selectPhase(btn.dataset.phase));
});

/* ---------- Slide 9: Interactive Verification Checklist + Cisco IOS CLI ---------- */
const checkItems = Array.from(document.querySelectorAll('.check-item'));
const checkProgressBadge = document.getElementById('checkProgressBadge');

function updateCheckBadge() {
  const done = checkItems.filter((i) => i.classList.contains('is-done')).length;
  if (checkProgressBadge) {
    checkProgressBadge.textContent = `${done} / ${checkItems.length} verificati`;
  }
}

checkItems.forEach((item) => {
  item.addEventListener('click', () => {
    const nowDone = item.classList.toggle('is-done');
    const numEl = item.querySelector('.check-num');
    if (numEl) numEl.textContent = nowDone ? '✓' : item.dataset.step;
    if (nowDone && item.dataset.verifyProto) {
      net3d.runProtocol(item.dataset.verifyProto);
    }
    updateCheckBadge();
  });
});

const CLI_SNIPPETS = {
  router: `! Router-Giornale (Cisco ISR 4331) — Verifica ROAS, DHCP & WAN
Router-Giornale# show ip interface brief
! G0/0/0.10 (192.168.10.1) | .20 (.20.1) | .30 (.30.1) | .40 (.40.1)
! G0/0/1    (203.0.113.1/30 -> Router-ISP 203.0.113.2)

Router-Giornale# show ip dhcp binding
Router-Giornale# show ip route static
! S* 0.0.0.0/0 [1/0] via 203.0.113.2`,

  switch: `! SW-Core & Switch Access (Catalyst 2960-24TT) — VLAN & Trunk 802.1Q
SW-Core# show vlan brief
! VLAN 10 Direzione | VLAN 20 Giornalisti | VLAN 30 Redattori | VLAN 40 Server

SW-Core# show interfaces trunk
! G0/1 -> Router-Giornale | Fa0/22 -> SW-Dir-Red | Fa0/23-24 -> SW-Giornalisti1/2

SW-Giornalisti1# show spanning-tree summary
! spanning-tree portfast attivo su Fa0/1-16 per rilascio DHCP istantaneo`,

  tests: `! Comandi rapidi dal Prompt dei PC in Packet Tracer (progetto_rete_giornale.pkt)
PC-G01> ipconfig /all
! Verifica DHCP: IP 192.168.20.x | GW 192.168.20.1 | DNS 192.168.40.11

PC-Abbonato-Ext> ping 192.168.40.10
PC-Abbonato-Ext> nslookup www.corrierelocale.it

PC-Red1> ftp ftp.corrierelocale.it
! User: redazione | Pass: red123  -->  ftp> dir`,
};

const cliPre = document.getElementById('cliCode');
const cliTabs = Array.from(document.querySelectorAll('.cli-tab'));
const cliCopyBtn = document.getElementById('cliCopyBtn');

cliTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    cliTabs.forEach((t) => t.classList.toggle('active', t === tab));
    cliPre.textContent = CLI_SNIPPETS[tab.dataset.cli] || '';
  });
});

cliCopyBtn?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(cliPre.textContent);
    cliCopyBtn.textContent = 'Copiato ✓';
    setTimeout(() => { cliCopyBtn.textContent = 'Copia'; }, 1400);
  } catch {
    cliCopyBtn.textContent = 'Errore';
  }
});

/* ---------- Keyboard & Touch Navigation ---------- */
document.addEventListener('keydown', (e) => {
  if (schemaDialog?.open) return;

  if (e.key === 'Escape' && isInspect) {
    toggleInspect(false);
    return;
  }

  if (e.key === '3') {
    toggleInspect();
    return;
  }

  if (isInspect) return;

  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'SUMMARY') {
      if (e.key === ' ') return;
    }
    e.preventDefault();
    showSlide(current + 1);
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    showSlide(current - 1);
  } else if (e.key === 'Home') {
    showSlide(0);
  } else if (e.key === 'End') {
    showSlide(slides.length - 1);
  } else if (e.key.toLowerCase() === 'f') {
    fsBtn.click();
  }
});

let touchStartX = 0;
document.addEventListener('touchstart', (e) => {
  if (isInspect || schemaDialog?.open) return;
  touchStartX = e.changedTouches[0].screenX;
}, { passive: true });

document.addEventListener('touchend', (e) => {
  if (isInspect || schemaDialog?.open) return;
  const dx = e.changedTouches[0].screenX - touchStartX;
  if (Math.abs(dx) > 55) showSlide(current + (dx < 0 ? 1 : -1));
}, { passive: true });

/* ---------- Boot from URL hash ---------- */
const match = location.hash.match(/^#slide-(\d+)$/);
showSlide(match ? parseInt(match[1], 10) - 1 : 0);
