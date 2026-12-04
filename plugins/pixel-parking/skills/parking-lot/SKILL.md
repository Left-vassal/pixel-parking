---
name: parking-lot
description: >-
  Use this skill when the user asks to organize, triage, or clean up their project's
  parking lot (_inbox files and archived conversations) using the Pixel Parking MCP tools.
---

# 像素停车场分拣操作指南 (Pixel Parking Triage)

按照以下 4 步完成一次干净、安全、防污染的停车场整理：

## 第一步：体检与盘点

1. 调用 `parking_status(cwd)` 确认当前项目目录是否已建立 `_inbox/`、`docs/contracts/`、`assets/`、`archive/` 与 `_INDEX.md`（若缺失可传入 `initScaffold: true` 自动补全）。
2. 调用 `parking_list_pending(cwd)` 获取场上全部待处理车辆（含车位编号 `A01`/`B01`、5 级车型分类与体积/步数）。
3. 先读取项目现有的 `AGENTS.md` 与 `docs/contracts/`，确立现行基准，防止过期历史结论倒灌覆盖现行规则。

## 第二步：预分拣与生成草稿（绝不擅自落盘）

1. 逐一判断每辆车是否值得沉淀：
   - 无价值或已过时的对话：建议「**放行**」消号（零文档改动）。
   - 有价值的 5% 隐性规矩或契约：明确拟写入目标（硬禁令进 `AGENTS.md`，长篇背景进 `docs/`，契约进 `docs/contracts/`）。
   - `_inbox/` 待归位文件：指明归入 `docs/`、`assets/` 或 `archive/`。
2. 调用 `parking_write_draft(cwd, entries)`，把每辆对话小车的 1 句话提炼摘要与拟去向写入 `_inbox/curation-draft.json`。
3. 向用户输出首列带车位号（`A01` / `B01`）的提案表格，等待用户拍板。

## 第三步：按确认执行落盘与安全归档

1. 对用户确认搬移的 `_inbox/` 文件，调用 `parking_move_inbox_file(cwd, name, bucket)`（归入 `archive` 时自动触发 8 类高危凭证脱敏并转存本地 `0600` 保险箱），工具会自动同步更新 `_INDEX.md` 与 `_inbox/tidy-log.md`。
2. 对用户确认「回收」的对话小车，将提炼后的精华规则写入对应层（`AGENTS.md` 或 `docs/`）。

## 第四步：消号清场

1. 无论某辆车是「放行」还是「回收完成」，最终都必须调用 `parking_mark_curated(cwd, chatIds)` 将其从停车场消号（游标安全保存在 `~/.pixel-parking/state.json`，绝不改动官方数据库）。
2. 最后调用 `parking_status(cwd)` 确认停车场已降温至冷静状态。
