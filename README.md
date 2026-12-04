<div align="center">

<img src="./docs/assets/hero-banner.png" alt="Pixel Parking 16-bit Pixel-Art Diorama Banner" width="100%" />

<br />

# Pixel Parking · 像素停车场

**把堆积的 AI 对话与杂乱文件，放进一座看得见、玩得爽的 16-Bit 像素停车场**

*5 级复古车型 · 4 档热度灯 · 60fps 双出口动效 · 8 类高危密钥保险箱 · 零依赖跨电脑直连官方 Antigravity*

<p>
  <img src="https://img.shields.io/badge/Version-v1.0.0-eab308?style=flat-square" alt="Version v1.0.0" />
  <img src="https://img.shields.io/badge/Runtime-Node.js%2022%2B%20(Zero%20npm%20Install)-22c55e?style=flat-square" alt="Node 22+ Zero npm deps" />
  <img src="https://img.shields.io/badge/Platform-macOS%20%7C%20Windows%20%7C%20Linux-06b6d4?style=flat-square" alt="Cross-platform" />
  <img src="https://img.shields.io/badge/Antigravity-Official%20Plugin%20%2B%20MCP-3b82f6?style=flat-square" alt="Official Antigravity Plugin" />
  <img src="https://img.shields.io/badge/License-MIT-8b5cf6?style=flat-square" alt="MIT License" />
</p>

<p>
  <a href="https://left-vassal.github.io/pixel-parking/">
    <img src="https://img.shields.io/badge/PLAY%20LIVE%20DEMO-%E6%89%93%E5%BC%80%E5%AE%98%E7%BD%91%E7%8E%B0%E5%9C%BA%E8%AF%95%E7%8E%A9%E5%83%8F%E7%B4%A0%E5%81%9C%E8%BD%A6%E5%9C%BA-22d3ee?style=for-the-badge" alt="打开官网现场试玩像素停车场" />
  </a>
</p>

<table>
  <tr>
    <td align="center" width="20%"><a href="#一原理一眼看懂-eli5--详细展开"><b>原理拆解</b><br /><sub>暂存隔离与双出口</sub></a></td>
    <td align="center" width="20%"><a href="#二5-级车型与-4-档热度"><b>5 级车型</b><br /><sub>跑车到冒烟矿卡</sub></a></td>
    <td align="center" width="20%"><a href="#三为什么这么强横向能力对比"><b>横向对比</b><br /><sub>与传统做法正面比</sub></a></td>
    <td align="center" width="20%"><a href="#四8-类高危密钥本地安全保险箱"><b>安全保险箱</b><br /><sub>自动脱敏锁存</sub></a></td>
    <td align="center" width="20%"><a href="#五三端部署官方桌面端--dsh--通用目录"><b>30 秒上手</b><br /><sub>零依赖跨平台安装</sub></a></td>
  </tr>
</table>

</div>

---

> [!IMPORTANT]
> **完全脱离单一宿主限制**：只需系统装有 **Node.js 22+**（零 `npm install`），即可在 **macOS / Windows / Linux** 直接运行；原生支持 **官方 Antigravity 桌面端 / CLI 插件**、**DSH Antigravity Mode** 与 **任意普通项目目录**，并且自带 `--demo` 沙盒模式一行命令体验。

---

## 一、原理一眼看懂（ELI5 + 详细展开）

<img src="./docs/assets/diorama-panoramic.png" alt="Pixel Parking 等轴测 16-bit 像素全流程原理图" width="100%" />

**ELI5 简明版：**  
以前每做完一轮对话或随手下载一份资料，不是丢进桌面吃灰，就是把几十页聊天废话直接塞进项目文件夹把真正有用的规则淹没。  
**Pixel Parking** 在每个项目里搭了一座可视化的 **16-bit 像素停车场**：杂物文件和刚归档完的对话会按体量变成 5 种车型自动停进车位；你不用翻看冗长记录，只需决定让它 **「绿灯放行（直接开走不留痕迹）」** 还是 **「液压砸扁（提炼出 5% 核心经验存入知识库）」**，其余建目录、写索引、拦截密钥全部自动完成。

<details>
<summary><b>展开详细版：为什么它能做到与蜂群同级别的整理与沉淀秩序？</b></summary>

1. **物理隔离暂存区（`_inbox/`）与正式区（`docs/` / `assets/` / `archive/`）**：未经过目的文件绝不混进正式文档，同时自动排除内部系统文件（`tidy-log.md`、`curation-draft.json`），绝不产生假车位。
2. **防旧覆盖新铁律**：每次整理前必先读取当前生效的 `AGENTS.md` 与 `docs/contracts/`；如果某个历史对话里的做法已经过时或与现行规则冲突，直接标为「冲突拦截·已过时」并放行消号，绝不倒灌污染新规则。
3. **只留 5% 精华的分层沉淀**：高频避坑红线与硬禁令进入常驻规则层，跨模块接口进 `docs/contracts/`，长篇背景文档进 `docs/`，原始附件进 `archive/`，并实时登记进 `_INDEX.md`。
4. **0 / 12 / 60fps 智能调频画布**：空闲时 12fps 低耗微晃，触发「放行」或「回收」瞬间切到 60fps 丝滑动画；页面切走或滚出视口立即停帧，后台 **0% CPU 占用**。

</details>

---

## 二、5 级车型与 4 档热度

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/assets/fleet-5-tiers.png" alt="5 级像素车型图鉴" width="100%" />
      <br /><br />
      <b>5 种体型一眼辨轻重</b><br />
      <sub>按文件大小或对话步数自动匹配车型：<b>迷你跑车</b>（&lt;50KB / &lt;10 步）→ <b>复古轿车</b> → <b>厢式货车</b> → <b>重型大货车</b> → <b>巨型矿卡</b>（≥50MB / ≥80 步，自带白烟特效）。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/assets/action-release-vs-recycle.png" alt="放行与液压砸碎回收对决图" width="100%" />
      <br /><br />
      <b>双出口闭环：绿灯放行 vs 液压砸扁</b><br />
      <sub><b>放行：</b>不值得留存的对话直接抬杆驶离，更新本地消号游标，<b>零文档改动</b>。<br /><b>回收：</b>黄黑液压重锤砸扁后炸出 6 颗知识晶体，把 5% 干货精准压入项目大脑。</sub>
    </td>
  </tr>
</table>

- **4 档停车场热度灯**：`0 辆` 冷静（绿灯） → `1–2 辆` 微温（琥珀） → `3–5 辆` 偏热（橙灯） → `≥ 6 辆` 红温冒烟（闪烁告警，提醒用 30 秒清场）。

---

## 三、为什么这么强？横向能力对比

| 能力维度 | 传统人工建文件夹 | 聊天记录直接堆积 | 普通 AI 自动总结 | **Pixel Parking 像素停车场** |
| :--- | :--- | :--- | :--- | :--- |
| **积压与体积感知** | 点开层层目录才发现乱 | 历史滚雪球完全无感 | 缺乏直观优先级 | **5 级车型 + 4 档热度灯**，一眼看清哪团最重 |
| **防旧结论倒灌覆盖** | 靠人脑记忆哪份作废 | 检索极易误信旧答案 | 常把过期写法重新覆盖回文档 | **防旧覆盖新铁律**，冲突旧结论直接拦截放行 |
| **提炼信噪比** | 整篇备份，检索噪音大 | 95% 废话淹没关键结论 | 经常吐出冗长空话 | **只留 5% 精华**，按硬规则 / 文档 / 冷归档自动分层 |
| **密钥与凭证安全** | 易把测试 Key 一并提交 Git | 聊天里的 Key 长期裸奔 | 总结可能直接复述明文 | **8 类高危密钥拦截**，自动脱敏锁进 `0600` 本地保险箱 |
| **系统占用与跨端** | 纯手工零自动化 | 跨项目翻找困难 | 往往锁死单个客户端 | **零 `npm install`** · 后台 **0% CPU** · 三端通用 |

---

## 四、8 类高危密钥本地安全保险箱

<img src="./docs/assets/security-vault-pixel.png" alt="16-bit 像素风本地安全保险箱" width="100%" />

把含敏感信息的文件归入 `archive/` 或执行扫描指令时，Pixel Parking 会自动离线检测 **8 类常见高危凭证**（PEM/SSH 私钥、OpenAI/Anthropic Key、Google API Key、GitHub Token/PAT、AWS Access Key、Slack Token、Bearer Token、密码与恢复码字段）：
- 原文件里的敏感串自动替换为不可逆占位标签 `[已转存安全保险箱 · VAULT-...]`；
- 真实凭证仅写入权限严格限定为 `0600` 的本机保险箱 `~/.pixel-parking/vault/sensitive-archive.jsonl`，永不随 Git 仓库扩散。

---

## 五、三端部署：官方桌面端 / DSH / 通用目录

<img src="./docs/assets/cross-platform-pixel.png" alt="跨平台与三端接入空间站" width="100%" />

### 方式 1：一行命令先玩 `--demo` 沙盒（0 配置）

```bash
git clone https://github.com/Left-vassal/pixel-parking.git
cd pixel-parking
node bin/pixel-parking.mjs --demo
```

### 方式 2：直接装进官方 Antigravity Desktop / CLI

本仓库内置标准 Antigravity 插件包（`plugins/pixel-parking/`）与纯原生 stdio MCP 服务（`mcp/parking-mcp.mjs`）：
- **绝对只读官方库**：仅以 `{ readOnly: true }` 读取 `~/.gemini/antigravity/conversation_summaries.db`，**绝不向官方数据库写入任何字节**；
- **独立安全游标**：所有已整理/已放行记录均写在 `~/.pixel-parking/state.json`；
- **5 个开箱即用 MCP 工具**：`parking_status`、`parking_list_pending`、`parking_write_draft`、`parking_move_inbox_file`、`parking_mark_curated`。

```bash
# 安装插件与 MCP 到全局 ~/.gemini/config/plugins/pixel-parking
./install.sh

# 如需仅安装到某一个指定工作区（.agents/plugins/pixel-parking）
node scripts/install-plugin.mjs --workspace /path/to/your-project

# 打开配套独立 Web 控制台（自动探测官方库）
node bin/pixel-parking.mjs
```

### 方式 3：搭配 DSH Antigravity Mode 或任意跨平台目录

- **DSH 工作台用户**：如你想要左下角内嵌、全功能对话管理、离线语音与百兆秒开的完整桌面一体体验，可直接查看配套开源项目 **[Left-vassal/dsh-antigravity-mode](https://github.com/Left-vassal/dsh-antigravity-mode)**；独立仓同样支持自动探测本机 `history.sqlite`。
- **通用项目目录（macOS / Windows / Linux）**：无论你平时用的是 Claude Code、Codex、Cursor 还是 Obsidian，只需执行：

```bash
# 为任意项目补全 _inbox/、docs/contracts/、assets/、archive/、_INDEX.md 骨架
node bin/pixel-parking.mjs --init /path/to/your-project

# 以通用目录模式启动独立控制台
node bin/pixel-parking.mjs --mode universal --cwd /path/to/your-project
```

---

## 六、内置校验与开发测试

```bash
# 一键运行全量测试（语法检查 + 保险箱 8 类规则 + 只读官方模拟库哈希校验 + Demo HTTP 端到端 + MCP stdio 握手 + 隐私零命中扫描）
npm test
```

## License

MIT © [Left-vassal](https://github.com/Left-vassal)
