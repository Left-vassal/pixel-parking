import { statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { classifyChatVehicle, isSafeProjectDir, normalizePathKey } from '../constants.mjs';
import { getProjectCuratedMap, setManyCurated } from '../state-store.mjs';

export function getDefaultDshDbPath() {
  const custom = process.env.PIXEL_PARKING_DSH_DB;
  if (custom && custom.trim()) return path.resolve(custom.trim());
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(appData, 'AI Workbench', 'history.sqlite');
  }
  if (process.platform === 'linux') {
    const cfg = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
    return path.join(cfg, 'AI Workbench', 'history.sqlite');
  }
  return path.join(os.homedir(), 'Library', 'Application Support', 'AI Workbench', 'history.sqlite');
}

function openDbReadOnly(dbPath) {
  if (!statSync(dbPath, { throwIfNoEntry: false })?.isFile()) return null;
  return new DatabaseSync(dbPath, { readOnly: true });
}

export function createDshAdapter(options = {}) {
  const dbPath = options.dbPath ? path.resolve(options.dbPath) : getDefaultDshDbPath();

  return {
    id: 'dsh',
    label: 'DSH Antigravity Mode 工作台',
    dbPath,
    get available() {
      return Boolean(statSync(dbPath, { throwIfNoEntry: false })?.isFile());
    },
    listWorkspaces() {
      const db = openDbReadOnly(dbPath);
      if (!db) return [];
      try {
        const tables = new Set(
          db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name)
        );
        const out = [];
        const seen = new Set();
        if (tables.has('workspaces')) {
          for (const row of db.prepare('SELECT path, title FROM workspaces ORDER BY addedAt DESC').all()) {
            const p = String(row.path || '').trim();
            if (!isSafeProjectDir(p)) continue;
            const k = normalizePathKey(p);
            if (!k || seen.has(k)) continue;
            seen.add(k);
            out.push({ path: p, title: String(row.title || path.basename(p) || p), source: 'dsh' });
          }
        }
        return out;
      } catch {
        return [];
      } finally {
        db.close();
      }
    },
    listChatsForProject(cwd) {
      const db = openDbReadOnly(dbPath);
      const targetKey = normalizePathKey(cwd);
      if (!db || !targetKey) return { pendingChats: [], activeCount: 0, totalArchivedCount: 0 };
      try {
        const curatedMap = getProjectCuratedMap(cwd);
        const rows = db.prepare(
          'SELECT id, cwd, title, archived, updatedAt, messageCount, lastCuratedAt FROM chat_meta'
        ).all();
        const pendingChats = [];
        let activeCount = 0;
        let totalArchivedCount = 0;

        for (const row of rows) {
          if (normalizePathKey(row.cwd) !== targetKey) continue;
          const isArchived = Number(row.archived) === 1;
          if (isArchived) totalArchivedCount++;
          else activeCount++;
          if (!isArchived) continue;
          const msgCount = Number(row.messageCount) || 0;
          if (msgCount <= 0) continue;
          const updatedAt = Number(row.updatedAt) || 0;
          const effectiveCuratedAt = Math.max(Number(row.lastCuratedAt) || 0, Number(curatedMap[row.id]) || 0);
          if (updatedAt <= effectiveCuratedAt) continue;

          pendingChats.push({
            id: row.id,
            title: String(row.title || '').trim() || '新对话',
            messageCount: msgCount,
            turnCount: Math.max(1, Math.floor(msgCount / 2)),
            updatedAt,
            archived: true,
            vehicle: classifyChatVehicle(msgCount)
          });
        }
        pendingChats.sort((a, b) => b.messageCount - a.messageCount || b.updatedAt - a.updatedAt);
        return { pendingChats, activeCount, totalArchivedCount };
      } catch {
        return { pendingChats: [], activeCount: 0, totalArchivedCount: 0 };
      } finally {
        db.close();
      }
    },
    markCurated(cwd, chats) {
      return setManyCurated(cwd, chats);
    }
  };
}
