# dsh-travel-recon

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

本地完成差旅行程訂單、發票與企業卡流水的匯入去重、三單匹配（±0.01 元容差）、唯讀差標合規檢查與雙工作表 Excel 台帳匯出。

![dsh-travel-recon 工具卡片](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## 簡介

`dsh-travel-recon` 是面向企業財務報銷與差旅稽核的 DeepSeek Harness（DSH）本地對帳外掛。它以 `trip_id` 為核心主鍵，將差旅訂單、發票明細與企業卡消費流水匯入本地儲存，自動執行三單匹配、重複報銷與跨行程單據複用排查、單筆差標與按日限額核查，並匯出包含 `Trips` 與 `Matches` 雙工作表的 Excel 稽核台帳。

## 快速上手

### 1. 安裝外掛

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. 使用內建樣例試跑

在 DeepSeek Harness 對話中直接輸入：

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

外掛將讀取內建樣例目錄 `samples/quickstart/input` 下的行程、發票與卡流水 CSV，完成三單匹配與差標核查，並可將對帳台帳匯出至 `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`。

![dsh-travel-recon 快速上手示例](docs/assets/quickstart.png)

## 核心能力

- **三單匯入與重複攔截**：`travel_ingest` 匯入行程（`trips_csv`）、發票（`invoices_csv`）與企業卡流水（`cards_csv`），遇到重複行程立即標記 `E_TRAVEL_TRIP_DUPLICATE`。
- **±0.01 元容差三單匹配**：`travel_match` 按 `trip_id` 關聯行程、發票與卡流水，精準標記缺發票（`invoice_missing`）、缺卡流水（`card_missing`）與金額差異（`amount_mismatch`）。
- **四項唯讀合規核查**：涵蓋重複記錄檢查（`travel_duplicate_check`）、單筆限額與必附發票檢查（`travel_policy_check`）、跨行程複用排查（`travel_reuse_check`）以及員工按日消費上限核查（`travel_daily_limit_check`）。
- **雙表 Excel 台帳匯出**：`travel_export` 一鍵產生含 `Trips` 與 `Matches` 兩個工作表的 `exports/travel-ledger.xlsx`。

## 工作原理

外掛依賴宿主 `tools` 與 `storageDomain` 服務在本地完成全部計算：先將三類 CSV 匯入隔離儲存，再執行按 `trip_id` 的三單匹配與四項唯讀合規掃描，最後按需匯出受路徑約束保護的 `.xlsx` 台帳。

![dsh-travel-recon 工作流程圖](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## 命令、工具與介面

| 工具名 | 風險等級 | 作用 |
| --- | --- | --- |
| `travel_ingest` | R1（本地寫入） | 匯入行程、發票與卡流水 CSV，攔截重複 `trip_id` |
| `travel_match` | R1（本地寫入） | 按 `trip_id` 執行 ±0.01 元容差三單匹配並記錄差異類型 |
| `travel_duplicate_check` | R0（唯讀） | 檢查重複行程與重複單據 |
| `travel_policy_check` | R0（唯讀） | 按 `max_order_cents` 與 `require_invoice` 檢查單筆差標合規 |
| `travel_reuse_check` | R0（唯讀） | 識別跨行程重複使用的發票或企業卡流水 |
| `travel_daily_limit_check` | R0（唯讀） | 按員工與日期檢查消費總額是否超出 `cap_cents` |
| `travel_export` | R1（本地寫入） | 匯出含 `Trips` 與 `Matches` 工作表的 `exports/travel-ledger.xlsx` |

完整參數說明、環境變數與錯誤碼請參閱 [docs/configuration.md](docs/configuration.md)。

## 設定

無需複雜設定檔；如需自訂本地儲存與匯出根目錄，可設定環境變數 `DSH_TRAVEL_HOME`（預設 `$DSH_HOME/storages/dsh-travel-recon`）。詳見 [docs/configuration.md](docs/configuration.md)。

## 安全邊界、權限與已知限制

- **純本地零聯網**：差旅與員工消費資料全程保留於本地儲存目錄，不外傳任何財務明細。
- **讀寫權限分離**：匯入、匹配與匯出為 R1（本地寫入），四項核查均為 R0（唯讀），互不竄改原始記錄。
- **嚴格匯出路徑守衛**：`travel_export` 對越界或非法路徑立即觸發 `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`。
- **金額精度與幣種假設**：預設以人民幣整數分核算（±0.01 元容差），不含跨幣種即時匯率換算。

## 相容性

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） · Node.js `^24.22.3 || >=26.13.1` · 需宿主 `tools` 與 `storageDomain` 服務

## 擴充與進階

- 月末集中審單時可按 `travel_ingest` → `travel_match` → 四項唯讀核查 → `travel_export` 編排標準月度差旅稽核流水線。
- 針對不同職級或城市差標，可分批傳入不同 `max_order_cents` 與 `cap_cents` 執行唯讀覆核，無需重複匯入原 CSV。

## FAQ

**Q：為什麼差標上限參數 `max_order_cents` 和 `cap_cents` 要按「分」傳入？**
A：以整數分計價可避免浮點數誤差，確保 ±0.01 元三單匹配與按日限額核對準確無誤。

**Q：四項合規檢查會修改已匯入的台帳資料嗎？**
A：不會，四項檢查工具均為 R0 唯讀工具。

**Q：匯出的 Excel 檔案在哪裡找到？**
A：預設輸出至 `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`（或 `DSH_TRAVEL_HOME` 下的 `exports/`）。

## 生態與互操作

可與 `dsh-payroll-audit`、`dsh-table-ingest` 等財務稽核外掛搭配使用。完整外掛清單見 [docs/family.md](docs/family.md)。

## 開發與授權條款

```bash
pnpm install
pnpm run check
```

本倉庫採用 [Apache-2.0](LICENSE) 授權條款開源。
