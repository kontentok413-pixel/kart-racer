// Deterministic seeded demo / screenshot scene builder using the real track and kart state.
import { createItemState } from './items.js';
import { createKarts, updateStandings } from './physics.js';
import { createRng, pickOne, randRange } from './rng.js';
import { buildTrack } from './tracks.js';

function placeKartAt(kart, track, s, lat, speed, opts = {}) {
  const p = track.sampleAt(s);
  kart.x = p.x + p.nx * lat;
  kart.y = p.y + p.ny * lat;
  kart.angle = p.angle + (opts.angleOffset ?? 0);
  kart.s = ((s % 1) + 1) % 1;
  kart.trackIdx = Math.floor(kart.s * track.samples.length) % track.samples.length;
  kart.speed = speed;
  kart.vx = Math.cos(kart.angle) * speed;
  kart.vy = Math.sin(kart.angle) * speed;
  kart.steerAngle = opts.steerAngle ?? 0;
  kart.drifting = Boolean(opts.drifting);
  kart.driftTier = opts.driftTier ?? 0;
  kart.driftCharge = opts.driftCharge ?? 0;
  kart.boostTimer = opts.boostTimer ?? 0;
  kart.boostStrength = opts.boostStrength ?? 0;
  kart.shieldTimer = opts.shieldTimer ?? 0;
  kart.item = opts.item ?? null;
  kart.lap = opts.lap ?? 1;
  kart.progress = opts.progress ?? (kart.lap - 1) + kart.s;
  kart.finished = Boolean(opts.finished);
  kart.finishTime = opts.finishTime ?? null;
  kart.bestLapTime = opts.bestLapTime ?? null;
  kart.surface = opts.surface ?? 'road';
}

function addSkidArc(skids, track, sStart, sEnd, lat, color = 'rgba(18, 22, 34, 0.42)', width = 5) {
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const a = track.sampleAt(sStart + ((sEnd - sStart) * i) / steps);
    const b = track.sampleAt(sStart + ((sEnd - sStart) * (i + 1)) / steps);
    for (const tire of [-12, 12]) {
      skids.push({
        x1: a.x + a.nx * (lat + tire),
        y1: a.y + a.ny * (lat + tire),
        x2: b.x + b.nx * (lat + tire),
        y2: b.y + b.ny * (lat + tire),
        color,
        width,
        alpha: 0.42,
      });
    }
  }
}

export function buildDemoScene(sceneName = 'race', seed = 1, trackId = 'mirage-canyon') {
  const rng = createRng(seed);
  const track = buildTrack(trackId);
  const karts = createKarts(track);
  const itemState = createItemState();
  const skids = [];
  const particles = [];
  const confetti = [];
  const byId = Object.fromEntries(karts.map((k) => [k.id, k]));
  const player = byId.nova;

  let mode = 'racing';
  let raceTime = 0;
  let countdownValue = 0;
  let callout = null;
  let camera = { x: player.x, y: player.y, zoom: 1 };
  let time = 1.4;

  if (sceneName === 'grid') {
    mode = 'countdown';
    raceTime = 0;
    countdownValue = 1.7;
    camera = { x: 840, y: 1365, zoom: 1.15 };
    // Ensure clean starting lineup order
    const order = ['kira', 'vex', 'mina', 'nova', 'taro', 'sol'];
    order.forEach((id, idx) => {
      const slot = track.startGrid[idx];
      const k = byId[id];
      k.x = slot.x;
      k.y = slot.y;
      k.angle = slot.angle;
      k.s = slot.s;
      k.lap = 1;
      k.progress = slot.s - 1;
      k.rank = idx + 1;
      k.speed = 0;
      k.vx = 0;
      k.vy = 0;
      k.item = null;
    });
    // Exhaust warm-up puffs behind grid karts
    for (const k of karts) {
      for (let i = 0; i < 4; i++) {
        particles.push({
          x: k.x - Math.cos(k.angle) * (24 + i * 7),
          y: k.y - Math.sin(k.angle) * (24 + i * 7) + randRange(rng, -5, 5),
          size: 4 + i * 1.5,
          color: '#FFF8EB',
          life: 0.45 - i * 0.08,
          maxLife: 0.5,
        });
      }
    }
  } else if (sceneName === 'item') {
    mode = 'racing';
    raceTime = 24.16;
    time = 2.6;
    // Focus directly on Oasis shortcut entry & turquoise lagoon hairpin (s = 0.58..0.68)!
    placeKartAt(byId.nova, track, 0.625, -24, 515, {
      lap: 2, angleOffset: -0.28, drifting: true, driftTier: 2, driftCharge: 1.65,
      shieldTimer: 4.5, item: 'solarFlare', steerAngle: -0.32, progress: 1.625,
    });
    // Sol taking the Oasis Boardwalk shortcut right over the turquoise lagoon!
    const scMid = track.shortcut.samples[Math.floor(track.shortcut.samples.length * 0.34)];
    byId.sol.x = scMid.x;
    byId.sol.y = scMid.y;
    byId.sol.angle = scMid.angle;
    byId.sol.s = 0.642;
    byId.sol.lap = 2;
    byId.sol.progress = 1.615;
    byId.sol.surface = 'shortcut';
    byId.sol.speed = 505;
    byId.sol.boostTimer = 0.8;

    placeKartAt(byId.kira, track, 0.602, 34, 455, { lap: 2, item: 'cactusBurr', progress: 1.602 });
    placeKartAt(byId.vex, track, 0.578, -18, 465, { lap: 2, boostTimer: 0.4, progress: 1.578 });
    placeKartAt(byId.mina, track, 0.652, 42, 440, { lap: 2, drifting: true, driftTier: 1, angleOffset: -0.20, progress: 1.592 });
    placeKartAt(byId.taro, track, 0.558, 28, 445, { lap: 2, progress: 1.558 });

    // Expanding Dust Pulse ring behind Nova
    const pulsePt = track.sampleAt(0.606);
    itemState.pulses.push({
      id: 'demo-pulse', ownerId: 'nova',
      x: pulsePt.x, y: pulsePt.y,
      radius: 130, maxRadius: 270, life: 0.34, maxLife: 0.65, hitIds: new Set(['nova']),
    });
    // Homing Comet Bolt streaking forward toward Mina
    const cometStart = track.sampleAt(0.632);
    const cometEnd = track.sampleAt(0.648);
    const trail = [];
    for (let i = 0; i <= 8; i++) {
      const f = i / 8;
      trail.push({
        x: cometStart.x + (cometEnd.x - cometStart.x) * f + cometStart.nx * 14,
        y: cometStart.y + (cometEnd.y - cometStart.y) * f + cometStart.ny * 14,
      });
    }
    itemState.projectiles.push({
      id: 'demo-comet', ownerId: 'nova', targetId: 'mina',
      x: trail[trail.length - 1].x, y: trail[trail.length - 1].y,
      angle: Math.atan2(cometEnd.y - cometStart.y, cometEnd.x - cometStart.x),
      speed: 760, radius: 12, life: 3.1, trail,
    });
    // Cactus Burr placed on hairpin line
    const burrPt = track.sampleAt(0.67);
    itemState.hazards.push({
      id: 'demo-burr', type: 'cactusBurr', ownerId: 'kira',
      x: burrPt.x + burrPt.nx * -22, y: burrPt.y + burrPt.ny * -22,
      radius: 15, safeTimer: 0, life: 22, spin: 0.6,
    });

    addSkidArc(skids, track, 0.59, 0.628, -24, 'rgba(18, 22, 34, 0.45)', 5);
    addSkidArc(skids, track, 0.62, 0.652, 42, 'rgba(24, 28, 40, 0.38)', 4.5);

    // Drift sparks around Nova's rear wheels
    for (let i = 0; i < 20; i++) {
      particles.push({
        x: byId.nova.x + Math.cos(byId.nova.angle + Math.PI) * randRange(rng, 16, 48) + randRange(rng, -18, 18),
        y: byId.nova.y + Math.sin(byId.nova.angle + Math.PI) * randRange(rng, 16, 48) + randRange(rng, -18, 18),
        size: randRange(rng, 3, 7),
        color: pickOne(rng, ['#22D3EE', '#67E8F9', '#FFD60A', '#FFFFFF']),
        life: randRange(rng, 0.25, 0.6),
        maxLife: 0.6,
      });
    }
    callout = { text: 'OASIS SHORTCUT AHEAD!', color: '#22D3EE', timer: 1.5 };
    camera = { x: 1030, y: 525, zoom: 0.94 };
  } else if (sceneName === 'finish') {
    mode = 'finish';
    raceTime = 38.64;
    time = 3.2;
    placeKartAt(byId.nova, track, 0.032, -8, 460, {
      lap: 3, finished: true, finishTime: 38.64, bestLapTime: 12.18, boostTimer: 0.9, progress: 12.9,
    });
    placeKartAt(byId.kira, track, 0.008, 34, 430, {
      lap: 3, finished: true, finishTime: 39.21, bestLapTime: 12.44, progress: 12.82,
    });
    placeKartAt(byId.vex, track, 0.992, -36, 420, {
      lap: 3, finished: true, finishTime: 39.78, bestLapTime: 12.69, progress: 12.75,
    });
    placeKartAt(byId.mina, track, 0.975, 28, 415, {
      lap: 3, finished: true, finishTime: 40.35, bestLapTime: 12.85, progress: 12.66,
    });
    placeKartAt(byId.sol, track, 0.958, -28, 405, {
      lap: 3, finished: true, finishTime: 40.92, bestLapTime: 13.08, progress: 12.58,
    });
    placeKartAt(byId.taro, track, 0.942, 16, 395, {
      lap: 3, finished: true, finishTime: 41.54, bestLapTime: 13.31, progress: 12.49,
    });

    const sp = track.samples[0];
    const confColors = ['#FFD60A', '#22D3EE', '#FF4D5A', '#22C55E', '#A855F7', '#FFFFFF'];
    for (let i = 0; i < 110; i++) {
      confetti.push({
        x: sp.x + randRange(rng, -260, 260),
        y: sp.y + randRange(rng, -190, 190),
        w: randRange(rng, 7, 13),
        h: randRange(rng, 4, 8),
        rot: randRange(rng, 0, Math.PI * 2),
        color: pickOne(rng, confColors),
      });
    }
    camera = { x: sp.x + 25, y: sp.y - 210, zoom: 0.96 };
  } else {
    // 'race' — flagship COVER shot: dramatic mid-race pack curving through Solar Array + boost pad + item crates!
    mode = 'racing';
    raceTime = 18.42;
    time = 1.9;
    placeKartAt(byId.kira, track, 0.172, 22, 470, { lap: 2, item: 'prismDome', shieldTimer: 3.5 });
    placeKartAt(byId.nova, track, 0.146, -18, 608, {
      lap: 2, boostTimer: 1.25, boostStrength: 215, item: 'cometBolt',
    });
    placeKartAt(byId.mina, track, 0.125, 42, 452, {
      lap: 2, drifting: true, driftTier: 2, driftCharge: 1.7, angleOffset: -0.22,
    });
    placeKartAt(byId.vex, track, 0.108, -42, 442, { lap: 2 });
    placeKartAt(byId.sol, track, 0.088, 12, 438, { lap: 2 });
    placeKartAt(byId.taro, track, 0.072, -16, 430, { lap: 2 });

    // Cactus Burr dropped behind Kira on the inside racing line
    const burrPt = track.sampleAt(0.16);
    itemState.hazards.push({
      id: 'cover-burr', type: 'cactusBurr', ownerId: 'kira',
      x: burrPt.x + burrPt.nx * 36, y: burrPt.y + burrPt.ny * 36,
      radius: 15, safeTimer: 0, life: 20, spin: 0.4,
    });

    // Dramatic boost wake & drift sparks
    addSkidArc(skids, track, 0.095, 0.128, 42, 'rgba(18, 22, 34, 0.45)', 5);
    addSkidArc(skids, track, 0.118, 0.145, -18, 'rgba(34, 211, 238, 0.36)', 6);

    for (let i = 0; i < 28; i++) {
      particles.push({
        x: byId.nova.x - Math.cos(byId.nova.angle) * randRange(rng, 22, 86) + randRange(rng, -16, 16),
        y: byId.nova.y - Math.sin(byId.nova.angle) * randRange(rng, 22, 86) + randRange(rng, -16, 16),
        size: randRange(rng, 4, 11),
        color: pickOne(rng, ['#22D3EE', '#67E8F9', '#FFD60A', '#FEF08A']),
        life: randRange(rng, 0.25, 0.65),
        maxLife: 0.65,
      });
    }
    for (let i = 0; i < 14; i++) {
      particles.push({
        x: byId.mina.x - Math.cos(byId.mina.angle) * randRange(rng, 16, 46) + randRange(rng, -12, 12),
        y: byId.mina.y - Math.sin(byId.mina.angle) * randRange(rng, 16, 46) + randRange(rng, -12, 12),
        size: randRange(rng, 3, 6),
        color: pickOne(rng, ['#FDE047', '#F59E0B', '#FFFFFF']),
        life: randRange(rng, 0.2, 0.5),
        maxLife: 0.5,
      });
    }
    callout = { text: 'SOLAR FLARE BOOST!', color: '#22D3EE', timer: 1.4 };
    const focus = track.sampleAt(0.145);
    camera = { x: focus.x + 25, y: focus.y - 45, zoom: 1.02 };
  }

  const standings = updateStandings(karts);
  return {
    track,
    karts,
    standings,
    player,
    itemState,
    skids,
    particles,
    confetti,
    camera,
    mode,
    raceTime,
    countdownValue,
    callout,
    time,
    sceneName,
  };
}
