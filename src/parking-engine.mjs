import { mkdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { createAdapter } from './adapters/index.mjs';
import {
  appendIndexAndLog,
  computeHeat,
  ensureProjectScaffold,
  formatBytesShort,
  isSafeProjectDir,
  movePathSafe,
  normalizePathKey,
  pruneCurationDraftEntries,
  readCurationDraft,
  scanInboxItems,
  VERSION,
  writeCurationDraft
} from './constants.mjs';
import { createDemoStore } from './demo-store.mjs';
import { getStateFilePath } from './state-store.mjs';
import { getVaultLogFile, quarantineFile, scanDirectoryForSecrets } from './vault.mjs';

export class ParkingEngine {
  constructor(options = {}) {
    this.demoMode = Boolean(options.demo);
    this.requestedMode = String(options.mode || 'auto').trim().toLowerCase();
    this.defaultCwd = options.cwd ? path.resolve(options.cwd) : '';
    this.adapterOptions = {
      cwd: this.defaultCwd,
      dbPath: options.dbPath
    };
    this.demoStore = this.demoMode ? createDemoStore() : null;
  }

  getAdapter(modeOverride = '') {
    const mode = modeOverride || this.requestedMode || 'auto';
    return createAdapter(mode, this.adapterOptions);
  }

  getMeta() {
    if (this.demoMode) {
      return {
        version: VERSION,
        mode: 'demo',
        modeLabel: 'DEMO 沙盒演练模式',
        demo: true,
        stateFile: getStateFilePath(),
        vaultLogFile: getVaultLogFile(),
        platform: process.platform
      };
    }
    const adapter = this.getAdapter();
    return {
      version: VERSION,
      mode: adapter.id,
      modeLabel: adapter.label,
      available: adapter.available,
      dbPath: adapter.dbPath || '',
      demo: false,
      stateFile: getStateFilePath(),
      vaultLogFile: getVaultLogFile(),
      platform: process.platform
    };
  }

  listWorkspaces() {
    if (this.demoMode) {
      return this.demoStore.listWorkspaces();
    }
    const adapter = this.getAdapter();
    const list = adapter.listWorkspaces();
    const seen = new Set(list.map(w => normalizePathKey(w.path)));
    if (this.defaultCwd && isSafeProjectDir(this.defaultCwd)) {
      const real = realpathSync(this.defaultCwd);
      const k = normalizePathKey(real);
      if (!seen.has(k)) {
        list.unshift({ path: real, title: path.basename(real) || real, source: adapter.id });
      }
    }
    return list;
  }

  getState(cwd, opts = {}) {
    if (this.demoMode) {
      return this.demoStore.getState(cwd);
    }
    const targetRaw = String(cwd || this.defaultCwd || '').trim();
    if (!targetRaw || !isSafeProjectDir(targetRaw)) {
      return {
        managed: false,
        demo: false,
        mode: this.getAdapter().id,
        cwd: targetRaw,
        title: '',
        heat: 'calm',
        total: 0,
        inboxItems: [],
        archivedChats: []
      };
    }
    const target = realpathSync(targetRaw);
    const adapter = this.getAdapter(opts.mode);
    const inboxItems = scanInboxItems(target);
    const drafts = readCurationDraft(target);
    const chatData = adapter.listChatsForProject(target, {
      includeUnarchivedIdle: Boolean(opts.includeUnarchivedIdle)
    });

    const archivedChats = chatData.pendingChats.map(c => {
      const draftEntry = drafts[c.id] || drafts[c.id.slice(0, 8)] || null;
      const curatedNote = typeof draftEntry === 'string'
        ? draftEntry.trim().slice(0, 180)
        : String(draftEntry?.summary || draftEntry?.proposal || '').trim().slice(0, 180);
      const curatedTarget = typeof draftEntry === 'object' && draftEntry ? String(draftEntry.target || '').trim() : '';
      const curatedStatus = typeof draftEntry === 'object' && draftEntry ? String(draftEntry.status || '').trim() : '';
      return {
        ...c,
        curatedNote,
        curatedTarget,
        curatedStatus
      };
    });

    const total = inboxItems.length + archivedChats.length;
    const heat = computeHeat(total);

    return {
      managed: true,
      demo: false,
      mode: adapter.id,
      modeLabel: adapter.label,
      cwd: target,
      title: path.basename(target) || target,
      heat,
      total,
      inboxCount: inboxItems.length,
      pendingArchivedCount: archivedChats.length,
      activeCount: chatData.activeCount,
      totalArchivedCount: chatData.totalArchivedCount,
      inboxItems,
      archivedChats
    };
  }

  initScaffold(cwd) {
    if (this.demoMode) {
      return { ok: true, demo: true, created: ['_inbox', 'docs/contracts', 'assets', 'archive', '_INDEX.md', 'AGENTS.md'] };
    }
    const targetRaw = String(cwd || this.defaultCwd || '').trim();
    return ensureProjectScaffold(targetRaw);
  }

  moveInboxFile(cwd, name, bucket, { quarantineSecrets = true } = {}) {
    if (this.demoMode) {
      return this.demoStore.moveInboxFile(cwd, name, bucket, { quarantineSecrets });
    }
    const targetRaw = String(cwd || this.defaultCwd || '').trim();
    const cleanName = String(name || '').trim();
    const cleanBucket = String(bucket || '').trim();
    if (!isSafeProjectDir(targetRaw)) {
      throw new Error('无效的项目目录。');
    }
    if (!cleanName || cleanName.includes('/') || cleanName.includes('\\') || cleanName === '.' || cleanName === '..') {
      throw new Error('无效的文件名。');
    }
    if (!['docs', 'assets', 'archive'].includes(cleanBucket)) {
      throw new Error('目标桶仅支持 docs、assets 或 archive。');
    }

    const target = realpathSync(targetRaw);
    const src = path.join(target, '_inbox', cleanName);
    if (!statSync(src, { throwIfNoEntry: false })) {
      throw new Error('停车场中找不到该文件。');
    }

    const destDir = path.join(target, cleanBucket);
    mkdirSync(destDir, { recursive: true, mode: 0o700 });
    let finalName = cleanName;
    let dst = path.join(destDir, finalName);
    if (statSync(dst, { throwIfNoEntry: false })) {
      const ext = path.extname(cleanName);
      const stem = ext ? cleanName.slice(0, -ext.length) : cleanName;
      finalName = `${stem}-${Date.now().toString().slice(-6)}${ext}`;
      dst = path.join(destDir, finalName);
    }

    movePathSafe(src, dst);

    let vaultCount = 0;
    let vaultRefs = [];
    if (cleanBucket === 'archive' && quarantineSecrets) {
      const st = statSync(dst, { throwIfNoEntry: false });
      if (st?.isFile()) {
        const res = quarantineFile(dst, { dryRun: false, cwd: target });
        vaultCount = res.vaultCount;
        vaultRefs = res.refs;
      } else if (st?.isDirectory()) {
        const res = scanDirectoryForSecrets(dst, { dryRun: false, cwd: target });
        vaultCount = res.totalHits;
        vaultRefs = res.findings.flatMap(f => f.refs);
      }
    }

    appendIndexAndLog(target, { origName: cleanName, finalName, bucket: cleanBucket });
    return {
      ok: true,
      from: `_inbox/${cleanName}`,
      to: `${cleanBucket}/${finalName}`,
      vaultCount,
      vaultRefs
    };
  }

  dismissChats(cwd, opts = {}) {
    if (this.demoMode) {
      return this.demoStore.dismissChats(cwd, opts);
    }
    const targetRaw = String(cwd || this.defaultCwd || '').trim();
    if (!isSafeProjectDir(targetRaw)) {
      throw new Error('无效的项目目录。');
    }
    const target = realpathSync(targetRaw);
    const adapter = this.getAdapter(opts.mode);
    const { pendingChats } = adapter.listChatsForProject(target, { includeUnarchivedIdle: true });
    const byId = new Map(pendingChats.map(c => [c.id, c]));

    let toMark = [];
    if (opts.all === true) {
      toMark = pendingChats.filter(c => c.archived);
    } else {
      const ids = Array.isArray(opts.chatIds) ? opts.chatIds.map(x => String(x || '').trim()).filter(Boolean) : [];
      for (const id of ids) {
        const found = byId.get(id);
        toMark.push(found || { id, updatedAt: Date.now() });
      }
    }

    const count = adapter.markCurated(target, toMark);
    const dismissedIds = toMark.map(c => c.id);
    pruneCurationDraftEntries(target, dismissedIds);
    return { ok: true, count, dismissedIds };
  }

  writeCurationDraft(cwd, entriesMap) {
    if (this.demoMode) {
      return this.demoStore.writeCurationDraft(cwd, entriesMap);
    }
    return writeCurationDraft(cwd, entriesMap);
  }

  vaultScan(cwd, { dryRun = true } = {}) {
    if (this.demoMode) {
      return this.demoStore.vaultScan(cwd);
    }
    const targetRaw = String(cwd || this.defaultCwd || '').trim();
    if (!isSafeProjectDir(targetRaw)) {
      throw new Error('无效的项目目录。');
    }
    const target = realpathSync(targetRaw);
    const inboxDir = path.join(target, '_inbox');
    const scanRoot = statSync(inboxDir, { throwIfNoEntry: false })?.isDirectory() ? inboxDir : target;
    return scanDirectoryForSecrets(scanRoot, { dryRun, cwd: target });
  }

  exportReport(cwd) {
    if (this.demoMode) {
      return this.demoStore.exportReport(cwd);
    }
    const state = this.getState(cwd);
    if (!state.managed) {
      throw new Error('无效的项目目录。');
    }
    const target = state.cwd;
    const fmtSize = formatBytesShort;
    const fmtTime = (ms) => ms ? new Date(ms).toISOString().slice(0, 16).replace('T', ' ') : '-';
    const checkDir = (rel) => statSync(path.join(target, rel), { throwIfNoEntry: false })?.isDirectory() ? '存在' : '缺失';
    const agentsFile = path.join(target, 'AGENTS.md');
    const agentsLines = statSync(agentsFile, { throwIfNoEntry: false })?.isFile()
      ? readFileSync(agentsFile, 'utf8').split(/\r?\n/).length
      : 0;
    const idxFile = path.join(target, '_INDEX.md');
    const idxContent = statSync(idxFile, { throwIfNoEntry: false })?.isFile()
      ? readFileSync(idxFile, 'utf8').trim()
      : '';
    const tidyLogFile = path.join(target, '_inbox', 'tidy-log.md');
    const tidyLogTail = statSync(tidyLogFile, { throwIfNoEntry: false })?.isFile()
      ? readFileSync(tidyLogFile, 'utf8').trim().split(/\r?\n/).slice(-20).join('\n')
      : '';

    const md = [
      `# 停车场状态报告 · ${state.title}`,
      '',
      `- **生成时间**：${new Date().toISOString()}`,
      `- **运行模式**：${state.modeLabel || state.mode}`,
      `- **目录路径**：\`${target}\``,
      `- **当前热度**：${state.heat}（待处理 ${state.total} 项：\`_inbox/\` ${state.inboxCount} 项 + 待过目对话 ${state.pendingArchivedCount} 条）`,
      '',
      '## 1. 目录骨架现状',
      '',
      '| 组件 | 状态 | 备注 |',
      '| :--- | :--- | :--- |',
      `| \`AGENTS.md\` | ${agentsLines ? '存在' : '缺失'} | ${agentsLines ? `${agentsLines} 行` : '-'} |`,
      `| \`_inbox/\` | ${checkDir('_inbox')} | 待归位 ${state.inboxCount} 项 |`,
      `| \`docs/contracts/\` | ${checkDir('docs/contracts')} | 共享契约区 |`,
      `| \`assets/\` | ${checkDir('assets')} | 正式素材区 |`,
      `| \`archive/\` | ${checkDir('archive')} | 冷归档区 |`,
      `| \`_INDEX.md\` | ${idxContent ? '存在' : '尚未生成'} | ${idxContent ? `${idxContent.length} 字符` : '-'} |`,
      '',
      `## 2. 待归位文件（\`_inbox/\`，共 ${state.inboxCount} 项）`,
      '',
      state.inboxItems.length
        ? ['| 文件名 | 车型 | 类型/体积 | 修改时间 |', '| :--- | :--- | :--- | :--- |',
           ...state.inboxItems.map(f => `| ${f.name} | ${f.vehicle} | ${f.isDir ? '目录' : fmtSize(f.size)} | ${fmtTime(f.mtime)} |`)].join('\n')
        : '（空）',
      '',
      `## 3. 待过目归档对话（共 ${state.pendingArchivedCount} 条）`,
      '',
      state.archivedChats.length
        ? ['| 标题 | 车型 | 步数 | 更新时间 | 拟去向 |', '| :--- | :--- | :--- | :--- | :--- |',
           ...state.archivedChats.map(c => `| ${c.title} | ${c.vehicle} | ${c.messageCount} | ${fmtTime(c.updatedAt)} | ${c.curatedTarget || '-'} |`)].join('\n')
        : '（无待过目归档对话）',
      '',
      '## 4. 最近流转日志 (`_inbox/tidy-log.md`)',
      '',
      tidyLogTail ? '```text\n' + tidyLogTail + '\n```' : '（暂无记录）'
    ].join('\n');

    return { markdown: md };
  }
}
