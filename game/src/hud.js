import { TOTAL_LAPS } from './config.js';
import { CARS } from './cars.js';
import { buildTrack, TRACKS } from './tracks.js';

function formatTime(sec) {
  if (sec === null || !Number.isFinite(sec)) return '--:--.--';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
}

function buildTrackSvgPath(trackDef) {
  const built = buildTrack(trackDef);
  const b = built.bounds;
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  let d = '';
  for (let i = 0; i < built.sampleCount; i += 8) {
    const sp = built.samples[i];
    const x = (((sp.x - b.minX) / w) * 180 + 10).toFixed(1);
    const y = (((sp.y - b.minY) / h) * 80 + 10).toFixed(1);
    d += i === 0 ? `M${x},${y}` : `L${x},${y}`;
  }
  return `${d}Z`;
}

function drawMinimap(ctx, track, cars) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  const b = track.bounds;
  const spanX = b.maxX - b.minX;
  const spanY = b.maxY - b.minY;
  const pad = 12;
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
  const offX = (w - spanX * scale) * 0.5 - b.minX * scale;
  const offY = (h - spanY * scale) * 0.5 - b.minY * scale;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < track.sampleCount; i += 6) {
    const sp = track.samples[i];
    const x = sp.x * scale + offX;
    const y = sp.y * scale + offY;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const sf = track.samples[0];
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(sf.x * scale + offX - 3, sf.y * scale + offY - 3, 6, 6);

  const ordered = [...cars].sort((a, b) => (a.isPlayer ? 1 : b.isPlayer ? -1 : 0));
  for (let i = 0; i < ordered.length; i += 1) {
    const c = ordered[i];
    const cx = c.x * scale + offX;
    const cy = c.y * scale + offY;
    if (c.isPlayer) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.38)';
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = c.isPlayer ? '#f59e0b' : c.livery.primary;
    ctx.beginPath();
    ctx.arc(cx, cy, c.isPlayer ? 4.3 : 3.0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function createHud(callbacks) {
  const el = {
    hudLayer: document.getElementById('hud-layer'),
    pos: document.getElementById('hud-pos'),
    lap: document.getElementById('hud-lap'),
    lapTime: document.getElementById('hud-lap-time'),
    bestLap: document.getElementById('hud-best-lap'),
    delta: document.getElementById('hud-delta'),
    trackName: document.getElementById('hud-track-name'),
    cornerWarning: document.getElementById('corner-warning'),
    minimap: document.getElementById('minimap-canvas').getContext('2d'),
    speed: document.getElementById('hud-speed'),
    gear: document.getElementById('hud-gear'),
    rpmFill: document.getElementById('hud-rpm-fill'),
    boostFill: document.getElementById('hud-boost-fill'),
    calloutCard: document.getElementById('callout-card'),
    calloutLabel: document.getElementById('callout-label'),
    calloutValue: document.getElementById('callout-value'),
    toast: document.getElementById('toast-banner'),
    btnCam: document.getElementById('btn-cam'),
    btnMute: document.getElementById('btn-mute'),
    menuOverlay: document.getElementById('menu-overlay'),
    pauseOverlay: document.getElementById('pause-overlay'),
    finishOverlay: document.getElementById('finish-overlay'),
    trackGrid: document.getElementById('track-grid'),
    carGrid: document.getElementById('car-grid'),
    modeGp: document.getElementById('mode-gp'),
    modeTt: document.getElementById('mode-tt'),
    finishTrackLabel: document.getElementById('finish-track-label'),
    finishHeadline: document.getElementById('finish-headline'),
    finishStats: document.getElementById('finish-stats'),
    resultsBody: document.getElementById('results-body'),
  };

  let selectedTrack = TRACKS[0].id;
  let selectedCar = CARS[0].id;
  let selectedMode = 'gp';

  const trackCards = new Map();
  for (const t of TRACKS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pick-card';
    const pathD = buildTrackSvgPath(t);
    btn.innerHTML = `
      <svg class="track-preview" viewBox="0 0 200 100">
        <path d="${pathD}" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="10" stroke-linejoin="round" />
        <path d="${pathD}" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linejoin="round" />
      </svg>
      <div class="pick-title">${t.name}</div>
      <div class="pick-sub">${t.subtitle}</div>
    `;
    btn.addEventListener('click', () => {
      selectedTrack = t.id;
      syncSelection();
      callbacks.onPreviewChange?.(selectedTrack, selectedCar);
    });
    el.trackGrid.appendChild(btn);
    trackCards.set(t.id, btn);
  }

  const carCards = new Map();
  for (const c of CARS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pick-card';
    btn.innerHTML = `
      <div class="pick-title" style="display:flex;align-items:center;justify-content:space-between;">
        <span>${c.name}</span>
        <span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${c.primary};border:2px solid ${c.secondary};"></span>
      </div>
      <div class="pick-sub">${c.category}</div>
      <div class="stat-bars">
        <div class="stat-row"><span>SPD</span><div class="stat-track"><div class="stat-fill" style="width:${c.stats.speed}%;background:${c.primary}"></div></div></div>
        <div class="stat-row"><span>GRP</span><div class="stat-track"><div class="stat-fill" style="width:${c.stats.handling}%;background:#22d3ee"></div></div></div>
        <div class="stat-row"><span>DRF</span><div class="stat-track"><div class="stat-fill" style="width:${c.stats.drift}%;background:#f59e0b"></div></div></div>
      </div>
    `;
    btn.addEventListener('click', () => {
      selectedCar = c.id;
      syncSelection();
      callbacks.onPreviewChange?.(selectedTrack, selectedCar);
    });
    el.carGrid.appendChild(btn);
    carCards.set(c.id, btn);
  }

  function syncSelection() {
    for (const [id, card] of trackCards) card.classList.toggle('selected', id === selectedTrack);
    for (const [id, card] of carCards) card.classList.toggle('selected', id === selectedCar);
    el.modeGp.classList.toggle('selected', selectedMode === 'gp');
    el.modeTt.classList.toggle('selected', selectedMode === 'timetrial');
  }
  syncSelection();

  el.modeGp.addEventListener('click', () => {
    selectedMode = 'gp';
    syncSelection();
  });
  el.modeTt.addEventListener('click', () => {
    selectedMode = 'timetrial';
    syncSelection();
  });

  document.getElementById('btn-race').addEventListener('click', () => {
    callbacks.onStart(selectedTrack, selectedCar, selectedMode);
  });
  document.getElementById('btn-resume').addEventListener('click', () => callbacks.onResume());
  document.getElementById('btn-restart-pause').addEventListener('click', () => callbacks.onRestart());
  document.getElementById('btn-garage-pause').addEventListener('click', () => callbacks.onGarage());
  document.getElementById('btn-rematch').addEventListener('click', () => callbacks.onRestart());
  document.getElementById('btn-garage-finish').addEventListener('click', () => callbacks.onGarage());
  document.getElementById('btn-next-track').addEventListener('click', () => {
    const idx = TRACKS.findIndex((t) => t.id === selectedTrack);
    selectedTrack = TRACKS[(idx + 1) % TRACKS.length].id;
    syncSelection();
    callbacks.onStart(selectedTrack, selectedCar, selectedMode);
  });
  el.btnCam.addEventListener('click', () => callbacks.onCycleCam());
  el.btnMute.addEventListener('click', () => callbacks.onToggleMute());

  let lastFinishedRender = null;

  return {
    getSelection: () => ({ trackId: selectedTrack, carId: selectedCar, raceMode: selectedMode }),
    update(race, muted, camMode) {
      el.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
      el.btnCam.textContent = `CAM: ${camMode.toUpperCase()}`;
      el.menuOverlay.classList.toggle('hidden', race.mode !== 'menu');
      el.pauseOverlay.classList.toggle('hidden', race.mode !== 'paused');
      el.finishOverlay.classList.toggle('hidden', race.mode !== 'finished');
      el.hudLayer.classList.toggle('hidden', race.mode === 'menu');

      if (race.mode === 'menu') return;

      const p = race.player;
      const pos = race.standings.indexOf(p) + 1;
      el.pos.textContent = String(pos);
      el.lap.textContent = String(Math.min(TOTAL_LAPS, p.lap));
      el.lapTime.textContent = formatTime(race.raceTime);
      el.bestLap.textContent = `BEST ${formatTime(p.bestLap)}`;
      el.trackName.textContent = race.track.def.name.toUpperCase();

      const d = race.deltaSeconds;
      const ahead = d >= 0;
      el.delta.textContent = race.raceMode === 'timetrial' ? 'TIME TRIAL' : `GAP ${ahead ? '-' : '+'}${Math.abs(d).toFixed(1)}s`;
      el.delta.classList.toggle('ahead', ahead);

      el.speed.textContent = String(p.kmh);
      el.gear.textContent = String(p.gear);
      el.rpmFill.style.width = `${Math.round(Math.max(8, Math.min(100, p.rpm * 100)))}%`;
      el.boostFill.style.width = `${Math.round(p.boostCharge)}%`;

      drawMinimap(el.minimap, race.track, race.cars);

      if (race.cornerWarning) {
        el.cornerWarning.textContent = `${race.cornerWarning.dir < 0 ? '◄' : '►'} ${race.cornerWarning.label}`;
        el.cornerWarning.classList.remove('hidden');
      } else {
        el.cornerWarning.classList.add('hidden');
      }

      if (race.mode === 'countdown') {
        el.calloutCard.classList.remove('hidden');
        const sweet = race.launchRpm >= 0.56 && race.launchRpm <= 0.86;
        el.calloutLabel.textContent = 'LAUNCH RPM';
        el.calloutValue.textContent = sweet ? 'SWEET SPOT' : `${Math.round(race.launchRpm * 8500)}`;
      } else if (p.drifting && p.driftScore > 15) {
        el.calloutCard.classList.remove('hidden');
        el.calloutLabel.textContent = `DRIFT · x${p.driftMult.toFixed(1)}`;
        el.calloutValue.textContent = `+${Math.round(p.driftScore * p.driftMult)}`;
      } else {
        el.calloutCard.classList.add('hidden');
      }

      if (race.toastText) {
        el.toast.textContent = race.toastText;
        el.toast.classList.remove('hidden');
      } else {
        el.toast.classList.add('hidden');
      }

      if (race.mode === 'finished' && lastFinishedRender !== race) {
        lastFinishedRender = race;
        const ord = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'][pos - 1] ?? `${pos}TH`;
        el.finishTrackLabel.textContent = `${race.track.def.name.toUpperCase()} · ${TOTAL_LAPS} LAPS`;
        el.finishHeadline.textContent = pos === 1 ? '1ST PLACE — VICTORY' : `${ord} PLACE FINISH`;
        el.finishStats.innerHTML = `
          <div class="finish-stat-pill">TOTAL TIME<b>${formatTime(p.finishTime)}</b></div>
          <div class="finish-stat-pill">BEST LAP<b>${formatTime(p.bestLap)}</b></div>
          <div class="finish-stat-pill">DRIFT PTS<b>${p.totalDriftScore}</b></div>
        `;
        const winTime = race.standings[0].finishTime ?? race.raceTime;
        el.resultsBody.innerHTML = race.standings
          .map((c, idx) => {
            const gapStr = idx === 0 ? formatTime(c.finishTime) : `+${Math.max(0.12, (c.finishTime ?? race.raceTime) - winTime).toFixed(2)}s`;
            return `<tr class="${c.isPlayer ? 'player-row' : ''}">
              <td class="mono">${idx + 1}</td>
              <td>${c.driverName}</td>
              <td>${c.def.name}</td>
              <td class="mono">${gapStr}</td>
            </tr>`;
          })
          .join('');
      }
    },
  };
}
