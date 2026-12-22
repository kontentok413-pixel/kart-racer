// Rich 2.5D layered canvas renderer for Solar Ridge.
import { drawItemGlyph } from './hud.js';

export function createRenderer() {
  let sandPattern = null;
  let lastPaletteId = null;

  function ensureSandPattern(ctx, track) {
    if (sandPattern && lastPaletteId === track.id) return sandPattern;
    const tile = document.createElement('canvas');
    tile.width = 160;
    tile.height = 160;
    const tctx = tile.getContext('2d');
    tctx.fillStyle = track.palette.sandBase;
    tctx.fillRect(0, 0, 160, 160);
    // Subtle wind-swept diagonal grain streaks
    tctx.fillStyle = track.palette.sandLight;
    tctx.globalAlpha = 0.28;
    for (let y = 0; y < 160; y += 22) {
      tctx.beginPath();
      tctx.ellipse(80, y + 6, 70, 5, 0.08, 0, Math.PI * 2);
      tctx.fill();
    }
    tctx.fillStyle = track.palette.sandDark;
    tctx.globalAlpha = 0.16;
    for (let i = 0; i < 45; i++) {
      const gx = (i * 53) % 160;
      const gy = (i * 97) % 160;
      tctx.fillRect(gx, gy, 3, 2);
    }
    tctx.globalAlpha = 1;
    sandPattern = ctx.createPattern(tile, 'repeat');
    lastPaletteId = track.id;
    return sandPattern;
  }

  function renderWorld(ctx, width, height, state) {
    const { track, karts, itemState, skids, particles, confetti, camera, time } = state;
    const pal = track.palette;

    // Warm desert sky backdrop behind world bounds
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#F5C47A');
    bgGrad.addColorStop(1, '#D39150');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width * 0.5, height * 0.5);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Tiled desert sand texture
    ctx.fillStyle = ensureSandPattern(ctx, track);
    ctx.fillRect(-600, -600, track.worldWidth + 1200, track.worldHeight + 1200);

    // Layered soft dune contours
    for (const d of track.props.dunes) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, d.rx, d.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = d.shade > 0 ? pal.sandLight : pal.sandDark;
      ctx.globalAlpha = 0.24;
      ctx.fill();
      ctx.restore();
    }

    // Turquoise Oasis Lagoon
    drawOasis(ctx, track, time);

    // Solar mirror arrays on the canyon floor
    for (const sp of track.props.solarPanels) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.angle);
      ctx.fillStyle = 'rgba(20, 20, 20, 0.22)';
      ctx.fillRect(-sp.w * 0.5 + 6, -sp.h * 0.5 + 8, sp.w, sp.h);
      ctx.fillStyle = pal.solarPanel;
      ctx.fillRect(-sp.w * 0.5, -sp.h * 0.5, sp.w, sp.h);
      ctx.strokeStyle = pal.solarGlow;
      ctx.lineWidth = 2;
      ctx.strokeRect(-sp.w * 0.5, -sp.h * 0.5, sp.w, sp.h);
      ctx.beginPath();
      ctx.moveTo(0, -sp.h * 0.5);
      ctx.lineTo(0, sp.h * 0.5);
      ctx.moveTo(-sp.w * 0.5, 0);
      ctx.lineTo(sp.w * 0.5, 0);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Main asphalt road, curbs, racing line, and shortcut boardwalk
    drawShortcutBoardwalk(ctx, track);
    drawMainTrack(ctx, track);

    // Boost chevron pads
    for (const pad of track.boostPads) {
      drawBoostPad(ctx, pad, time);
    }

    // Persistent skid marks
    drawSkids(ctx, skids);

    // Dust Pulses on ground
    for (const pulse of itemState.pulses) {
      const alpha = Math.max(0, pulse.life / pulse.maxLife);
      ctx.save();
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 214, 10, ${alpha})`;
      ctx.lineWidth = 14 * alpha + 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, pulse.radius * 0.84, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(34, 211, 238, ${alpha * 0.8})`;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    }

    // Grandstands & pennants
    for (const g of track.grandstands) drawGrandstand(ctx, g);
    for (const pen of track.props.pennants) drawPennant(ctx, pen, time);

    // Extruded canyon mesas
    for (const m of track.props.mesas) drawMesa(ctx, m, pal);

    // Deployed Cactus Burrs
    for (const h of itemState.hazards) drawCactusBurr(ctx, h);

    // Holographic item crates
    for (const crate of track.itemCrates) {
      if (crate.respawnTimer <= 0) drawItemCrate(ctx, crate, time);
    }

    // Homing Comet Bolts
    for (const p of itemState.projectiles) drawCometBolt(ctx, p);

    // Ground-level particles behind karts
    drawParticles(ctx, particles);

    // Sort karts slightly by Y for subtle 2.5D overlap
    const sortedKarts = [...karts].sort((a, b) => a.y - b.y);
    for (const kart of sortedKarts) drawKart(ctx, kart, time);

    // Overhead Start / Finish gantry arch
    drawStartGantry(ctx, track);

    // Trees & spinning wind turbines on top layer
    for (const palm of track.props.palms) drawPalm(ctx, palm, time);
    for (const tb of track.props.turbines) drawTurbine(ctx, tb, time);

    // Confetti in world space around finish line
    for (const c of confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
      ctx.restore();
    }

    ctx.restore();

    // Screen-space speed lines during boost
    const player = state.player;
    if (player && player.boostTimer > 0 && state.mode === 'racing') {
      drawSpeedLines(ctx, width, height, time);
    }

    // Subtle warm sun-vignette for cohesive golden-hour depth
    const vig = ctx.createRadialGradient(width * 0.5, height * 0.5, height * 0.35, width * 0.5, height * 0.5, width * 0.68);
    vig.addColorStop(0, 'rgba(255, 224, 150, 0)');
    vig.addColorStop(1, 'rgba(72, 34, 10, 0.24)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  return { renderWorld };
}

function drawOasis(ctx, track, time) {
  const o = track.oasis;
  const pal = track.palette;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.rotation);

  // Damp shoreline rim
  ctx.beginPath();
  ctx.ellipse(0, 0, o.rx + 22, o.ry + 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#C99B62';
  ctx.fill();

  // Foam ring
  ctx.beginPath();
  ctx.ellipse(0, 0, o.rx + 5, o.ry + 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.waterFoam;
  ctx.fill();

  // Shallow turquoise
  ctx.beginPath();
  ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.waterShallow;
  ctx.fill();

  // Deep center
  ctx.beginPath();
  ctx.ellipse(-10, 6, o.rx * 0.72, o.ry * 0.72, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.waterDeep;
  ctx.fill();

  // Gentle shimmer ripples
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const ry = -o.ry * 0.45 + i * o.ry * 0.28;
    const shift = Math.sin(time * 2 + i * 1.3) * 14;
    ctx.beginPath();
    ctx.moveTo(-40 + shift, ry);
    ctx.lineTo(35 + shift, ry);
    ctx.stroke();
  }
  ctx.restore();
}

function traceClosedSamples(ctx, samples) {
  ctx.beginPath();
  samples.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
}

function drawMainTrack(ctx, track) {
  const pal = track.palette;
  const hw = track.roadHalfWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft outer dirt verge shadow
  traceClosedSamples(ctx, track.samples);
  ctx.strokeStyle = 'rgba(92, 56, 28, 0.25)';
  ctx.lineWidth = (hw + track.shoulderWidth + 14) * 2;
  ctx.stroke();

  // Alternating marigold & ivory racing curbs
  traceClosedSamples(ctx, track.samples);
  ctx.strokeStyle = pal.curbB;
  ctx.lineWidth = (hw + 14) * 2;
  ctx.stroke();

  ctx.save();
  traceClosedSamples(ctx, track.samples);
  ctx.setLineDash([36, 36]);
  ctx.strokeStyle = pal.curbA;
  ctx.lineWidth = (hw + 14) * 2;
  ctx.stroke();
  ctx.restore();

  // Main slate asphalt surface
  traceClosedSamples(ctx, track.samples);
  ctx.strokeStyle = pal.road;
  ctx.lineWidth = hw * 2;
  ctx.stroke();

  // Darker rubbered racing line
  traceClosedSamples(ctx, track.samples);
  ctx.strokeStyle = pal.rubber;
  ctx.lineWidth = hw * 1.05;
  ctx.globalAlpha = 0.45;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Dashed center lane guide
  ctx.save();
  traceClosedSamples(ctx, track.samples);
  ctx.setLineDash([34, 34]);
  ctx.strokeStyle = pal.roadLine;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.52;
  ctx.stroke();
  ctx.restore();

  // Crisp painted road edge lines
  for (const side of [-1, 1]) {
    ctx.beginPath();
    track.samples.forEach((p, i) => {
      const ex = p.x + p.nx * side * (hw - 4);
      const ey = p.y + p.ny * side * (hw - 4);
      if (i === 0) ctx.moveTo(ex, ey);
      else ctx.lineTo(ex, ey);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255, 248, 234, 0.72)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Checkered start/finish strip on asphalt
  const sp = track.samples[0];
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(sp.angle);
  const cols = 3;
  const rows = 12;
  const cellW = 14;
  const cellH = (hw * 2 - 8) / rows;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#FFFFFF' : '#111827';
      ctx.fillRect(-cols * cellW * 0.5 + c * cellW, -hw + 4 + r * cellH, cellW, cellH);
    }
  }
  ctx.restore();

  // Painted starting grid brackets
  for (const slot of track.startGrid) {
    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.rotate(slot.angle);
    ctx.strokeStyle = 'rgba(255, 248, 234, 0.78)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(10, -21);
    ctx.lineTo(24, -21);
    ctx.lineTo(24, 21);
    ctx.lineTo(10, 21);
    ctx.stroke();
    ctx.restore();
  }
}

function drawShortcutBoardwalk(ctx, track) {
  const sc = track.shortcut;
  const pal = track.palette;
  const pts = sc.samples;
  if (!pts.length) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Water drop shadow
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x + 10, p.y + 12) : ctx.lineTo(p.x + 10, p.y + 12)));
  ctx.strokeStyle = 'rgba(6, 52, 68, 0.35)';
  ctx.lineWidth = sc.halfWidth * 2 + 8;
  ctx.stroke();

  // Timber deck edges
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = pal.wood;
  ctx.lineWidth = sc.halfWidth * 2 + 10;
  ctx.stroke();

  // Deck surface
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = pal.woodPlank;
  ctx.lineWidth = sc.halfWidth * 2 - 4;
  ctx.stroke();

  // Plank cross seams
  ctx.strokeStyle = 'rgba(84, 46, 20, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 1; i < pts.length - 1; i += 2) {
    const p = pts[i];
    ctx.beginPath();
    ctx.moveTo(p.x - p.nx * (sc.halfWidth - 2), p.y - p.ny * (sc.halfWidth - 2));
    ctx.lineTo(p.x + p.nx * (sc.halfWidth - 2), p.y + p.ny * (sc.halfWidth - 2));
    ctx.stroke();
  }
  ctx.restore();
}

function drawBoostPad(ctx, pad, time) {
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.rotate(pad.angle);
  const hw = pad.length * 0.5;
  const hh = pad.width * 0.5;
  ctx.fillStyle = '#0E172A';
  ctx.fillRect(-hw, -hh, pad.length, pad.width);
  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 3;
  ctx.strokeRect(-hw, -hh, pad.length, pad.width);

  const pulse = (time * 3.5) % 1;
  for (let i = 0; i < 3; i++) {
    const ox = -hw + 16 + i * 26;
    const glow = (i / 3 + pulse) % 1;
    ctx.beginPath();
    ctx.moveTo(ox - 8, -hh + 8);
    ctx.lineTo(ox + 10, 0);
    ctx.lineTo(ox - 8, hh - 8);
    ctx.strokeStyle = glow > 0.5 ? '#FFD60A' : '#22D3EE';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawItemCrate(ctx, crate, time) {
  const bob = Math.sin(crate.phase + time * 1.4) * 4;
  ctx.save();
  ctx.translate(crate.x, crate.y);

  // Soft shadow on ground
  ctx.beginPath();
  ctx.ellipse(3, 14, 15, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.fill();

  ctx.translate(0, bob);
  ctx.rotate(Math.sin(crate.phase * 0.7) * 0.25);

  // Glowing outer diamond
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.lineTo(21, 0);
  ctx.lineTo(0, 21);
  ctx.lineTo(-21, 0);
  ctx.closePath();
  const grad = ctx.createLinearGradient(-18, -18, 18, 18);
  if (crate.isBonus) {
    grad.addColorStop(0, '#FFD60A');
    grad.addColorStop(1, '#FF4D5A');
  } else {
    grad.addColorStop(0, '#22D3EE');
    grad.addColorStop(0.5, '#A855F7');
    grad.addColorStop(1, '#FFD60A');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '900 20px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 1);
  ctx.restore();
}

function drawCactusBurr(ctx, h) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(4, 7, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(h.spin);
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const r = i % 2 === 0 ? 17 : 9;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = '#84CC16';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#C2410C';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#FEF08A';
  ctx.fill();
  ctx.restore();
}

function drawCometBolt(ctx, p) {
  if (p.trail && p.trail.length > 1) {
    ctx.beginPath();
    p.trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#FB7185';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FEF08A';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
}

function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);

  // Brief invulnerability blink after spin-out
  if (kart.invulnTimer > 0 && kart.spinTimer <= 0 && Math.floor(time * 16) % 2 === 0) {
    ctx.globalAlpha = 0.6;
  }

  // Ground drop shadow
  ctx.save();
  ctx.translate(5, 8);
  ctx.rotate(kart.angle + kart.spinVisual);
  ctx.fillStyle = 'rgba(12, 16, 28, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.rotate(kart.angle + kart.spinVisual);

  // Boost exhaust flames
  if (kart.boostTimer > 0) {
    const flameLen = 18 + Math.sin(time * 42) * 7;
    for (const ey of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(-21, ey - 4);
      ctx.lineTo(-21 - flameLen, ey);
      ctx.lineTo(-21, ey + 4);
      ctx.closePath();
      ctx.fillStyle = '#22D3EE';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-21, ey - 2);
      ctx.lineTo(-21 - flameLen * 0.6, ey);
      ctx.lineTo(-21, ey + 2);
      ctx.closePath();
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
    }
  }

  // Rear tires
  ctx.fillStyle = '#111827';
  ctx.fillRect(-17, -18, 13, 6);
  ctx.fillRect(-17, 12, 13, 6);

  // Steering front tires
  for (const wy of [-15, 15]) {
    ctx.save();
    ctx.translate(12, wy);
    ctx.rotate(kart.steerAngle);
    ctx.fillStyle = '#111827';
    ctx.fillRect(-6, -3, 12, 6);
    ctx.restore();
  }

  // Twin exhaust pipes
  ctx.fillStyle = '#64748B';
  ctx.fillRect(-23, -10, 7, 4);
  ctx.fillRect(-23, 6, 7, 4);

  // Main chassis body
  ctx.beginPath();
  ctx.moveTo(25, -4);
  ctx.quadraticCurveTo(28, 0, 25, 4);
  ctx.lineTo(14, 13);
  ctx.lineTo(-18, 14);
  ctx.lineTo(-22, 10);
  ctx.lineTo(-22, -10);
  ctx.lineTo(-18, -14);
  ctx.lineTo(14, -13);
  ctx.closePath();
  ctx.fillStyle = kart.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0F172A';
  ctx.stroke();

  // Accent racing stripe
  ctx.fillStyle = kart.accent;
  ctx.fillRect(-15, -4, 34, 8);

  // Rear wing / spoiler
  ctx.fillStyle = kart.accent;
  ctx.fillRect(-21, -13, 6, 26);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-21, -13, 6, 26);

  // Driver helmet & visor
  ctx.beginPath();
  ctx.arc(-2, 0, 9.5, 0, Math.PI * 2);
  ctx.fillStyle = kart.helmet;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#0F172A';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(3, 0, 5.5, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = kart.visor;
  ctx.fill();

  // Active drift sparks at rear wheels
  if (kart.drifting && kart.driftTier > 0) {
    const sparkCols = ['#FDE047', '#F59E0B', '#22D3EE', '#FFFFFF'];
    ctx.fillStyle = sparkCols[kart.driftTier];
    for (const sy of [-16, 16]) {
      ctx.beginPath();
      ctx.arc(-18, sy, 4 + kart.driftTier * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Active Prism Dome shield bubble
  if (kart.shieldTimer > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#7DD3FC';
    ctx.stroke();
  }

  ctx.restore();

  // Small floating name tag for clarity (bright gold arrow + YOU pill for player)
  if (kart.isPlayer) {
    ctx.save();
    ctx.fillStyle = '#FFD60A';
    ctx.beginPath();
    ctx.moveTo(kart.x, kart.y - 30);
    ctx.lineTo(kart.x - 6, kart.y - 40);
    ctx.lineTo(kart.x + 6, kart.y - 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = '800 10px "Liberation Sans", "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFD60A';
    ctx.fillRect(kart.x - 17, kart.y - 56, 34, 14);
    ctx.strokeRect(kart.x - 17, kart.y - 56, 34, 14);
    ctx.fillStyle = '#0F172A';
    ctx.fillText('YOU', kart.x, kart.y - 45);
    ctx.restore();
  } else {
    ctx.save();
    ctx.font = '800 10px "Liberation Sans", "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(kart.x - 19, kart.y - 36, 38, 13);
    ctx.fillStyle = '#FFF8EA';
    ctx.fillText(kart.name.toUpperCase(), kart.x, kart.y - 26);
    ctx.restore();
  }
}

function drawMesa(ctx, m, pal) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.angle);
  // Ground cast shadow
  ctx.beginPath();
  ctx.ellipse(m.h * 0.65, m.h * 0.85, m.rx, m.ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(68, 30, 14, 0.30)';
  ctx.fill();
  // Extruded rock cliff side
  ctx.beginPath();
  ctx.ellipse(0, 0, m.rx, m.ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.mesaSide;
  ctx.fill();
  // Sunlit mesa plateau top
  ctx.beginPath();
  ctx.ellipse(-6, -m.h * 0.65, m.rx * 0.84, m.ry * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.mesaTop;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = pal.mesaRim;
  ctx.stroke();
  ctx.restore();
}

function drawPalm(ctx, palm, time) {
  ctx.save();
  ctx.translate(palm.x, palm.y);
  ctx.scale(palm.scale, palm.scale);
  // Shadow
  ctx.beginPath();
  ctx.ellipse(10, 12, 20, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(30, 20, 10, 0.22)';
  ctx.fill();

  const sway = Math.sin(time * 1.4 + palm.rotation) * 0.06;
  ctx.rotate(palm.rotation + sway);
  for (let i = 0; i < palm.fronds; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / palm.fronds);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(14, -9, 28, -2);
    ctx.quadraticCurveTo(14, 7, 0, 0);
    ctx.fillStyle = i % 2 === 0 ? '#16A34A' : '#22C55E';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#78350F';
  ctx.fill();
  ctx.restore();
}

function drawTurbine(ctx, tb, time) {
  ctx.save();
  ctx.translate(tb.x, tb.y);
  // Shadow
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(36, 42);
  ctx.stroke();

  ctx.rotate(time * 1.6 + tb.phase);
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(tb.radius, -1);
    ctx.lineTo(tb.radius, 2);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#0EA5E9';
  ctx.fill();
  ctx.restore();
}

function drawGrandstand(ctx, g) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.angle);
  const hw = g.length * 0.5;
  const hh = g.depth * 0.5;
  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.fillRect(-hw + 8, -hh + 10, g.length, g.depth);
  // Awning roof
  ctx.fillStyle = '#FFF8EB';
  ctx.fillRect(-hw, -hh, g.length, g.depth);
  // Festival stripes
  const stripeW = 24;
  for (let x = -hw; x < hw; x += stripeW * 2) {
    ctx.fillStyle = '#FF5450';
    ctx.fillRect(x, -hh, Math.min(stripeW, hw - x), g.depth * 0.45);
  }
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-hw, -hh, g.length, g.depth);
  // Crowd dots along front edge
  for (let x = -hw + 12; x < hw - 10; x += 14) {
    ctx.beginPath();
    ctx.arc(x, hh - 11, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = ['#FFD60A', '#22D3EE', '#FF4D5A', '#22C55E'][Math.abs(Math.floor(x)) % 4];
    ctx.fill();
  }
  ctx.restore();
}

function drawPennant(ctx, pen, time) {
  ctx.save();
  ctx.translate(pen.x, pen.y);
  ctx.rotate(pen.angle);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(26, 0);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const fx = -20 + i * 13;
    const flap = Math.sin(time * 5 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(fx, 0);
    ctx.lineTo(fx + 5, 11 + flap);
    ctx.lineTo(fx + 10, 0);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? pen.colorA : pen.colorB;
    ctx.fill();
  }
  ctx.restore();
}

function drawStartGantry(ctx, track) {
  const sp = track.samples[0];
  const hw = track.roadHalfWidth + 18;
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(sp.angle);

  // Shadow across road
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(10, -hw, 26, hw * 2);

  // Overhead banner truss
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-13, -hw, 26, hw * 2);
  ctx.fillStyle = '#FFD60A';
  ctx.fillRect(-9, -hw + 6, 18, hw * 2 - 12);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-7, -hw + 14, 14, hw * 2 - 28);

  // Support towers
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#FF5450';
    ctx.fillRect(-18, side * hw - 10, 36, 20);
    ctx.strokeStyle = '#FFF8EB';
    ctx.lineWidth = 2;
    ctx.strokeRect(-18, side * hw - 10, 36, 20);
  }
  ctx.restore();
}

function drawSkids(ctx, skids) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const s of skids) {
    ctx.strokeStyle = s.color || `rgba(22, 24, 34, ${s.alpha})`;
    ctx.lineWidth = s.width || 4;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.restore();
  }
}

function drawSpeedLines(ctx, width, height, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.34)';
  ctx.lineWidth = 2.5;
  const cx = width * 0.5;
  const cy = height * 0.5;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.sin(time * 9 + i) * 0.05;
    const r0 = Math.min(width, height) * (0.42 + ((i * 37 + time * 140) % 100) * 0.0012);
    const r1 = r0 + 85;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}
