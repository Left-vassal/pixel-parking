import { domEl, icon } from './ui-kit.js';
import { createParkingView, createVehicleSprite } from './parking-view.js';

const appRoot = document.getElementById('app');

function buildApiClient() {
  return async (endpoint, body) => {
    const url = `/api/${endpoint}`;
    const opts = body === undefined
      ? { method: 'GET' }
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        };
    const res = await fetch(url, opts);
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson?.error) msg = errJson.error;
      } catch {}
      throw new Error(msg);
    }
    return res;
  };
}

const api = buildApiClient();

const toastEl = domEl('div', 'toast-bar');
document.body.append(toastEl);
let toastTimer = null;

function showStatus(msg, isError = false) {
  toastEl.textContent = String(msg || '');
  toastEl.classList.toggle('is-error', Boolean(isError));
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, 3200);
}

async function copyText(text, okMsg = '已复制到剪贴板') {
  try {
    await navigator.clipboard.writeText(text);
    showStatus(okMsg, false);
  } catch {
    showStatus('复制失败，请手动选中复制', true);
  }
}

function buildAiTriagePrompt(cwd, title, cars = []) {
  const roster = cars.length
    ? cars.map(v => v.kind === 'file'
        ? `- [${v.bayCode}] 文件：\`_inbox/${v.title}\`（${v.meta}）`
        : `- [${v.bayCode}] 对话：「${v.title}」（ID: \`${v.id}\`）`
      ).join('\n')
    : '（请调用 parking_list_pending 扫描当前项目）';
  return [
    `请作为「分拣管理员」整理项目「${title}」（目录：${cwd}）的像素停车场：`,
    '',
    '### 当前场内车位清单：',
    roster,
    '',
    '### 执行步骤：',
    '1. 先读取现行 `AGENTS.md` 与 `docs/contracts/`（防旧覆盖新：现行规则永远大于历史对话）。',
    '2. 若已挂载 `pixel-parking` MCP，先调用 `parking_write_draft` 把每辆车的 1 句拟提炼结果写进 `_inbox/curation-draft.json`。',
    '3. 输出按车位号（A01/A02…）排列的方案表等我确认：高频硬禁令写入 `AGENTS.md`，长篇文档进 `docs/`，过期冲突项标「冲突拦截·已过时」。',
    '4. 我确认后，文件调用 `parking_move_inbox_file` 归位，放行与回收完成项调用 `parking_mark_curated` 消号。'
  ].join('\n');
}

async function bootstrap() {
  const hud = domEl('header', 'hud-bar');
  const brand = domEl('div', 'hud-brand');
  const logoSprite = createVehicleSprite('mining', 'calm', { size: 'xs' });
  const titleEl = domEl('span', 'hud-title', 'PIXEL PARKING');
  const modePill = domEl('span', 'hud-mode-pill', 'LOADING');
  brand.append(logoSprite, titleEl, modePill);

  const controls = domEl('div', 'hud-controls');
  const wsSelect = document.createElement('select');
  wsSelect.className = 'hud-select';
  wsSelect.title = '切换已发现的项目停车场';

  const pathInput = document.createElement('input');
  pathInput.type = 'text';
  pathInput.className = 'hud-input';
  pathInput.placeholder = '输入项目目录绝对路径…';

  const openPathBtn = document.createElement('button');
  openPathBtn.type = 'button';
  openPathBtn.className = 'pk-px-btn';
  openPathBtn.append(icon('folder', { size: 12 }), domEl('span', '', '打开'));

  const initBtn = document.createElement('button');
  initBtn.type = 'button';
  initBtn.className = 'pk-px-btn';
  initBtn.append(icon('check', { size: 12 }), domEl('span', '', '初始化骨架'));

  const vaultBtn = document.createElement('button');
  vaultBtn.type = 'button';
  vaultBtn.className = 'pk-px-btn is-crush';
  vaultBtn.append(icon('shield', { size: 12 }), domEl('span', '', '保险箱扫描'));

  const resetDemoBtn = document.createElement('button');
  resetDemoBtn.type = 'button';
  resetDemoBtn.className = 'pk-px-btn is-go';
  resetDemoBtn.hidden = true;
  resetDemoBtn.append(icon('reset', { size: 12 }), domEl('span', '', '重置沙盒'));

  controls.append(wsSelect, pathInput, openPathBtn, initBtn, vaultBtn, resetDemoBtn);
  hud.append(brand, controls);

  const mainGrid = domEl('main', 'main-grid');
  const parkingCol = domEl('section', 'parking-col');
  const sideCol = domEl('aside', 'side-col');

  // Side Panel 1: AI Triage Prompt Drawer
  const promptPanel = domEl('div', 'side-panel');
  const promptHead = domEl('div', 'side-title');
  promptHead.append(icon('terminal', { size: 13 }), domEl('span', '', 'AI 分拣指令台 (MCP / 跨客户端)'));
  const promptSub = domEl('p', 'side-sub', '点击右侧生成指令或「回收」，可一键复制带车位号的规范化提示词交给任意 AI 执行分拣。');
  const copyPromptBtn = document.createElement('button');
  copyPromptBtn.type = 'button';
  copyPromptBtn.className = 'pk-px-btn is-ai';
  copyPromptBtn.append(icon('copy', { size: 12 }), domEl('span', '', '复制当前分拣指令'));
  const promptPre = domEl('pre', 'prompt-pre', '选择项目后自动生成带车位编号的分拣指令…');
  copyPromptBtn.onclick = () => void copyText(promptPre.textContent || '', '已复制 AI 分拣指令');
  promptPanel.append(promptHead, promptSub, copyPromptBtn, promptPre);

  // Side Panel 2: Vault & Index Live Feed
  const logPanel = domEl('div', 'side-panel');
  const logHead = domEl('div', 'side-title');
  logHead.append(icon('shield', { size: 13 }), domEl('span', '', '安全保险箱与资产流转记录'));
  const logList = domEl('div', 'log-list');
  logPanel.append(logHead, logList);

  sideCol.append(promptPanel, logPanel);
  mainGrid.append(parkingCol, sideCol);
  appRoot.replaceChildren(hud, mainGrid);

  let currentCwd = '';
  let currentMeta = null;

  function renderSideLogs(state, vaultRes = null) {
    logList.replaceChildren();
    if (vaultRes) {
      const cls = vaultRes.totalHits > 0 ? 'log-item is-warn' : 'log-item';
      const msg = vaultRes.totalHits > 0
        ? `安全扫描命中 ${vaultRes.totalHits} 处高危凭证（扫描 ${vaultRes.scannedFiles} 个文件），归档时将自动转存至本地保险箱。`
        : `安全扫描完成：${vaultRes.scannedFiles} 个文件，0 项明文凭证泄露。`;
      logList.append(domEl('div', cls, msg));
    }
    const crystals = Array.isArray(state?.crystals) ? state.crystals : [];
    for (const cr of crystals.slice(-4).reverse()) {
      logList.append(domEl('div', 'log-item', `[知识晶体] ${cr.title} -> ${cr.target}`));
    }
    const logs = Array.isArray(state?.tidyLogs) ? state.tidyLogs : [];
    for (const l of logs.slice(-5).reverse()) {
      logList.append(domEl('div', 'log-item', l));
    }
    if (!logList.children.length && state?.managed) {
      logList.append(domEl('div', 'log-item', `已接入模式：${state.modeLabel || state.mode}；已登记状态文件：${currentMeta?.stateFile || ''}`));
    }
  }

  const parkingView = createParkingView({
    container: parkingCol,
    api,
    status: showStatus,
    onCopyText: copyText,
    onStateChange: (st) => {
      if (st?.managed) {
        const cars = [
          ...(st.inboxItems || []).map((f, i) => ({ kind: 'file', bayCode: `A${String(i + 1).padStart(2, '0')}`, title: f.name, meta: `${f.size} B` })),
          ...(st.archivedChats || []).map((c, i) => ({ kind: 'chat', bayCode: `B${String(i + 1).padStart(2, '0')}`, id: c.id, title: c.title }))
        ];
        promptPre.textContent = buildAiTriagePrompt(st.cwd, st.title, cars);
      }
      renderSideLogs(st);
    },
    onStartAiTidy: async (cwd, title, opts) => {
      if (currentMeta?.demo) {
        const draftEntries = {};
        for (const car of opts?.cars || []) {
          if (car.kind === 'chat') {
            draftEntries[car.id] = {
              summary: `已由 AI 预分拣：提取「${car.title.slice(0, 14)}」核心约束，请点「回收」入库或「放行」消号。`,
              target: car.vehicle === 'mining' ? 'AGENTS.md' : 'docs/notes.md',
              status: '已预分拣'
            };
          }
        }
        await api('parking/curate-draft', { cwd, entries: draftEntries });
        showStatus('AI 已完成所有待处理车辆预分拣，卡片已更新建议去向', false);
        await parkingView.refresh();
        return;
      }
      const prompt = buildAiTriagePrompt(cwd, title, opts?.cars || []);
      promptPre.textContent = prompt;
      await copyText(prompt, '已复制完整 AI 分拣指令，可粘贴给 Antigravity 或任意 AI 执行');
    },
    onRecycleChat: async (cwd, title, car) => {
      const recyclePrompt = [
        `我已点击「回收」车位 [${car.bayCode}]「${car.title}」（ID: \`${car.id}\`，项目「${title}」，目录：${cwd}）：`,
        '1. 先读现行 `AGENTS.md` 与 `docs/contracts/`，严禁旧结论覆盖新规则；',
        '2. 仅提炼未写进代码的 5% 隐性规矩分层落盘（硬禁令进 `AGENTS.md`，长说明进 `docs/`），更新 `_INDEX.md`；',
        `3. 完成后调用 \`parking_mark_curated(cwd: "${cwd}", chatIds: ["${car.id}"])\` 完成消号。`
      ].join('\n');
      promptPre.textContent = recyclePrompt;
      await copyText(recyclePrompt, `已复制 [${car.bayCode}] 回收提炼指令`);
    }
  });

  const selectProject = (cwd, title = '') => {
    currentCwd = cwd;
    pathInput.value = cwd;
    parkingView.setProject(cwd, title);
  };

  wsSelect.onchange = () => {
    const opt = wsSelect.selectedOptions[0];
    if (wsSelect.value) selectProject(wsSelect.value, opt?.textContent || '');
  };

  openPathBtn.onclick = () => {
    const val = pathInput.value.trim();
    if (val) selectProject(val, '');
  };

  initBtn.onclick = async () => {
    const target = pathInput.value.trim() || currentCwd;
    if (!target) return showStatus('请先输入项目目录路径', true);
    try {
      const res = await (await api('parking/init', { cwd: target })).json();
      showStatus(res.created?.length ? `已初始化骨架：${res.created.join(', ')}` : '项目目录骨架已完整就绪', false);
      selectProject(res.cwd || target, '');
    } catch (err) {
      showStatus(err.message || '初始化失败', true);
    }
  };

  vaultBtn.onclick = async () => {
    const target = pathInput.value.trim() || currentCwd;
    if (!target) return showStatus('请先选择项目', true);
    try {
      const res = await (await api('parking/vault-scan', { cwd: target, dryRun: true })).json();
      renderSideLogs(null, res);
      showStatus(res.totalHits > 0 ? `发现 ${res.totalHits} 处高危凭证，移动至冷归档时将自动脱敏转存` : '扫描通过：未发现明文高危凭证', res.totalHits > 0);
    } catch (err) {
      showStatus(err.message || '扫描失败', true);
    }
  };

  resetDemoBtn.onclick = async () => {
    try {
      await api('demo/reset', {});
      showStatus('演示沙盒已重置为初始红温状态', false);
      await loadWorkspacesAndStart();
    } catch (err) {
      showStatus(err.message || '重置失败', true);
    }
  };

  async function loadWorkspacesAndStart() {
    currentMeta = await (await api('meta')).json();
    modePill.textContent = currentMeta.demo ? 'DEMO SANDBOX' : String(currentMeta.mode || 'UNIVERSAL').toUpperCase();
    modePill.classList.toggle('is-demo', Boolean(currentMeta.demo));
    resetDemoBtn.hidden = !currentMeta.demo;

    const wsRes = await (await api('workspaces')).json();
    const list = Array.isArray(wsRes.workspaces) ? wsRes.workspaces : [];
    wsSelect.replaceChildren();
    if (list.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '（未发现自动项目，请右侧输入路径）';
      wsSelect.append(opt);
    } else {
      for (const w of list) {
        const opt = document.createElement('option');
        opt.value = w.path;
        opt.textContent = `${w.title} (${w.source})`;
        wsSelect.append(opt);
      }
      selectProject(list[0].path, list[0].title);
    }
  }

  await loadWorkspacesAndStart();
}

bootstrap().catch((err) => {
  showStatus(err?.message || '初始化控制台失败', true);
});
