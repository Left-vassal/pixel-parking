import { classifyChatVehicle, classifyFileVehicle, computeHeat, formatBytesShort } from './constants.mjs';

function buildInitialDemoData() {
  const now = Date.now();
  return {
    workspaces: [
      {
        path: 'demo://alpha-product-hub',
        title: 'Alpha 产品研发中心 (演练仓)',
        source: 'demo',
        inboxItems: [
          {
            name: 'v2-architecture-notes.md',
            isDir: false,
            size: 18 * 1024,
            mtime: now - 3600_000,
            vehicle: classifyFileVehicle(18 * 1024, false),
            sampleContent: '# Architecture Notes\n\nDeployment endpoint uses local proxy and standard config.\n'
          },
          {
            name: 'pixel-promo-assets-pack.zip',
            isDir: false,
            size: 1.8 * 1024 * 1024,
            mtime: now - 7200_000,
            vehicle: classifyFileVehicle(1.8 * 1024 * 1024, false)
          },
          {
            name: 'legacy-session-export.log',
            isDir: false,
            size: 8.4 * 1024 * 1024,
            mtime: now - 10800_000,
            vehicle: classifyFileVehicle(8.4 * 1024 * 1024, false),
            hasMockSecret: true
          }
        ],
        archivedChats: [
          {
            id: 'demo-chat-mining-01',
            title: '全站性能重构与 60fps 缓存调优复盘',
            messageCount: 96,
            turnCount: 48,
            updatedAt: now - 1800_000,
            curatedNote: '建议写入常驻规则：后台标签隐藏时 Canvas 必须停帧，仅动画期升至 60fps。',
            curatedTarget: 'AGENTS.md',
            curatedStatus: '新增',
            vehicle: classifyChatVehicle(96)
          },
          {
            id: 'demo-chat-truck-02',
            title: '跨模块共享数据契约与版本号对齐',
            messageCount: 52,
            turnCount: 26,
            updatedAt: now - 4200_000,
            curatedNote: '变更外部接口前同步更新 docs/contracts/api-v2.md，防止子模块口径分叉。',
            curatedTarget: 'docs/contracts/api-v2.md',
            curatedStatus: '新增',
            vehicle: classifyChatVehicle(52)
          },
          {
            id: 'demo-chat-sedan-03',
            title: '旧版构建脚本临时排障（已被新架构替代）',
            messageCount: 16,
            turnCount: 8,
            updatedAt: now - 9600_000,
            curatedNote: '与现行零依赖方案冲突，建议直接「放行」消号，不回流污染现行文档。',
            curatedTarget: '冲突拦截·已过时',
            curatedStatus: '冲突拦截·已过时',
            vehicle: classifyChatVehicle(16)
          },
          {
            id: 'demo-chat-sports-04',
            title: '快速核对 CI 缓存键命名规则',
            messageCount: 6,
            turnCount: 3,
            updatedAt: now - 12000_000,
            curatedNote: '短会话确认完毕，可直接放行消号保持车场冷静。',
            curatedTarget: '无需沉淀',
            curatedStatus: '建议放行',
            vehicle: classifyChatVehicle(6)
          }
        ],
        indexRows: [
          { name: 'design-tokens.md', bucketLabel: '正式文档', relDst: 'docs/design-tokens.md', time: '2026-12-04 18:20' }
        ],
        tidyLogs: [
          '2026-12-04 18:20 | `_inbox/design-tokens.md` -> `docs/design-tokens.md` (正式文档)'
        ],
        crystals: [
          { title: '离屏位图缓存规范', target: 'AGENTS.md' }
        ],
        vaultFindings: [
          { file: 'legacy-session-export.log', count: 2, kinds: ['OpenAI/AnthropicKey', 'GitHubToken'] }
        ]
      },
      {
        path: 'demo://clean-research-lab',
        title: 'Beta 极简实验室 (冷静示例)',
        source: 'demo',
        inboxItems: [],
        archivedChats: [],
        indexRows: [
          { name: 'architecture-overview.md', bucketLabel: '正式文档', relDst: 'docs/architecture-overview.md', time: '2026-12-04 10:00' }
        ],
        tidyLogs: [],
        crystals: [],
        vaultFindings: []
      }
    ]
  };
}

export function createDemoStore() {
  let db = buildInitialDemoData();

  const findWs = (cwd) => {
    if (!cwd) return db.workspaces[0];
    return db.workspaces.find(w => w.path === cwd) || null;
  };

  return {
    reset() {
      db = buildInitialDemoData();
      return { ok: true, workspaces: this.listWorkspaces() };
    },
    listWorkspaces() {
      return db.workspaces.map(w => ({ path: w.path, title: w.title, source: 'demo' }));
    },
    getState(cwd) {
      const ws = findWs(cwd);
      if (!ws) {
        return { managed: false, cwd: cwd || '', title: '', heat: 'calm', total: 0, inboxItems: [], archivedChats: [] };
      }
      const inboxItems = ws.inboxItems.map(item => ({ ...item }));
      const archivedChats = ws.archivedChats.map(c => ({ ...c }));
      const total = inboxItems.length + archivedChats.length;
      const heat = computeHeat(total);
      return {
        managed: true,
        demo: true,
        mode: 'demo',
        cwd: ws.path,
        title: ws.title,
        heat,
        total,
        inboxCount: inboxItems.length,
        pendingArchivedCount: archivedChats.length,
        activeCount: 3,
        totalArchivedCount: archivedChats.length + ws.crystals.length,
        inboxItems,
        archivedChats,
        indexRows: ws.indexRows.slice(-12),
        tidyLogs: ws.tidyLogs.slice(-12),
        crystals: ws.crystals.slice(-12)
      };
    },
    moveInboxFile(cwd, name, bucket, { quarantineSecrets = true } = {}) {
      const ws = findWs(cwd);
      if (!ws) throw new Error('无效的演练项目目录。');
      if (!['docs', 'assets', 'archive'].includes(bucket)) {
        throw new Error('目标桶仅支持 docs、assets 或 archive。');
      }
      const idx = ws.inboxItems.findIndex(i => i.name === name);
      if (idx === -1) throw new Error('停车场中找不到该文件。');
      const [item] = ws.inboxItems.splice(idx, 1);
      const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
      const relDst = `${bucket}/${item.name}`;
      const bucketLabel = bucket === 'docs' ? '正式文档' : bucket === 'assets' ? '正式素材' : '冷底稿';
      ws.indexRows.push({ name: item.name, bucketLabel, relDst, time: nowStr });
      ws.tidyLogs.push(`${nowStr} | \`_inbox/${item.name}\` -> \`${relDst}\` (${bucketLabel})`);

      let vaultCount = 0;
      const vaultRefs = [];
      if (bucket === 'archive' && quarantineSecrets && item.hasMockSecret) {
        vaultCount = 2;
        const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        vaultRefs.push(
          { refId: `VAULT-${stamp}-DEMO01`, kind: 'OpenAI/AnthropicKey' },
          { refId: `VAULT-${stamp}-DEMO02`, kind: 'GitHubToken' }
        );
        ws.vaultFindings = ws.vaultFindings.filter(v => v.file !== item.name);
      }
      return { ok: true, from: `_inbox/${item.name}`, to: relDst, vaultCount, vaultRefs };
    },
    dismissChats(cwd, opts = {}) {
      const ws = findWs(cwd);
      if (!ws) throw new Error('无效的演练项目目录。');
      const before = ws.archivedChats.length;
      const action = opts.recycle ? 'recycle' : 'release';
      let affected = [];
      if (opts.all === true) {
        affected = ws.archivedChats.splice(0, ws.archivedChats.length);
      } else {
        const idSet = new Set(Array.isArray(opts.chatIds) ? opts.chatIds : []);
        const kept = [];
        for (const c of ws.archivedChats) {
          if (idSet.has(c.id)) affected.push(c);
          else kept.push(c);
        }
        ws.archivedChats = kept;
      }
      const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
      if (action === 'recycle') {
        for (const c of affected) {
          ws.crystals.push({ title: c.title, target: c.curatedTarget || 'AGENTS.md' });
          ws.tidyLogs.push(`${nowStr} | 回收提炼「${c.title}」 -> \`${c.curatedTarget || 'AGENTS.md'}\``);
        }
      } else {
        for (const c of affected) {
          ws.tidyLogs.push(`${nowStr} | 放行消号「${c.title}」（零文档改动）`);
        }
      }
      return { ok: true, count: before - ws.archivedChats.length, action };
    },
    writeCurationDraft(cwd, entriesMap) {
      const ws = findWs(cwd);
      if (!ws) throw new Error('无效的演练项目目录。');
      let updated = 0;
      for (const c of ws.archivedChats) {
        const patch = entriesMap?.[c.id];
        if (patch && typeof patch === 'object') {
          c.curatedNote = String(patch.summary || c.curatedNote || '').slice(0, 180);
          c.curatedTarget = String(patch.target || c.curatedTarget || '').slice(0, 120);
          c.curatedStatus = String(patch.status || c.curatedStatus || '新增').slice(0, 40);
          updated++;
        }
      }
      return { ok: true, count: updated };
    },
    vaultScan(cwd) {
      const ws = findWs(cwd);
      if (!ws) throw new Error('无效的演练项目目录。');
      const pendingSecrets = ws.inboxItems.filter(i => i.hasMockSecret);
      const totalHits = pendingSecrets.length * 2;
      return {
        dryRun: true,
        scannedFiles: ws.inboxItems.length,
        totalHits,
        findings: pendingSecrets.map(i => ({
          file: i.name,
          count: 2,
          refs: [
            { refId: 'VAULT-DEMO-01', kind: 'OpenAI/AnthropicKey' },
            { refId: 'VAULT-DEMO-02', kind: 'GitHubToken' }
          ]
        })),
        vaultLogPath: '~/.pixel-parking/vault/sensitive-archive.jsonl'
      };
    },
    exportReport(cwd) {
      const state = this.getState(cwd);
      const md = [
        `# 停车场状态报告 · ${state.title}`,
        '',
        `- **运行模式**：DEMO 沙盒`,
        `- **当前热度**：${state.heat}（待处理 ${state.total} 项）`,
        '',
        '## 待归位文件 (`_inbox/`)',
        state.inboxItems.length
          ? state.inboxItems.map(i => `- ${i.name} (${i.vehicle}, ${formatBytesShort(i.size)})`).join('\n')
          : '（空）',
        '',
        '## 待过目归档对话',
        state.archivedChats.length
          ? state.archivedChats.map(c => `- ${c.title} (${c.vehicle}, ${c.messageCount} 步)`).join('\n')
          : '（空）',
        '',
        '## 最近流转记录',
        state.tidyLogs.length ? state.tidyLogs.map(l => `- ${l}`).join('\n') : '（暂无）'
      ].join('\n');
      return { markdown: md };
    }
  };
}
