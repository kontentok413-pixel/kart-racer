// Closed Catmull-Rom circuit builder, track definitions, shortcuts, boost pads, and scenery.
import { createRng, randRange } from './rng.js';

export const TOTAL_LAPS = 3;

export const DRIVER_ROSTER = [
  { id: 'nova', name: 'Nova', color: '#FFD60A', accent: '#06B6D4', helmet: '#FFFFFF', visor: '#0E172A', style: 'player', isPlayer: true },
  { id: 'kira', name: 'Kira', color: '#FF4D5A', accent: '#FFE066', helmet: '#FFF1F2', visor: '#1E293B', style: 'balanced', isPlayer: false },
  { id: 'vex', name: 'Vex', color: '#2F80FF', accent: '#7DD3FC', helmet: '#E0F2FE', visor: '#0F172A', style: 'apex', isPlayer: false },
  { id: 'mina', name: 'Mina', color: '#1ED760', accent: '#FEF08A', helmet: '#ECFDF5', visor: '#14532D', style: 'drifter', isPlayer: false },
  { id: 'taro', name: 'Taro', color: '#A855F7', accent: '#F472B6', helmet: '#FAF5FF', visor: '#2E1065', style: 'aggressive', isPlayer: false },
  { id: 'sol', name: 'Sol', color: '#FF8A00', accent: '#FFF7ED', helmet: '#FFEDD5', visor: '#431407', style: 'shortcut', isPlayer: false },
];

export const TRACK_DEFS = [
  {
    id: 'mirage-canyon',
    name: 'Mirage Canyon',
    tagline: 'Oasis boardwalk shortcut & solar sweeps',
    difficulty: 'Circuit 1',
    roadHalfWidth: 102,
    shoulderWidth: 22,
    barrierOffset: 230,
    totalLaps: TOTAL_LAPS,
    worldWidth: 2800,
    worldHeight: 1900,
    controlPoints: [
      { x: 960, y: 1460 },   // start/finish straight (west end)
      { x: 1460, y: 1460 },  // start/finish straight (east end)
      { x: 2020, y: 1430 },  // Turn 1 entry
      { x: 2380, y: 1180 },  // Solar sweep apex
      { x: 2360, y: 740 },   // East canyon rise
      { x: 2040, y: 410 },   // Solar array bend
      { x: 1500, y: 370 },   // North ridge fast lane
      { x: 1040, y: 430 },   // Oasis shortcut entry
      { x: 660, y: 350 },    // West mesa outer entry
      { x: 370, y: 610 },    // Mesa hairpin north
      { x: 380, y: 1040 },   // Mesa hairpin south
      { x: 640, y: 1320 },   // Oasis return chicane
    ],
    shortcut: {
      name: 'Oasis Boardwalk',
      halfWidth: 46,
      points: [
        { x: 1090, y: 465 },
        { x: 985, y: 720 },
        { x: 860, y: 985 },
        { x: 745, y: 1255 },
      ],
      entryS: 0.628,
      exitS: 0.944,
      boostAt: 0.55,
    },
    oasis: { x: 935, y: 865, rx: 215, ry: 285, rotation: 0.28 },
    boostPads: [
      { s: 0.14, laneOffset: -18, length: 92, width: 46 },
      { s: 0.30, laneOffset: 24, length: 92, width: 46 },
      { s: 0.48, laneOffset: -20, length: 92, width: 46 },
      { s: 0.72, laneOffset: 10, length: 92, width: 46 },
      { s: 0.92, laneOffset: 0, length: 100, width: 52 },
    ],
    itemRows: [
      { s: 0.19, offsets: [-56, 0, 56] },
      { s: 0.41, offsets: [-54, 0, 54] },
      { s: 0.66, offsets: [-52, 0, 52] },
      { s: 0.83, offsets: [-54, 0, 54] },
    ],
    grandstands: [
      { s: 0.04, side: -1, length: 240 },
      { s: 0.04, side: 1, length: 240 },
      { s: 0.24, side: 1, length: 190 },
      { s: 0.74, side: -1, length: 170 },
    ],
    palette: {
      sandBase: '#E9BE7E',
      sandLight: '#F4D5A1',
      sandDark: '#CFA05F',
      mesaTop: '#C96F44',
      mesaSide: '#8C4328',
      mesaRim: '#E29463',
      road: '#34384E',
      roadLine: '#E8E3D5',
      rubber: '#262A3C',
      curbA: '#FFB703',
      curbB: '#FFF8EB',
      waterDeep: '#0D94A8',
      waterShallow: '#2BD2DA',
      waterFoam: '#D4FAFC',
      wood: '#9A6338',
      woodPlank: '#BC814F',
      solarPanel: '#164E63',
      solarGlow: '#38BDF8',
    },
  },
  {
    id: 'dune-switchback',
    name: 'Dune Switchback',
    tagline: 'Double-apex drift bowl & canyon sprint',
    difficulty: 'Circuit 2',
    roadHalfWidth: 96,
    shoulderWidth: 20,
    barrierOffset: 215,
    totalLaps: TOTAL_LAPS,
    worldWidth: 2800,
    worldHeight: 1900,
    controlPoints: [
      { x: 960, y: 1560 },
      { x: 1580, y: 1560 },
      { x: 2220, y: 1480 },
      { x: 2480, y: 1080 },
      { x: 2260, y: 690 },
      { x: 1840, y: 880 },
      { x: 1480, y: 820 },
      { x: 1420, y: 420 },
      { x: 1040, y: 280 },
      { x: 560, y: 380 },
      { x: 380, y: 780 },
      { x: 480, y: 1320 },
    ],
    shortcut: {
      name: 'Salt Cut',
      halfWidth: 42,
      points: [
        { x: 1780, y: 870 },
        { x: 1540, y: 1060 },
        { x: 1300, y: 1290 },
        { x: 1060, y: 1520 },
      ],
      entryS: 0.43,
      exitS: 0.98,
      boostAt: 0.48,
    },
    oasis: { x: 1420, y: 1190, rx: 195, ry: 150, rotation: -0.35 },
    boostPads: [
      { s: 0.13, laneOffset: 0, length: 92, width: 46 },
      { s: 0.31, laneOffset: -20, length: 92, width: 46 },
      { s: 0.56, laneOffset: 20, length: 92, width: 46 },
      { s: 0.77, laneOffset: -12, length: 96, width: 48 },
      { s: 0.91, laneOffset: 0, length: 96, width: 48 },
    ],
    itemRows: [
      { s: 0.18, offsets: [-50, 0, 50] },
      { s: 0.39, offsets: [-48, 0, 48] },
      { s: 0.65, offsets: [-50, 0, 50] },
      { s: 0.84, offsets: [-50, 0, 50] },
    ],
    grandstands: [
      { s: 0.04, side: -1, length: 240 },
      { s: 0.04, side: 1, length: 220 },
      { s: 0.62, side: 1, length: 170 },
    ],
    palette: {
      sandBase: '#E5B278',
      sandLight: '#F6D8B2',
      sandDark: '#C28A50',
      mesaTop: '#B55D3C',
      mesaSide: '#783622',
      mesaRim: '#DD8458',
      road: '#2E3446',
      roadLine: '#F5EFE0',
      rubber: '#212636',
      curbA: '#22D3EE',
      curbB: '#FFF8EB',
      waterDeep: '#0F766E',
      waterShallow: '#2DD4BF',
      waterFoam: '#CCFBF1',
      wood: '#8C5830',
      woodPlank: '#B57947',
      solarPanel: '#1E3A5F',
      solarGlow: '#67E8F9',
    },
  },
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function sampleOpenSpline(points, subdivisions = 16) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];
    for (let j = 0; j < subdivisions; j++) {
      out.push(catmullRom(p0, p1, p2, p3, j / subdivisions));
    }
  }
  out.push({ x: points[n - 1].x, y: points[n - 1].y });
  return out;
}

export function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function buildTrack(trackId = 'mirage-canyon') {
  const def = TRACK_DEFS.find((t) => t.id === trackId) ?? TRACK_DEFS[0];
  const pts = def.controlPoints;
  const n = pts.length;
  const rawSamples = [];
  const sub = 32;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < sub; j++) {
      rawSamples.push(catmullRom(p0, p1, p2, p3, j / sub));
    }
  }

  // Arc-length parameterization for uniform spacing & reliable lap progress.
  const cumLen = [0];
  let totalLength = 0;
  for (let i = 1; i <= rawSamples.length; i++) {
    const a = rawSamples[i - 1];
    const b = rawSamples[i % rawSamples.length];
    totalLength += Math.hypot(b.x - a.x, b.y - a.y);
    cumLen.push(totalLength);
  }

  const sampleCount = 360;
  const samples = [];
  let cursor = 0;
  for (let i = 0; i < sampleCount; i++) {
    const target = (i / sampleCount) * totalLength;
    while (cursor < rawSamples.length - 1 && cumLen[cursor + 1] < target) cursor++;
    const segLen = Math.max(1e-6, cumLen[cursor + 1] - cumLen[cursor]);
    const frac = (target - cumLen[cursor]) / segLen;
    const a = rawSamples[cursor];
    const b = rawSamples[(cursor + 1) % rawSamples.length];
    samples.push({
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      s: i / sampleCount,
      tx: 1,
      ty: 0,
      nx: 0,
      ny: 1,
      angle: 0,
      curvature: 0,
    });
  }

  for (let i = 0; i < sampleCount; i++) {
    const prev = samples[(i - 1 + sampleCount) % sampleCount];
    const next = samples[(i + 1) % sampleCount];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const s = samples[i];
    s.tx = dx / len;
    s.ty = dy / len;
    s.nx = -s.ty;
    s.ny = s.tx;
    s.angle = Math.atan2(s.ty, s.tx);
  }
  for (let i = 0; i < sampleCount; i++) {
    const a = samples[(i - 4 + sampleCount) % sampleCount].angle;
    const b = samples[(i + 4) % sampleCount].angle;
    samples[i].curvature = normalizeAngle(b - a);
  }

  // Build shortcut spline
  const scPts = sampleOpenSpline(def.shortcut.points, 12);
  const shortcutSamples = scPts.map((p, idx) => {
    const prev = scPts[Math.max(0, idx - 1)];
    const next = scPts[Math.min(scPts.length - 1, idx + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    return {
      x: p.x,
      y: p.y,
      t: idx / (scPts.length - 1),
      tx: dx / len,
      ty: dy / len,
      nx: -dy / len,
      ny: dx / len,
      angle: Math.atan2(dy, dx),
    };
  });

  const sampleAt = (s) => {
    const wrapped = ((s % 1) + 1) % 1;
    const idx = Math.floor(wrapped * sampleCount) % sampleCount;
    return samples[idx];
  };

  // Boost pads in world space
  const boostPads = def.boostPads.map((p, i) => {
    const pt = sampleAt(p.s);
    return {
      id: `pad-${i}`,
      s: p.s,
      x: pt.x + pt.nx * p.laneOffset,
      y: pt.y + pt.ny * p.laneOffset,
      angle: pt.angle,
      length: p.length,
      width: p.width,
      isShortcut: false,
    };
  });
  const scBoostIdx = Math.floor(def.shortcut.boostAt * (shortcutSamples.length - 1));
  const scb = shortcutSamples[scBoostIdx];
  boostPads.push({
    id: 'pad-shortcut',
    s: def.shortcut.entryS,
    x: scb.x,
    y: scb.y,
    angle: scb.angle,
    length: 84,
    width: 44,
    isShortcut: true,
  });

  // Item crates along track + one bonus crate on the shortcut
  const itemCrates = [];
  let crateId = 0;
  for (const row of def.itemRows) {
    const pt = sampleAt(row.s);
    for (const off of row.offsets) {
      itemCrates.push({
        id: `crate-${crateId++}`,
        x: pt.x + pt.nx * off,
        y: pt.y + pt.ny * off,
        s: row.s,
        respawnTimer: 0,
        phase: crateId * 0.85,
        isBonus: false,
      });
    }
  }
  const scCrate = shortcutSamples[Math.floor(shortcutSamples.length * 0.3)];
  itemCrates.push({
    id: `crate-${crateId++}`,
    x: scCrate.x,
    y: scCrate.y,
    s: def.shortcut.entryS,
    respawnTimer: 0,
    phase: 1.7,
    isBonus: true,
  });

  // Staggered 2x3 starting grid just behind the finish line (s = 0)
  const startGrid = [];
  for (let i = 0; i < DRIVER_ROSTER.length; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2 === 0 ? -1 : 1;
    const gridS = 1 - (0.015 + row * 0.0165 + (col > 0 ? 0.004 : 0));
    const pt = sampleAt(gridS);
    const lat = col * 36;
    startGrid.push({
      slot: i,
      s: gridS,
      x: pt.x + pt.nx * lat,
      y: pt.y + pt.ny * lat,
      angle: pt.angle,
    });
  }

  // Grandstands
  const grandstands = def.grandstands.map((g) => {
    const pt = sampleAt(g.s);
    const dist = def.roadHalfWidth + def.shoulderWidth + 56;
    return {
      x: pt.x + pt.nx * g.side * dist,
      y: pt.y + pt.ny * g.side * dist,
      angle: pt.angle + (g.side > 0 ? Math.PI : 0),
      length: g.length,
      depth: 54,
    };
  });

  // Track geometry lookup helper
  const track = {
    id: def.id,
    name: def.name,
    tagline: def.tagline,
    difficulty: def.difficulty,
    roadHalfWidth: def.roadHalfWidth,
    shoulderWidth: def.shoulderWidth,
    barrierOffset: def.barrierOffset,
    totalLaps: def.totalLaps,
    worldWidth: def.worldWidth,
    worldHeight: def.worldHeight,
    totalLength,
    samples,
    shortcut: { ...def.shortcut, samples: shortcutSamples },
    oasis: def.oasis,
    boostPads,
    itemCrates,
    startGrid,
    grandstands,
    palette: def.palette,
    sampleAt,
    props: { mesas: [], palms: [], solarPanels: [], turbines: [], pennants: [], dunes: [] },
    minimapBounds: computeBounds(samples, def.roadHalfWidth + 100),
  };

  // Distance to road centerline helper
  track.nearestMain = function nearestMain(x, y, hintIdx = -1) {
    let bestIdx = 0;
    let bestD2 = Infinity;
    if (hintIdx >= 0) {
      const window = 28;
      for (let k = -window; k <= window; k++) {
        const idx = (hintIdx + k + sampleCount) % sampleCount;
        const p = samples[idx];
        const dx = x - p.x;
        const dy = y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = idx;
        }
      }
      if (bestD2 > 340 * 340) {
        bestD2 = Infinity;
        for (let i = 0; i < sampleCount; i++) {
          const p = samples[i];
          const dx = x - p.x;
          const dy = y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) {
            bestD2 = d2;
            bestIdx = i;
          }
        }
      }
    } else {
      for (let i = 0; i < sampleCount; i++) {
        const p = samples[i];
        const dx = x - p.x;
        const dy = y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = i;
        }
      }
    }
    const p = samples[bestIdx];
    const dist = Math.sqrt(bestD2);
    const signedLat = (x - p.x) * p.nx + (y - p.y) * p.ny;
    return { index: bestIdx, s: p.s, dist, signedLat, point: p };
  };

  track.nearestShortcut = function nearestShortcut(x, y) {
    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < shortcutSamples.length; i++) {
      const p = shortcutSamples[i];
      const dx = x - p.x;
      const dy = y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    return { index: bestIdx, dist: Math.sqrt(bestD2), point: shortcutSamples[bestIdx] };
  };

  populateScenery(track);
  return track;
}

function computeBounds(samples, pad) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of samples) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad };
}

function inOasis(track, x, y, extra = 0) {
  const o = track.oasis;
  const dx = x - o.x;
  const dy = y - o.y;
  const c = Math.cos(-o.rotation);
  const s = Math.sin(-o.rotation);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const rx = o.rx + extra;
  const ry = o.ry + extra;
  return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) < 1;
}

function populateScenery(track) {
  const rng = createRng(track.id === 'mirage-canyon' ? 202612 : 404991);
  const clearOfRoad = (x, y, margin) => {
    if (track.nearestMain(x, y).dist < track.roadHalfWidth + margin) return false;
    if (track.nearestShortcut(x, y).dist < track.shortcut.halfWidth + margin * 0.65) return false;
    for (const g of track.grandstands) {
      if (Math.hypot(x - g.x, y - g.y) < g.length * 0.55 + margin * 0.35) return false;
    }
    return true;
  };

  // Large background dune ripples
  for (let i = 0; i < 24; i++) {
    track.props.dunes.push({
      x: randRange(rng, 100, track.worldWidth - 100),
      y: randRange(rng, 100, track.worldHeight - 100),
      rx: randRange(rng, 140, 320),
      ry: randRange(rng, 55, 110),
      angle: randRange(rng, -0.35, 0.35),
      shade: rng() > 0.5 ? 1 : -1,
    });
  }

  // Canyon mesas (extruded 2.5D rock formations)
  const mesaSpots = track.id === 'mirage-canyon'
    ? [
        { x: 1690, y: 920, rx: 145, ry: 95, h: 34, angle: -0.18 },
        { x: 2050, y: 980, rx: 85, ry: 68, h: 28, angle: 0.2 },
        { x: 1320, y: 1120, rx: 95, ry: 64, h: 26, angle: 0.12 },
        { x: 160, y: 310, rx: 140, ry: 92, h: 38, angle: 0.3 },
        { x: 2560, y: 320, rx: 150, ry: 95, h: 40, angle: -0.22 },
        { x: 2570, y: 1590, rx: 160, ry: 90, h: 36, angle: 0.18 },
        { x: 220, y: 1560, rx: 155, ry: 88, h: 34, angle: -0.15 },
      ]
    : [
        { x: 960, y: 760, rx: 110, ry: 72, h: 32, angle: 0.2 },
        { x: 2490, y: 420, rx: 140, ry: 86, h: 38, angle: -0.25 },
        { x: 180, y: 300, rx: 135, ry: 90, h: 36, angle: 0.22 },
        { x: 2540, y: 1600, rx: 145, ry: 88, h: 34, angle: 0.15 },
        { x: 190, y: 1600, rx: 140, ry: 84, h: 32, angle: -0.12 },
      ];
  for (const m of mesaSpots) {
    track.props.mesas.push(m);
  }

  // Solar mirror arrays flanking the east ridge
  for (let i = 0; i < 42; i++) {
    const x = randRange(rng, 180, track.worldWidth - 180);
    const y = randRange(rng, 180, track.worldHeight - 180);
    if (!inOasis(track, x, y, 45) && clearOfRoad(x, y, 68)) {
      let clash = false;
      for (const m of track.props.mesas) {
        if (Math.hypot(x - m.x, y - m.y) < Math.max(m.rx, m.ry) + 46) clash = true;
      }
      if (!clash && track.props.solarPanels.length < 18) {
        track.props.solarPanels.push({ x, y, angle: -0.25 + randRange(rng, -0.15, 0.15), w: 54, h: 32 });
      }
    }
  }

  // Desert wind turbines
  const turbineSeeds = [
    { x: 1850, y: 690 },
    { x: 1520, y: 740 },
    { x: 1930, y: 1200 },
    { x: 1120, y: 1700 },
    { x: 260, y: 1280 },
    { x: 2580, y: 890 },
  ];
  turbineSeeds.forEach((t, idx) => {
    if (!inOasis(track, t.x, t.y, 20) && clearOfRoad(t.x, t.y, 55)) {
      track.props.turbines.push({ x: t.x, y: t.y, phase: idx * 1.1, radius: 42 });
    }
  });

  // Oasis & roadside palm trees
  for (let i = 0; i < 160 && track.props.palms.length < 44; i++) {
    const x = randRange(rng, 150, track.worldWidth - 150);
    const y = randRange(rng, 150, track.worldHeight - 150);
    const nearWater = inOasis(track, x, y, 52) && !inOasis(track, x, y, -32);
    if ((nearWater || rng() < 0.25) && clearOfRoad(x, y, 42)) {
      let tooClose = false;
      for (const p of track.props.palms) {
        if (Math.hypot(x - p.x, y - p.y) < 42) tooClose = true;
      }
      if (!tooClose) {
        track.props.palms.push({
          x,
          y,
          scale: randRange(rng, 0.8, 1.28),
          rotation: randRange(rng, 0, Math.PI * 2),
          fronds: 6 + Math.floor(rng() * 2),
        });
      }
    }
  }

  // Festival pennant strings framing key corners
  for (let s = 0.08; s < 0.98; s += 0.11) {
    const p = track.sampleAt(s);
    const side = Math.round(s * 20) % 2 === 0 ? 1 : -1;
    const d = track.roadHalfWidth + 32;
    track.props.pennants.push({
      x: p.x + p.nx * side * d,
      y: p.y + p.ny * side * d,
      angle: p.angle,
      colorA: side > 0 ? '#FF4D5A' : '#22D3EE',
      colorB: '#FFD60A',
    });
  }
}
