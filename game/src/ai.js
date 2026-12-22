// Distinct AI racer steering, drift cornering, shortcut decisions, hazard evasion, and item use.
import { normalizeAngle } from './tracks.js';
import { useItem } from './items.js';

export function computeAiControls(kart, track, allKarts, itemState, playerKart, dt, events) {
  kart.aiLaneTimer -= dt;
  if (kart.aiLaneTimer <= 0) {
    kart.aiLaneTimer = 1.6 + (kart.id.charCodeAt(0) % 5) * 0.4;
    const spread = track.roadHalfWidth * 0.52;
    const phase = Math.sin((kart.s * 12 + kart.id.charCodeAt(0)) * 1.1);
    kart.aiLaneOffset = phase * spread;
  }

  // Decide whether to aim for the oasis shortcut
  const nearEntry = Math.abs(kart.s - track.shortcut.entryS) < 0.055;
  const onShortcut = kart.surface === 'shortcut';
  let targetX;
  let targetY;
  let cornerSeverity = 0;

  if ((kart.aiWantsShortcut && nearEntry) || onShortcut) {
    const sc = track.nearestShortcut(kart.x, kart.y);
    const lookIdx = Math.min(track.shortcut.samples.length - 1, sc.index + 5);
    const p = track.shortcut.samples[lookIdx];
    targetX = p.x;
    targetY = p.y;
    cornerSeverity = 0.25;
  } else {
    const lookAheadSteps = 12;
    const sampleCount = track.samples.length;
    const lookIdx = (kart.trackIdx + lookAheadSteps) % sampleCount;
    const p = track.samples[lookIdx];
    targetX = p.x + p.nx * kart.aiLaneOffset;
    targetY = p.y + p.ny * kart.aiLaneOffset;
    cornerSeverity = Math.abs(p.curvature);

    // Dodge cactus burrs directly ahead
    for (const h of itemState.hazards) {
      const dx = h.x - kart.x;
      const dy = h.y - kart.y;
      const d = Math.hypot(dx, dy);
      if (d < 130) {
        const angToH = Math.atan2(dy, dx);
        if (Math.abs(normalizeAngle(angToH - kart.angle)) < 0.55) {
          const dodgeSide = (kart.aiLaneOffset >= 0 ? -1 : 1) * 58;
          targetX = p.x + p.nx * dodgeSide;
          targetY = p.y + p.ny * dodgeSide;
        }
      }
    }
  }

  const desiredAngle = Math.atan2(targetY - kart.y, targetX - kart.x);
  const angleError = normalizeAngle(desiredAngle - kart.angle);
  const steer = Math.max(-1, Math.min(1, angleError * 2.4));

  // Gentle rubber-banding keeps packs exciting without cheating overtly
  let throttle = 0.96;
  if (playerKart && !kart.isPlayer) {
    const gap = kart.progress - playerKart.progress;
    if (gap > 0.35) throttle = 0.87;
    else if (gap > 0.18) throttle = 0.92;
    else if (gap < -0.22) throttle = 1.03;
  }
  // Personality bias
  if (kart.style === 'balanced') throttle += 0.01;
  if (kart.style === 'apex') throttle += 0.025;
  if (kart.style === 'drifter' && cornerSeverity > 0.4) throttle += 0.02;

  const drift = cornerSeverity > 0.48 && Math.abs(angleError) > 0.22 && kart.speed > 260;

  // Smart item firing
  if (kart.item) {
    kart.aiItemDelay -= dt;
    if (kart.aiItemDelay <= 0) {
      const shouldFire =
        kart.item === 'solarFlare' ||
        kart.item === 'prismDome' ||
        (kart.item === 'cactusBurr' && kart.rank <= 4) ||
        (kart.item === 'cometBolt' && kart.rank > 1) ||
        (kart.item === 'dustPulse' && allKarts.some((k) => k.id !== kart.id && Math.hypot(k.x - kart.x, k.y - kart.y) < 230));
      if (shouldFire) {
        useItem(kart, itemState, allKarts, events);
        kart.aiItemDelay = 1.1 + (kart.id.charCodeAt(1) % 4) * 0.35;
      }
    }
  }

  return {
    throttle: Math.min(1.04, throttle),
    brake: cornerSeverity > 0.95 && Math.abs(angleError) > 0.85 ? 0.35 : 0,
    steer,
    drift,
    useItem: false,
  };
}
