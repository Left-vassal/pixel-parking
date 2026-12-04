import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { classifyChatVehicle, isSafeProjectDir } from '../constants.mjs';
import { getProjectCuratedMap, setManyCurated } from '../state-store.mjs';

const CHAT_DIRS = ['对话记录', 'chats', '.chats'];

function parseChatMarkdownMeta(filePath, fallbackId) {
  const st = statSync(filePath, { throwIfNoEntry: false });
  if (!st || !st.isFile()) return null;
  let title = fallbackId;
  let msgCount = Math.max(2, Math.round(st.size / 600));
  try {
    const content = readFileSync(filePath, 'utf8').slice(0, 64 * 1024);
    const titleMatch = content.match(/^#\s+(.+)$/m);
    if (titleMatch && titleMatch[1].trim()) {
      title = titleMatch[1].trim();
    }
    const turns = content.match(/^##\s+.+$/gm);
    if (turns && turns.length > 0) {
      msgCount = turns.length;
    }
  } catch {}
  return {
    id: fallbackId,
    title,
    messageCount: msgCount,
    turnCount: Math.max(1, Math.floor(msgCount / 2)),
    updatedAt: Math.round(st.mtimeMs),
    archived: true,
    archiveFile: filePath,
    vehicle: classifyChatVehicle(msgCount)
  };
}

export function createUniversalAdapter(options = {}) {
  const defaultCwd = options.cwd && isSafeProjectDir(options.cwd) ? path.resolve(options.cwd) : '';

  return {
    id: 'universal',
    label: '通用项目目录模式 (跨工具 / 跨系统)',
    dbPath: '',
    available: true,
    listWorkspaces() {
      if (!defaultCwd) return [];
      return [{ path: defaultCwd, title: path.basename(defaultCwd) || defaultCwd, source: 'universal' }];
    },
    listChatsForProject(cwd) {
      if (!isSafeProjectDir(cwd)) return { pendingChats: [], activeCount: 0, totalArchivedCount: 0 };
      const curatedMap = getProjectCuratedMap(cwd);
      const pendingChats = [];
      let totalArchivedCount = 0;

      for (const dirName of CHAT_DIRS) {
        const dirPath = path.join(cwd, dirName);
        if (!statSync(dirPath, { throwIfNoEntry: false })?.isDirectory()) continue;
        let entries = [];
        try {
          entries = readdirSync(dirPath, { withFileTypes: true });
        } catch {
          continue;
        }
        for (const entry of entries) {
          if (!entry.isFile()) continue;
          if (entry.name.startsWith('.') || entry.name === '_INDEX.md' || !entry.name.endsWith('.md')) continue;
          const id = entry.name.slice(0, -3);
          const meta = parseChatMarkdownMeta(path.join(dirPath, entry.name), id);
          if (!meta) continue;
          totalArchivedCount++;
          const lastCuratedAt = Number(curatedMap[id]) || 0;
          if (meta.updatedAt <= lastCuratedAt) continue;
          pendingChats.push(meta);
        }
      }

      pendingChats.sort((a, b) => b.messageCount - a.messageCount || b.updatedAt - a.updatedAt);
      return { pendingChats, activeCount: 0, totalArchivedCount };
    },
    markCurated(cwd, chats) {
      return setManyCurated(cwd, chats);
    }
  };
}
