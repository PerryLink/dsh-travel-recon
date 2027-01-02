# 差旅对账与政策检查 — `dsh-travel-recon`

> 面向 DeepSeek Harness（DSH）的纯本地差旅对账插件：导入行程订单、发票与企业卡流水 CSV，按 `trip_id` 执行 ±0.01 元容差三单匹配、四项只读合规核查，并导出含 `Trips` 与 `Matches` 双工作表的 Excel 审计台账。

## 核心亮点

- **三单导入与重复拦截**：`travel_ingest` 导入 `trips_csv`、`invoices_csv`、`cards_csv`，重复 `trip_id` 立即触发 `E_TRAVEL_TRIP_DUPLICATE`。
- **±0.01 元容差三单匹配**：`travel_match` 标记 `invoice_missing`、`card_missing` 与 `amount_mismatch`。
- **四项只读合规核查**：覆盖重复检查（`travel_duplicate_check`）、单笔限额与必附发票（`travel_policy_check`）、跨行程复用（`travel_reuse_check`）及员工按日上限（`travel_daily_limit_check`）。
- **双工作表 Excel 台账**：`travel_export` 导出 `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`。

## 装完后第一句试试

```text
帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。
```

自带合成样例位于 `samples/quickstart/input`。

## 工具清单（7 个工具）

| 工具名 | 风险级别 | 作用 |
| --- | --- | --- |
| `travel_ingest` | R1 本地写 | 导入行程、发票与卡流水 CSV，拦截重复 `trip_id` |
| `travel_match` | R1 本地写 | 按 `trip_id` 执行 ±0.01 元容差三单匹配并记录差异类型 |
| `travel_duplicate_check` | R0 只读 | 检查重复行程与重复单据 |
| `travel_policy_check` | R0 只读 | 按 `max_order_cents` 与 `require_invoice` 检查单笔差标合规 |
| `travel_reuse_check` | R0 只读 | 识别跨行程重复使用的发票或企业卡流水 |
| `travel_daily_limit_check` | R0 只读 | 按员工与日期检查消费总额是否超出 `cap_cents` |
| `travel_export` | R1 本地写 | 导出含 `Trips` 与 `Matches` 工作表的 `exports/travel-ledger.xlsx` |

## 安全边界与权限

- **纯本地零联网（Plugin Local-Only）**：差旅与员工消费数据全程保留在本地，不发起外网请求，不改动源文件。
- **读写分离与路径守卫**：四项核查均为 R0 只读；`travel_export` 对非法或越界路径报 `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`。
- **币种假设**：默认以人民币整数分核算（±0.01 元容差），不含实时汇率换算。

## 兼容环境

- DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（适配 `0.4.1-alpha.1` PTC 默认模式）
- Node.js `^24.22.3 || >=26.13.1` · Apache-2.0
