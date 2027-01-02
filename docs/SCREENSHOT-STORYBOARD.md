# `dsh-travel-recon` 截图分镜与资产清单

## 既有资产（已核验保留）

- `docs/assets/dsh-travel-recon-tool-card-2026-12-13.png` — DSH Web UI 真实工具结果卡片
- `docs/assets/quickstart.png` — 内置合成样例快速上手实拍输出
- `docs/assets/dsh-travel-recon-flow-v5-light.svg` — 差旅三单匹配与差标检查流程图
- `docs/social-preview.png` — 仓库社交预览图

## 推荐 3 图补拍分镜（1440×900，脱敏合成数据）

1. **图 1：三单导入与 ±0.01 元容差匹配**
   - 触发指令：「用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据。」
   - 画面重点：展示 `travel_ingest` + `travel_match` 汇总结果及 `invoice_missing` / `card_missing` / `amount_mismatch` 标记。
2. **图 2：四项只读合规与按日限额检查**
   - 触发指令：「对已导入的差旅数据执行重复检查、跨行程复用排查和按日消费上限核查。」
   - 画面重点：展示 4 个 R0 只读工具并行返回超标天数与复用明细。
3. **图 3：双工作表 Excel 审计台账导出**
   - 触发指令：「导出含 Trips 与 Matches 工作表的 Excel 审计台账并确认本地落盘路径。」
   - 画面重点：展示 `travel_export` 输出路径与工作表摘要，附纯本地无外联提示。
