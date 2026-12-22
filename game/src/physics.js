// Arcade kart physics, drift mini-turbo, surface friction, collisions, and lap/rank logic.
import { DRIVER_ROSTER, normalizeAngle } from './tracks.js';

export const MAX_BASE_SPEED = 455;
export const BOOST_SPEED_BONUS = 215;
export const KART_RADIUS = 19;

export function createKarts(track, seedPlayers = DRIVER_ROSTER) {
  return seedPlayers.map((driver, i) => {
    // Player starts near the rear-middle of the grid (P4) for immediate thrilling overtakes,
    // while grid screenshot shows all 6 karts neatly arranged.
    const gridOrder = [1, 2, 3, 0, 4, 5];
    const slotIdx = gridOrder.indexOf(i);
    const slot = track.startGrid[slotIdx >= 0 ? slotIdx : i];
    return {
      id: driver.id,
      name: driver.name,
      color: driver.color,
      accent: driver.accent,
      helmet: driver.helmet,
      visor: driver.visor,
      style: driver.style,
      isPlayer: driver.isPlayer,
      x: slot.x,
      y: slot.y,
      vx: 0,
      vy: 0,
      angle: slot.angle,
      speed: 0,
      steerAngle: 0,
      drifting: false,
      driftDir: 0,
      driftCharge: 0,       // 0..3.0s
      driftTier: 0,         // 0 none, 1 amber, 2 cyan, 3 solar white
      boostTimer: 0,
      boostStrength: 0,
      shieldTimer: 0,
      slowTimer: 0,
      spinTimer: 0,
      spinVisual: 0,
      invulnTimer: 0,
      item: null,
      itemFlash: 0,
      surface: 'road',      // road | shortcut | sand
      trackIdx: Math.floor(slot.s * track.samples.length) % track.samples.length,
      s: slot.s,
      lap: 1,
      sectorMask: 0,        // bits 0..2 for ordered checkpoint verification
      maxProgress: slot.s - 1, // negative while behind start line
      progress: slot.s - 1,
      rank: slotIdx + 1,
      wrongWay: false,
      lapStartTime: 0,
      bestLapTime: null,
      finishTime: null,
      finished: false,
      finishOrder: 0,
      skidCooldown: 0,
      aiLaneOffset: (slotIdx % 2 === 0 ? -1 : 1) * 18,
      aiLaneTimer: 1.5 + i * 0.4,
      aiItemDelay: 0.8 + i * 0.3,
      aiWantsShortcut: driver.style === 'shortcut' || driver.style === 'apex',
    };
  });
}

export function stepKart(kart, controls, track, raceTime, dt, events) {
  // Handle cooldowns
  if (kart.invulnTimer > 0) kart.invulnTimer = Math.max(0, kart.invulnTimer - dt);
  if (kart.itemFlash > 0) kart.itemFlash = Math.max(0, kart.itemFlash - dt);
  if (kart.slowTimer > 0) kart.slowTimer = Math.max(0, kart.slowTimer - dt);
  if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
  if (kart.boostTimer > 0) {
    kart.boostTimer = Math.max(0, kart.boostTimer - dt);
    if (kart.boostTimer === 0) kart.boostStrength = 0;
  }

  // Handle single crisp spin-out from hazards
  if (kart.spinTimer > 0) {
    kart.spinTimer = Math.max(0, kart.spinTimer - dt);
    kart.spinVisual += dt * Math.PI * 5.2;
    kart.vx *= Math.pow(0.08, dt);
    kart.vy *= Math.pow(0.08, dt);
    kart.x += kart.vx * dt;
    kart.y += kart.vy * dt;
    kart.drifting = false;
    kart.driftCharge = 0;
    kart.driftTier = 0;
    if (kart.spinTimer === 0) {
      kart.spinVisual = 0;
    }
    constrainToTrack(kart, track, dt);
    updateProgress(kart, track, raceTime, events);
    kart.speed = Math.hypot(kart.vx, kart.vy);
    return;
  }

  // Determine surface under kart
  const main = track.nearestMain(kart.x, kart.y, kart.trackIdx);
  const sc = track.nearestShortcut(kart.x, kart.y);
  const onMain = main.dist <= track.roadHalfWidth + 6;
  const onShortcut = sc.dist <= track.shortcut.halfWidth + 6;
  kart.surface = onShortcut ? 'shortcut' : onMain ? 'road' : 'sand';
  kart.trackIdx = main.index;

  const fx = Math.cos(kart.angle);
  const fy = Math.sin(kart.angle);
  const rx = -fy;
  const ry = fx;

  let forwardSpeed = kart.vx * fx + kart.vy * fy;
  let lateralSpeed = kart.vx * rx + kart.vy * ry;

  // Drift engagement & mini-turbo charge
  const wantsDrift = controls.drift && forwardSpeed > 180 && (Math.abs(controls.steer) > 0.08 || kart.drifting);
  if (wantsDrift && !kart.drifting) {
    kart.drifting = true;
    kart.driftDir = Math.sign(controls.steer) || 1;
    kart.driftCharge = 0;
    kart.driftTier = 0;
  } else if (!controls.drift && kart.drifting) {
    if (kart.driftTier > 0) {
      const durations = [0, 0.55, 0.95, 1.45];
      const strengths = [0, 125, 175, 225];
      triggerBoost(kart, durations[kart.driftTier], strengths[kart.driftTier], 'drift');
      events?.push({ type: 'mini-turbo', kart, tier: kart.driftTier });
    }
    kart.drifting = false;
    kart.driftDir = 0;
    kart.driftCharge = 0;
    kart.driftTier = 0;
  }

  if (kart.drifting) {
    const intoTurn = controls.steer * kart.driftDir > 0 ? 1.45 : 0.72;
    kart.driftCharge = Math.min(3.2, kart.driftCharge + dt * intoTurn);
    const prevTier = kart.driftTier;
    kart.driftTier = kart.driftCharge >= 2.2 ? 3 : kart.driftCharge >= 1.25 ? 2 : kart.driftCharge >= 0.55 ? 1 : 0;
    if (kart.driftTier > prevTier) {
      events?.push({ type: 'drift-tier', kart, tier: kart.driftTier });
    }
  }

  // Steering angular rate
  kart.steerAngle = controls.steer * 0.42;
  const speedRatio = Math.min(1, Math.abs(forwardSpeed) / 260);
  const reverseSign = forwardSpeed < -15 ? -1 : 1;
  if (kart.drifting) {
    const driftSteer = kart.driftDir * 0.85 + controls.steer * 0.65;
    kart.angle = normalizeAngle(kart.angle + driftSteer * 2.15 * dt);
  } else {
    kart.angle = normalizeAngle(kart.angle + controls.steer * 2.65 * speedRatio * reverseSign * dt);
  }

  // Speed ceiling based on surface, boost, and slow debuffs
  const baseCap = kart.surface === 'road'
    ? MAX_BASE_SPEED
    : kart.surface === 'shortcut'
      ? MAX_BASE_SPEED * 0.98
      : (kart.boostTimer > 0 ? MAX_BASE_SPEED * 0.95 : MAX_BASE_SPEED * 0.62);
  const topSpeed = (baseCap + kart.boostStrength) * (kart.slowTimer > 0 ? 0.68 : 1);

  const accel = kart.boostTimer > 0 ? 820 : (kart.surface === 'sand' ? 300 : 490);
  if (controls.throttle > 0) {
    forwardSpeed += accel * controls.throttle * dt;
  }
  if (controls.brake > 0) {
    if (forwardSpeed > 25) {
      forwardSpeed -= 640 * controls.brake * dt;
    } else {
      forwardSpeed -= 240 * controls.brake * dt;
    }
  }

  // Natural rolling drag
  const drag = kart.surface === 'sand' && kart.boostTimer <= 0 ? 2.4 : 0.72;
  forwardSpeed *= Math.max(0, 1 - drag * dt);
  if (forwardSpeed > topSpeed) {
    forwardSpeed += (topSpeed - forwardSpeed) * Math.min(1, dt * 6.5);
  }
  if (forwardSpeed < -150) forwardSpeed = -150;

  // Lateral grip (slippy while drifting, tight on road)
  const lateralGrip = kart.drifting ? 3.2 : (kart.surface === 'sand' ? 5.5 : 9.4);
  lateralSpeed *= Math.max(0, 1 - Math.min(1, lateralGrip * dt));

  const nfx = Math.cos(kart.angle);
  const nfy = Math.sin(kart.angle);
  const nrx = -nfy;
  const nry = nfx;
  kart.vx = nfx * forwardSpeed + nrx * lateralSpeed;
  kart.vy = nfy * forwardSpeed + nry * lateralSpeed;

  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;

  // Boost pad detection
  for (const pad of track.boostPads) {
    const dx = kart.x - pad.x;
    const dy = kart.y - pad.y;
    const dist = Math.hypot(dx, dy);
    if (dist < pad.length * 0.52) {
      if (kart.boostTimer < 0.75) {
        triggerBoost(kart, 1.05, BOOST_SPEED_BONUS, 'pad');
        events?.push({ type: 'boost-pad', kart, pad });
      }
    }
  }

  constrainToTrack(kart, track, dt);
  updateProgress(kart, track, raceTime, events);
  kart.speed = Math.hypot(kart.vx, kart.vy);
}

export function triggerBoost(kart, duration, strength, source = 'item') {
  kart.boostTimer = Math.max(kart.boostTimer, duration);
  kart.boostStrength = Math.max(kart.boostStrength, strength);
  kart.slowTimer = 0;
  kart.itemFlash = 0.25;
  kart.lastBoostSource = source;
}

export function applyHazardHit(kart, events, cause = 'burr') {
  if (kart.invulnTimer > 0 || kart.spinTimer > 0) return false;
  if (kart.shieldTimer > 0) {
    kart.shieldTimer = 0;
    kart.invulnTimer = 0.9;
    events?.push({ type: 'shield-break', kart, cause });
    return false;
  }
  kart.spinTimer = 0.85;
  kart.spinVisual = 0;
  kart.invulnTimer = 1.8;
  kart.boostTimer = 0;
  kart.boostStrength = 0;
  kart.vx *= 0.35;
  kart.vy *= 0.35;
  events?.push({ type: 'spin-out', kart, cause });
  return true;
}

function constrainToTrack(kart, track, dt) {
  const main = track.nearestMain(kart.x, kart.y, kart.trackIdx);
  const sc = track.nearestShortcut(kart.x, kart.y);
  if (sc.dist <= track.shortcut.halfWidth + 24) return;

  const limit = track.barrierOffset;
  if (main.dist > limit) {
    const p = main.point;
    const dx = kart.x - p.x;
    const dy = kart.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    kart.x = p.x + nx * limit;
    kart.y = p.y + ny * limit;
    const dot = kart.vx * nx + kart.vy * ny;
    if (dot > 0) {
      kart.vx -= nx * dot * 1.35;
      kart.vy -= ny * dot * 1.35;
      kart.vx *= Math.pow(0.6, dt * 8);
      kart.vy *= Math.pow(0.6, dt * 8);
    }
  }
}

function updateProgress(kart, track, raceTime, events) {
  const prevS = kart.s;
  const main = track.nearestMain(kart.x, kart.y, kart.trackIdx);
  kart.trackIdx = main.index;
  kart.s = main.s;

  // Ordered checkpoint sectors prevent lap-skip exploits
  if (kart.s > 0.18 && kart.s < 0.42) kart.sectorMask |= 1;
  if (kart.s > 0.42 && kart.s < 0.72) kart.sectorMask |= 2;
  if (kart.s > 0.72 && kart.s < 0.96) kart.sectorMask |= 4;

  // Detect wrong-way travel
  const headingDot = Math.cos(kart.angle) * main.point.tx + Math.sin(kart.angle) * main.point.ty;
  kart.wrongWay = kart.speed > 75 && headingDot < -0.35;

  // Start/finish line crossing
  if (prevS > 0.85 && kart.s < 0.15) {
    if (kart.sectorMask === 7 && !kart.finished) {
      const lapTime = Math.max(0.1, raceTime - kart.lapStartTime);
      if (kart.bestLapTime === null || lapTime < kart.bestLapTime) {
        kart.bestLapTime = lapTime;
      }
      kart.lapStartTime = raceTime;
      kart.sectorMask = 0;

      if (kart.lap >= track.totalLaps) {
        kart.finished = true;
        kart.finishTime = raceTime;
        events?.push({ type: 'finish', kart });
      } else {
        kart.lap += 1;
        events?.push({ type: 'lap', kart, lap: kart.lap });
      }
    }
  }

  // Continuous progress value used for live standings
  let effectiveS = kart.s;
  if (kart.lap === 1 && kart.sectorMask === 0 && kart.s > 0.8) {
    effectiveS = kart.s - 1;
  }
  if (kart.finished) {
    kart.progress = track.totalLaps + 10 - kart.finishTime * 0.001;
  } else {
    kart.progress = (kart.lap - 1) + effectiveS;
  }
}

export function resolveKartCollisions(karts, events) {
  const minDist = KART_RADIUS * 2;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const rel = rvx * nx + rvy * ny;
        if (rel < 0) {
          const impulse = -rel * 0.65;
          a.vx -= nx * impulse;
          a.vy -= ny * impulse;
          b.vx += nx * impulse;
          b.vy += ny * impulse;

          // Shielded kart bumps rival harder
          if (a.shieldTimer > 0 && b.shieldTimer <= 0) {
            b.vx += nx * 120;
            b.vy += ny * 120;
          } else if (b.shieldTimer > 0 && a.shieldTimer <= 0) {
            a.vx -= nx * 120;
            a.vy -= ny * 120;
          }
          events?.push({ type: 'bump', a, b });
        }
      }
    }
  }
}

export function updateStandings(karts) {
  const sorted = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((k, idx) => {
    k.rank = idx + 1;
  });
  return sorted;
}
