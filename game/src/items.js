// Original Solar Ridge items, comeback odds, deployed hazards, homing bolts, and shockwaves.
import { applyHazardHit, BOOST_SPEED_BONUS, KART_RADIUS, triggerBoost } from './physics.js';
import { pickOne } from './rng.js';

export const ITEM_TYPES = {
  solarFlare: {
    id: 'solarFlare',
    name: 'Solar Flare',
    short: 'FLARE',
    color: '#22D3EE',
    accent: '#FFD60A',
    description: 'High-speed solar turbo burst',
  },
  prismDome: {
    id: 'prismDome',
    name: 'Prism Dome',
    short: 'DOME',
    color: '#38BDF8',
    accent: '#E0F2FE',
    description: 'Blocks one hit & deflects rivals',
  },
  cactusBurr: {
    id: 'cactusBurr',
    name: 'Cactus Burr',
    short: 'BURR',
    color: '#84CC16',
    accent: '#EA580C',
    description: 'Prickly trap dropped behind you',
  },
  dustPulse: {
    id: 'dustPulse',
    name: 'Dust Pulse',
    short: 'PULSE',
    color: '#F59E0B',
    accent: '#FEF3C7',
    description: 'Shockwave slows nearby rivals',
  },
  cometBolt: {
    id: 'cometBolt',
    name: 'Comet Bolt',
    short: 'COMET',
    color: '#FB7185',
    accent: '#FDE047',
    description: 'Seeks the kart ahead along the track',
  },
};

export function rollItemForRank(rank, rng) {
  if (rank === 1) {
    return pickOne(rng, ['cactusBurr', 'cactusBurr', 'prismDome', 'dustPulse']);
  }
  if (rank === 2 || rank === 3) {
    return pickOne(rng, ['solarFlare', 'prismDome', 'cometBolt', 'cactusBurr', 'dustPulse']);
  }
  // Comeback-weighted odds for 4th-6th place
  return pickOne(rng, ['solarFlare', 'solarFlare', 'cometBolt', 'cometBolt', 'dustPulse', 'prismDome']);
}

export function createItemState() {
  return {
    hazards: [],     // Cactus Burrs sitting on the track
    projectiles: [], // Homing Comet Bolts
    pulses: [],      // Expanding Dust Pulse rings
    nextId: 1,
  };
}

export function useItem(kart, itemState, allKarts, events) {
  if (!kart.item) return false;
  const item = kart.item;
  kart.item = null;

  if (item === 'solarFlare') {
    triggerBoost(kart, 1.55, BOOST_SPEED_BONUS + 45, 'solarFlare');
    events?.push({ type: 'item-use', kart, item });
    return true;
  }

  if (item === 'prismDome') {
    kart.shieldTimer = 6.5;
    events?.push({ type: 'item-use', kart, item });
    return true;
  }

  if (item === 'cactusBurr') {
    const backX = kart.x - Math.cos(kart.angle) * (KART_RADIUS + 20);
    const backY = kart.y - Math.sin(kart.angle) * (KART_RADIUS + 20);
    itemState.hazards.push({
      id: `burr-${itemState.nextId++}`,
      type: 'cactusBurr',
      ownerId: kart.id,
      x: backX,
      y: backY,
      radius: 15,
      safeTimer: 0.75,
      life: 26,
      spin: 0,
    });
    events?.push({ type: 'item-use', kart, item });
    return true;
  }

  if (item === 'dustPulse') {
    itemState.pulses.push({
      id: `pulse-${itemState.nextId++}`,
      ownerId: kart.id,
      x: kart.x,
      y: kart.y,
      radius: 26,
      maxRadius: 270,
      life: 0.65,
      maxLife: 0.65,
      hitIds: new Set([kart.id]),
    });
    events?.push({ type: 'item-use', kart, item });
    return true;
  }

  if (item === 'cometBolt') {
    // Pick kart directly ahead in standings
    const target = allKarts.find((k) => k.rank === kart.rank - 1 && !k.finished)
      ?? allKarts.find((k) => k.id !== kart.id && !k.finished)
      ?? null;
    itemState.projectiles.push({
      id: `comet-${itemState.nextId++}`,
      ownerId: kart.id,
      targetId: target ? target.id : null,
      x: kart.x + Math.cos(kart.angle) * 28,
      y: kart.y + Math.sin(kart.angle) * 28,
      vx: Math.cos(kart.angle) * 760,
      vy: Math.sin(kart.angle) * 760,
      angle: kart.angle,
      speed: 760,
      radius: 12,
      life: 4.5,
      trail: [],
    });
    events?.push({ type: 'item-use', kart, item });
    return true;
  }

  return false;
}

export function stepItems(track, karts, itemState, rng, dt, events) {
  // Update crate respawn timers and pickups
  for (const crate of track.itemCrates) {
    crate.phase += dt * 3.1;
    if (crate.respawnTimer > 0) {
      crate.respawnTimer = Math.max(0, crate.respawnTimer - dt);
      continue;
    }
    for (const kart of karts) {
      if (kart.finished) continue;
      if (Math.hypot(kart.x - crate.x, kart.y - crate.y) < KART_RADIUS + 18) {
        crate.respawnTimer = 4.2;
        if (!kart.item) {
          kart.item = rollItemForRank(kart.rank, rng);
          kart.itemFlash = 0.55;
        } else {
          // Already carrying an item? Grant a tiny solar spark burst as a reward!
          triggerBoost(kart, 0.35, 90, 'crate-bonus');
        }
        events?.push({ type: 'pickup', kart, crate, item: kart.item });
        break;
      }
    }
  }

  // Update hazards (Cactus Burrs)
  for (let i = itemState.hazards.length - 1; i >= 0; i--) {
    const h = itemState.hazards[i];
    h.life -= dt;
    h.spin += dt * 1.4;
    if (h.safeTimer > 0) h.safeTimer = Math.max(0, h.safeTimer - dt);
    if (h.life <= 0) {
      itemState.hazards.splice(i, 1);
      continue;
    }
    for (const kart of karts) {
      if (h.ownerId === kart.id && h.safeTimer > 0) continue;
      if (Math.hypot(kart.x - h.x, kart.y - h.y) < KART_RADIUS + h.radius - 2) {
        applyHazardHit(kart, events, 'cactusBurr');
        itemState.hazards.splice(i, 1);
        break;
      }
    }
  }

  // Update homing Comet Bolts
  for (let i = itemState.projectiles.length - 1; i >= 0; i--) {
    const p = itemState.projectiles[i];
    p.life -= dt;
    if (p.life <= 0) {
      itemState.projectiles.splice(i, 1);
      continue;
    }
    const target = karts.find((k) => k.id === p.targetId && !k.finished);
    if (target) {
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const desired = Math.atan2(dy, dx);
      let diff = desired - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.angle += Math.max(-5.2 * dt, Math.min(5.2 * dt, diff));
    }
    p.vx = Math.cos(p.angle) * p.speed;
    p.vy = Math.sin(p.angle) * p.speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 10) p.trail.shift();

    let hit = false;
    for (const kart of karts) {
      if (kart.id === p.ownerId && p.life > 4.0) continue;
      if (Math.hypot(kart.x - p.x, kart.y - p.y) < KART_RADIUS + p.radius) {
        applyHazardHit(kart, events, 'cometBolt');
        hit = true;
        break;
      }
    }
    if (hit) itemState.projectiles.splice(i, 1);
  }

  // Update Dust Pulses
  for (let i = itemState.pulses.length - 1; i >= 0; i--) {
    const pulse = itemState.pulses[i];
    pulse.life -= dt;
    const progress = 1 - Math.max(0, pulse.life / pulse.maxLife);
    pulse.radius = 26 + progress * (pulse.maxRadius - 26);

    // Clear nearby burrs
    for (let j = itemState.hazards.length - 1; j >= 0; j--) {
      const h = itemState.hazards[j];
      if (Math.hypot(h.x - pulse.x, h.y - pulse.y) <= pulse.radius + 10) {
        itemState.hazards.splice(j, 1);
      }
    }
    // Briefly slow rival karts touched by the wave
    for (const kart of karts) {
      if (pulse.hitIds.has(kart.id)) continue;
      if (Math.hypot(kart.x - pulse.x, kart.y - pulse.y) <= pulse.radius) {
        pulse.hitIds.add(kart.id);
        if (kart.shieldTimer > 0) {
          kart.shieldTimer = 0;
          events?.push({ type: 'shield-break', kart, cause: 'dustPulse' });
        } else {
          kart.slowTimer = 1.65;
          events?.push({ type: 'pulse-hit', kart });
        }
      }
    }

    if (pulse.life <= 0) itemState.pulses.splice(i, 1);
  }
}
