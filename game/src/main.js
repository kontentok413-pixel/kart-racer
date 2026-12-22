// Main entry point & game loop for Solar Ridge — Mirage Grand Prix.
import { computeAiControls } from './ai.js';
import { createAudio } from './audio.js';
import { buildDemoScene } from './demo.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { createItemState, stepItems, useItem } from './items.js';
import { createKarts, resolveKartCollisions, stepKart, updateStandings } from './physics.js';
import { createRenderer } from './renderer.js';
import { createRng, pickOne, randRange } from './rng.js';
import { buildTrack, TRACK_DEFS } from './tracks.js';
import { createUi } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const renderer = createRenderer();
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const demoFlag = params.get('demo') === '1';
const seedParam = Number(params.get('seed') ?? '1') || 1;
const trackParam = params.get('track') || TRACK_DEFS[0].id;

let width = 1280;
let height = 720;
let dpr = Math.min(2, window.devicePixelRatio || 1);

const rng = createRng(seedParam + 91);

const state = {
  track: buildTrack(trackParam),
  karts: [],
  standings: [],
  player: null,
  itemState: createItemState(),
  skids: [],
  particles: [],
  confetti: [],
  camera: { x: 1200, y: 1460, zoom: 1 },
  mode: 'title',       // title | countdown | racing | paused | finish
  raceTime: 0,
  countdownValue: 3.4,
  lastCountdownBeep: 4,
  callout: null,
  time: 0,
  staticShot: false,
  attractMode: demoFlag,
};

function resetRace(trackId = state.track.id, toMode = 'countdown') {
  state.track = buildTrack(trackId);
  state.karts = createKarts(state.track);
  state.player = state.karts.find((k) => k.isPlayer) ?? state.karts[0];
  state.standings = updateStandings(state.karts);
  state.itemState = createItemState();
  state.skids = [];
  state.particles = [];
  state.confetti = [];
  state.raceTime = 0;
  state.countdownValue = 3.2;
  state.lastCountdownBeep = 4;
  state.callout = null;
  state.mode = toMode;
  state.staticShot = false;
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
  state.camera.zoom = toMode === 'title' ? 0.72 : 1.0;
  ui.setMode(toMode === 'countdown' || toMode === 'racing' ? 'racing' : toMode);
  ui.announce(`Race on ${state.track.name}`);
}

const ui = createUi({
  onSelectTrack: (trackId) => {
    resetRace(trackId, 'title');
  },
  onStartRace: (trackId) => {
    audio.unlock();
    state.attractMode = false;
    resetRace(trackId, 'countdown');
  },
  onResume: () => {
    if (state.mode === 'paused') {
      state.mode = state.countdownValue > 0 ? 'countdown' : 'racing';
      ui.setMode('racing');
    }
  },
  onRestart: () => {
    audio.unlock();
    state.attractMode = false;
    resetRace(state.track.id, 'countdown');
  },
  onMenu: () => {
    state.attractMode = false;
    resetRace(state.track.id, 'title');
  },
  onPause: () => {
    if (state.mode === 'racing' || state.mode === 'countdown') {
      state.mode = 'paused';
      ui.setMode('paused');
    } else if (state.mode === 'paused') {
      state.mode = state.countdownValue > 0 ? 'countdown' : 'racing';
      ui.setMode('racing');
    }
  },
  onMute: () => {
    audio.unlock();
    audio.setMuted(!audio.isMuted());
    ui.syncMute(audio.isMuted());
  },
  onSetMuted: (muted) => {
    audio.unlock();
    audio.setMuted(muted);
    ui.syncMute(audio.isMuted());
  },
  onToggleMouse: () => {
    input.setMouseSteer(!input.isMouseSteer());
    ui.syncMouse(input.isMouseSteer());
  },
  onSetMouse: (enabled) => {
    input.setMouseSteer(enabled);
    ui.syncMouse(input.isMouseSteer());
  },
});

const input = createInput(canvas, {
  onMute: () => {
    audio.setMuted(!audio.isMuted());
    ui.syncMute(audio.isMuted());
  },
  onPause: () => {
    if (state.mode === 'racing' || state.mode === 'countdown') {
      state.mode = 'paused';
      ui.setMode('paused');
    } else if (state.mode === 'paused') {
      state.mode = state.countdownValue > 0 ? 'countdown' : 'racing';
      ui.setMode('racing');
    }
  },
  onRestart: () => {
    if (state.mode !== 'title') {
      resetRace(state.track.id, 'countdown');
    }
  },
  onUserGesture: () => audio.unlock(),
});

function handleEvents(events) {
  for (const ev of events) {
    const isPlayer = ev.kart?.isPlayer;
    if (ev.type === 'pickup') {
      if (isPlayer) {
        audio.playPickup();
        state.callout = { text: ev.item ? `GOT ${ev.item.toUpperCase()}!` : 'BONUS BOOST!', color: '#FFD60A', timer: 1.1 };
      }
      spawnBurst(ev.crate.x, ev.crate.y, '#22D3EE', 10);
    } else if (ev.type === 'boost-pad' || ev.type === 'mini-turbo' || (ev.type === 'item-use' && ev.item === 'solarFlare')) {
      if (isPlayer) {
        audio.playBoost();
        state.callout = { text: ev.type === 'mini-turbo' ? 'MINI-TURBO!' : 'SOLAR BOOST!', color: '#22D3EE', timer: 1.0 };
      }
      spawnBurst(ev.kart.x, ev.kart.y, '#FFD60A', 12);
    } else if (ev.type === 'spin-out') {
      if (isPlayer) {
        audio.playSpin();
        state.callout = { text: 'SPUN OUT!', color: '#FF5450', timer: 1.1 };
      }
      spawnBurst(ev.kart.x, ev.kart.y, '#84CC16', 14);
    } else if (ev.type === 'shield-break') {
      if (isPlayer) {
        audio.playShieldBreak();
        state.callout = { text: 'BLOCKED!', color: '#7DD3FC', timer: 0.9 };
      }
      spawnBurst(ev.kart.x, ev.kart.y, '#7DD3FC', 12);
    } else if (ev.type === 'bump' && (ev.a?.isPlayer || ev.b?.isPlayer)) {
      audio.playBump();
    } else if (ev.type === 'lap' && isPlayer) {
      audio.playLap();
      state.callout = {
        text: ev.lap === state.track.totalLaps ? 'FINAL LAP!' : `LAP ${ev.lap} / ${state.track.totalLaps}`,
        color: '#FFD60A',
        timer: 1.7,
      };
    } else if (ev.type === 'finish' && isPlayer) {
      state.standings = updateStandings(state.karts);
      audio.playVictory(ev.kart.rank === 1);
      spawnConfetti(ev.kart.x, ev.kart.y, 110);
      state.mode = 'finish';
      ui.showResults(state.standings, state.track, ev.kart.rank);
      ui.announce(`Finished ${ev.kart.rank} of ${state.karts.length}`);
    }
  }
}

function spawnBurst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = randRange(rng, 0, Math.PI * 2);
    const spd = randRange(rng, 60, 210);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: randRange(rng, 3, 7),
      color,
      life: randRange(rng, 0.25, 0.55),
      maxLife: 0.55,
    });
  }
}

function spawnConfetti(cx, cy, count) {
  const colors = ['#FFD60A', '#22D3EE', '#FF4D5A', '#22C55E', '#A855F7', '#FFFFFF'];
  for (let i = 0; i < count; i++) {
    state.confetti.push({
      x: cx + randRange(rng, -240, 240),
      y: cy + randRange(rng, -180, 180),
      vx: randRange(rng, -60, 60),
      vy: randRange(rng, -40, 80),
      w: randRange(rng, 7, 13),
      h: randRange(rng, 4, 8),
      rot: randRange(rng, 0, Math.PI * 2),
      vrot: randRange(rng, -5, 5),
      color: pickOne(rng, colors),
    });
  }
}

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function update(dt) {
  if (state.staticShot || state.mode === 'paused') {
    audio.updateEngine(0, false, false, false);
    return;
  }

  state.time += dt;
  if (state.callout && state.callout.timer > 0) {
    state.callout.timer = Math.max(0, state.callout.timer - dt);
  }

  const events = [];

  if (state.mode === 'countdown') {
    state.countdownValue -= dt;
    const step = Math.ceil(state.countdownValue);
    if (step < state.lastCountdownBeep && step >= 1 && step <= 3) {
      state.lastCountdownBeep = step;
      audio.playCountdown(false);
    }
    if (state.countdownValue <= 0) {
      state.countdownValue = 0;
      state.mode = 'racing';
      audio.playCountdown(true);
      state.callout = { text: 'GO!', color: '#4ADE80', timer: 0.9 };
    }
  } else if (state.mode === 'racing' || state.mode === 'title' || state.mode === 'finish') {
    if (state.mode === 'racing') state.raceTime += dt;

    const playerControls = (state.mode === 'racing' && !state.attractMode)
      ? input.read()
      : computeAiControls(state.player, state.track, state.karts, state.itemState, state.player, dt, events);

    if (playerControls.useItem && state.mode === 'racing' && !state.attractMode) {
      useItem(state.player, state.itemState, state.karts, events);
    }

    for (const kart of state.karts) {
      const ctrl = kart.isPlayer
        ? playerControls
        : computeAiControls(kart, state.track, state.karts, state.itemState, state.player, dt, events);
      const prevX = kart.x;
      const prevY = kart.y;
      stepKart(kart, ctrl, state.track, state.raceTime, dt, events);

      // Leave skid marks while drifting or on sand
      if ((kart.drifting || kart.surface === 'sand') && kart.speed > 130) {
        kart.skidCooldown -= dt;
        if (kart.skidCooldown <= 0) {
          kart.skidCooldown = 0.03;
          const rx = -Math.sin(kart.angle);
          const ry = Math.cos(kart.angle);
          for (const side of [-12, 12]) {
            state.skids.push({
              x1: prevX + rx * side,
              y1: prevY + ry * side,
              x2: kart.x + rx * side,
              y2: kart.y + ry * side,
              color: kart.surface === 'sand' ? 'rgba(130, 82, 34, 0.32)' : 'rgba(18, 22, 34, 0.36)',
              width: kart.drifting ? 4.5 : 4,
              alpha: 0.36,
            });
          }
          if (state.skids.length > 320) state.skids.splice(0, state.skids.length - 320);
        }
      }

      // Drift sparks & sand dust particles
      if (kart.drifting && kart.driftTier > 0) {
        const sparkCols = ['#FDE047', '#F59E0B', '#22D3EE', '#FFFFFF'];
        state.particles.push({
          x: kart.x - Math.cos(kart.angle) * 20 + randRange(rng, -10, 10),
          y: kart.y - Math.sin(kart.angle) * 20 + randRange(rng, -10, 10),
          vx: randRange(rng, -40, 40),
          vy: randRange(rng, -40, 40),
          size: 3 + kart.driftTier * 1.1,
          color: sparkCols[kart.driftTier],
          life: 0.28,
          maxLife: 0.28,
        });
      } else if (kart.surface === 'sand' && kart.speed > 90) {
        state.particles.push({
          x: kart.x - Math.cos(kart.angle) * 18,
          y: kart.y - Math.sin(kart.angle) * 18,
          vx: randRange(rng, -25, 25),
          vy: randRange(rng, -25, 25),
          size: randRange(rng, 4, 8),
          color: '#F3D29C',
          life: 0.42,
          maxLife: 0.42,
        });
      }
    }

    resolveKartCollisions(state.karts, events);
    stepItems(state.track, state.karts, state.itemState, rng, dt, events);
    state.standings = updateStandings(state.karts);
    handleEvents(events);
  }

  // Update particles & confetti
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += (p.vx ?? 0) * dt;
    p.y += (p.vy ?? 0) * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (const c of state.confetti) {
    c.x += (c.vx ?? 0) * dt;
    c.y += (c.vy ?? 0) * dt;
    c.rot += (c.vrot ?? 0) * dt;
  }

  // Smooth chase camera with subtle speed look-ahead
  if (state.mode === 'title') {
    const t = state.time * 0.08;
    const p = state.track.sampleAt(t % 1);
    state.camera.x += (p.x - state.camera.x) * Math.min(1, dt * 2.5);
    state.camera.y += (p.y - state.camera.y) * Math.min(1, dt * 2.5);
    state.camera.zoom += (0.76 - state.camera.zoom) * Math.min(1, dt * 2);
  } else if (state.player) {
    const look = Math.min(105, state.player.speed * 0.16);
    const targetX = state.player.x + Math.cos(state.player.angle) * look;
    const targetY = state.player.y + Math.sin(state.player.angle) * look;
    const targetZoom = state.player.boostTimer > 0 ? 0.90 : 1.0 - Math.min(0.08, state.player.speed / 5000);
    state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 6.5);
    state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 6.5);
    state.camera.zoom += (targetZoom - state.camera.zoom) * Math.min(1, dt * 3.5);
  }

  audio.updateEngine(
    state.player ? state.player.speed / 455 : 0,
    Boolean(state.player?.drifting),
    Boolean(state.player?.boostTimer > 0),
    state.mode === 'racing' && !state.attractMode
  );
}

function render() {
  renderer.renderWorld(ctx, width, height, state);
  drawHud(ctx, width, height, state);
}

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// Deterministic screenshot / demo mode entry
if (shotName) {
  const scene = buildDemoScene(shotName, seedParam, trackParam);
  Object.assign(state, scene);
  state.staticShot = true;
  if (scene.mode === 'finish') {
    ui.showResults(scene.standings, scene.track, scene.player.rank);
  } else if (scene.mode === 'title') {
    ui.setMode('title');
  } else {
    ui.setMode('racing');
  }
  window.__SOLAR_RIDGE_STATE__ = state;
  render();
} else if (demoFlag) {
  resetRace(trackParam, 'racing');
  state.attractMode = true;
  window.__SOLAR_RIDGE_STATE__ = state;
} else {
  resetRace(trackParam, 'title');
  window.__SOLAR_RIDGE_STATE__ = state;
}

requestAnimationFrame(loop);
