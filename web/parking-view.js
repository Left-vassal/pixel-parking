import { domEl, icon } from './ui-kit.js';

// ---------------------------------------------------------------------------
// 5-Tier Outlined Retro Pixel Vehicles + 60fps Multi-Frame Canvas Parking Diorama
// Pure DOM APIs + Canvas 2D + SVG (zero HTML injection). Idle CPU = 0% when hidden.
// ---------------------------------------------------------------------------

export function buildPixelGridSvg(grid, palette) {
  const ns = 'http://www.w3.org/2000/svg';
  const height = grid.length;
  const width = grid[0]?.length || 22;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('aria-hidden', 'true');
  for (let y = 0; y < height; y++) {
    const row = grid[y];
    let x = 0;
    while (x < width) {
      const ch = row[x];
      if (ch === '.' || !palette[ch]) { x++; continue; }
      let run = 1;
      while (x + run < width && row[x + run] === ch) run++;
      const r = document.createElementNS(ns, 'rect');
      r.setAttribute('x', String(x));
      r.setAttribute('y', String(y));
      r.setAttribute('width', String(run));
      r.setAttribute('height', '1');
      r.setAttribute('fill', palette[ch]);
      svg.append(r);
      x += run;
    }
  }
  return svg;
}

function drawGridOnCtx(ctx, grid, pal, ox, oy, scale = 2, alpha = 1) {
  if (!grid?.length) return;
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || !pal[ch]) { x++; continue; }
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) run++;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(Math.round(ox + x * scale), Math.round(oy + y * scale), run * scale, scale);
      x += run;
    }
  }
  ctx.restore();
}

const spriteBitmapCache = new Map();
function getSpriteBitmap(cacheKey, grid, pal, scale = 2) {
  const fullKey = `${cacheKey}:${scale}`;
  let cv = spriteBitmapCache.get(fullKey);
  if (cv) return cv;
  const h = grid.length;
  const w = grid[0]?.length || 1;
  cv = document.createElement('canvas');
  cv.width = w * scale;
  cv.height = h * scale;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    drawGridOnCtx(ctx, grid, pal, 0, 0, scale, 1);
  }
  spriteBitmapCache.set(fullKey, cv);
  return cv;
}

function blitSprite(ctx, cacheKey, grid, pal, ox, oy, scale = 2, alpha = 1) {
  const bmp = getSpriteBitmap(cacheKey, grid, pal, scale);
  if (alpha < 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(bmp, Math.round(ox), Math.round(oy));
    ctx.restore();
  } else {
    ctx.drawImage(bmp, Math.round(ox), Math.round(oy));
  }
}

function applyOverlay(base, dots) {
  const g = base.map(r => r.split(''));
  for (const [x, y, ch] of dots) {
    if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = ch;
  }
  return g.map(r => r.join(''));
}

const SPORTS_BASE = [
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '.OO....OOOOOOOO.......',
  '..O...OHHHHHHHHO......',
  '.OOBOOOBWWGOWWGOBO....',
  '.OHBBBBBBBBBBBBBBBOO..',
  '.ODBBBBBBBBBBBBBBBHLO.',
  '.OOSSSSSSSSSSSSSSSTLO.',
  '..OOKKKOOOOOOOOKKKOO..',
  '....OKRKOOOOOOOKRKO...',
  '....OKKKO.....OKKKO...',
  '.....OOO.......OOO....',
  '......................'
];

const SEDAN_BASE = [
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '......OOOOOOOOO.......',
  '.....OHHHHHHHHHO......',
  '....OOBWWGOWWGOBO.....',
  '...OOBBWWBOWWBBBBO....',
  '..OOOBBBBBBBBBBBBBOO..',
  '.OHBBBBBBBBBBBBBBBHLO.',
  '.ODSSSSSSSSSSSSSSSTLO.',
  '.OOOKKKOOOOOOOOKKKOOO.',
  '....OKRKOOOOOOOKRKO...',
  '....OKKKO.....OKKKO...',
  '.....OOO.......OOO....',
  '......................'
];

const VAN_BASE = [
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '..OOOOOOOOOOOOOOOO......',
  '.OHHHHHHHHHHHHHHHHO.....',
  '.OBBBBBBBBBBBOBWWGOO....',
  '.OBBBTTTTTBBBOBWWWBBO...',
  '.OBBBBBBBBBBBOBBBBBBOO..',
  '.OBBBBBBBBBBBBBBBBBBHLO.',
  '.ODSSSSSSSSSSSSSSSSSTLO.',
  '.OOOKKKOOOOOOOOOOKKKOOO.',
  '....OKRKOOOOOOOOOKRKO...',
  '....OKKKO.......OKKKO...',
  '.....OOO.........OOO....',
  '........................',
  '........................'
];

const TRUCK_BASE = [
  '............................',
  '............................',
  '............................',
  '............................',
  '.OOOOOOOOOOOOOOOOO..........',
  '.OTTTTTTTTTTTTTTTO.OOOOOO...',
  '.OTTTTTTTTTTTTTTTOOHHHHHHO..',
  '.OTTTBBBBBBBBBTTTOOBWWGGOO..',
  '.OTTTTTTTTTTTTTTTOOBWWWBBO..',
  '.OTTTTTTTTTTTTTTTOOBBBBBBOO.',
  '.OSSSSSSSSSSSSSSSOOBBBBBHLO.',
  '.ODSSSSSSSSSSSSSSOOSSSSSTLO.',
  '.OOKKKOOKKKOOOOOOOOKKKOOOOO.',
  '...OKRKOOKRKOOOOOOOOKRKO....',
  '...OKKKOOKKKO......OKKKO....',
  '....OOO..OOO........OOO.....',
  '............................',
  '............................'
];

const MINING_BASE = [
  '................................',
  '................................',
  '................................',
  '................................',
  '....OOOOOOOOOOOOOO..............',
  '...OMMMXMMMXMMMMMMO.............',
  '..OOHHHHHHHHHHHHHHHHOOO.........',
  '.OOBBBBBBBBBBBBBBBBBBHO.OOOOOO..',
  '.OOBBBSSSSSSSSSBBBBBBBOOHHHHHHO.',
  '..OBBBBBBBBBBBBBBBBBBBOOBWWGGOO.',
  '...OBBSSSSSSSSSSSSBBBBOOBWWWBBO.',
  '....OOBBBBBBBBBBBBBBBBOOBBBBBBO.',
  '.....OSSSSSSSSSSSSSSSSOOBBBBHLO.',
  '...OOOOTTTTTTTTTTTTTTTTOOSSSTLO.',
  '..OKKKKOOOOOOOOOOOOOOOOOKKKKOO..',
  '.OKKRRKKO..............OKKRRKKO.',
  '.OKKRRKKO..............OKKRRKKO.',
  '..OKKKKO................OKKKKO..',
  '...OOOO..................OOOO...',
  '................................'
];

const PIXEL_TREE_GRID = [
  '....OOOO....',
  '...OGGGGO...',
  '..OGHGGGGO..',
  '.OGHGGGGSGO.',
  '.OGGGGGSSGO.',
  '..OGGGSSGO..',
  '...OSSSSO...',
  '....OTTO....',
  '....OTTO....',
  '...OOOOOO...'
];
const PIXEL_TREE_PAL = { O: '#0f1f17', G: '#22C55E', H: '#86EFAC', S: '#15803D', T: '#92400E' };

const PIXEL_BUSH_GRID = [
  '..OOOOOO..',
  '.OGHGGGGO.',
  'OGHGGGGSGO',
  'OGGGGGSSGO',
  '.OOOOOOOO.'
];

const PIXEL_LAMP_GRID = [
  '..OOOO..',
  '.OLLLLLO',
  '.OLLLLLO',
  '..OOOO..',
  '...OO...',
  '...OP...',
  '...OP...',
  '...OP...',
  '...OP...',
  '..OOOO..'
];

const PIXEL_PSIGN_GRID = [
  '.OOOOOOOO.',
  'OBBBBBBBBO',
  'OBBWWWWBBO',
  'OBBWBBWBBO',
  'OBBWWWWBBO',
  'OBBWBBBBBO',
  'OBBWBBBBBO',
  'OBBBBBBBBO',
  '.OOOOOOOO.',
  '....OO....',
  '....OO....'
];
const PIXEL_PSIGN_PAL = { O: '#0F172A', B: '#2563EB', W: '#FFFFFF' };

const PIXEL_SPEED_GRID = [
  '..OOOO..',
  '.ORRRRO.',
  'ORWWWWRO',
  'ORWKKWRO',
  'ORWKKWRO',
  'ORWWWWRO',
  '.ORRRRO.',
  '..OOOO..',
  '...OO...',
  '...OO...'
];
const PIXEL_SPEED_PAL = { O: '#0F172A', R: '#EF4444', W: '#FFFFFF', K: '#0F172A' };

const PIXEL_CONE_GRID = [
  '...OO...',
  '..OSSO..',
  '..OWWO..',
  '.OSSSSO.',
  '.OWWWWO.',
  'OSSSSSSO',
  'OOOOOOOO'
];
const PIXEL_CONE_PAL = { O: '#2B1108', S: '#F97316', W: '#F8FAFC' };

const PIXEL_BOOTH_GRID = [
  '.OOOOOOOOOOOOOOOO.',
  'OHHHHHHHHHHHHHHHHO',
  'OBBBBBBBBBBBBBBBBO',
  '.OOWWWWWWWWWWWWOO.',
  '.OOWGGWWWWWWWWWOO.',
  '.OOWGWWWWWWWWWOO..',
  '.OOTTTTTTTTTTTTOO.',
  '.OOBBBBBBBBBBBBOO.',
  '.OOBBBSSSSSBBBBOO.',
  '.OOBBBBBBBBBBBBOO.',
  '.OOOOOOOOOOOOOOOO.'
];
const PIXEL_BOOTH_PAL = { O: '#0F172A', H: '#60A5FA', B: '#3B82F6', S: '#1D4ED8', W: '#BAE6FD', G: '#FFFFFF', T: '#E2E8F0' };

const PIXEL_CRUSHER_GRID = [
  '.............OOOOO....',
  '............OCCCCCO...',
  '............OCCGCCO...',
  '............OCCCCCO...',
  '.OOOOOOOOOO.OSSSSSO...',
  'OSSSSSSSSSSOYYYYYYYO..',
  'OSGGGGGGGGSOYKYKYKYO..',
  'OSSSSSSSSSSOYKYYYYYO..',
  '.OYYYYYYYYYYYYYYYYYO..',
  '.OYKYKYKYKYKOOOOOOYO..',
  '.OSSSSSSSSSSOKCCCKYO..',
  '.OSSSSSSSSSSOKCGCKYO..',
  '.OSSSSSSSSSSOKCCCKYO..',
  '.OOOOOOOOOO.OOOOOOYO..',
  '............OOOOOOOO..'
];
const PIXEL_CRUSHER_PAL = { O: '#0F172A', Y: '#FACC15', K: '#1E293B', S: '#64748B', G: '#CBD5E1', C: '#22D3EE', H: '#67E8F9' };

const SMOKE_OFFSETS = {
  sports: { x: 16, y: 10 },
  sedan:  { x: 16, y: 10 },
  van:    { x: 18, y: 9 },
  truck:  { x: 22, y: 9 },
  mining: { x: 25, y: 11 }
};

function makeOverheatFrames(base, ox, oy) {
  const f0 = applyOverlay(base, [
    [ox, oy, 'E'], [ox + 1, oy, 'E'], [ox + 2, oy, 'E'],
    [ox, oy - 1, '1'], [ox + 1, oy - 1, '3'], [ox + 2, oy - 1, '2'], [ox + 3, oy - 1, '1'],
    [ox, oy - 2, '1'], [ox + 1, oy - 2, '3'], [ox + 2, oy - 2, '3'], [ox + 3, oy - 2, '2'], [ox + 4, oy - 2, '1'],
    [ox + 1, oy - 3, '1'], [ox + 2, oy - 3, '2'], [ox + 3, oy - 3, '1'],
    [ox, oy - 5, '1'], [ox + 1, oy - 5, '3'], [ox + 2, oy - 5, '3'], [ox + 3, oy - 5, '1'],
    [ox - 1, oy - 6, '1'], [ox, oy - 6, '3'], [ox + 1, oy - 6, '3'], [ox + 2, oy - 6, '2'], [ox + 3, oy - 6, '1'],
    [ox, oy - 7, '1'], [ox + 1, oy - 7, '2'], [ox + 2, oy - 7, '1'],
    [ox + 2, oy - 9, '2'], [ox + 3, oy - 9, '3']
  ]);
  const f1 = applyOverlay(base, [
    [ox, oy, 'E'], [ox + 1, oy, 'E'], [ox + 2, oy, 'E'],
    [ox + 1, oy - 1, '1'], [ox + 2, oy - 1, '3'], [ox + 3, oy - 1, '1'],
    [ox, oy - 2, '1'], [ox + 1, oy - 2, '3'], [ox + 2, oy - 2, '3'], [ox + 3, oy - 2, '2'], [ox + 4, oy - 2, '1'],
    [ox + 1, oy - 3, '1'], [ox + 2, oy - 3, '3'], [ox + 3, oy - 3, '2'], [ox + 4, oy - 3, '1'],
    [ox - 1, oy - 5, '1'], [ox, oy - 5, '3'], [ox + 1, oy - 5, '3'], [ox + 2, oy - 5, '2'], [ox + 3, oy - 5, '1'],
    [ox - 2, oy - 6, '1'], [ox - 1, oy - 6, '3'], [ox, oy - 6, '3'], [ox + 1, oy - 6, '3'], [ox + 2, oy - 6, '2'], [ox + 3, oy - 6, '1'],
    [ox - 1, oy - 7, '1'], [ox, oy - 7, '3'], [ox + 1, oy - 7, '2'], [ox + 2, oy - 7, '1'],
    [ox + 3, oy - 8, '2'], [ox + 4, oy - 9, '3']
  ]);
  return [f0, f1];
}

export const VEHICLE_BASES = { sports: SPORTS_BASE, sedan: SEDAN_BASE, van: VAN_BASE, truck: TRUCK_BASE, mining: MINING_BASE };
export const VEHICLE_LABELS = { sports: '迷你跑车', sedan: '复古轿车', van: '厢式货车', truck: '重型大货车', mining: '巨型矿卡' };

export const VEHICLE_PALETTES = {
  sports:   { O: '#0F172A', B: '#06B6D4', H: '#67E8F9', S: '#0E7490', W: '#CFFAFE', G: '#FFFFFF', L: '#FEF08A', D: '#F43F5E', T: '#CBD5E1', K: '#1E293B', R: '#E2E8F0', E: '#38BDF8', M: '#64748B', X: '#94A3B8', 1: '#64748B', 2: '#CBD5E1', 3: '#FFFFFF' },
  sedan:    { O: '#1E293B', B: '#3B82F6', H: '#93C5FD', S: '#1D4ED8', W: '#BAE6FD', G: '#FFFFFF', L: '#FEF08A', D: '#F87171', T: '#CBD5E1', K: '#1F2937', R: '#E2E8F0', E: '#60A5FA', M: '#64748B', X: '#94A3B8', 1: '#64748B', 2: '#CBD5E1', 3: '#FFFFFF' },
  van:      { O: '#271A0C', B: '#F59E0B', H: '#FDE68A', S: '#B45309', W: '#FEF3C7', G: '#FFFFFF', L: '#FFFBEB', D: '#EF4444', T: '#F8FAFC', K: '#1F2937', R: '#E2E8F0', E: '#FBBF24', M: '#64748B', X: '#94A3B8', 1: '#64748B', 2: '#CBD5E1', 3: '#FFFFFF' },
  truck:    { O: '#2B1108', B: '#F97316', H: '#FDBA74', S: '#C2410C', W: '#FFEDD5', G: '#FFFFFF', L: '#FEF08A', D: '#DC2626', T: '#E2E8F0', K: '#1F2937', R: '#CBD5E1', E: '#FDE047', M: '#64748B', X: '#94A3B8', 1: '#64748B', 2: '#CBD5E1', 3: '#FFFFFF' },
  mining:   { O: '#271A08', B: '#EAB308', H: '#FEF08A', S: '#A16207', W: '#E0F2FE', G: '#FFFFFF', L: '#FEF9C3', D: '#EF4444', T: '#475569', K: '#18181B', R: '#FACC15', E: '#FEF08A', M: '#57534E', X: '#A8A29E', 1: '#64748B', 2: '#CBD5E1', 3: '#FFFFFF' }
};

const HEAT_PALETTE_OVERRIDES = {
  warm:     { O: '#271A0C', B: '#F59E0B', H: '#FDE68A', S: '#B45309', W: '#FEF3C7', E: '#FBBF24' },
  hot:      { O: '#2B1108', B: '#F97316', H: '#FDBA74', S: '#C2410C', W: '#FFEDD5', E: '#FDE047' },
  overheat: { O: '#2A0A0A', B: '#EF4444', H: '#FCA5A5', S: '#991B1B', W: '#FEE2E2', E: '#FEF08A' }
};

export function createVehicleSprite(type = 'sedan', heat = 'calm', { size = 'sm', tintByHeat = false } = {}) {
  const vType = VEHICLE_BASES[type] ? type : 'sedan';
  const level = ['calm', 'warm', 'hot', 'overheat'].includes(heat) ? heat : 'calm';
  const base = VEHICLE_BASES[vType];
  const off = SMOKE_OFFSETS[vType];
  const pal = tintByHeat && HEAT_PALETTE_OVERRIDES[level]
    ? { ...VEHICLE_PALETTES[vType], ...HEAT_PALETTE_OVERRIDES[level] }
    : VEHICLE_PALETTES[vType];
  const box = domEl('span', `pk-sprite-box is-${vType} is-size-${size} is-heat-${level}`);
  const wrap = domEl('span', 'pk-sprite-wrap');
  if (level === 'overheat') {
    const [g0, g1] = makeOverheatFrames(base, off.x, off.y);
    const f0 = buildPixelGridSvg(g0, pal); f0.setAttribute('class', 'pk-frame pk-f0');
    const f1 = buildPixelGridSvg(g1, pal); f1.setAttribute('class', 'pk-frame pk-f1');
    wrap.append(f0, f1);
  } else {
    const f0 = buildPixelGridSvg(base, pal); f0.setAttribute('class', 'pk-frame pk-f0');
    wrap.append(f0);
  }
  box.append(wrap);
  return box;
}

function shortBayLabel(item) {
  const raw = String(item?.title || '').trim();
  if (!raw) return '未命名';
  const cleaned = raw.replace(/^整理停车场\s*·\s*/, '整理·').replace(/^接续\s*·\s*/, '');
  const parts = cleaned.split(/\s*[-—·]\s*/);
  const pick = parts.length > 1 && parts[1].length >= 2 ? parts[1] : cleaned;
  return pick.length > 5 ? pick.slice(0, 5) + '…' : pick;
}

function formatBytesShort(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}

export function createParkingView({ container, api, status, onStartAiTidy, onRecycleChat, onCopyText, onStateChange }) {
  let currentCwd = '';
  let currentTitle = '';
  let visible = true;
  let inViewport = true;
  let tabActive = typeof document !== 'undefined' ? document.visibilityState !== 'hidden' : true;
  let state = null;
  let currentCols = 4;
  let selectedItemKey = '';

  let canvasEl = null;
  let bgCacheCanvas = null;
  let bgCacheKey = '';
  let rafId = 0;
  let lastFrameAt = 0;
  let lastLayout = { cols: 4, bays: [], width: 420, height: 264, gateX: 190, gateY: 238, crusherX: 360, crusherY: 236, laneY: 117 };
  const activeAnims = new Map();
  const pendingRecycleKeys = new Set();
  let crusherFlashUntil = 0;
  let gateOpenUntil = 0;

  const root = domEl('div', 'pk-pane-root');
  container.append(root);

  const calcCols = () => {
    const w = root.clientWidth || container.clientWidth || 560;
    return Math.max(3, Math.min(8, Math.floor((w - 24) / 104)));
  };

  let resizeTimer = null;
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      const nextCols = calcCols();
      if (state?.managed && (nextCols !== currentCols || (canvasEl && Math.abs(canvasEl.clientWidth - lastLayout.width) > 8))) {
        currentCols = nextCols;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => render(), 50);
      }
    });
    ro.observe(root);
  }

  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver((entries) => {
      inViewport = entries.some(e => e.isIntersecting);
      if (inViewport && visible && tabActive) startLoop();
      else if (!inViewport) stopLoop();
    }, { threshold: 0.05 });
    io.observe(root);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      tabActive = document.visibilityState !== 'hidden';
      if (tabActive && visible && inViewport) startLoop();
      else stopLoop();
    });
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function startLoop() {
    if (rafId || !visible || !inViewport || !tabActive || !canvasEl) return;
    const tick = (now) => {
      if (!visible || !inViewport || !tabActive || !canvasEl || !canvasEl.isConnected) {
        rafId = 0;
        return;
      }
      const isActiveMotion = activeAnims.size > 0 || now < crusherFlashUntil || now < gateOpenUntil;
      const minInterval = isActiveMotion ? 16 : 83;
      if (now - lastFrameAt >= minInterval) {
        lastFrameAt = now;
        drawParkingCanvas(now);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function ensureStaticBackground(cssW, cssH, dpr, cols) {
    const key = `${cssW}x${cssH}@${dpr}:${cols}`;
    if (bgCacheCanvas && bgCacheKey === key) return bgCacheCanvas;
    const off = document.createElement('canvas');
    off.width = Math.round(cssW * dpr);
    off.height = Math.round(cssH * dpr);
    const ctx = off.getContext('2d');
    if (!ctx) return null;
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#183626';
    ctx.fillRect(0, 0, cssW, 34);
    ctx.fillStyle = '#11261b';
    ctx.fillRect(0, 26, cssW, 8);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 34, cssW, 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 36, cssW, 3);

    const step = Math.max(58, Math.floor(cssW / Math.max(4, cols + 1)));
    for (let x = 8; x < cssW - 24; x += step) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x + 4, 24, 18, 4);
      blitSprite(ctx, 'tree', PIXEL_TREE_GRID, PIXEL_TREE_PAL, x, 6, 2);
      blitSprite(ctx, 'bush', PIXEL_BUSH_GRID, PIXEL_TREE_PAL, x + 26, 21, 2);
    }
    blitSprite(ctx, 'psign', PIXEL_PSIGN_GRID, PIXEL_PSIGN_PAL, Math.round(cssW * 0.22), 10, 2);
    blitSprite(ctx, 'speed', PIXEL_SPEED_GRID, PIXEL_SPEED_PAL, Math.round(cssW * 0.74), 11, 2);

    ctx.fillStyle = '#253244';
    ctx.fillRect(0, 39, cssW, 175);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 39, cssW, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let gy = 46; gy < 210; gy += 8) {
      for (let gx = (gy % 16 === 0 ? 4 : 8); gx < cssW; gx += 12) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }

    const laneY = 109;
    const laneH = 36;
    ctx.fillStyle = '#1b2533';
    ctx.fillRect(0, laneY, cssW, laneH);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, laneY, cssW, 2);
    ctx.fillRect(0, laneY + laneH - 2, cssW, 2);
    for (let sy = laneY + 5; sy < laneY + laneH - 5; sy += 6) {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(14, sy, 22, 3);
    }
    ctx.fillStyle = '#eab308';
    for (let dx = 48; dx < cssW - 44; dx += 18) {
      ctx.fillRect(dx, laneY + Math.floor(laneH / 2) - 1, 10, 2);
    }
    ctx.fillStyle = 'rgba(241,245,249,0.72)';
    ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.fillText('←', 48, laneY + 13);
    ctx.fillText('→', 48, laneY + laneH - 5);
    const sbX = cssW - 34;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sbX - 1, laneY + 4, 10, laneH - 8);
    for (let by = laneY + 5; by < laneY + laneH - 6; by += 6) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sbX, by, 8, 3);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sbX, by + 3, 8, 3);
    }

    ctx.fillStyle = '#16202e';
    ctx.fillRect(0, 214, cssW, 50);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 214, cssW, 2);
    const exitX = Math.floor(cssW * 0.44);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(exitX - 24, 216, 72, 48);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(exitX + 11, 224, 2, 10);
    ctx.fillRect(exitX + 11, 242, 2, 10);
    const boothX = Math.max(8, exitX - 66);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(boothX + 2, 246, 36, 4);
    blitSprite(ctx, 'cone', PIXEL_CONE_GRID, PIXEL_CONE_PAL, Math.max(4, boothX - 18), 240, 2);
    blitSprite(ctx, 'booth', PIXEL_BOOTH_GRID, PIXEL_BOOTH_PAL, boothX, 226, 2);

    bgCacheCanvas = off;
    bgCacheKey = key;
    return off;
  }

  function drawParkingCanvas(now) {
    if (!canvasEl || !state?.managed) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(280, canvasEl.clientWidth || 360);
    const cssH = 264;
    if (canvasEl.width !== Math.round(cssW * dpr) || canvasEl.height !== Math.round(cssH * dpr)) {
      canvasEl.width = Math.round(cssW * dpr);
      canvasEl.height = Math.round(cssH * dpr);
    }
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const heat = state.heat || 'calm';
    const cols = currentCols;
    const t = now * 0.001;

    const bg = ensureStaticBackground(cssW, cssH, dpr, cols);
    if (bg) ctx.drawImage(bg, 0, 0);
    ctx.scale(dpr, dpr);

    const lampKey = heat === 'overheat' ? (Math.sin(t * 9) > 0 ? 'lamp-r1' : 'lamp-r2') : 'lamp-warm';
    const lampPal = heat === 'overheat'
      ? { O: '#450A0A', L: (Math.sin(t * 9) > 0 ? '#EF4444' : '#FCA5A5'), P: '#64748B' }
      : { O: '#0F172A', L: '#FEF08A', P: '#64748B' };
    const step = Math.max(58, Math.floor(cssW / Math.max(4, cols + 1)));
    for (let x = 8; x < cssW - 24; x += step) {
      const lx = x + 44;
      if (lx >= cssW - 20) continue;
      const glow = 0.16 + 0.04 * Math.sin(t * 2.5 + x);
      const grad = ctx.createRadialGradient(lx + 7, 16, 2, lx + 7, 28, 28);
      grad.addColorStop(0, heat === 'overheat' ? `rgba(239,68,68,${glow + 0.16})` : `rgba(254,240,138,${glow + 0.08})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(lx - 21, 0, 56, 56);
      blitSprite(ctx, lampKey, PIXEL_LAMP_GRID, lampPal, lx, 11, 2);
    }
    if (heat === 'overheat') {
      ctx.fillStyle = `rgba(239,68,68,${0.05 + 0.03 * Math.sin(t * 5)})`;
      ctx.fillRect(0, 39, cssW, 175);
    }

    const padX = 10;
    const bayW = Math.min(118, Math.floor((cssW - padX * 2) / cols));
    const totalRowW = bayW * cols;
    const startX = Math.floor((cssW - totalRowW) / 2);
    const topBayY = 45;
    const bayH = 60;
    const laneY = 109;
    const botBayY = 149;

    const bayRects = [];
    const drawBayBox = (bx, by, code, isBottom, item) => {
      const isSel = item && item.key === selectedItemKey;
      ctx.fillStyle = isSel ? 'rgba(250,204,21,0.14)' : (item ? 'rgba(15,23,42,0.28)' : 'rgba(15,23,42,0.15)');
      ctx.fillRect(bx + 1, by, bayW - 2, bayH);
      ctx.fillStyle = isSel ? '#facc15' : '#cbd5e1';
      ctx.fillRect(bx, by, 2, bayH);
      ctx.fillRect(bx + bayW - 2, by, 2, bayH);
      if (!isBottom) ctx.fillRect(bx, by, bayW, 2);
      else ctx.fillRect(bx, by + bayH - 2, bayW, 2);
      const stW = Math.min(54, bayW - 24);
      const stX = bx + Math.floor((bayW - stW) / 2);
      const stY = isBottom ? (by + bayH - 8) : (by + 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(stX - 1, stY - 1, stW + 2, 5);
      for (let sx = 0; sx < stW; sx += 8) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(stX + sx, stY, Math.min(4, stW - sx), 3);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(stX + sx + 4, stY, Math.min(4, Math.max(0, stW - sx - 4)), 3);
      }
      ctx.fillStyle = isSel ? '#fde047' : 'rgba(226,232,240,0.72)';
      ctx.font = 'bold 9.5px ui-monospace, Menlo, monospace';
      ctx.fillText(code, bx + 5, isBottom ? (by + 11) : (by + bayH - 4));
      if (!item) {
        ctx.fillStyle = 'rgba(148,163,184,0.2)';
        ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('P', bx + Math.floor(bayW / 2), by + Math.floor(bayH / 2) + 5);
        ctx.textAlign = 'left';
      }
      bayRects.push({ x: bx, y: by, w: bayW, h: bayH, code, isBottom, item });
    };

    const vehicles = state._vehicles || [];
    for (let i = 0; i < cols; i++) {
      drawBayBox(startX + i * bayW, topBayY, `A${String(i + 1).padStart(2, '0')}`, false, vehicles[i] || null);
    }
    for (let i = 0; i < cols; i++) {
      drawBayBox(startX + i * bayW, botBayY, `B${String(i + 1).padStart(2, '0')}`, true, vehicles[cols + i] || null);
    }

    const exitX = Math.floor(cssW * 0.44);
    const gatePostX = exitX + 44;
    const gatePostY = 236;
    const gateShouldOpen = now < gateOpenUntil || heat !== 'overheat';
    const gateAngle = gateShouldOpen ? -0.58 : 0;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(gatePostX, gatePostY - 18, 10, 22);
    ctx.fillStyle = gateShouldOpen ? '#1e293b' : '#ef4444';
    ctx.fillRect(gatePostX + 2, gatePostY - 15, 6, 6);
    ctx.fillStyle = gateShouldOpen ? '#22c55e' : '#1e293b';
    ctx.fillRect(gatePostX + 2, gatePostY - 7, 6, 6);
    ctx.save();
    ctx.translate(gatePostX + 2, gatePostY + 2);
    ctx.rotate(gateAngle);
    for (let seg = 0; seg < 56; seg += 8) {
      ctx.fillStyle = (seg / 8) % 2 === 0 ? '#ef4444' : '#f8fafc';
      ctx.fillRect(-seg - 8, -2, 8, 4);
    }
    ctx.restore();

    const crusherX = Math.min(cssW - 54, Math.max(gatePostX + 22, cssW - 60));
    const crusherY = 224;
    const crusherHot = now < crusherFlashUntil;
    const crusherGlowR = crusherHot ? 30 : 20;
    const cGrad = ctx.createRadialGradient(crusherX + 26, crusherY + 18, 2, crusherX + 26, crusherY + 18, crusherGlowR);
    cGrad.addColorStop(0, crusherHot ? 'rgba(34,211,238,0.42)' : 'rgba(34,211,238,0.16)');
    cGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cGrad;
    ctx.fillRect(crusherX - 6, crusherY - 10, 64, 54);
    const crusherKey = crusherHot ? 'crusher-hot' : (Math.sin(t * 3.5) > 0 ? 'crusher-1' : 'crusher-0');
    const crusherPal = {
      ...PIXEL_CRUSHER_PAL,
      C: crusherHot ? '#67E8F9' : (Math.sin(t * 3.5) > 0 ? '#22D3EE' : '#0891B2')
    };
    blitSprite(ctx, crusherKey, PIXEL_CRUSHER_GRID, crusherPal, crusherX, crusherY, 2);
    if (crusherHot) {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
      ctx.fillText('OK', crusherX + 18, crusherY + 4);
    }

    lastLayout = { cols, bays: bayRects, width: cssW, height: cssH, gateX: exitX + 12, gateY: 238, crusherX: crusherX + 18, crusherY: crusherY + 12, laneY: laneY + 8 };

    for (const bay of bayRects) {
      if (!bay.item || activeAnims.has(bay.item.key)) continue;
      if (pendingRecycleKeys.has(bay.item.key)) {
        const pulse = 0.22 + 0.14 * Math.sin(t * 6);
        const cx = bay.x + Math.floor(bay.w / 2);
        const cy = bay.y + Math.floor(bay.h / 2);
        ctx.fillStyle = `rgba(34,211,238,${pulse})`;
        ctx.fillRect(cx - 26, cy - 9, 52, 18);
        ctx.strokeStyle = 'rgba(103,232,249,0.75)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 26, cy - 9, 52, 18);
        ctx.fillStyle = '#67e8f9';
        ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('回收中…', cx, cy + 3.5);
        ctx.textAlign = 'left';
        continue;
      }
      const vType = bay.item.vehicle || 'sedan';
      const base = VEHICLE_BASES[vType] || SEDAN_BASE;
      const pal = VEHICLE_PALETTES[vType] || VEHICLE_PALETTES.sedan;
      const scale = 2;
      const vw = base[0].length * scale;
      const vh = base.length * scale;
      const bob = Math.round(Math.sin(t * (heat === 'overheat' ? 14 : 4.2) + bay.x * 0.05));
      const shake = heat === 'overheat' ? Math.round(Math.sin(t * 28 + bay.y)) : 0;
      const vx = bay.x + Math.floor((bay.w - vw) / 2) + shake;
      const vy = bay.y + Math.floor((bay.h - vh) / 2) + (bay.isBottom ? 2 : -1) + bob;
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.fillRect(vx + 4, vy + vh - 5, vw - 8, 4);
      blitSprite(ctx, `veh-${vType}`, base, pal, vx, vy, scale);

      if (heat === 'overheat' || vType === 'mining') {
        for (let p = 0; p < 3; p++) {
          const phase = ((t * 1.4 + p * 0.33 + bay.x * 0.01) % 1);
          const sx = vx + vw * 0.72 + Math.sin(phase * 5) * 4 + phase * 8;
          const sy = vy + 10 - phase * 22;
          const sr = 3 + Math.floor(phase * 3);
          ctx.fillStyle = `rgba(241,245,249,${(1 - phase) * 0.85})`;
          ctx.fillRect(Math.round(sx), Math.round(sy), sr, sr);
          ctx.fillStyle = `rgba(148,163,184,${(1 - phase) * 0.6})`;
          ctx.fillRect(Math.round(sx + 2), Math.round(sy + 2), sr - 1, sr - 1);
        }
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(shortBayLabel(bay.item), bay.x + bay.w - 5, bay.isBottom ? (bay.y + 11) : (bay.y + bay.h - 4));
      ctx.textAlign = 'left';
    }

    for (const [key, anim] of activeAnims.entries()) {
      const p = Math.min(1, (now - anim.startTime) / anim.duration);
      const base = VEHICLE_BASES[anim.vehicle] || SEDAN_BASE;
      const pal = VEHICLE_PALETTES[anim.vehicle] || VEHICLE_PALETTES.sedan;
      const vw = base[0].length * 2;
      const vh = base.length * 2;
      const startVx = anim.bay.x + Math.floor((anim.bay.w - vw) / 2);
      const startVy = anim.bay.y + Math.floor((anim.bay.h - vh) / 2);

      if (anim.type === 'release') {
        let vx = startVx;
        let vy = startVy;
        let alpha = 1;
        if (p < 0.16) {
          vx += Math.sin(p * 80) * 1.5;
          ctx.fillStyle = 'rgba(254,240,138,0.45)';
          ctx.beginPath();
          ctx.moveTo(vx + vw - 2, vy + vh * 0.6);
          ctx.lineTo(vx + vw + 18, vy + vh * 0.4);
          ctx.lineTo(vx + vw + 18, vy + vh * 0.85);
          ctx.closePath();
          ctx.fill();
        } else if (p < 0.4) {
          const k = (p - 0.16) / 0.24;
          vy = startVy + (lastLayout.laneY - startVy) * k;
        } else if (p < 0.72) {
          const k = (p - 0.4) / 0.32;
          vy = lastLayout.laneY;
          vx = startVx + (lastLayout.gateX - vw / 2 - startVx) * k;
        } else {
          const k = (p - 0.72) / 0.28;
          vx = lastLayout.gateX - vw / 2;
          vy = lastLayout.laneY + (cssH + 16 - lastLayout.laneY) * k;
          alpha = Math.max(0, 1 - k * 1.1);
        }
        drawGridOnCtx(ctx, base, pal, vx, vy, 2, alpha);
        if (p >= 0.16 && p < 0.92) {
          for (let ep = 0; ep < 3; ep++) {
            const ex = vx - 4 - ep * 6;
            const ey = vy + vh * 0.65 - ep * 2;
            ctx.fillStyle = `rgba(248,250,252,${(0.75 - ep * 0.22) * alpha})`;
            ctx.fillRect(Math.round(ex), Math.round(ey), 4 - ep, 4 - ep);
          }
        }
      } else if (anim.type === 'crush') {
        const cx = anim.bay.x + anim.bay.w / 2;
        const cy = anim.bay.y + anim.bay.h / 2;
        if (p < 0.28) {
          const k = p / 0.28;
          const squish = k > 0.7 ? 1 - (k - 0.7) * 2.2 : 1;
          ctx.save();
          ctx.translate(cx, startVy + vh);
          ctx.scale(1 + (1 - squish) * 0.35, Math.max(0.25, squish));
          drawGridOnCtx(ctx, base, pal, -vw / 2, -vh, 2);
          ctx.restore();
          const hy = anim.bay.y - 16 + k * (vh * 0.75);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(cx - 5, anim.bay.y - 20, 10, hy - anim.bay.y + 20);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx - 24, hy, 48, 12);
          for (let sx = -22; sx < 22; sx += 8) {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(cx + sx, hy + 2, 4, 8);
          }
          if (k > 0.78) {
            const r = 10 + (k - 0.78) * 90;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy + 4, r, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (p < 0.48) {
          const k = (p - 0.28) / 0.2;
          ctx.fillStyle = `rgba(250,204,21,${0.45 * (1 - k * 0.4)})`;
          ctx.fillRect(cx - 14, cy - 10, 28, 28);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx - 11, cy - 7, 22, 22);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(cx - 9, cy - 5, 18, 18);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(cx - 5, cy - 1, 10, 10);
        } else {
          const k = (p - 0.48) / 0.52;
          const gemColors = ['#facc15', '#22d3ee', '#4ade80', '#fde047', '#38bdf8', '#86efac'];
          for (let g = 0; g < 6; g++) {
            const gk = Math.max(0, Math.min(1, (k - g * 0.06) / 0.65));
            if (gk <= 0 || gk >= 1) continue;
            const gx = cx + (lastLayout.crusherX - cx) * gk + Math.sin(gk * Math.PI + g) * 14;
            const gy = cy + (lastLayout.crusherY - cy) * gk - Math.sin(gk * Math.PI) * (42 + g * 5);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(Math.round(gx) - 4, Math.round(gy) - 4, 8, 8);
            ctx.fillStyle = gemColors[g];
            ctx.fillRect(Math.round(gx) - 3, Math.round(gy) - 3, 6, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(gx) - 2, Math.round(gy) - 2, 2, 2);
          }
          if (k > 0.72) crusherFlashUntil = now + 700;
        }
      }
      if (p >= 1) activeAnims.delete(key);
    }

    ctx.restore();
  }

  async function refresh() {
    if (!currentCwd) {
      state = null;
      render();
      return;
    }
    try {
      const res = await (await api(`parking/state?cwd=${encodeURIComponent(currentCwd)}`)).json();
      state = res;
      const aliveChatKeys = new Set((res?.archivedChats || []).map(c => `chat:${c.id}`));
      for (const k of Array.from(pendingRecycleKeys)) {
        if (!aliveChatKeys.has(k)) pendingRecycleKeys.delete(k);
      }
      onStateChange?.(res);
    } catch (err) {
      status?.(err.message || '读取停车场状态失败', true);
    } finally {
      render();
    }
  }

  function triggerCanvasAnim(keys, type) {
    const now = performance.now();
    const duration = type === 'crush' ? 1050 : 920;
    if (type === 'release') gateOpenUntil = now + duration + 350;
    let started = false;
    for (const k of keys) {
      const bay = lastLayout.bays.find(b => b.item?.key === k);
      if (bay && bay.item) {
        activeAnims.set(k, { type, startTime: now, duration, vehicle: bay.item.vehicle, bay });
        started = true;
      }
    }
    if (!started) return Promise.resolve();
    startLoop();
    return new Promise(resolve => setTimeout(resolve, duration));
  }

  async function moveInboxItem(name, bucket) {
    try {
      await triggerCanvasAnim([`file:${name}`], 'crush');
      const res = await (await api('parking/file-bucket', { cwd: currentCwd, name, bucket })).json();
      const label = bucket === 'docs' ? '正式文档' : bucket === 'assets' ? '正式素材' : '冷底稿';
      const vaultNote = res?.vaultCount > 0 ? `（已拦截 ${res.vaultCount} 项敏感凭证至保险箱）` : '';
      status?.(`已将「${name}」归位到 ${label}${vaultNote}`, false);
      await refresh();
    } catch (err) {
      status?.(err.message || '归位失败', true);
    }
  }

  async function dismissChats(opts) {
    try {
      const keys = opts.all
        ? (state?.archivedChats || []).map(c => `chat:${c.id}`)
        : (opts.chatIds || []).map(id => `chat:${id}`);
      await triggerCanvasAnim(keys, opts.recycle ? 'crush' : 'release');
      const res = await (await api('parking/dismiss-chats', { cwd: currentCwd, ...opts })).json();
      if (opts.recycle) status?.(`已砸碎回收 ${res.count || 0} 辆车并化作知识晶体入库`, false);
      else status?.(opts.all ? `已放行 ${res.count || 0} 辆车，停车场已降温` : '已放行该辆小车（零文档改动）', false);
      await refresh();
    } catch (err) {
      status?.(err.message || '操作失败', true);
    }
  }

  function render() {
    root.replaceChildren();
    canvasEl = null;
    if (!state || !state.managed) {
      stopLoop();
      const empty = domEl('div', 'pk-empty-state');
      empty.append(
        createVehicleSprite('sedan', 'calm', { size: 'lg', tintByHeat: true }),
        domEl('div', 'pk-empty-title', '尚未选择项目文件夹'),
        domEl('div', 'pk-empty-sub', '请在上方选择项目或输入任意项目路径，即可打开专属 16-bit 像素停车场')
      );
      root.append(empty);
      return;
    }

    const heat = state.heat || 'calm';
    const total = Number(state.total) || 0;
    const inboxItems = Array.isArray(state.inboxItems) ? state.inboxItems : [];
    const archivedChats = Array.isArray(state.archivedChats) ? state.archivedChats : [];
    const heatText = heat === 'overheat' ? '红温冒烟' : heat === 'hot' ? '偏热' : heat === 'warm' ? '微温' : '冷静';
    currentCols = calcCols();

    const parkedVehicles = [
      ...inboxItems.map(f => ({
        key: `file:${f.name}`,
        kind: 'file',
        title: f.name,
        meta: f.isDir ? '目录' : formatBytesShort(f.size),
        vehicle: f.vehicle
      })),
      ...archivedChats.map(c => ({
        key: `chat:${c.id}`,
        kind: 'chat',
        id: c.id,
        title: c.title,
        meta: `${c.messageCount} 步`,
        vehicle: c.vehicle
      }))
    ];
    const bayCodeByKey = new Map();
    parkedVehicles.forEach((v, idx) => {
      const code = idx < currentCols
        ? `A${String(idx + 1).padStart(2, '0')}`
        : idx < currentCols * 2
          ? `B${String(idx - currentCols + 1).padStart(2, '0')}`
          : `Q${String(idx - currentCols * 2 + 1).padStart(2, '0')}`;
      v.bayCode = code;
      bayCodeByKey.set(v.key, code);
    });
    state._vehicles = parkedVehicles;

    const head = domEl('div', 'pk-head');
    const headLeft = domEl('div', 'pk-head-left');
    headLeft.append(
      domEl('span', 'pk-head-title', `${state.title || currentTitle} · 像素停车场`),
      domEl('span', `pk-heat-chip is-heat-${heat}`, `${heatText} · ${total}`)
    );

    const headActions = domEl('div', 'pk-head-actions');
    const copyReportBtn = document.createElement('button');
    copyReportBtn.type = 'button';
    copyReportBtn.className = 'pk-px-btn';
    copyReportBtn.title = '导出当前停车场检验报告 Markdown';
    copyReportBtn.append(icon('copy', { size: 12 }), domEl('span', '', '导出报告'));
    copyReportBtn.onclick = async () => {
      copyReportBtn.disabled = true;
      try {
        const res = await (await api(`parking/export?cwd=${encodeURIComponent(currentCwd)}`)).json();
        if (res?.markdown) {
          onCopyText?.(res.markdown, '已复制停车场状态报告');
        }
      } catch (err) {
        status?.(err.message || '导出失败', true);
      } finally {
        copyReportBtn.disabled = false;
      }
    };

    const refreshBtn = document.createElement('button');
    refreshBtn.type = 'button';
    refreshBtn.className = 'pk-px-btn';
    refreshBtn.title = '刷新停车场状态';
    refreshBtn.append(icon('refresh', { size: 12 }));
    refreshBtn.onclick = () => void refresh();
    headActions.append(copyReportBtn, refreshBtn);
    head.append(headLeft, headActions);
    root.append(head);

    const stage = domEl('div', `pk-lot-stage is-heat-${heat}`);
    const cv = document.createElement('canvas');
    cv.className = 'pk-lot-canvas';
    cv.style.width = '100%';
    cv.style.height = '264px';
    cv.style.display = 'block';
    cv.onclick = (e) => {
      const rect = cv.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = lastLayout.bays.find(b => b.item && mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
      if (!hit?.item) return;
      selectedItemKey = hit.item.key;
      for (const el of root.querySelectorAll('.pk-card.is-selected')) el.classList.remove('is-selected');
      const card = root.querySelector(`.pk-card[data-key="${CSS.escape(hit.item.key)}"]`);
      if (card) {
        card.classList.add('is-selected');
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };
    cv.onmousemove = (e) => {
      const rect = cv.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = lastLayout.bays.find(b => b.item && mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
      cv.style.cursor = hit ? 'pointer' : 'default';
      cv.title = hit ? `[${hit.code}] ${hit.item.title}` : '';
    };
    stage.append(cv);
    canvasEl = cv;
    if (parkedVehicles.length > currentCols * 2) {
      stage.append(domEl('div', 'pk-lot-overflow', `入口外另有 ${parkedVehicles.length - currentCols * 2} 辆车排队等候（拉宽窗口自动扩充车位）`));
    }
    root.append(stage);
    drawParkingCanvas(performance.now());
    if (visible && inViewport && tabActive) startLoop();

    const body = domEl('div', 'pk-body');
    if (total === 0) {
      const clean = domEl('div', 'pk-all-clear');
      clean.append(
        createVehicleSprite('sports', 'calm', { size: 'md' }),
        domEl('div', 'pk-all-clear-title', '停车场已清空，冷静运转中'),
        domEl('div', 'pk-all-clear-sub', '以后杂物放进 _inbox/，或归档新对话后，小车会自动停入对应车位。')
      );
      body.append(clean);
    }

    if (inboxItems.length) {
      const sec = domEl('div', 'pk-section');
      sec.append(domEl('div', 'pk-section-title', `待归位文件 (${inboxItems.length})`));
      for (const item of inboxItems) {
        const bayCode = bayCodeByKey.get(`file:${item.name}`) || '--';
        const row = domEl('div', 'pk-card' + (`file:${item.name}` === selectedItemKey ? ' is-selected' : ''));
        row.dataset.key = `file:${item.name}`;
        const info = domEl('div', 'pk-card-info');
        info.append(
          domEl('span', 'pk-card-bay', bayCode),
          createVehicleSprite(item.vehicle, 'calm', { size: 'xs' }),
          domEl('div', 'pk-card-text', '')
        );
        info.lastChild.append(
          domEl('div', 'pk-card-name', item.name),
          domEl('div', 'pk-card-meta', `${VEHICLE_LABELS[item.vehicle] || '轿车'} · ${item.isDir ? '目录' : formatBytesShort(item.size)}`)
        );
        const actions = domEl('div', 'pk-card-actions');
        for (const [bKey, bLabel] of [['docs', '文档'], ['assets', '素材'], ['archive', '冷归档']]) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'pk-px-btn';
          b.textContent = bLabel;
          b.onclick = () => void moveInboxItem(item.name, bKey);
          actions.append(b);
        }
        row.append(info, actions);
        sec.append(row);
      }
      body.append(sec);
    }

    if (archivedChats.length) {
      const sec = domEl('div', 'pk-section');
      sec.append(domEl('div', 'pk-section-title', `待处理对话车辆 (${archivedChats.length})`));
      for (const c of archivedChats) {
        const bayCode = bayCodeByKey.get(`chat:${c.id}`) || '--';
        const row = domEl('div', 'pk-card is-chat-card' + (`chat:${c.id}` === selectedItemKey ? ' is-selected' : ''));
        row.dataset.key = `chat:${c.id}`;
        const topLine = domEl('div', 'pk-card-top');
        const info = domEl('div', 'pk-card-info');
        info.append(
          domEl('span', 'pk-card-bay', bayCode),
          createVehicleSprite(c.vehicle, c.vehicle === 'mining' ? 'hot' : 'calm', { size: 'xs' }),
          domEl('div', 'pk-card-text', '')
        );
        info.lastChild.append(
          domEl('div', 'pk-card-name', c.title),
          domEl('div', 'pk-card-meta', `${VEHICLE_LABELS[c.vehicle] || '轿车'} · ${c.turnCount} 轮 (${c.messageCount} 步)`)
        );

        const actions = domEl('div', 'pk-card-actions');
        const passBtn = document.createElement('button');
        passBtn.type = 'button';
        passBtn.className = 'pk-px-btn is-go';
        passBtn.textContent = '放行';
        passBtn.title = '不采纳 / 无需沉淀：开走消号';
        passBtn.onclick = () => void dismissChats({ chatIds: [c.id] });

        const recycleBtn = document.createElement('button');
        recycleBtn.type = 'button';
        recycleBtn.className = 'pk-px-btn is-crush';
        const isRecycling = pendingRecycleKeys.has(`chat:${c.id}`);
        recycleBtn.textContent = isRecycling ? '回收中…' : '回收';
        recycleBtn.title = '砸碎提炼精华入库';
        if (isRecycling) {
          passBtn.disabled = true;
          recycleBtn.disabled = true;
        }
        recycleBtn.onclick = async () => {
          recycleBtn.disabled = true;
          passBtn.disabled = true;
          if (state.demo) {
            await dismissChats({ chatIds: [c.id], recycle: true });
            return;
          }
          try {
            await triggerCanvasAnim([`chat:${c.id}`], 'crush');
            pendingRecycleKeys.add(`chat:${c.id}`);
            render();
            onRecycleChat?.(currentCwd, state.title || currentTitle, { ...c, bayCode });
          } finally {
            pendingRecycleKeys.delete(`chat:${c.id}`);
            render();
          }
        };
        actions.append(passBtn, recycleBtn);
        topLine.append(info, actions);
        row.append(topLine);

        if (c.curatedNote) {
          const tagPrefix = c.curatedTarget ? `[拟入 ${c.curatedTarget}] ` : '';
          row.append(domEl('div', 'pk-card-summary', `${tagPrefix}${c.curatedNote}`));
        }
        sec.append(row);
      }
      body.append(sec);
    }
    root.append(body);

    const footer = domEl('div', 'pk-footer');
    if (archivedChats.length) {
      const clearAllBtn = document.createElement('button');
      clearAllBtn.type = 'button';
      clearAllBtn.className = 'pk-px-btn is-go pk-footer-btn';
      clearAllBtn.textContent = `全部放行 (${archivedChats.length})`;
      clearAllBtn.onclick = () => void dismissChats({ all: true });
      footer.append(clearAllBtn);
    }
    const aiAllBtn = document.createElement('button');
    aiAllBtn.type = 'button';
    aiAllBtn.className = 'pk-px-btn is-ai pk-footer-btn';
    aiAllBtn.append(icon('sparkle', { size: 12 }), domEl('span', '', state.demo ? '模拟 AI 一键预分拣' : '生成 AI 分拣指令'));
    aiAllBtn.onclick = () => {
      onStartAiTidy?.(currentCwd, state.title || currentTitle, { cars: parkedVehicles });
    };
    footer.append(aiAllBtn);
    root.append(footer);
  }

  return {
    setProject(cwd, title = '') {
      currentCwd = cwd || '';
      currentTitle = title || '';
      void refresh();
    },
    setVisible(v) {
      visible = Boolean(v);
      if (visible && inViewport && tabActive) startLoop();
      else stopLoop();
    },
    refresh
  };
}
