<div align="center">

<img src="./docs/assets/hero-banner.png" alt="Pixel Parking 像素停车场主视觉图" width="100%" />

<br />

# Pixel Parking · 像素停车场

**专门整理你平时「回头再看」的 AI 对话记录与杂乱暂存文件**

*按体量停成 5 种像素小车 · 积压自动提醒 · 放行不改原文档 / 回收提炼精华 · 密码与 API 密钥防泄露*

<p>
  <img src="https://img.shields.io/badge/版本-v1.0.0-eab308?style=flat-square" alt="版本 v1.0.0" />
  <img src="https://img.shields.io/badge/运行环境-Node.js%2022%2B-22c55e?style=flat-square" alt="需要 Node.js 22+" />
  <img src="https://img.shields.io/badge/系统支持-macOS%20%7C%20Windows%20%7C%20Linux-06b6d4?style=flat-square" alt="支持 macOS Windows Linux" />
  <img src="https://img.shields.io/badge/数据存储-100%25%20本机运行-3b82f6?style=flat-square" alt="纯本地运行" />
  <img src="https://img.shields.io/badge/License-MIT-8b5cf6?style=flat-square" alt="MIT 开源协议" />
</p>

<p>
  <a href="https://left-vassal.github.io/pixel-parking/">
    <img src="https://img.shields.io/badge/在线交互演示-打开官网直接体验整理流程-22d3ee?style=for-the-badge" alt="打开官网在线交互演示" />
  </a>
</p>

<table>
  <tr>
    <td align="center" width="20%"><a href="#一它是干嘛的一眼看懂整理流程"><b>工作流程</b><br /><sub>暂存区与双出口</sub></a></td>
    <td align="center" width="20%"><a href="#二5-种车型积压提醒与两种处理方式"><b>车型与操作</b><br /><sub>放行或回收提炼</sub></a></td>
    <td align="center" width="20%"><a href="#三对比看看省了多少事"><b>省事对比</b><br /><sub>和手动/堆聊天比</sub></a></td>
    <td align="center" width="20%"><a href="#四密码与-api-密钥防泄露含常见顾虑解答"><b>安全解答</b><br /><sub>不删原件可撤销</sub></a></td>
    <td align="center" width="20%"><a href="#五3-步本地体验与多平台使用"><b>本地部署</b><br /><sub>macOS / Win / Linux</sub></a></td>
  </tr>
</table>

</div>

---

> [!IMPORTANT]
> **运行门槛与隐私边界**：需要你的电脑安装有 **Node.js 22+**（无需额外下载第三方依赖包），全程纯本地运行、数据绝不上传云端。支持独立接入 **官方 Antigravity 桌面端 / CLI**（仅只读读取，绝不改动官方原库）、**DSH 工作台**，以及 **macOS / Windows / Linux 任意普通项目文件夹**。

---

## 一、它是干嘛的？一眼看懂整理流程

<img src="./docs/assets/diorama-panoramic.png" alt="Pixel Parking 像素停车场整理流程示意图" width="100%" />

很多时候，你聊完一个不错的思路或者下载了一份资料，当时没空细理，就顺手归档想着「回头再看」。结果时间一长，暂存文件夹越来越乱，真正有用的几条经验全被冗长的聊天记录淹没了。

**Pixel Parking（像素停车场）** 就是专门替你消化这批「待处理清单」的本地工具：
1. 它把项目里临时放着的杂乱文件，以及你归档后还没过目的 AI 对话，按体量大小停成 **5 种像素小车**，轻重缓急一眼看清；
2. 你可以对着停车场点两下，决定让每辆车 **「放行」**（移出待办、绝不改动原文档）还是 **「回收提炼」**（把真正用得上的精华经验整理进项目文档）；
3. 整个过程永远以你最新定好的规则为准，不让半年前的旧结论倒回来捣乱，同时在归档前先替你拦下误贴的密码和 API 密钥。

<p align="center">
  <img src="./docs/assets/console-live-screenshot.png" alt="Pixel Parking 本地网页控制台真实界面截图" width="100%" />
  <br />
  <sub>真实本地网页控制台界面（Demo 演示模式）：上方实时像素停车场画布，下方「放行 / 回收提炼」与文件归位操作卡片，右侧自带 AI 整理指令复制面板与安全扫描记录。</sub>
</p>

---

## 二、5 种车型、积压提醒与两种处理方式

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/assets/fleet-5-tiers.png" alt="5 种像素车型大小对照图" width="100%" />
      <br /><br />
      <b>5 种车型一眼分清轻重</b><br />
      <sub>按文件大小或对话轮数自动匹配：<b>迷你跑车</b>（&lt;50 KB / &lt;5 轮·&lt;10 条）→ <b>复古轿车</b>（50–500 KB / 5–11 轮）→ <b>厢式货车</b>（500 KB–5 MB / 12–21 轮）→ <b>重型大货车</b>（5–50 MB 或文件夹 / 22–39 轮）→ <b>巨型矿卡</b>（≥50 MB 或 ≥40 轮·≥80 条）。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/assets/action-release-vs-recycle.png" alt="放行与回收提炼对比图" width="100%" />
      <br /><br />
      <b>两种处理方式：放行 vs 回收提炼</b><br />
      <sub><b>放行：</b>不需要留存或已过时的对话，直接移出待办车位，<b>绝不改动或删除你的任何原文件和项目文档</b>（只在本机状态文件里记一条已处理标记，避免下次重复冒出）。<br /><b>回收提炼：</b>只把真正有价值的经验、避坑提醒和接口约定整理进项目文档，去掉冗长寒暄。</sub>
    </td>
  </tr>
</table>

- **4 档积压提示**：`0 辆` 空闲 → `1–2 辆` 少量待办 → `3–5 辆` 建议清理 → `≥ 6 辆` 积压较多（面板亮起红灯提示抽空清理）。
- **省电设计**：画面在操作时以 60fps 流畅播放动效，空闲时降为轻量微动；切到后台标签页或滚出视口时自动暂停渲染，平时几乎不耗电。

---

## 三、对比看看省了多少事

| 日常痛点 | 手动建文件夹 | 聊天记录直接堆着 | 普通 AI 全篇总结 | **Pixel Parking 像素停车场** |
| :--- | :--- | :--- | :--- | :--- |
| **看不出积压多少** | 一层层点进去才知道多乱 | 几十个对话标题堆一起没轻重 | 不分重点，全篇一起总结 | **5 种车型按大小排序**，积压超过 6 辆自动提醒清理 |
| **旧做法覆写新文档** | 靠自己记哪份已作废 | 搜到旧记录容易误照着做 | 常把过时写法重新写回文档 | **永远以最新规则为准**，与现行规定冲突的旧做法直接建议放行 |
| **废话多找不到重点** | 原文整篇堆积，检索吃力 | 大量试错过程把结论淹没 | 常生成又长又空的套话 | **放行不改文档；回收提炼只留精华**，按规则、文档、归档分门别类放好 |
| **误存密码与 API 密钥** | 草稿里的测试密钥容易忘删 | 对话里贴过的密钥长期留在记录里 | 总结时可能直接复述明文密钥 | **归档前自动扫描 8 类密码与 API 密钥**，替你锁进本机私人保险箱 |
| **系统兼容与开销** | 纯手工操作 | 换个工具就难翻找 | 常绑定单一客户端或网页 | **纯本地 Node.js 22+ 运行**，多端各自独立部署，切后台自动省电 |

---

## 四、密码与 API 密钥防泄露（含常见顾虑解答）

<img src="./docs/assets/security-vault-pixel.png" alt="本机密码与密钥安全保险箱示意图" width="100%" />

当你把暂存文件移入归档目录，或主动运行扫描指令时，Pixel Parking 会在本机离线识别 **8 类常见密码与 API 密钥**（PEM/SSH 私钥、OpenAI/Anthropic API Key、Google API Key、GitHub 访问令牌、AWS Access Key、Slack 令牌、Bearer 令牌，以及密码/恢复码赋值字段）：
- 原文件里的敏感内容会自动替换为安全占位提示 `[已转存安全保险箱 · VAULT-...]`；
- 真实内容完整锁存在你本机的私人保险箱文件中，不随项目文件夹或代码仓库对外扩散。

```bash
# 扫描指定项目的暂存区（默认只读预览；加上 --apply 才会执行替换并转存）
node bin/pixel-parking.mjs --vault-scan /path/to/your-project
```

### 常见顾虑直接回答

1. **会不会删我的原文件？**  
   不会。「放行」只把待办条目从停车场列表移走，**绝不改动或删除你的任何原文件和项目文档**；文件归位也只是帮你移到对应的分类目录并记下迁移路径。
2. **改错了能不能撤销？**  
   能。原始对话记录、文件本体和迁移日志都完整保存在你自己的电脑上，随时可以照着记录找回并还原。
3. **正常配置文件被误判成密码怎么办？**  
   不会丢数据。所有被替换下来的内容都会原样保存在你本机的私人保险箱文件里，随时可以打开查回原文并恢复。

---

## 五、3 步本地体验与多平台使用

<img src="./docs/assets/cross-platform-pixel.png" alt="多平台本地独立部署示意图" width="100%" />

### 方式 1：3 步打开本地演示沙盒（不改动真实文件）

```bash
git clone https://github.com/Left-vassal/pixel-parking.git
cd pixel-parking
node bin/pixel-parking.mjs --demo
```

### 方式 2：挂载进官方 Antigravity Desktop / CLI

```bash
# macOS / Linux 安装插件
./install.sh

# Windows (PowerShell) 安装插件
node scripts/install-plugin.mjs

# 启动本地可视化控制台（自动只读识别官方桌面端历史记录）
node bin/pixel-parking.mjs
```

### 方式 3：配合 DSH 工作台或任意普通项目文件夹

- **DSH 工作台用户**：如希望直接在桌面端左侧一体化使用工作台，可前往配套项目 **[Left-vassal/dsh-antigravity-mode](https://github.com/Left-vassal/dsh-antigravity-mode)**；本地独立控制台同样支持自动识别 DSH 的对话记录库。
- **任意项目目录（macOS / Windows / Linux）**：无论日常使用 Claude Code、Codex、Cursor 还是 Obsidian，都可以在任意文件夹内直接初始化并使用：

```bash
# 为指定项目初始化暂存区与正式分区目录
node bin/pixel-parking.mjs --init /path/to/your-project

# 打开该项目的本地可视化控制台
node bin/pixel-parking.mjs --mode universal --cwd /path/to/your-project
```

---

## 六、给开发者：插件与技术原理

<details>
<summary><b>展开查看：目录约定、5 个标准 MCP 工具、数据库隔离与测试命令</b></summary>

<br />

1. **项目标准目录结构**：
   - `_inbox/`：暂存收件区（系统文件 `tidy-log.md` 与 `curation-draft.json` 自动排除在待办车辆外）
   - `docs/contracts/`：跨模块共享接口与数据结构约定
   - `assets/`：正式素材目录
   - `archive/`：归档原件目录（移入文本时自动触发敏感信息脱敏）
   - `_INDEX.md` & `AGENTS.md`：资产迁移总索引与项目规则文件

2. **5 个内置标准 MCP 工具**（由 `mcp/parking-mcp.mjs` 通过标准 stdio JSON-RPC 提供）：
   - `parking_status`：读取项目当前待办数、状态档位，可选补全目录骨架。
   - `parking_list_pending`：列出带车位编号（`A01` / `B01`）、5 级车型与已写入草稿的清单。
   - `parking_write_draft`：把拟提炼的摘要与建议去向写入 `_inbox/curation-draft.json` 供界面展示。
   - `parking_move_inbox_file`：将 `_inbox/` 内条目安全移至 `docs/`、`assets/` 或 `archive/`（跨磁盘分区自动回退为复制后清理），同步更新 `_INDEX.md` 与 `_inbox/tidy-log.md`。
   - `parking_mark_curated`：登记已处理时间戳并清理对应草稿条目。

3. **只读隔离与本地权限**：
   - 读取官方 Antigravity 索引库 `~/.gemini/antigravity/conversation_summaries.db` 时强制传入 `{ readOnly: true }`，绝不向官方库写入任何数据。
   - 放行与已整理时间戳游标保存在独立文件 `~/.pixel-parking/state.json`。
   - 被拦截的敏感文本保存在 `~/.pixel-parking/vault/sensitive-archive.jsonl`（目录 `0700`、文件 `0600` 权限）。

4. **运行自动化校验套件**：

```bash
node test/run-tests.mjs
```

</details>

## License

MIT © [Left-vassal](https://github.com/Left-vassal)
