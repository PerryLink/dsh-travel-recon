# dsh-travel-recon

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

出張手配・領収書・法人カード明細の取り込み・重複排除・三者照合（±0.01 CNY 許容差）・読取専用規程チェック・2 シート Excel 監査台帳出力をローカルで完結させます。

![dsh-travel-recon ツールカード](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## 概要

`dsh-travel-recon` は出張経費精算および監査向けの DeepSeek Harness（DSH）ローカル照合プラグインです。`trip_id` を主キーとして出張注文・請求書・法人カード明細を取り込み、±0.01 CNY の三者照合、重複・複数出張間の使い回し・単体上限・日次上限のチェックを行い、`Trips` と `Matches` の 2 シート Excel 監査台帳を出力します。

## クイックスタート

### 1. プラグインのインストール

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. 同梱サンプルで試す

DeepSeek Harness のチャットで次を入力してください：

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

`samples/quickstart/input` 配下のサンプル CSV を読み込み、三者照合と規程チェックを実行し、`$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` へ出力できます。

![dsh-travel-recon クイックスタート出力](docs/assets/quickstart.png)

## 主な機能

- **3 種データ取り込みと重複検知**：`travel_ingest` が `trips_csv`、`invoices_csv`、`cards_csv` を取り込み、重複 `trip_id` を `E_TRAVEL_TRIP_DUPLICATE` で検出します。
- **±0.01 CNY 許容差の三者照合**：`travel_match` が `invoice_missing`、`card_missing`、`amount_mismatch` を分類します。
- **4 つの読取専用規程チェック**：重複（`travel_duplicate_check`）、単体上限と領収書必須（`travel_policy_check`）、出張間使い回し（`travel_reuse_check`）、社員別日次上限（`travel_daily_limit_check`）。
- **2 シート Excel 台帳出力**：`travel_export` が `Trips`・`Matches` を含む `exports/travel-ledger.xlsx` を出力します。

## 動作の仕組み

ホストの `tools` と `storageDomain` サービスを利用して完全ローカルで動作します。3 種の CSV を隔離領域へ格納した後、`trip_id` 単位の三者照合と 4 種の読取専用監査を実行し、パス保護付きの `.xlsx` を出力します。

![dsh-travel-recon ワークフロー図](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## コマンド・ツール・UI

| ツール名 | リスクレベル | 用途 |
| --- | --- | --- |
| `travel_ingest` | R1（ローカル書込） | 出張・領収書・カード明細 CSV を取り込み重複 `trip_id` を検知 |
| `travel_match` | R1（ローカル書込） | `trip_id` 単位で ±0.01 CNY 三者照合を実行 |
| `travel_duplicate_check` | R0（読取専用） | 重複出張・重複証憑を検査 |
| `travel_policy_check` | R0（読取専用） | `max_order_cents` と `require_invoice` の規程違反を検査 |
| `travel_reuse_check` | R0（読取専用） | 異なる出張間での領収書・カード明細使い回しを検出 |
| `travel_daily_limit_check` | R0（読取専用） | 社員・日付別の支出合計が `cap_cents` を超過していないか検査 |
| `travel_export` | R1（ローカル書込） | `Trips` / `Matches` の 2 シート `exports/travel-ledger.xlsx` を出力 |

詳細な引数とエラーコードは [docs/configuration.md](docs/configuration.md) を参照してください。

## 設定

設定ファイルは不要です。保存先を変更したい場合は環境変数 `DSH_TRAVEL_HOME`（デフォルト `$DSH_HOME/storages/dsh-travel-recon`）を指定してください。詳細は [docs/configuration.md](docs/configuration.md) に記載しています。

## セキュリティ境界・権限・既知の制限

- **完全オフライン**：社員の出張・法人カード明細は外部送信せずローカルのみに保持します。
- **読み書き分離**：取り込み・照合・出力は R1、4 種の監査チェックはすべて R0 読取専用です。
- **厳格な出力パス保護**：不正または領域外パスは `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED` で拒否します。
- **単一通貨・整数セント計算**：人民元セント整数で ±0.01 CNY 照合を行い、為替換算は含みません。

## 互換性

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応） · Node.js `^24.22.3 || >=26.13.1` · ホストの `tools` / `storageDomain` サービスが必要

## 拡張と応用

- 月末監査では `travel_ingest` → `travel_match` → 4 種の読取専用チェック → `travel_export` を定型パイプライン化できます。
- 職位や都市別の上限ごとに `max_order_cents` と `cap_cents` を変えて何度でも読取専用再検証できます。

## FAQ

**Q：`max_order_cents` や `cap_cents` をセント単位で渡す理由は？**
A：整数セントで計算することで浮動小数点誤差を排除し、±0.01 CNY 照合を正確に行うためです。

**Q：4 種の規程チェックは取り込み済みデータを変更しますか？**
A：いいえ。すべて R0 読取専用ツールです。

**Q：出力された Excel ファイルはどこに保存されますか？**
A：デフォルトでは `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`（または `DSH_TRAVEL_HOME/exports/`）に保存されます。

## エコシステムと相互運用

`dsh-payroll-audit` や `dsh-table-ingest` などと連携して経費監査ワークフローを構築できます。一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) ライセンスの下で公開されています。
