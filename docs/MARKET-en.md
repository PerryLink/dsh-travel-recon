# Travel Reconciliation & Policy Check — `dsh-travel-recon`

> Local-only corporate travel reconciliation plugin for DeepSeek Harness (DSH): ingests trip orders, invoices, and corporate-card CSVs, runs ±0.01 CNY three-way matching by `trip_id`, performs four read-only policy checks, and exports a two-sheet (`Trips`, `Matches`) Excel audit ledger.

## Key Highlights

- **Three-Source Ingest & Dedupe**: `travel_ingest` imports `trips_csv`, `invoices_csv`, and `cards_csv`, flagging duplicate trips with `E_TRAVEL_TRIP_DUPLICATE`.
- **±0.01 CNY Three-Way Match**: `travel_match` detects `invoice_missing`, `card_missing`, and `amount_mismatch`.
- **Four Read-Only Policy Checks**: Covers duplicate checks (`travel_duplicate_check`), per-order caps (`travel_policy_check`), cross-trip reuse (`travel_reuse_check`), and daily employee caps (`travel_daily_limit_check`).
- **Two-Sheet Excel Ledger**: `travel_export` writes `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`.

## Try This First After Install

```text
帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。
```

Bundled synthetic sample: `samples/quickstart/input`.

## Registered Tools (7 Tools)

| Tool | Risk Level | Purpose |
| --- | --- | --- |
| `travel_ingest` | R1 local write | Ingest trips, invoices, and card CSVs; flag duplicate `trip_id` |
| `travel_match` | R1 local write | Run ±0.01 CNY three-way matching per `trip_id` |
| `travel_duplicate_check` | R0 read-only | Detect duplicate trips and receipts |
| `travel_policy_check` | R0 read-only | Validate `max_order_cents` and `require_invoice` rules |
| `travel_reuse_check` | R0 read-only | Identify invoices or card rows reused across trips |
| `travel_daily_limit_check` | R0 read-only | Check daily per-employee spend against `cap_cents` |
| `travel_export` | R1 local write | Export two-sheet (`Trips`, `Matches`) `exports/travel-ledger.xlsx` |

## Security Boundaries & Permissions

- **Offline Local-Only**: Zero network requests; source files remain untouched.
- **Read/Write Separation & Path Guard**: All four policy checks are R0 read-only; `travel_export` guards paths with `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`.
- **Integer Cents**: Reconciles in integer CNY cents (±0.01 CNY) without live FX conversion.

## Compatibility

- DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (compatible with `0.4.1-alpha.1` PTC default mode)
- Node.js `^24.22.3 || >=26.13.1` · Apache-2.0
