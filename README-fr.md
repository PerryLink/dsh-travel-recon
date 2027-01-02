# dsh-travel-recon

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Ingestion locale des commandes de déplacement, factures et relevés de carte affaires, déduplication, rapprochement tripartite (±0,01 CNY), contrôles de politique en lecture seule et export Excel à deux onglets.

![Carte outil dsh-travel-recon](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## Présentation

`dsh-travel-recon` est un plugin local de rapprochement des frais de déplacement pour DeepSeek Harness (DSH). Indexé par `trip_id`, il ingère commandes, factures et relevés de carte affaires, exécute un rapprochement tripartite à ±0,01 CNY, détecte doublons, réutilisations inter-voyages, plafonds par commande et limites journalières par salarié, puis exporte un classeur Excel (`Trips`, `Matches`).

## Démarrage rapide

### 1. Installer le plugin

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. Tester avec l'échantillon intégré

Saisissez dans le chat DeepSeek Harness :

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

Le plugin lit les CSV de `samples/quickstart/input`, exécute le rapprochement et les contrôles, et peut exporter vers `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`.

![Exemple de démarrage rapide dsh-travel-recon](docs/assets/quickstart.png)

## Fonctionnalités clés

- **Ingestion triple et déduplication** : `travel_ingest` charge `trips_csv`, `invoices_csv` et `cards_csv`, et signale les doublons via `E_TRAVEL_TRIP_DUPLICATE`.
- **Rapprochement tripartite (±0,01 CNY)** : `travel_match` remonte `invoice_missing`, `card_missing` et `amount_mismatch`.
- **Quatre contrôles en lecture seule** : doublons (`travel_duplicate_check`), plafond par commande et facture requise (`travel_policy_check`), réutilisation inter-voyages (`travel_reuse_check`) et plafond journalier (`travel_daily_limit_check`).
- **Export Excel à deux onglets** : `travel_export` écrit `exports/travel-ledger.xlsx` (`Trips` et `Matches`).

## Fonctionnement

Exécuté 100 % en local via les services `tools` et `storageDomain` de l'hôte : ingestion des trois CSV en stockage isolé, rapprochement par `trip_id`, quatre contrôles en lecture seule, puis export `.xlsx` avec validation de chemin.

![Flux dsh-travel-recon](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## Commandes, outils et interface

| Outil | Niveau de risque | Rôle |
| --- | --- | --- |
| `travel_ingest` | R1 (écriture locale) | Importe les CSV voyages, factures et cartes ; signale les `trip_id` en double |
| `travel_match` | R1 (écriture locale) | Exécute le rapprochement ±0,01 CNY par `trip_id` et consigne les écarts |
| `travel_duplicate_check` | R0 (lecture seule) | Détecte les déplacements et justificatifs en double |
| `travel_policy_check` | R0 (lecture seule) | Contrôle `max_order_cents` et `require_invoice` |
| `travel_reuse_check` | R0 (lecture seule) | Repère les factures ou opérations réutilisées entre voyages |
| `travel_daily_limit_check` | R0 (lecture seule) | Vérifie les dépenses quotidiennes par salarié face à `cap_cents` |
| `travel_export` | R1 (écriture locale) | Exporte `exports/travel-ledger.xlsx` avec `Trips` et `Matches` |

Détails complets des paramètres et codes d'erreur dans [docs/configuration.md](docs/configuration.md).

## Configuration

Aucun fichier de configuration requis. Définissez `DSH_TRAVEL_HOME` pour modifier la racine locale (`$DSH_HOME/storages/dsh-travel-recon`). Voir [docs/configuration.md](docs/configuration.md).

## Limites de sécurité, permissions et restrictions connues

- **Hors ligne sans réseau** : les données sensibles de déplacements et cartes restent strictement locales.
- **Séparation lecture/écriture** : ingestion, rapprochement et export sont R1 ; les quatre contrôles sont R0 en lecture seule.
- **Chemins d'export sécurisés** : `travel_export` rejette les chemins invalides avec `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`.
- **Centimes entiers mono-devise** : calcul en centimes de CNY (±0,01 CNY) sans conversion de devises en direct.

## Compatibilité

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (compatible avec le mode PTC par défaut `0.4.1-alpha.1`) · Node.js `^24.22.3 || >=26.13.1` · Requiert les services `tools` et `storageDomain`

## Extensions et usage avancé

- Enchaînez `travel_ingest` → `travel_match` → quatre contrôles lecture seule → `travel_export` pour les audits mensuels.
- Relancez `travel_policy_check` et `travel_daily_limit_check` avec différents `max_order_cents` et `cap_cents` sans réimporter les CSV.

## FAQ

**Q : Pourquoi `max_order_cents` et `cap_cents` sont-ils exprimés en centimes ?**
R : Les entiers évitent les erreurs d'arrondi flottant lors du rapprochement ±0,01 CNY.

**Q : Les quatre contrôles modifient-ils les données enregistrées ?**
R : Non, ce sont tous des outils R0 en lecture seule.

**Q : Où trouver le fichier Excel exporté ?**
R : Dans `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (ou `exports/` sous `DSH_TRAVEL_HOME`).

## Écosystème et interopérabilité

S'associe à `dsh-payroll-audit` et `dsh-table-ingest` pour des chaînes complètes d'audit de frais. Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```bash
pnpm install
pnpm run check
```

Publié sous licence [Apache-2.0](LICENSE).
