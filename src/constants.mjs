import {
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync
} from 'node:fs';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';

export const VERSION = '1.0.0';

export const INBOX_SYSTEM_FILES = new Set(['tidy-log.md', 'curation-draft.json']);

export const VEHICLE_TIERS = {
  sports: { id: 'sports', label: '迷你跑车', fileDesc: '< 50 KB', chatDesc: '< 10 条' },
  sedan:  { id: 'sedan',  label: '复古轿车', fileDesc: '50 KB – 500 KB', chatDesc: '10 – 23 条' },
  van:    { id: 'van',    label: '厢式货车', fileDesc: '500 KB – 5 MB', chatDesc: '24 – 43 条' },
  truck:  { id: 'truck',  label: '重型大货车', fileDesc: '5 MB – 50 MB / 文件夹', chatDesc: '44 – 79 条' },
  mining: { id: 'mining', label: '巨型矿卡', fileDesc: '≥ 50 MB', chatDesc: '≥ 80 条' }
};

export const HEAT_LEVELS = {
  calm:     { id: 'calm',     label: '冷静',     threshold: '0 辆' },
  warm:     { id: 'warm',     label: '微温',     threshold: '1 – 2 辆' },
  hot:      { id: 'hot',      label: '偏热',     threshold: '3 – 5 辆' },
  overheat: { id: 'overheat', label: '红温冒烟', threshold: '≥ 6 辆' }
};

export function classifyFileVehicle(size, isDir) {
  if (isDir) return 'truck';
  if (size >= 50 * 1024 * 1024) return 'mining';
  if (size >= 5 * 1024 * 1024) return 'truck';
  if (size >= 500 * 1024) return 'van';
  if (size >= 50 * 1024) return 'sedan';
  return 'sports';
}

export function classifyChatVehicle(msgCount) {
  const n = Number(msgCount) || 0;
  if (n >= 80) return 'mining';
  if (n >= 44) return 'truck';
  if (n >= 24) return 'van';
  if (n >= 10) return 'sedan';
  return 'sports';
}

export function computeHeat(total) {
  const n = Number(total) || 0;
  if (n >= 6) return 'overheat';
  if (n >= 3) return 'hot';
  if (n >= 1) return 'warm';
  return 'calm';
}

export function normalizePathKey(p) {
  const raw = String(p || '').trim();
  if (!raw) return '';
  let resolved = path.resolve(raw);
  try {
    resolved = realpathSync(resolved);
  } catch {}
  const sep = path.sep;
  while (resolved.length > 1 && resolved.endsWith(sep)) {
    if (process.platform === 'win32' && /^[A-Za-z]:\\$/.test(resolved)) break;
    resolved = resolved.slice(0, -1);
  }
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

export function isSafeProjectDir(dirPath) {
  if (!dirPath || typeof dirPath !== 'string' || !path.isAbsolute(dirPath)) return false;
  let real;
  try {
    real = realpathSync(dirPath);
  } catch {
    return false;
  }
  if (!statSync(real, { throwIfNoEntry: false })?.isDirectory()) return false;
  const home = normalizePathKey(os.homedir());
  const normReal = normalizePathKey(real);
  if (!normReal || normReal === home) return false;
  if (path.dirname(real) === real) return false;
  if (/^[A-Za-z]:\\?$/.test(real)) return false;
  const blocked = new Set(['/', '/Users', '/home', '/root', '/tmp', '/var', '/etc', '/System', '/Applications', '/bin', '/sbin', '/usr']);
  if (blocked.has(real)) return false;
  return true;
}

export function movePathSafe(src, dst) {
  try {
    renameSync(src, dst);
  } catch (err) {
    if (err?.code !== 'EXDEV') throw err;
    cpSync(src, dst, { recursive: true });
    rmSync(src, { recursive: true, force: true });
  }
}

export function scanInboxItems(cwd) {
  const items = [];
  const inboxDir = path.join(cwd, '_inbox');
  if (!statSync(inboxDir, { throwIfNoEntry: false })?.isDirectory()) return items;
  try {
    for (const entry of readdirSync(inboxDir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || INBOX_SYSTEM_FILES.has(entry.name)) continue;
      const full = path.join(inboxDir, entry.name);
      const st = statSync(full, { throwIfNoEntry: false });
      if (!st) continue;
      const isDir = st.isDirectory();
      const size = isDir ? 0 : st.size;
      items.push({
        name: entry.name,
        isDir,
        size,
        mtime: Math.round(st.mtimeMs),
        full,
        vehicle: classifyFileVehicle(size, isDir)
      });
    }
  } catch {}
  items.sort((a, b) => b.size - a.size || b.mtime - a.mtime);
  return items;
}

export function readCurationDraft(cwd) {
  const draftPath = path.join(cwd, '_inbox', 'curation-draft.json');
  if (!statSync(draftPath, { throwIfNoEntry: false })?.isFile()) return {};
  try {
    const parsed = JSON.parse(readFileSync(draftPath, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function writeCurationDraft(cwd, entriesMap) {
  if (!isSafeProjectDir(cwd) || !entriesMap || typeof entriesMap !== 'object' || Array.isArray(entriesMap)) {
    throw new Error('无效的草稿写入参数。');
  }
  const real = realpathSync(cwd);
  const inboxDir = path.join(real, '_inbox');
  mkdirSync(inboxDir, { recursive: true, mode: 0o700 });
  const draftPath = path.join(inboxDir, 'curation-draft.json');
  const existing = readCurationDraft(real);
  const next = { ...existing };
  for (const [k, v] of Object.entries(entriesMap)) {
    const key = String(k || '').trim();
    if (!key) continue;
    if (v === null) {
      delete next[key];
    } else if (typeof v === 'string') {
      next[key] = { summary: v.trim().slice(0, 200), target: '', status: '新增' };
    } else if (v && typeof v === 'object') {
      next[key] = {
        summary: String(v.summary || v.proposal || '').trim().slice(0, 200),
        target: String(v.target || '').trim().slice(0, 120),
        status: String(v.status || '新增').trim().slice(0, 40)
      };
    }
  }
  const tmp = `${draftPath}.${randomUUID()}`;
  writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  renameSync(tmp, draftPath);
  return { path: draftPath, count: Object.keys(next).length };
}

export function pruneCurationDraftEntries(folderPath, chatIds = []) {
  if (!folderPath || !Array.isArray(chatIds) || !chatIds.length) return;
  const draftPath = path.join(folderPath, '_inbox', 'curation-draft.json');
  if (!statSync(draftPath, { throwIfNoEntry: false })?.isFile()) return;
  try {
    const parsed = JSON.parse(readFileSync(draftPath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
    let changed = false;
    for (const id of chatIds) {
      const full = String(id || '').trim();
      if (!full) continue;
      const shortId = full.slice(0, 8);
      if (Object.prototype.hasOwnProperty.call(parsed, full)) {
        delete parsed[full];
        changed = true;
      }
      if (shortId && Object.prototype.hasOwnProperty.call(parsed, shortId)) {
        delete parsed[shortId];
        changed = true;
      }
    }
    if (!changed) return;
    if (Object.keys(parsed).length === 0) {
      unlinkSync(draftPath);
    } else {
      const tmp = `${draftPath}.${randomUUID()}`;
      writeFileSync(tmp, JSON.stringify(parsed, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
      renameSync(tmp, draftPath);
    }
  } catch {}
}

export function ensureProjectScaffold(dirPath) {
  if (!isSafeProjectDir(dirPath)) {
    return { ok: false, created: [], error: '不允许在系统根目录或用户主目录直接初始化停车场。' };
  }
  const real = realpathSync(dirPath);
  const created = [];
  const ensureDir = (rel) => {
    const full = path.join(real, rel);
    if (!statSync(full, { throwIfNoEntry: false })) {
      mkdirSync(full, { recursive: true, mode: 0o700 });
      created.push(rel);
    }
  };
  ensureDir('_inbox');
  ensureDir(path.join('docs', 'contracts'));
  ensureDir('assets');
  ensureDir('archive');

  const projName = path.basename(real) || 'project';
  const indexPath = path.join(real, '_INDEX.md');
  if (!statSync(indexPath, { throwIfNoEntry: false })) {
    const content = [
      `# ${projName} · 统一资产索引 (_INDEX)`,
      '',
      '| 名称 | 归属 | 路径 | 登记时间 |',
      '| :--- | :--- | :--- | :--- |',
      ''
    ].join('\n');
    writeFileSync(indexPath, content, { mode: 0o600, flag: 'wx' });
    created.push('_INDEX.md');
  }

  const agentsPath = path.join(real, 'AGENTS.md');
  if (!statSync(agentsPath, { throwIfNoEntry: false })) {
    const rules = [
      `# ${projName} 项目规则`,
      '',
      '## 像素停车场与知识沉淀约定',
      '- 非代码杂物与临时文件统一先放入 `_inbox/`，分拣后归位到 `docs/`、`assets/` 或 `archive/`，并登记进 `_INDEX.md`。',
      '- 对话整理遵循「防旧覆盖新」铁律：先读取现行 `AGENTS.md` 与 `docs/contracts/`，高频硬禁令写入常驻规则，长篇文档写入 `docs/`，绝不回流过期旧结论。',
      '- 归档文件自动通过本地安全保险箱扫描 8 类敏感凭证。',
      ''
    ].join('\n');
    writeFileSync(agentsPath, rules, { mode: 0o600, flag: 'wx' });
    created.push('AGENTS.md');
  }

  return { ok: true, cwd: real, created };
}

export function appendIndexAndLog(cwd, { origName, finalName, bucket }) {
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const relDst = `${bucket}/${finalName}`;
  const bucketLabel = bucket === 'docs' ? '正式文档' : bucket === 'assets' ? '正式素材' : '冷底稿';

  const idxPath = path.join(cwd, '_INDEX.md');
  const idxExists = statSync(idxPath, { throwIfNoEntry: false })?.isFile();
  const idxHeader = idxExists
    ? ''
    : `# ${path.basename(cwd)} · 统一资产索引 (_INDEX)\n\n| 名称 | 归属 | 路径 | 登记时间 |\n| :--- | :--- | :--- | :--- |\n`;
  writeFileSync(idxPath, `${idxHeader}| ${finalName} | ${bucketLabel} | [${relDst}](${relDst}) | ${nowStr} |\n`, {
    flag: 'a',
    mode: 0o600
  });

  const inboxDir = path.join(cwd, '_inbox');
  mkdirSync(inboxDir, { recursive: true, mode: 0o700 });
  const logPath = path.join(inboxDir, 'tidy-log.md');
  writeFileSync(logPath, `- ${nowStr} | \`_inbox/${origName}\` -> \`${relDst}\` (${bucketLabel})\n`, {
    flag: 'a',
    mode: 0o600
  });
}

export function formatBytesShort(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}
