# dsh-travel-recon 配置与工具参考

## 环境变量与宿主依赖

| 变量 / 依赖 | 默认值 / 要求 | 说明 |
|---|---|---|
| `DSH_TRAVEL_HOME` | `$DSH_HOME/storages/dsh-travel-recon` | 本地数据与导出台账根目录 |
| 宿主服务 `tools` | 必需 | 用于注册差旅对账系列工具 |
| 宿主服务 `storageDomain` | 必需 | 用于持久化导入的行程、发票、卡流水与匹配状态 |

## 工具与参数清单

| 工具 | 风险等级 | 核心参数 | 说明 |
|---|---|---|---|
| `travel_ingest` | R1（本地写入） | `trips_csv`, `invoices_csv`, `cards_csv` | 导入行程订单、发票与企业卡流水 CSV 至本地存储，重复行程触发 `E_TRAVEL_TRIP_DUPLICATE` |
| `travel_match` | R1（本地写入） | — | 按 `trip_id` 执行三单匹配（金额容差 ±0.01 元），输出 `invoice_missing`、`card_missing`、`amount_mismatch` 异常 |
| `travel_duplicate_check` | R0（只读） | — | 排查重复行程与重复单据记录 |
| `travel_policy_check` | R0（只读） | `max_order_cents`, `require_invoice` | 按单笔金额上限（分）及是否强制附发票检查差旅合规性 |
| `travel_reuse_check` | R0（只读） | — | 识别跨行程重复使用同一发票或企业卡流水的异常 |
| `travel_daily_limit_check` | R0（只读） | `cap_cents` | 按员工与日期汇总消费并检查是否超过每日限额（分） |
| `travel_export` | R1（本地写入） | `output_path`（可选） | 导出双工作表（`Trips`、`Matches`）Excel 台账至 `exports/travel-ledger.xlsx` |

## 路径安全与错误码

| 错误码 | 触发原因 | 处理建议 |
|---|---|---|
| `E_TRAVEL_TRIP_DUPLICATE` | 导入的行程 CSV 中存在重复 `trip_id` | 清理或合并重复行程记录后重新导入 |
| `E_TRAVEL_PATH_INVALID` | 导出路径格式非法或包含路径穿越 | 使用合法的相对文件名或目录内路径 |
| `E_TRAVEL_PATH_NOT_ALLOWED` | 导出路径超出允许的本地存储目录范围 | 将输出路径限定在 `DSH_TRAVEL_HOME` 的 `exports/` 目录内 |
