#!/usr/bin/env node
/**
 * Pure Stdio JSON-RPC 2.0 MCP Server for Pixel Parking.
 * Zero external dependencies (Node.js 22+ native APIs only).
 * Read-only access to official Antigravity SQLite DB; cursors stored in ~/.pixel-parking/state.json.
 */
import path from 'node:path';
import { createInterface } from 'node:readline';
import { VERSION } from '../src/constants.mjs';
import { ParkingEngine } from '../src/parking-engine.mjs';

const DEFAULT_CWD = String(process.env.PIXEL_PARKING_CWD || process.cwd()).trim();
const DEFAULT_MODE = String(process.env.PIXEL_PARKING_MODE || 'auto').trim();

const engine = new ParkingEngine({
  mode: DEFAULT_MODE,
  cwd: DEFAULT_CWD
});

function writeMessage(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

function sendResult(id, result) {
  writeMessage({ jsonrpc: '2.0', id, result });
}

function sendError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  writeMessage({ jsonrpc: '2.0', id, error: err });
}

const TOOLS = [
  {
    name: 'parking_status',
    description:
      '查看当前（或指定）项目停车场的总体状态、热度档位（calm/warm/hot/overheat）、' +
      '_inbox/ 待归位数量及待过目归档对话数量；支持初始化标准目录骨架。',
    inputSchema: {
      type: 'object',
      properties: {
        cwd: {
          type: 'string',
          description: '目标项目目录绝对路径；省略时使用当前工作目录。'
        },
        initScaffold: {
          type: 'boolean',
          description: '可选，为 true 时自动补全 _inbox/、docs/contracts/、assets/、archive/、_INDEX.md 与 AGENTS.md。'
        },
        mode: {
          type: 'string',
          enum: ['auto', 'antigravity-desktop', 'dsh', 'universal'],
          description: '可选适配器模式覆盖。'
        }
      }
    }
  },
  {
    name: 'parking_list_pending',
    description:
      '列出指定项目停车场内所有待处理车辆（包含车位编号 A01/A02...、5 级车型分类、体积/步数以及 _inbox/curation-draft.json 中的预分拣建议）。',
    inputSchema: {
      type: 'object',
      properties: {
        cwd: {
          type: 'string',
          description: '目标项目目录绝对路径；省略时使用当前工作目录。'
        },
        includeUnarchivedIdle: {
          type: 'boolean',
          description: '可选，在 Antigravity 桌面端模式下是否也列出已空闲但未归档的对话。'
        },
        mode: {
          type: 'string',
          enum: ['auto', 'antigravity-desktop', 'dsh', 'universal'],
          description: '可选适配器模式覆盖。'
        }
      }
    }
  },
  {
    name: 'parking_write_draft',
    description:
      '把 AI 对每辆待处理对话小车的拟提炼结果写入项目 _inbox/curation-draft.json，' +
      '以便用户在可视化停车场界面卡片上直观审阅后一键点击「放行」或「回收」。',
    inputSchema: {
      type: 'object',
      required: ['entries'],
      properties: {
        cwd: {
          type: 'string',
          description: '目标项目目录绝对路径；省略时使用当前工作目录。'
        },
        entries: {
          type: 'object',
          description: '键为对话 ID，值为 { summary, target, status } 或 null（删除）。'
        }
      }
    }
  },
  {
    name: 'parking_move_inbox_file',
    description:
      '将 _inbox/ 中的待归位文件安全搬移到正式分区（docs / assets / archive），' +
      '同步登记 _INDEX.md 与 _inbox/tidy-log.md；归入 archive/ 时自动调用安全保险箱拦截并脱敏 8 类高危凭证。',
    inputSchema: {
      type: 'object',
      required: ['name', 'bucket'],
      properties: {
        cwd: {
          type: 'string',
          description: '目标项目目录绝对路径；省略时使用当前工作目录。'
        },
        name: {
          type: 'string',
          description: '_inbox/ 下的文件名或子目录名（禁止包含路径分隔符）。'
        },
        bucket: {
          type: 'string',
          enum: ['docs', 'assets', 'archive'],
          description: '目标分区桶：docs（正式文档）、assets（正式素材）或 archive（冷归档）。'
        },
        quarantineSecrets: {
          type: 'boolean',
          description: '归入 archive/ 时是否自动脱敏并转存高危凭证至本地保险箱，默认 true。'
        }
      }
    }
  },
  {
    name: 'parking_mark_curated',
    description:
      '完成放行或提炼入库后，将指定对话标记为已整理消号（只写入 ~/.pixel-parking/state.json 独立游标并清理对应草稿条目，绝不修改官方数据库）。',
    inputSchema: {
      type: 'object',
      properties: {
        cwd: {
          type: 'string',
          description: '目标项目目录绝对路径；省略时使用当前工作目录。'
        },
        chatIds: {
          type: 'array',
          items: { type: 'string' },
          description: '要消号的对话 ID 列表。'
        },
        all: {
          type: 'boolean',
          description: '为 true 时一次性放行本项目当前所有待处理归档对话。'
        }
      }
    }
  }
];

function resolveTargetCwd(args = {}) {
  const raw = String(args.cwd || DEFAULT_CWD || process.cwd()).trim();
  return path.resolve(raw);
}

function callTool(name, args = {}) {
  const cwd = resolveTargetCwd(args);
  switch (name) {
    case 'parking_status': {
      let scaffold = null;
      if (args.initScaffold) {
        scaffold = engine.initScaffold(cwd);
      }
      const state = engine.getState(cwd, { mode: args.mode });
      const meta = engine.getMeta();
      return {
        meta: { version: meta.version, mode: state.mode, stateFile: meta.stateFile },
        managed: state.managed,
        cwd: state.cwd,
        title: state.title,
        heat: state.heat,
        total: state.total,
        inboxCount: state.inboxCount || 0,
        pendingArchivedCount: state.pendingArchivedCount || 0,
        ...(scaffold ? { scaffold } : {})
      };
    }
    case 'parking_list_pending': {
      const state = engine.getState(cwd, {
        mode: args.mode,
        includeUnarchivedIdle: Boolean(args.includeUnarchivedIdle)
      });
      const vehicles = [];
      let idx = 0;
      for (const f of state.inboxItems || []) {
        idx++;
        vehicles.push({
          bayCode: `A${String(idx).padStart(2, '0')}`,
          kind: 'file',
          name: f.name,
          isDir: f.isDir,
          size: f.size,
          vehicle: f.vehicle
        });
      }
      let chatIdx = 0;
      for (const c of state.archivedChats || []) {
        chatIdx++;
        vehicles.push({
          bayCode: `B${String(chatIdx).padStart(2, '0')}`,
          kind: 'chat',
          id: c.id,
          title: c.title,
          messageCount: c.messageCount,
          turnCount: c.turnCount,
          updatedAt: c.updatedAt ? new Date(c.updatedAt).toISOString() : null,
          vehicle: c.vehicle,
          curatedNote: c.curatedNote || '',
          curatedTarget: c.curatedTarget || '',
          curatedStatus: c.curatedStatus || ''
        });
      }
      return {
        managed: state.managed,
        mode: state.mode,
        cwd: state.cwd,
        heat: state.heat,
        total: state.total,
        vehicles
      };
    }
    case 'parking_write_draft': {
      return engine.writeCurationDraft(cwd, args.entries || {});
    }
    case 'parking_move_inbox_file': {
      return engine.moveInboxFile(cwd, args.name, args.bucket, {
        quarantineSecrets: args.quarantineSecrets !== false
      });
    }
    case 'parking_mark_curated': {
      return engine.dismissChats(cwd, {
        chatIds: Array.isArray(args.chatIds) ? args.chatIds : [],
        all: Boolean(args.all)
      });
    }
    default:
      throw new Error(`未知工具：${name}`);
  }
}

async function handleRequest(msg) {
  const { id, method, params } = msg;
  const hasId = id !== undefined && id !== null;
  if (!method) return;

  if (method === 'initialize') {
    const clientVersion = params?.protocolVersion || '2024-11-05';
    return sendResult(id, {
      protocolVersion: clientVersion,
      capabilities: { tools: {} },
      serverInfo: { name: 'pixel-parking', version: VERSION }
    });
  }
  if (method === 'notifications/initialized' || method.startsWith('notifications/')) {
    return;
  }
  if (method === 'ping') {
    return hasId ? sendResult(id, {}) : undefined;
  }
  if (method === 'tools/list') {
    return sendResult(id, { tools: TOOLS });
  }
  if (method === 'tools/call') {
    const toolName = String(params?.name || '');
    const toolArgs = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};
    try {
      const result = callTool(toolName, toolArgs);
      return sendResult(id, {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
      });
    } catch (err) {
      return sendResult(id, {
        isError: true,
        content: [{ type: 'text', text: err?.message || String(err) }]
      });
    }
  }
  if (hasId) {
    sendError(id, -32601, `Method not found: ${method}`);
  }
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    return;
  }
  void handleRequest(msg).catch((err) => {
    if (msg?.id !== undefined && msg?.id !== null) {
      sendError(msg.id, -32603, err?.message || 'Internal error');
    }
  });
});
