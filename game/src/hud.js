// Crisp arcade HUD: position badge, lap counter, timer, item slot, speedometer, minimap, countdown.
import { ITEM_TYPES } from './items.js';

export function formatRaceTime(sec) {
  const safe = Math.max(0, sec || 0);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const whole = Math.floor(rem);
  const hundredths = Math.floor((rem - whole) * 100);
  return `${mins}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function ordinalSuffix(rank) {
  if (rank === 1) return 'ST';
  if (rank === 2) return 'ND';
  if (rank === 3) return 'RD';
  return 'TH';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawHud(ctx, width, height, state) {
  const { track, karts, player, raceTime, mode, countdownValue, callout } = state;
  if (!player || mode === 'title') return;

  ctx.save();

  // ---- Top-Left: Position Badge & Lap Counter ----
  const posX = 20;
  const posY = 18;
  roundRect(ctx, posX, posY, 140, 88, 16);
  ctx.fillStyle = 'rgba(18, 22, 38, 0.86)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = player.rank === 1 ? '#FFD60A' : 'rgba(255, 255, 255, 0.28)';
  ctx.stroke();

  const rankColors = ['#FFD60A', '#E2E8F0', '#F59E0B', '#93C5FD', '#C4B5FD', '#FCA5A5'];
  ctx.fillStyle = rankColors[Math.min(5, Math.max(0, player.rank - 1))];
  ctx.font = 'italic 900 54px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(String(player.rank), posX + 16, posY + 12);

  ctx.font = '900 21px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.fillText(ordinalSuffix(player.rank), posX + 54, posY + 18);

  ctx.fillStyle = 'rgba(255, 248, 234, 0.75)';
  ctx.font = '800 13px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.fillText(`/ ${karts.length}`, posX + 56, posY + 46);

  ctx.fillStyle = '#22D3EE';
  ctx.font = '800 11px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.fillText('POSITION', posX + 16, posY + 67);

  // Lap Counter pill beside position
  const lapX = posX + 152;
  roundRect(ctx, lapX, posY, 166, 88, 16);
  ctx.fillStyle = 'rgba(18, 22, 38, 0.86)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.48)';
  ctx.stroke();

  ctx.fillStyle = '#9FE8F7';
  ctx.font = '800 11px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.fillText('LAP', lapX + 16, posY + 11);

  ctx.fillStyle = '#FFF8EA';
  ctx.font = 'italic 900 32px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.fillText(`${Math.min(player.lap, track.totalLaps)} / ${track.totalLaps}`, lapX + 16, posY + 26);

  ctx.fillStyle = '#FFD60A';
  ctx.font = '700 14px "Liberation Mono", "DejaVu Sans Mono", monospace';
  ctx.fillText(formatRaceTime(raceTime), lapX + 16, posY + 63);

  // ---- Top-Center: Held Item Slot ----
  const slotSize = 82;
  const slotX = width * 0.5 - slotSize * 0.5;
  const slotY = 18;
  roundRect(ctx, slotX, slotY, slotSize, slotSize, 18);
  ctx.fillStyle = 'rgba(18, 22, 38, 0.88)';
  ctx.fill();
  const itemMeta = player.item ? ITEM_TYPES[player.item] : null;
  ctx.lineWidth = itemMeta ? 3.5 : 2;
  ctx.strokeStyle = itemMeta ? itemMeta.accent : 'rgba(255, 255, 255, 0.28)';
  ctx.stroke();

  if (itemMeta) {
    drawItemGlyph(ctx, slotX + slotSize * 0.5, slotY + slotSize * 0.44, player.item, 22);
    ctx.fillStyle = itemMeta.accent;
    ctx.font = '900 10px "Liberation Sans", "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(itemMeta.short, slotX + slotSize * 0.5, slotY + slotSize - 17);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '700 9px "Liberation Sans", "DejaVu Sans", sans-serif';
    ctx.fillText('[SPACE]', slotX + slotSize * 0.5, slotY + slotSize + 4);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.font = '900 28px "Liberation Sans", "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', slotX + slotSize * 0.5, slotY + 24);
    ctx.font = '800 9px "Liberation Sans", "DejaVu Sans", sans-serif';
    ctx.fillText('ITEM', slotX + slotSize * 0.5, slotY + 62);
    ctx.textAlign = 'left';
  }

  // ---- Bottom-Left: Live Track Minimap ----
  const mapW = 204;
  const mapH = 148;
  const mapX = 20;
  const mapY = height - mapH - 20;
  roundRect(ctx, mapX, mapY, mapW, mapH, 16);
  ctx.fillStyle = 'rgba(18, 22, 38, 0.84)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 214, 10, 0.36)';
  ctx.stroke();

  const b = track.minimapBounds;
  const bw = b.maxX - b.minX;
  const bh = b.maxY - b.minY;
  const pad = 16;
  const scale = Math.min((mapW - pad * 2) / bw, (mapH - pad * 2) / bh);
  const ox = mapX + (mapW - bw * scale) * 0.5 - b.minX * scale;
  const oy = mapY + (mapH - bh * scale) * 0.5 - b.minY * scale;

  // Shortcut line on minimap
  ctx.beginPath();
  track.shortcut.samples.forEach((p, idx) => {
    const px = ox + p.x * scale;
    const py = oy + p.y * scale;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = '#2BD2DA';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Main track loop
  ctx.beginPath();
  track.samples.forEach((p, idx) => {
    const px = ox + p.x * scale;
    const py = oy + p.y * scale;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Finish marker on minimap
  const startPt = track.samples[0];
  ctx.fillStyle = '#FFD60A';
  ctx.fillRect(ox + startPt.x * scale - 2, oy + startPt.y * scale - 5, 4, 10);

  // Kart dots on minimap
  for (const k of karts) {
    if (k.isPlayer) continue;
    ctx.beginPath();
    ctx.arc(ox + k.x * scale, oy + k.y * scale, 4, 0, Math.PI * 2);
    ctx.fillStyle = k.color;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#0F172A';
    ctx.stroke();
  }
  // Player marker larger & bright gold ring
  const plx = ox + player.x * scale;
  const ply = oy + player.y * scale;
  ctx.beginPath();
  ctx.arc(plx, ply, 6, 0, Math.PI * 2);
  ctx.fillStyle = player.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Track name tag
  ctx.fillStyle = 'rgba(255,248,234,0.7)';
  ctx.font = '800 10px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.fillText(track.name.toUpperCase(), mapX + 12, mapY + 8);

  // ---- Bottom-Right: Radial Speedometer & Drift Charge ----
  const spR = 68;
  const spCx = width - 92;
  const spCy = height - 86;
  roundRect(ctx, spCx - 80, spCy - 80, 160, 152, 22);
  ctx.fillStyle = 'rgba(18, 22, 38, 0.86)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = player.boostTimer > 0 ? '#22D3EE' : 'rgba(255, 255, 255, 0.24)';
  ctx.stroke();

  const startAng = Math.PI * 0.78;
  const sweep = Math.PI * 1.44;
  ctx.beginPath();
  ctx.arc(spCx, spCy, spR - 14, startAng, startAng + sweep);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.stroke();

  const kmh = Math.round(player.speed * 0.34);
  const ratio = Math.max(0, Math.min(1, kmh / 225));
  ctx.beginPath();
  ctx.arc(spCx, spCy, spR - 14, startAng, startAng + sweep * ratio);
  ctx.strokeStyle = player.boostTimer > 0 ? '#22D3EE' : (kmh > 140 ? '#FFD60A' : '#FB923C');
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = player.boostTimer > 0 ? '#67E8F9' : '#FFF8EA';
  ctx.font = 'italic 900 40px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.fillText(String(kmh), spCx, spCy - 18);

  ctx.fillStyle = 'rgba(255, 248, 234, 0.68)';
  ctx.font = '800 11px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.fillText('KM/H', spCx, spCy + 26);

  // Drift charge bar inside speedometer bottom
  const barW = 106;
  const barH = 8;
  const barX = spCx - barW * 0.5;
  const barY = spCy + 48;
  roundRect(ctx, barX, barY, barW, barH, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  const driftFill = player.drifting ? Math.min(1, player.driftCharge / 2.2) : (player.boostTimer > 0 ? Math.min(1, player.boostTimer / 1.2) : 0);
  if (driftFill > 0) {
    roundRect(ctx, barX, barY, barW * driftFill, barH, 4);
    const tierCols = ['#FDE047', '#F59E0B', '#22D3EE', '#FFFFFF'];
    ctx.fillStyle = player.boostTimer > 0 ? '#22D3EE' : tierCols[player.driftTier];
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,248,234,0.65)';
  ctx.font = '800 9px "Liberation Sans", "DejaVu Sans", sans-serif';
  ctx.fillText(player.boostTimer > 0 ? 'BOOSTING!' : (player.drifting ? 'DRIFT CHARGE' : 'TURBO READY'), spCx, spCy + 59);
  ctx.textAlign = 'left';

  // ---- Wrong-Way Warning ----
  if (player.wrongWay && mode === 'racing') {
    roundRect(ctx, width * 0.5 - 110, 128, 220, 42, 12);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 20px "Liberation Sans", "DejaVu Sans", sans-serif';
    ctx.fillText('WRONG WAY!', width * 0.5, 138);
    ctx.textAlign = 'left';
  }

  // ---- Active Status Callout ----
  if (callout && callout.timer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, callout.timer * 1.4);
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 32px "Liberation Sans", "DejaVu Sans", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeText(callout.text, width * 0.5, 118);
    ctx.fillStyle = callout.color || '#FFD60A';
    ctx.fillText(callout.text, width * 0.5, 118);
    ctx.restore();
  }

  // ---- Countdown Gantry Lights ----
  if (mode === 'countdown') {
    const cx = width * 0.5;
    const cy = height * 0.28;
    roundRect(ctx, cx - 122, cy - 42, 244, 84, 18);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFD60A';
    ctx.stroke();

    const step = Math.ceil(countdownValue);
    const go = countdownValue <= 0.15;
    for (let i = 0; i < 3; i++) {
      const lx = cx - 64 + i * 64;
      const lit = go || (3 - i >= step && step <= 3);
      ctx.beginPath();
      ctx.arc(lx, cy, 20, 0, Math.PI * 2);
      ctx.fillStyle = go ? '#22C55E' : (lit ? '#FF4D5A' : '#334155');
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.stroke();
    }

    const label = go ? 'GO!' : String(Math.max(1, step));
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 72px "Liberation Sans", "DejaVu Sans", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeText(label, cx, cy + 58);
    ctx.fillStyle = go ? '#4ADE80' : '#FFD60A';
    ctx.fillText(label, cx, cy + 58);
    ctx.textAlign = 'left';
  }

  ctx.restore();
}

export function drawItemGlyph(ctx, x, y, type, r) {
  ctx.save();
  ctx.translate(x, y);
  if (type === 'solarFlare') {
    ctx.beginPath();
    ctx.moveTo(4, -r);
    ctx.lineTo(-r * 0.55, 2);
    ctx.lineTo(1, 2);
    ctx.lineTo(-4, r);
    ctx.lineTo(r * 0.6, -2);
    ctx.lineTo(-1, -2);
    ctx.closePath();
    ctx.fillStyle = '#FFD60A';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#22D3EE';
    ctx.stroke();
  } else if (type === 'prismDome') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      const px = Math.cos(a) * r * 0.88;
      const py = Math.sin(a) * r * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#E0F2FE';
    ctx.stroke();
  } else if (type === 'cactusBurr') {
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const rad = i % 2 === 0 ? r * 0.92 : r * 0.52;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#84CC16';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#EA580C';
    ctx.stroke();
  } else if (type === 'dustPulse') {
    for (const frac of [0.95, 0.62, 0.3]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * frac, 0, Math.PI * 2);
      ctx.strokeStyle = frac > 0.7 ? '#F59E0B' : '#FEF3C7';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  } else if (type === 'cometBolt') {
    ctx.rotate(-0.45);
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(-r * 0.9, -r * 0.55);
    ctx.lineTo(-r * 0.5, 0);
    ctx.lineTo(-r * 0.9, r * 0.55);
    ctx.closePath();
    ctx.fillStyle = '#FB7185';
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}
