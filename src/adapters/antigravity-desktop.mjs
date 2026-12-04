import { statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { classifyChatVehicle, isSafeProjectDir, normalizePathKey } from '../constants.mjs';
import { getProjectCuratedMap, setManyCurated } from '../state-store.mjs';

export function getDefaultAntigravityDbPath() {
  const custom = process.env.PIXEL_PARKING_AGY_DB;
  if (custom && custom.trim()) return path.resolve(custom.trim());
  return path.join(os.homedir(), '.gemini', 'antigravity', 'conversation_summaries.db');
}

function parseWorkspaceUris(raw) {
  if (!raw || typeof raw !== 'string') return [];
  let list = [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) list = parsed;
  } catch {
    list = raw.split(',').map(s => s.trim()).filter(Boolean);
  }
  const paths = [];
  for (const uri of list) {
    const u = String(uri || '').trim();
    if (!u) continue;
    try {
      if (u.startsWith('file://')) {
        paths.push(fileURLToPath(u));
      } else if (path.isAbsolute(u)) {
        paths.push(u);
      }
    } catch {}
  }
  return paths;
}

function parseIsoTimeMs(str, fallbackMs = 0) {
  const s = String(str || '').trim();
  if (!s) return Number(fallbackMs) || 0;
  // Format seen in Antigravity SQLite: "2026-11-28 07:30:48.754415+00:00"
  const normalized = s.includes('T') ? s : s.replace(' ', 'T');
  const parsed = Date.parse(normalized);
  if (!Number.isNaN(parsed)) return parsed;
  return Number(fallbackMs) || 0;
}

function openDbReadOnly(dbPath) {
  if (!statSync(dbPath, { throwIfNoEntry: false })?.isFile()) return null;
  // Strictly read-only: NEVER write or alter the official Antigravity database.
  return new DatabaseSync(dbPath, { readOnly: true });
}

function readAllRows(dbPath) {
  const db = openDbReadOnly(dbPath);
  if (!db) return { available: false, rows: [] };
  try {
    const tables = new Set(
      db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name)
    );
    if (!tables.has('conversation_summaries')) {
      return { available: false, rows: [] };
    }

    const ftsById = new Map();
    if (tables.has('conversations_fts')) {
      try {
        // Cast nanosecond timestamps down to ms in SQL to avoid JS safe-integer overflow
        const ftsRows = db.prepare(
          'SELECT conversation_id, MAX(CAST(archived AS INTEGER)) AS archived, ' +
          'MAX(CAST(step_count AS INTEGER)) AS fts_steps, ' +
          'MAX(CAST(last_modified_time / 1000000 AS INTEGER)) AS mtime_ms ' +
          'FROM conversations_fts GROUP BY conversation_id'
        ).all();
        for (const r of ftsRows) {
          if (r?.conversation_id) {
            ftsById.set(r.conversation_id, {
              archived: Number(r.archived) === 1,
              ftsSteps: Number(r.fts_steps) || 0,
              mtimeMs: Number(r.mtime_ms) || 0
            });
          }
        }
      } catch {}
    }

    const sumRows = db.prepare(
      'SELECT conversation_id, title, preview, step_count, last_modified_time, ' +
      'workspace_uris, status, nesting_depth, parent_conversation_id ' +
      'FROM conversation_summaries'
    ).all();

    const rows = [];
    for (const r of sumRows) {
      const id = String(r.conversation_id || '').trim();
      if (!id) continue;
      const fts = ftsById.get(id) || { archived: false, ftsSteps: 0, mtimeMs: 0 };
      const stepCount = Math.max(Number(r.step_count) || 0, fts.ftsSteps || 0);
      const updatedAt = parseIsoTimeMs(r.last_modified_time, fts.mtimeMs);
      const workspacePaths = parseWorkspaceUris(r.workspace_uris);
      rows.push({
        id,
        title: String(r.title || '').trim() || '未命名会话',
        preview: String(r.preview || '').trim(),
        stepCount,
        updatedAt,
        archived: fts.archived,
        status: String(r.status || ''),
        isSubagent: (Number(r.nesting_depth) || 0) > 0 || Boolean(String(r.parent_conversation_id || '').trim()),
        workspacePaths
      });
    }
    return { available: true, rows };
  } finally {
    db.close();
  }
}

export function createAntigravityDesktopAdapter(options = {}) {
  const dbPath = options.dbPath ? path.resolve(options.dbPath) : getDefaultAntigravityDbPath();

  return {
    id: 'antigravity-desktop',
    label: '官方 Antigravity 桌面端 (只读库)',
    dbPath,
    get available() {
      return Boolean(statSync(dbPath, { throwIfNoEntry: false })?.isFile());
    },
    listWorkspaces() {
      const { available, rows } = readAllRows(dbPath);
      if (!available) return [];
      const seen = new Map();
      for (const r of rows) {
        for (const ws of r.workspacePaths) {
          if (!isSafeProjectDir(ws)) continue;
          const key = normalizePathKey(ws);
          if (!key || seen.has(key)) continue;
          seen.set(key, {
            path: ws,
            title: path.basename(ws) || ws,
            source: 'antigravity-desktop'
          });
        }
      }
      return Array.from(seen.values()).sort((a, b) => a.title.localeCompare(b.title));
    },
    listChatsForProject(cwd, { includeUnarchivedIdle = false } = {}) {
      const targetKey = normalizePathKey(cwd);
      const { available, rows } = readAllRows(dbPath);
      if (!available || !targetKey) {
        return { pendingChats: [], activeCount: 0, totalArchivedCount: 0 };
      }
      const curatedMap = getProjectCuratedMap(cwd);
      const pendingChats = [];
      let activeCount = 0;
      let totalArchivedCount = 0;

      for (const r of rows) {
        if (r.isSubagent) continue;
        const matchesProject = r.workspacePaths.some(ws => normalizePathKey(ws) === targetKey);
        if (!matchesProject) continue;

        if (r.archived) totalArchivedCount++;
        else activeCount++;

        const eligible = r.archived || (includeUnarchivedIdle && r.status === 'CASCADE_RUN_STATUS_IDLE');
        if (!eligible) continue;
        if (r.stepCount <= 0) continue;

        const lastCuratedAt = Number(curatedMap[r.id]) || 0;
        if (r.updatedAt <= lastCuratedAt) continue;

        pendingChats.push({
          id: r.id,
          title: r.title,
          messageCount: r.stepCount,
          turnCount: Math.max(1, Math.floor(r.stepCount / 2)),
          updatedAt: r.updatedAt,
          archived: r.archived,
          vehicle: classifyChatVehicle(r.stepCount)
        });
      }

      pendingChats.sort((a, b) => b.messageCount - a.messageCount || b.updatedAt - a.updatedAt);
      return { pendingChats, activeCount, totalArchivedCount };
    },
    markCurated(cwd, chats) {
      return setManyCurated(cwd, chats);
    }
  };
}
