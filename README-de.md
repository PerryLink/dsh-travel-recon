# dsh-travel-recon

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Lokaler Import von Reisebuchungen, Belegen und Firmenkartenabrechnungen, Duplikaterkennung, Drei-Wege-Abgleich (±0,01 CNY), schreibgeschützte Richtlinienprüfungen und Zwei-Blatt-Excel-Export.

![dsh-travel-recon Werkzeugkarte](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## Überblick

`dsh-travel-recon` ist ein lokales Reisekosten-Abstimmungs-Plugin für DeepSeek Harness (DSH). Über `trip_id` importiert es Reisebuchungen, Rechnungen und Firmenkartenumsätze, führt einen Drei-Wege-Abgleich mit ±0,01 CNY Toleranz durch, prüft Duplikate, Mehrfachverwendungen, Einzel- und Tageslimits und exportiert eine Excel-Datei mit den Blättern `Trips` und `Matches`.

## Schnellstart

### 1. Plugin installieren

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. Mit dem mitgelieferten Beispiel testen

Fragen Sie im DeepSeek-Harness-Chat:

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

Liest die Beispiel-CSVs aus `samples/quickstart/input`, führt Abgleich und Richtlinienprüfungen aus und exportiert bei Bedarf nach `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`.

![dsh-travel-recon Schnellstart-Beispiel](docs/assets/quickstart.png)

## Kernfunktionen

- **Drei-Quellen-Import & Duplikatprüfung**: `travel_ingest` lädt `trips_csv`, `invoices_csv` und `cards_csv` und meldet doppelte `trip_id` per `E_TRAVEL_TRIP_DUPLICATE`.
- **±0,01 CNY Drei-Wege-Abgleich**: `travel_match` meldet `invoice_missing`, `card_missing` und `amount_mismatch`.
- **Vier schreibgeschützte Prüfungen**: Duplikate (`travel_duplicate_check`), Einzel-Limit & Belegpflicht (`travel_policy_check`), Mehrfachverwendung über Reisen hinweg (`travel_reuse_check`) sowie Tageslimit pro Mitarbeiter (`travel_daily_limit_check`).
- **Zwei-Blatt-Excel-Export**: `travel_export` erzeugt `exports/travel-ledger.xlsx` (`Trips` und `Matches`).

## Funktionsweise

Läuft vollständig lokal über die Host-Dienste `tools` und `storageDomain`: erst isolierter CSV-Import, dann `trip_id`-Abgleich und vier Nur-Lese-Audits, schließlich pfadgeschützter `.xlsx`-Export.

![dsh-travel-recon Ablaufdiagramm](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## Befehle, Werkzeuge & Oberfläche

| Werkzeug | Risikostufe | Zweck |
| --- | --- | --- |
| `travel_ingest` | R1 (lokaler Schreibzugriff) | Importiert Reise-, Rechnungs- und Karten-CSVs; prüft doppelte `trip_id` |
| `travel_match` | R1 (lokaler Schreibzugriff) | Führt ±0,01 CNY Drei-Wege-Abgleich pro `trip_id` durch |
| `travel_duplicate_check` | R0 (nur lesen) | Erkennt doppelte Reisen und Belege |
| `travel_policy_check` | R0 (nur lesen) | Prüft `max_order_cents` und `require_invoice` |
| `travel_reuse_check` | R0 (nur lesen) | Erkennt reiseübergreifend wiederverwendete Belege oder Kartenumsätze |
| `travel_daily_limit_check` | R0 (nur lesen) | Prüft tägliche Ausgaben pro Mitarbeiter gegen `cap_cents` |
| `travel_export` | R1 (lokaler Schreibzugriff) | Exportiert `exports/travel-ledger.xlsx` (`Trips`, `Matches`) |

Alle Parameter und Fehlercodes siehe [docs/configuration.md](docs/configuration.md).

## Konfiguration

Keine Konfigurationsdatei nötig. Über `DSH_TRAVEL_HOME` lässt sich der Standardspeicherpfad (`$DSH_HOME/storages/dsh-travel-recon`) überschreiben. Details in [docs/configuration.md](docs/configuration.md).

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Offline & ohne Netzwerk**: Reise- und Kartendaten verbleiben lokal ohne ausgehende Anfragen.
- **Lese-/Schreibtrennung**: Import, Abgleich und Export sind R1; alle vier Prüfungen sind R0 (nur lesen).
- **Pfadgeschützter Export**: ungültige Pfade liefern `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`.
- **Ganzzahl-Cents einer Währung**: rechnet in CNY-Cents (±0,01 CNY) ohne Live-Wechselkurse.

## Kompatibilität

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (kompatibel mit `0.4.1-alpha.1` PTC-Standardmodus) · Node.js `^24.22.3 || >=26.13.1` · Erfordert Host-Dienste `tools` und `storageDomain`

## Erweiterungen & fortgeschrittene Nutzung

- Für Monatsaudits `travel_ingest` → `travel_match` → alle vier Nur-Lese-Prüfungen → `travel_export` verketten.
- `travel_policy_check` und `travel_daily_limit_check` mit verschiedenen `max_order_cents` und `cap_cents` wiederholen, ohne CSVs neu zu importieren.

## FAQ

**F: Warum werden `max_order_cents` und `cap_cents` in Cents angegeben?**
A: Ganzzahl-Cents vermeiden Rundungsfehler beim ±0,01 CNY Abgleich.

**F: Ändern die vier Prüfungen gespeicherte Daten?**
A: Nein, alle vier sind strikt R0-Nur-Lese-Werkzeuge.

**F: Wo liegt die exportierte Excel-Datei?**
A: Unter `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (oder `exports/` unter `DSH_TRAVEL_HOME`).

## Ökosystem & Interoperabilität

Ergänzt `dsh-payroll-audit` und `dsh-table-ingest` für vollständige Spesen-Audits. Übersicht in [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```bash
pnpm install
pnpm run check
```

Lizenziert unter [Apache-2.0](LICENSE).
