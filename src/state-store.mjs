import { mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { normalizePathKey } from './constants.mjs';

export function getStateFilePath() {
  const custom = process.env.PIXEL_PARKING_STATE_FILE;
  if (custom && custom.trim()) return path.resolve(custom.trim());
  return path.join(os.homedir(), '.pixel-parking', 'state.json');
}

function createEmptyState() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    curated: {}
  };
}

export function loadStateStore() {
  const filePath = getStateFilePath();
  if (!statSync(filePath, { throwIfNoEntry: false })?.isFile()) {
    return createEmptyState();
  }
  try {
    const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
    if (!parsed || typeof parsed !== 'object') return createEmptyState();
    const curated = parsed.curated && typeof parsed.curated === 'object' && !Array.isArray(parsed.curated)
      ? parsed.curated
      : {};
    return {
      version: Number(parsed.version) || 1,
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
      curated
    };
  } catch {
    return createEmptyState();
  }
}

export function saveStateStore(state) {
  const filePath = getStateFilePath();
  const dir = path.dirname(filePath);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const payload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    curated: state?.curated && typeof state.curated === 'object' ? state.curated : {}
  };
  const tmp = `${filePath}.${randomUUID()}`;
  writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  renameSync(tmp, filePath);
  return filePath;
}

export function getLastCuratedAt(cwd, chatId) {
  const key = normalizePathKey(cwd);
  const id = String(chatId || '').trim();
  if (!key || !id) return 0;
  const state = loadStateStore();
  const projectMap = state.curated[key];
  if (!projectMap || typeof projectMap !== 'object') return 0;
  return Number(projectMap[id]) || 0;
}

export function getProjectCuratedMap(cwd) {
  const key = normalizePathKey(cwd);
  if (!key) return {};
  const state = loadStateStore();
  const map = state.curated[key];
  return map && typeof map === 'object' ? { ...map } : {};
}

export function setManyCurated(cwd, entries) {
  const key = normalizePathKey(cwd);
  if (!key || !Array.isArray(entries) || entries.length === 0) return 0;
  const state = loadStateStore();
  if (!state.curated[key] || typeof state.curated[key] !== 'object') {
    state.curated[key] = {};
  }
  const now = Date.now();
  let count = 0;
  for (const item of entries) {
    const id = typeof item === 'string' ? item.trim() : String(item?.id || '').trim();
    if (!id) continue;
    const itemTs = typeof item === 'object' ? (Number(item?.updatedAt) || 0) : 0;
    const prevTs = Number(state.curated[key][id]) || 0;
    state.curated[key][id] = Math.max(now, itemTs, prevTs);
    count++;
  }
  if (count > 0) saveStateStore(state);
  return count;
}

export function setLastCuratedAt(cwd, chatId, ts = Date.now()) {
  return setManyCurated(cwd, [{ id: chatId, updatedAt: ts }]);
}
