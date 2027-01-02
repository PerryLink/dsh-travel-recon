# dsh-travel-recon

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Travel order, invoice, and corporate-card ingest, deduplication, three-way match (±0.01 CNY), read-only policy checks, and two-sheet Excel ledger export.

![dsh-travel-recon tool card](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## Overview

`dsh-travel-recon` is a local DeepSeek Harness (DSH) reconciliation plugin for corporate travel expense auditing. Keyed by `trip_id`, it ingests trip orders, invoices, and corporate card statements into local storage, runs ±0.01 CNY three-way matching, checks for duplicates, cross-trip reuse, per-order caps, and daily employee limits, and exports a two-sheet (`Trips`, `Matches`) Excel ledger.

## Quick Start

### 1. Install the plugin

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### Try this first after install

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

*(Bundled sample: `samples/quickstart/input`)*


### 2. Run with the bundled sample

Ask DeepSeek Harness in chat:

> Reconcile the bundled travel trips, invoices, and card transactions, and list mismatched receipts and days exceeding the daily limit.

The plugin reads the sample CSVs under `samples/quickstart/input`, runs three-way matching and policy checks, and can export the ledger to `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`.

> **Windows CSV encoding tip**: When exporting trip, invoice, or card CSVs from Excel or WPS on Windows, save as **CSV UTF-8 (Comma delimited)** to avoid garbled characters.

![dsh-travel-recon quickstart example](docs/assets/quickstart.png)

## Core Capabilities

- **Three-source ingest & dedupe**: `travel_ingest` loads `trips_csv`, `invoices_csv`, and `cards_csv` into local storage and flags duplicate trips with `E_TRAVEL_TRIP_DUPLICATE`.
- **±0.01 CNY three-way match**: `travel_match` joins trips, invoices, and card transactions by `trip_id`, reporting `invoice_missing`, `card_missing`, and `amount_mismatch`.
- **Four read-only policy checks**: Covers duplicate detection (`travel_duplicate_check`), per-order cap & invoice requirement (`travel_policy_check`), cross-trip invoice/card reuse (`travel_reuse_check`), and per-employee daily spending cap (`travel_daily_limit_check`).
- **Two-sheet Excel export**: `travel_export` writes `exports/travel-ledger.xlsx` containing both `Trips` and `Matches` worksheets for audit archiving.

## How It Works

Powered by the host `tools` and `storageDomain` services, the plugin runs entirely locally: it ingests the three CSV feeds into isolated storage, executes `trip_id` three-way matching and read-only policy scans, and writes path-guarded `.xlsx` ledgers on demand.

![dsh-travel-recon workflow](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## Commands, Tools & UI

| Tool | Risk Level | Purpose |
|---|---|---|
| `travel_ingest` | R1 (Local write) | Ingests trips, invoices, and card CSVs; flags duplicate `trip_id` rows |
| `travel_match` | R1 (Local write) | Runs ±0.01 CNY three-way matching per `trip_id` and records exception types |
| `travel_duplicate_check` | R0 (Read-only) | Detects duplicate trip and receipt entries |
| `travel_policy_check` | R0 (Read-only) | Validates per-order cap (`max_order_cents`) and invoice requirement (`require_invoice`) |
| `travel_reuse_check` | R0 (Read-only) | Identifies invoices or card transactions reused across different trips |
| `travel_daily_limit_check` | R0 (Read-only) | Checks per-employee daily spend against `cap_cents` |
| `travel_export` | R1 (Local write) | Exports two-sheet (`Trips`, `Matches`) `exports/travel-ledger.xlsx` |

See [docs/configuration.md](docs/configuration.md) for full parameter details, environment variables, and error codes.

## Configuration

No configuration file is required. Set `DSH_TRAVEL_HOME` to override the default local storage root (`$DSH_HOME/storages/dsh-travel-recon`). Full reference details are in [docs/configuration.md](docs/configuration.md).

## Security Boundaries, Permissions & Known Limitations

- **Offline & zero network**: Sensitive employee travel and corporate card data stays strictly on disk with zero outbound calls.
- **Read/write separation**: Only ingest, match, and export write to local storage (R1); all four audit checks are strictly read-only (R0).
- **Path-guarded exports**: `travel_export` rejects invalid or out-of-bounds paths with `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`.
- **Single-currency integer cents**: Amounts are reconciled in integer CNY cents (±0.01 CNY tolerance) without live FX conversion.

## Compatibility

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (compatible with `0.4.1-alpha.1` PTC default mode) · Node.js `^24.22.3 || >=26.13.1` · Requires host `tools` and `storageDomain` services
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **6,838** (2026-10-31 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-travel-recon); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

## Extensions & Advanced Usage

- Chain `travel_ingest` → `travel_match` → all four read-only checks → `travel_export` for repeatable month-end travel audits.
- Re-run `travel_policy_check` and `travel_daily_limit_check` with tier-specific `max_order_cents` and `cap_cents` without re-ingesting source CSVs.

## FAQ

**Q: Why are limits (`max_order_cents`, `cap_cents`) passed in cents?**
A: Integer cents avoid floating-point rounding drift during ±0.01 CNY matching and daily aggregation.

**Q: Do the four policy checks mutate stored data?**
A: No. `travel_duplicate_check`, `travel_policy_check`, `travel_reuse_check`, and `travel_daily_limit_check` are strictly R0 read-only tools.

**Q: Where is the exported Excel ledger saved?**
A: Under `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (or `exports/` under `DSH_TRAVEL_HOME`).

## Ecosystem & Interoperability

- Pairs with [dsh-payroll-audit](https://github.com/PerryLink/dsh-payroll-audit) and [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) for end-to-end expense and financial audit workflows.
- Browse all 99 PerryLink DSH plugins in [docs/family.md](docs/family.md).

## Development & License

```bash
pnpm install
pnpm run check
```

`pnpm run check` executes `pnpm run lint && pnpm run typecheck && pnpm test && pnpm run gate:sku15`.

Licensed under [Apache-2.0](LICENSE).

<!-- automd:footer -->
