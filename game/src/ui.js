// DOM screen overlay controller: title menu, track picker, pause, finish podium table.
import { formatRaceTime, ordinalSuffix } from './hud.js';
import { TRACK_DEFS } from './tracks.js';

export function createUi(callbacks) {
  const titleScreen = document.getElementById('title-screen');
  const pauseScreen = document.getElementById('pause-screen');
  const finishScreen = document.getElementById('finish-screen');
  const hudButtons = document.getElementById('hud-buttons');
  const trackPicker = document.getElementById('track-picker');
  const resultsBody = document.getElementById('results-body');
  const finishTitle = document.getElementById('finish-title');
  const finishBadge = document.getElementById('finish-badge');
  const finishSubtitle = document.getElementById('finish-subtitle');
  const btnMute = document.getElementById('btn-mute');
  const btnSteerMode = document.getElementById('btn-steer-mode');
  const chkMouse = document.getElementById('chk-mouse');
  const chkSound = document.getElementById('chk-sound');
  const statusEl = document.getElementById('status');

  let selectedTrackId = TRACK_DEFS[0].id;

  function renderTrackButtons() {
    trackPicker.innerHTML = '';
    for (const t of TRACK_DEFS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `track-btn${t.id === selectedTrackId ? ' active' : ''}`;
      btn.innerHTML = `<strong>${t.name}</strong><span>${t.tagline}</span>`;
      btn.addEventListener('click', () => {
        selectedTrackId = t.id;
        renderTrackButtons();
        callbacks?.onSelectTrack?.(t.id);
      });
      trackPicker.appendChild(btn);
    }
  }
  renderTrackButtons();

  document.getElementById('btn-play')?.addEventListener('click', () => callbacks?.onStartRace?.(selectedTrackId));
  document.getElementById('btn-resume')?.addEventListener('click', () => callbacks?.onResume?.());
  document.getElementById('btn-pause-restart')?.addEventListener('click', () => callbacks?.onRestart?.());
  document.getElementById('btn-pause-menu')?.addEventListener('click', () => callbacks?.onMenu?.());
  document.getElementById('btn-race-again')?.addEventListener('click', () => callbacks?.onRestart?.());
  document.getElementById('btn-next-track')?.addEventListener('click', () => {
    const idx = TRACK_DEFS.findIndex((t) => t.id === selectedTrackId);
    selectedTrackId = TRACK_DEFS[(idx + 1) % TRACK_DEFS.length].id;
    renderTrackButtons();
    callbacks?.onStartRace?.(selectedTrackId);
  });
  document.getElementById('btn-finish-menu')?.addEventListener('click', () => callbacks?.onMenu?.());

  document.getElementById('btn-pause')?.addEventListener('click', () => callbacks?.onPause?.());
  btnMute?.addEventListener('click', () => callbacks?.onMute?.());
  btnSteerMode?.addEventListener('click', () => callbacks?.onToggleMouse?.());
  chkMouse?.addEventListener('change', () => callbacks?.onSetMouse?.(chkMouse.checked));
  chkSound?.addEventListener('change', () => callbacks?.onSetMuted?.(!chkSound.checked));

  function setMode(mode) {
    titleScreen?.classList.toggle('hidden', mode !== 'title');
    pauseScreen?.classList.toggle('hidden', mode !== 'paused');
    finishScreen?.classList.toggle('hidden', mode !== 'finish');
    hudButtons?.classList.toggle('hidden', mode === 'title');
  }

  function showResults(standings, track, playerRank) {
    if (finishBadge) finishBadge.textContent = playerRank === 1 ? 'Victory!' : 'Race Complete';
    if (finishTitle) finishTitle.textContent = `${playerRank}${ordinalSuffix(playerRank)} PLACE`;
    if (finishSubtitle) finishSubtitle.textContent = `${track.name} • ${track.totalLaps} Laps`;

    const winTime = standings[0]?.finishTime ?? 0;
    resultsBody.innerHTML = '';
    for (const k of standings) {
      const tr = document.createElement('tr');
      if (k.isPlayer) tr.className = 'player-row';
      const timeText = k.finished ? formatRaceTime(k.finishTime) : 'Racing';
      const gap = k.rank === 1 || !k.finished ? '—' : `+${(k.finishTime - winTime).toFixed(2)}s`;
      const best = k.bestLapTime ? formatRaceTime(k.bestLapTime) : '—';
      tr.innerHTML = `
        <td>${k.rank}${ordinalSuffix(k.rank)}</td>
        <td><span class="racer-dot" style="background:${k.color}"></span>${k.name}${k.isPlayer ? ' (You)' : ''}</td>
        <td>${timeText}</td>
        <td>${gap}</td>
        <td>${best}</td>`;
      resultsBody.appendChild(tr);
    }
    setMode('finish');
  }

  function syncMute(muted) {
    if (btnMute) btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    if (chkSound) chkSound.checked = !muted;
  }

  function syncMouse(enabled) {
    if (btnSteerMode) btnSteerMode.textContent = enabled ? 'MOUSE' : 'KEYS';
    if (chkMouse) chkMouse.checked = enabled;
  }

  function announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  return {
    setMode,
    showResults,
    syncMute,
    syncMouse,
    announce,
    getSelectedTrack: () => selectedTrackId,
    setSelectedTrack: (id) => {
      selectedTrackId = id;
      renderTrackButtons();
    },
  };
}
