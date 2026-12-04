// Standalone Client-Side 60fps 16-bit Pixel Parking Interactive Playground
// Zero backend required, pure DOM APIs only (zero HTML injection), IntersectionObserver idle 0% CPU.

function domEl(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function buildPixelGridSvg(grid, palette) {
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
function blitSprite(ctx, cacheKey, grid, pal, ox, oy, scale = 2) {
  const fullKey = `${cacheKey}:${scale}`;
  let cv = spriteBitmapCache.get(fullKey);
  if (!cv) {
    const h = grid.length;
    const w = grid[0]?.length || 1;
    cv = document.createElement('canvas');
    cv.width = w * scale;
    cv.height = h * scale;
    const off = cv.getContext('2d');
    if (off) {
      off.imageSmoothingEnabled = false;
      drawGridOnCtx(off, grid, pal, 0, 0, scale, 1);
    }
    spriteBitmapCache.set(fullKey, cv);
  }
  ctx.drawImage(cv, Math.round(ox), Math.round(oy));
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
const PIXEL_BUSH_GRID = ['..OOOOOO..', '.OGHGGGGO.', 'OGHGGGGSGO', 'OGGGGGSSGO', '.OOOOOOOO.'];
const PIXEL_LAMP_GRID = ['..OOOO..', '.OLLLLLO', '.OLLLLLO', '..OOOO..', '...OO...', '...OP...', '...OP...', '...OP...', '...OP...', '..OOOO..'];
const PIXEL_PSIGN_GRID = ['.OOOOOOOO.', 'OBBBBBBBBO', 'OBBWWWWBBO', 'OBBWBBWBBO', 'OBBWWWWBBO', 'OBBWBBBBBO', 'OBBWBBBBBO', 'OBBBBBBBBO', '.OOOOOOOO.', '....OO....', '....OO....'];
const PIXEL_PSIGN_PAL = { O: '#0F172A', B: '#2563EB', W: '#FFFFFF' };
const PIXEL_SPEED_GRID = ['..OOOO..', '.ORRRRO.', 'ORWWWWRO', 'ORWKKWRO', 'ORWKKWRO', 'ORWWWWRO', '.ORRRRO.', '..OOOO..', '...OO...', '...OO...'];
const PIXEL_SPEED_PAL = { O: '#0F172A', R: '#EF4444', W: '#FFFFFF', K: '#0F172A' };
const PIXEL_CONE_GRID = ['...OO...', '..OSSO..', '..OWWO..', '.OSSSSO.', '.OWWWWO.', 'OSSSSSSO', 'OOOOOOOO'];
const PIXEL_CONE_PAL = { O: '#2B1108', S: '#F97316', W: '#F8FAFC' };
const PIXEL_BOOTH_GRID = ['.OOOOOOOOOOOOOOOO.', 'OHHHHHHHHHHHHHHHHO', 'OBBBBBBBBBBBBBBBBO', '.OOWWWWWWWWWWWWOO.', '.OOWGGWWWWWWWWWOO.', '.OOWGWWWWWWWWWOO..', '.OOTTTTTTTTTTTTOO.', '.OOBBBBBBBBBBBBOO.', '.OOBBBSSSSSBBBBOO.', '.OOBBBBBBBBBBBBOO.', '.OOOOOOOOOOOOOOOO.'];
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

export const VEHICLE_BASES = { sports: SPORTS_BASE, sedan: SEDAN_BASE, van: VAN_BASE, truck: TRUCK_BASE, mining: MINING_BASE };
export const VEHICLE_LABELS = { sports: '迷你跑车', sedan: '复古轿车', van: '厢式货车', truck: '重型大货车', mining: '巨型矿卡' };
export const VEHICLE_PALETTES = {
  sports: { O: '#0F172A', B: '#06B6D4', H: '#67E8F9', S: '#0E7490', W: '#CFFAFE', G: '#FFFFFF', L: '#FEF08A', D: '#F43F5E', T: '#CBD5E1', K: '#1E293B', R: '#E2E8F0', E: '#38BDF8', M: '#64748B', X: '#94A3B8' },
  sedan:  { O: '#1E293B', B: '#3B82F6', H: '#93C5FD', S: '#1D4ED8', W: '#BAE6FD', G: '#FFFFFF', L: '#FEF08A', D: '#F87171', T: '#CBD5E1', K: '#1F2937', R: '#E2E8F0', E: '#60A5FA', M: '#64748B', X: '#94A3B8' },
  van:    { O: '#271A0C', B: '#F59E0B', H: '#FDE68A', S: '#B45309', W: '#FEF3C7', G: '#FFFFFF', L: '#FFFBEB', D: '#EF4444', T: '#F8FAFC', K: '#1F2937', R: '#E2E8F0', E: '#FBBF24', M: '#64748B', X: '#94A3B8' },
  truck:  { O: '#2B1108', B: '#F97316', H: '#FDBA74', S: '#C2410C', W: '#FFEDD5', G: '#FFFFFF', L: '#FEF08A', D: '#DC2626', T: '#E2E8F0', K: '#1F2937', R: '#CBD5E1', E: '#FDE047', M: '#64748B', X: '#94A3B8' },
  mining: { O: '#271A08', B: '#EAB308', H: '#FEF08A', S: '#A16207', W: '#E0F2FE', G: '#FFFFFF', L: '#FEF9C3', D: '#EF4444', T: '#475569', K: '#18181B', R: '#FACC15', E: '#FEF08A', M: '#57534E', X: '#A8A29E' }
};

export function createSpriteNode(type = 'sedan', sizeClass = 'md') {
  const base = VEHICLE_BASES[type] || SEDAN_BASE;
  const pal = VEHICLE_PALETTES[type] || VEHICLE_PALETTES.sedan;
  const wrap = domEl('span', `pg-sprite is-${type} is-${sizeClass}`);
  wrap.append(buildPixelGridSvg(base, pal));
  return wrap;
}

function initialDemoState() {
  return {
    crystals: 1,
    releasedCount: 0,
    filesMoved: 0,
    logs: [
      '[知识晶体] 离屏位图缓存规范 -> AGENTS.md'
    ],
    inbox: [
      { key: 'file:spec-draft.md', kind: 'file', title: 'spec-draft.md', meta: '16 KB', vehicle: 'sports' },
      { key: 'file:ui-sprites.zip', kind: 'file', title: 'ui-sprites.zip', meta: '2.4 MB', vehicle: 'van' },
      { key: 'file:raw-logs.txt', kind: 'file', title: 'raw-logs.txt (含模拟密钥)', meta: '9.1 MB', vehicle: 'truck', hasSecret: true }
    ],
    chats: [
      { key: 'chat:c1', id: 'c1', kind: 'chat', title: '全站渲染性能优化复盘', meta: '92 步', vehicle: 'mining', note: '', target: 'AGENTS.md' },
      { key: 'chat:c2', id: 'c2', kind: 'chat', title: '跨模块数据契约版本升级', meta: '48 步', vehicle: 'truck', note: '', target: 'docs/contracts/v2.md' },
      { key: 'chat:c3', id: 'c3', kind: 'chat', title: '旧版构建脚本临时排障', meta: '16 步', vehicle: 'sedan', note: '', target: '冲突拦截·已过时' },
      { key: 'chat:c4', id: 'c4', kind: 'chat', title: '快速核对 CI 缓存命名', meta: '6 步', vehicle: 'sports', note: '', target: '无需沉淀' }
    ]
  };
}

export function mountPixelPlayground(rootEl) {
  if (!rootEl) return;
  let model = initialDemoState();
  let selectedKey = '';
  let canvasEl = null;
  let bgCache = null;
  let bgKey = '';
  let rafId = 0;
  let lastFrameAt = 0;
  let inView = true;
  let tabActive = document.visibilityState !== 'hidden';
  let crusherFlashUntil = 0;
  let gateOpenUntil = 0;
  const activeAnims = new Map();
  let layout = { cols: 4, bays: [], width: 640, height: 264, gateX: 280, gateY: 238, crusherX: 560, crusherY: 236, laneY: 117 };

  const calcCols = () => {
    const w = rootEl.clientWidth || 680;
    return Math.max(3, Math.min(6, Math.floor((w - 24) / 112)));
  };

  const getHeat = () => {
    const total = model.inbox.length + model.chats.length;
    if (total >= 6) return { id: 'overheat', label: '红温冒烟', total };
    if (total >= 3) return { id: 'hot', label: '偏热', total };
    if (total >= 1) return { id: 'warm', label: '微温', total };
    return { id: 'calm', label: '冷静', total };
  };

  const shortLabel = (str) => {
    const s = String(str || '').trim();
    return s.length > 5 ? s.slice(0, 5) + '…' : s;
  };

  function ensureBg(cssW, cssH, dpr, cols) {
    const key = `${cssW}x${cssH}@${dpr}:${cols}`;
    if (bgCache && bgKey === key) return bgCache;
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

    const step = Math.max(64, Math.floor(cssW / Math.max(4, cols + 1)));
    for (let x = 10; x < cssW - 26; x += step) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x + 4, 24, 18, 4);
      blitSprite(ctx, 'pg-tree', PIXEL_TREE_GRID, PIXEL_TREE_PAL, x, 6, 2);
      blitSprite(ctx, 'pg-bush', PIXEL_BUSH_GRID, PIXEL_TREE_PAL, x + 26, 21, 2);
    }
    blitSprite(ctx, 'pg-psign', PIXEL_PSIGN_GRID, PIXEL_PSIGN_PAL, Math.round(cssW * 0.22), 10, 2);
    blitSprite(ctx, 'pg-speed', PIXEL_SPEED_GRID, PIXEL_SPEED_PAL, Math.round(cssW * 0.74), 11, 2);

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
      ctx.fillRect(dx, laneY + 17, 10, 2);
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
    blitSprite(ctx, 'pg-cone', PIXEL_CONE_GRID, PIXEL_CONE_PAL, Math.max(4, boothX - 18), 240, 2);
    blitSprite(ctx, 'pg-booth', PIXEL_BOOTH_GRID, PIXEL_BOOTH_PAL, boothX, 226, 2);

    bgCache = off;
    bgKey = key;
    return off;
  }

  function drawCanvas(now) {
    if (!canvasEl) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(300, canvasEl.clientWidth || 640);
    const cssH = 264;
    if (canvasEl.width !== Math.round(cssW * dpr) || canvasEl.height !== Math.round(cssH * dpr)) {
      canvasEl.width = Math.round(cssW * dpr);
      canvasEl.height = Math.round(cssH * dpr);
    }
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const heatInfo = getHeat();
    const heat = heatInfo.id;
    const cols = calcCols();
    const t = now * 0.001;

    const bg = ensureBg(cssW, cssH, dpr, cols);
    if (bg) ctx.drawImage(bg, 0, 0);
    ctx.scale(dpr, dpr);

    const lampKey = heat === 'overheat' ? (Math.sin(t * 9) > 0 ? 'pg-lr1' : 'pg-lr2') : 'pg-lw';
    const lampPal = heat === 'overheat'
      ? { O: '#450A0A', L: (Math.sin(t * 9) > 0 ? '#EF4444' : '#FCA5A5'), P: '#64748B' }
      : { O: '#0F172A', L: '#FEF08A', P: '#64748B' };
    const step = Math.max(64, Math.floor(cssW / Math.max(4, cols + 1)));
    for (let x = 10; x < cssW - 26; x += step) {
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

    const padX = 12;
    const bayW = Math.min(120, Math.floor((cssW - padX * 2) / cols));
    const startX = Math.floor((cssW - bayW * cols) / 2);
    const vehicles = [...model.inbox, ...model.chats];
    const bayRects = [];

    const drawBay = (bx, by, code, isBot, item) => {
      const isSel = item && item.key === selectedKey;
      ctx.fillStyle = isSel ? 'rgba(250,204,21,0.14)' : (item ? 'rgba(15,23,42,0.28)' : 'rgba(15,23,42,0.15)');
      ctx.fillRect(bx + 1, by, bayW - 2, 60);
      ctx.fillStyle = isSel ? '#facc15' : '#cbd5e1';
      ctx.fillRect(bx, by, 2, 60);
      ctx.fillRect(bx + bayW - 2, by, 2, 60);
      if (!isBot) ctx.fillRect(bx, by, bayW, 2);
      else ctx.fillRect(bx, by + 58, bayW, 2);
      const stW = Math.min(54, bayW - 24);
      const stX = bx + Math.floor((bayW - stW) / 2);
      const stY = isBot ? (by + 52) : (by + 4);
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
      ctx.fillText(code, bx + 5, isBot ? (by + 11) : (by + 56));
      if (!item) {
        ctx.fillStyle = 'rgba(148,163,184,0.2)';
        ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('P', bx + Math.floor(bayW / 2), by + 35);
        ctx.textAlign = 'left';
      }
      bayRects.push({ x: bx, y: by, w: bayW, h: 60, code, isBot, item });
    };

    for (let i = 0; i < cols; i++) drawBay(startX + i * bayW, 45, `A${String(i + 1).padStart(2, '0')}`, false, vehicles[i] || null);
    for (let i = 0; i < cols; i++) drawBay(startX + i * bayW, 149, `B${String(i + 1).padStart(2, '0')}`, true, vehicles[cols + i] || null);

    const exitX = Math.floor(cssW * 0.44);
    const gatePostX = exitX + 44;
    const gatePostY = 236;
    const gateOpen = now < gateOpenUntil || heat !== 'overheat';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(gatePostX, gatePostY - 18, 10, 22);
    ctx.fillStyle = gateOpen ? '#1e293b' : '#ef4444';
    ctx.fillRect(gatePostX + 2, gatePostY - 15, 6, 6);
    ctx.fillStyle = gateOpen ? '#22c55e' : '#1e293b';
    ctx.fillRect(gatePostX + 2, gatePostY - 7, 6, 6);
    ctx.save();
    ctx.translate(gatePostX + 2, gatePostY + 2);
    ctx.rotate(gateOpen ? -0.58 : 0);
    for (let seg = 0; seg < 56; seg += 8) {
      ctx.fillStyle = (seg / 8) % 2 === 0 ? '#ef4444' : '#f8fafc';
      ctx.fillRect(-seg - 8, -2, 8, 4);
    }
    ctx.restore();

    const crusherX = Math.min(cssW - 54, Math.max(gatePostX + 22, cssW - 60));
    const crusherY = 224;
    const crusherHot = now < crusherFlashUntil;
    const cGrad = ctx.createRadialGradient(crusherX + 26, crusherY + 18, 2, crusherX + 26, crusherY + 18, crusherHot ? 30 : 20);
    cGrad.addColorStop(0, crusherHot ? 'rgba(34,211,238,0.45)' : 'rgba(34,211,238,0.16)');
    cGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cGrad;
    ctx.fillRect(crusherX - 6, crusherY - 10, 64, 54);
    const cKey = crusherHot ? 'pg-ch' : (Math.sin(t * 3.5) > 0 ? 'pg-c1' : 'pg-c0');
    blitSprite(ctx, cKey, PIXEL_CRUSHER_GRID, { ...PIXEL_CRUSHER_PAL, C: crusherHot ? '#67E8F9' : (Math.sin(t * 3.5) > 0 ? '#22D3EE' : '#0891B2') }, crusherX, crusherY, 2);

    layout = { cols, bays: bayRects, width: cssW, height: cssH, gateX: exitX + 12, gateY: 238, crusherX: crusherX + 18, crusherY: crusherY + 12, laneY: 117 };

    for (const bay of bayRects) {
      if (!bay.item || activeAnims.has(bay.item.key)) continue;
      const vType = bay.item.vehicle || 'sedan';
      const base = VEHICLE_BASES[vType] || SEDAN_BASE;
      const pal = VEHICLE_PALETTES[vType] || VEHICLE_PALETTES.sedan;
      const vw = base[0].length * 2;
      const vh = base.length * 2;
      const bob = Math.round(Math.sin(t * (heat === 'overheat' ? 14 : 4.2) + bay.x * 0.05));
      const shake = heat === 'overheat' ? Math.round(Math.sin(t * 28 + bay.y)) : 0;
      const vx = bay.x + Math.floor((bay.w - vw) / 2) + shake;
      const vy = bay.y + Math.floor((bay.h - vh) / 2) + (bay.isBot ? 2 : -1) + bob;
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.fillRect(vx + 4, vy + vh - 5, vw - 8, 4);
      blitSprite(ctx, `pg-v-${vType}`, base, pal, vx, vy, 2);

      if (heat === 'overheat' || vType === 'mining') {
        for (let p = 0; p < 3; p++) {
          const phase = ((t * 1.4 + p * 0.33 + bay.x * 0.01) % 1);
          const sx = vx + vw * 0.72 + Math.sin(phase * 5) * 4 + phase * 8;
          const sy = vy + 10 - phase * 22;
          const sr = 3 + Math.floor(phase * 3);
          ctx.fillStyle = `rgba(241,245,249,${(1 - phase) * 0.85})`;
          ctx.fillRect(Math.round(sx), Math.round(sy), sr, sr);
        }
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(shortLabel(bay.item.title), bay.x + bay.w - 5, bay.isBot ? (bay.y + 11) : (bay.y + 56));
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
          vy = startVy + (layout.laneY - startVy) * k;
        } else if (p < 0.72) {
          const k = (p - 0.4) / 0.32;
          vy = layout.laneY;
          vx = startVx + (layout.gateX - vw / 2 - startVx) * k;
        } else {
          const k = (p - 0.72) / 0.28;
          vx = layout.gateX - vw / 2;
          vy = layout.laneY + (cssH + 16 - layout.laneY) * k;
          alpha = Math.max(0, 1 - k * 1.1);
        }
        drawGridOnCtx(ctx, base, pal, vx, vy, 2, alpha);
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
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy + 4, 10 + (k - 0.78) * 90, 0, Math.PI * 2);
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
          const gems = ['#facc15', '#22d3ee', '#4ade80', '#fde047', '#38bdf8', '#86efac'];
          for (let g = 0; g < 6; g++) {
            const gk = Math.max(0, Math.min(1, (k - g * 0.06) / 0.65));
            if (gk <= 0 || gk >= 1) continue;
            const gx = cx + (layout.crusherX - cx) * gk + Math.sin(gk * Math.PI + g) * 14;
            const gy = cy + (layout.crusherY - cy) * gk - Math.sin(gk * Math.PI) * (42 + g * 5);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(Math.round(gx) - 4, Math.round(gy) - 4, 8, 8);
            ctx.fillStyle = gems[g];
            ctx.fillRect(Math.round(gx) - 3, Math.round(gy) - 3, 6, 6);
          }
          if (k > 0.72) crusherFlashUntil = now + 700;
        }
      }
      if (p >= 1) activeAnims.delete(key);
    }
    ctx.restore();
  }

  function startLoop() {
    if (rafId || !inView || !tabActive || !canvasEl) return;
    const tick = (now) => {
      if (!inView || !tabActive || !canvasEl || !canvasEl.isConnected) {
        rafId = 0;
        return;
      }
      const busy = activeAnims.size > 0 || now < crusherFlashUntil || now < gateOpenUntil;
      if (now - lastFrameAt >= (busy ? 16 : 83)) {
        lastFrameAt = now;
        drawCanvas(now);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function triggerAnim(keys, type) {
    const now = performance.now();
    const duration = type === 'crush' ? 1020 : 900;
    if (type === 'release') gateOpenUntil = now + duration + 320;
    let started = false;
    for (const k of keys) {
      const bay = layout.bays.find(b => b.item?.key === k);
      if (bay && bay.item) {
        activeAnims.set(k, { type, startTime: now, duration, vehicle: bay.item.vehicle, bay });
        started = true;
      }
    }
    if (!started) return Promise.resolve();
    startLoop();
    return new Promise(r => setTimeout(r, duration));
  }

  function render() {
    rootEl.replaceChildren();
    const heat = getHeat();
    const allItems = [...model.inbox, ...model.chats];

    const topHud = domEl('div', 'pg-hud');
    const leftHud = domEl('div', 'pg-hud-left');
    leftHud.append(
      domEl('span', 'pg-hud-title', 'LIVE PLAYGROUND · 点击按钮亲眼看动画'),
      domEl('span', `pg-heat-pill is-${heat.id}`, `热度：${heat.label} (${heat.total} 辆)`),
      domEl('span', 'pg-stat-pill', `知识晶体：${model.crystals}`)
    );
    const rightHud = domEl('div', 'pg-hud-right');
    const aiBtn = document.createElement('button');
    aiBtn.type = 'button';
    aiBtn.className = 'px-btn is-blue';
    aiBtn.textContent = 'AI 一键预分拣';
    aiBtn.onclick = () => {
      model.chats = model.chats.map(c => ({
        ...c,
        note: c.target === '冲突拦截·已过时'
          ? '检测到过期脚本结论，与现行方案冲突，建议直接「放行」零污染消号。'
          : c.target === '无需沉淀'
            ? '一次性问答，无需占用规则层，建议直接「放行」。'
            : `提炼完成：建议压缩写入 ${c.target}（只留 5% 精华规则）。`
      }));
      model.logs.unshift('[AI 预分拣] 已为场内对话生成拟去向提案，可直接点「放行」或「回收」');
      render();
    };

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'px-btn';
    resetBtn.textContent = '重置演练场';
    resetBtn.onclick = () => {
      model = initialDemoState();
      selectedKey = '';
      render();
    };
    rightHud.append(aiBtn, resetBtn);
    topHud.append(leftHud, rightHud);

    const stage = domEl('div', `pg-stage is-${heat.id}`);
    const cv = document.createElement('canvas');
    cv.className = 'pg-canvas';
    cv.style.width = '100%';
    cv.style.height = '264px';
    cv.style.display = 'block';
    cv.onclick = (e) => {
      const rect = cv.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = layout.bays.find(b => b.item && mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
      if (!hit?.item) return;
      selectedKey = hit.item.key;
      render();
    };
    stage.append(cv);
    canvasEl = cv;

    const cols = domEl('div', 'pg-cards-grid');
    const listWrap = domEl('div', 'pg-card-list');
    if (allItems.length === 0) {
      const clean = domEl('div', 'pg-empty');
      clean.append(
        createSpriteNode('sports', 'md'),
        domEl('div', 'pg-empty-title', '停车场已清空！当前热度：冷静'),
        domEl('div', 'pg-empty-sub', `累计放行 ${model.releasedCount} 辆，提炼 ${model.crystals} 颗知识晶体，归位 ${model.filesMoved} 份文件。点击右上角「重置演练场」再玩一次。`)
      );
      listWrap.append(clean);
    } else {
      for (let i = 0; i < allItems.length; i++) {
        const item = allItems[i];
        const bayCode = i < layout.cols ? `A${String(i + 1).padStart(2, '0')}` : `B${String(i - layout.cols + 1).padStart(2, '0')}`;
        const card = domEl('div', 'pg-card' + (item.key === selectedKey ? ' is-selected' : ''));
        const top = domEl('div', 'pg-card-top');
        const info = domEl('div', 'pg-card-info');
        info.append(
          domEl('span', 'pg-bay-code', bayCode),
          createSpriteNode(item.vehicle, 'xs'),
          domEl('div', 'pg-card-meta-wrap', '')
        );
        info.lastChild.append(
          domEl('div', 'pg-card-title', item.title),
          domEl('div', 'pg-card-sub', `${VEHICLE_LABELS[item.vehicle]} · ${item.meta}`)
        );
        const acts = domEl('div', 'pg-card-acts');
        if (item.kind === 'file') {
          for (const [bKey, bTxt] of [['docs', '文档'], ['assets', '素材'], ['archive', '冷归档']]) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'px-btn';
            btn.textContent = bTxt;
            btn.onclick = async () => {
              await triggerAnim([item.key], 'crush');
              model.inbox = model.inbox.filter(x => x.key !== item.key);
              model.filesMoved++;
              const secNote = (bKey === 'archive' && item.hasSecret) ? ' [保险箱已拦截 2 组模拟密钥]' : '';
              model.logs.unshift(`[_INDEX.md] _inbox/${item.title} -> ${bKey}/${item.title}${secNote}`);
              render();
            };
            acts.append(btn);
          }
        } else {
          const passBtn = document.createElement('button');
          passBtn.type = 'button';
          passBtn.className = 'px-btn is-green';
          passBtn.textContent = '放行';
          passBtn.onclick = async () => {
            await triggerAnim([item.key], 'release');
            model.chats = model.chats.filter(x => x.key !== item.key);
            model.releasedCount++;
            model.logs.unshift(`[放行消号] ${item.title} 已驶出停车场（零文档改动）`);
            render();
          };
          const crushBtn = document.createElement('button');
          crushBtn.type = 'button';
          crushBtn.className = 'px-btn is-orange';
          crushBtn.textContent = '回收';
          crushBtn.onclick = async () => {
            await triggerAnim([item.key], 'crush');
            model.chats = model.chats.filter(x => x.key !== item.key);
            model.crystals++;
            model.logs.unshift(`[知识晶体 +1] 砸碎「${item.title}」提炼入库 -> ${item.target}`);
            render();
          };
          acts.append(passBtn, crushBtn);
        }
        top.append(info, acts);
        card.append(top);
        if (item.note) {
          card.append(domEl('div', 'pg-card-note', `[拟入 ${item.target}] ${item.note}`));
        }
        listWrap.append(card);
      }
    }

    const logBox = domEl('div', 'pg-log-box');
    logBox.append(domEl('div', 'pg-log-head', '实时流转与保险箱日志 (_INDEX & Vault)'));
    const logList = domEl('div', 'pg-log-items');
    for (const row of model.logs.slice(0, 7)) {
      logList.append(domEl('div', 'pg-log-row', row));
    }
    if (model.chats.length > 0) {
      const clearAll = document.createElement('button');
      clearAll.type = 'button';
      clearAll.className = 'px-btn is-green pg-clear-all';
      clearAll.textContent = `全部放行 (${model.chats.length} 辆)`;
      clearAll.onclick = async () => {
        const keys = model.chats.map(c => c.key);
        await triggerAnim(keys, 'release');
        model.releasedCount += model.chats.length;
        model.chats = [];
        model.logs.unshift(`[批量放行] 全部待处理对话已清场驶离`);
        render();
      };
      logBox.append(logList, clearAll);
    } else {
      logBox.append(logList);
    }

    cols.append(listWrap, logBox);
    rootEl.append(topHud, stage, cols);
    drawCanvas(performance.now());
    if (inView && tabActive) startLoop();
  }

  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver((entries) => {
      inView = entries.some(e => e.isIntersecting);
      if (inView && tabActive) startLoop();
      else stopLoop();
    }, { threshold: 0.05 });
    io.observe(rootEl);
  }
  document.addEventListener('visibilitychange', () => {
    tabActive = document.visibilityState !== 'hidden';
    if (tabActive && inView) startLoop();
    else stopLoop();
  });

  render();
}
