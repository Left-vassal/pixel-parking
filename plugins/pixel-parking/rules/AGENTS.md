# Pixel Parking 分拣与知识沉淀规则

1. **防旧覆盖新（现行规则永远大于历史对话）**：开始整理前，必须先读取项目当前 `AGENTS.md` 与 `docs/contracts/`；凡旧对话结论与现行规则或代码冲突，一律标「冲突拦截·已过时」并直接放行消号，严禁回流覆盖。
2. **只留 5% 精华、分层落盘**：
   - 高频硬禁令与避坑红线写入常驻层 `AGENTS.md`（保持精炼，避免超过 120 行）。
   - 跨模块接口与数据结构契约写入 `docs/contracts/`。
   - 长篇设计背景与方案归入 `docs/`，正式素材归入 `assets/`，原始废稿归入 `archive/`。
3. **只读外部库铁律**：严禁修改 `~/.gemini/antigravity/conversation_summaries.db`；一切整理消号游标统一通过 `parking_mark_curated` 写入 `~/.pixel-parking/state.json`。
4. **先提案后落盘、安全兜底**：整理方案先通过 `parking_write_draft` 写入草稿并在表格中等待用户确认；归入 `archive/` 的文本文件须由本地安全保险箱完成 8 类高危凭证扫描与脱敏。
