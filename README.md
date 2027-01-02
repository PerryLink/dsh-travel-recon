# dsh-travel-recon

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

本地完成差旅行程订单、发票与企业卡流水的导入去重、三单匹配（±0.01 元容差）、只读差标合规检查与双工作表 Excel 台账导出。

![dsh-travel-recon 工具卡片](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)


### 装完后第一句试试

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

## 简介

`dsh-travel-recon` 是面向企业财务报销与差旅审计的 DeepSeek Harness（DSH）本地对账插件。它以 `trip_id` 为核心主键，将差旅订单、发票明细与企业卡消费流水导入本地存储，自动执行三单匹配、重复报销与跨行程单据复用排查、单笔差标与按日限额核查，并导出包含 `Trips` 与 `Matches` 双工作表的 Excel 审计台账。

## 快速上手

### 1. 安装插件

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. 使用自带样例试跑

在 DeepSeek Harness 对话中直接输入：

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

插件将读取自带样例目录 `samples/quickstart/input` 下的行程、发票与卡流水 CSV，完成三单匹配与差标核查，并可将对账台账导出至 `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`。

> **Windows CSV 编码提示**：从 Excel 或 WPS 导出行程、发票或卡流水 CSV 时，请选择 **CSV UTF-8（逗号分隔）** 以防中文字段乱码。

![dsh-travel-recon 快速上手示例](docs/assets/quickstart.png)


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **三单导入与重复拦截**：`travel_ingest` 导入行程（`trips_csv`）、发票（`invoices_csv`）与企业卡流水（`cards_csv`），遇到重复行程立即标记 `E_TRAVEL_TRIP_DUPLICATE`。
- **±0.01 元容差三单匹配**：`travel_match` 按 `trip_id` 关联行程、发票与卡流水，精准标记缺发票（`invoice_missing`）、缺卡流水（`card_missing`）与金额差异（`amount_mismatch`）。
- **四项只读合规核查**：涵盖重复记录检查（`travel_duplicate_check`）、单笔限额与必附发票检查（`travel_policy_check`）、跨行程发票/卡流水复用排查（`travel_reuse_check`）以及员工按日消费上限核查（`travel_daily_limit_check`）。
- **双表 Excel 台账导出**：`travel_export` 一键生成含 `Trips` 与 `Matches` 两个工作表的 `exports/travel-ledger.xlsx`，便于财务留档与二次复核。

## 工作原理

插件依赖宿主 `tools` 与 `storageDomain` 服务在本地完成全部计算：先将三类 CSV 导入隔离存储，再执行按 `trip_id` 的三单匹配与四项只读合规扫描，最后按需导出受路径约束保护的 `.xlsx` 台账。

![dsh-travel-recon 工作流程图](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## 命令、工具与界面

| 工具名 | 风险等级 | 作用 |
|---|---|---|
| `travel_ingest` | R1（本地写入） | 导入行程、发票与卡流水 CSV，拦截重复 `trip_id` |
| `travel_match` | R1（本地写入） | 按 `trip_id` 执行 ±0.01 元容差三单匹配并记录差异类型 |
| `travel_duplicate_check` | R0（只读） | 检查重复行程与重复单据 |
| `travel_policy_check` | R0（只读） | 按 `max_order_cents` 与 `require_invoice` 检查单笔差标合规 |
| `travel_reuse_check` | R0（只读） | 识别跨行程重复使用的发票或企业卡流水 |
| `travel_daily_limit_check` | R0（只读） | 按员工与日期检查消费总额是否超出 `cap_cents` |
| `travel_export` | R1（本地写入） | 导出含 `Trips` 与 `Matches` 工作表的 `exports/travel-ledger.xlsx` |

完整参数说明、环境变量与错误码请参阅 [docs/configuration.md](docs/configuration.md)。

## 配置

无需复杂配置文件；如需自定义本地存储与导出根目录，可设置环境变量 `DSH_TRAVEL_HOME`（默认 `$DSH_HOME/storages/dsh-travel-recon`）。详细依赖与错误码速查见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **纯本地零联网**：差旅与员工消费数据全程保留在本地存储目录，不外传任何财务明细。
- **读写权限分离**：导入、匹配与导出标记为 R1（本地写入），四项核查工具均为 R0（只读），互不篡改原始导入记录。
- **严格导出路径守卫**：`travel_export` 校验输出路径合法性，越界或非法路径立即触发 `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`。
- **金额精度与币种假设**：三单匹配默认以人民币分（整数）核算，容差固定为 ±0.01 元，不含跨币种实时汇率换算。

## 兼容性

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node.js `^24.22.3 || >=26.13.1` · 需宿主 `tools` 与 `storageDomain` 服务
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**6,838**（2026-10-31 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-travel-recon)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

## 扩展与进阶

- 在月末集中审单时，可按 `travel_ingest` → `travel_match` → 四项只读核查 → `travel_export` 编排标准月度差旅审计流水线。
- 针对不同职级或城市差标，可分批传入不同的 `max_order_cents` 与 `cap_cents` 参数执行只读复核，无需重复导入原始 CSV。

## FAQ

**Q：为什么差标上限参数 `max_order_cents` 和 `cap_cents` 要按“分”传入？**
A：以整数分计价可彻底规避浮点数精度误差，确保 ±0.01 元三单匹配和每日限额核对准确无误。

**Q：四项合规检查会修改已导入的台账数据吗？**
A：不会，`travel_duplicate_check`、`travel_policy_check`、`travel_reuse_check` 和 `travel_daily_limit_check` 均为 R0 只读工具。

**Q：导出的 Excel 文件在哪里找到？**
A：默认输出至 `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`（或 `DSH_TRAVEL_HOME` 下的 `exports/` 目录）。

## 生态与互操作

- 可与 [dsh-payroll-audit](https://github.com/PerryLink/dsh-payroll-audit)、[dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) 等财务审计与表格抽取插件配合，形成完整的企业费用合规闭环。
- 浏览全部 99 个 PerryLink 插件请见 [docs/family.md](docs/family.md)。

## 开发与许可证

```bash
pnpm install
pnpm run check
```

`pnpm run check` 将依次执行 `pnpm run lint && pnpm run typecheck && pnpm test && pnpm run gate:sku15`。

本仓库采用 [Apache-2.0](LICENSE) 许可证开源。

<!-- automd:footer -->
<!-- /automd:footer -->
