# dsh-travel-recon

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | [Español](README-es.md) | Português | [हिन्दी](README-hi.md)

Ingestão de pedidos de viagem, faturas e cartão corporativo, deduplicação, conferência em três vias (±0,01 CNY), verificações de política somente leitura e exportação de razão Excel em duas abas.

![dsh-travel-recon tool card](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## Visão geral

`dsh-travel-recon` é um plugin local de conciliação do DeepSeek Harness (DSH) para auditoria de despesas de viagem corporativa. Indexado por `trip_id`, ele ingere pedidos de viagem, faturas e extratos de cartão corporativo no armazenamento local, executa conferência em três vias de ±0.01 CNY, verifica duplicidades, reutilização entre viagens, limites por pedido e tetos diários por colaborador, e exporta um razão Excel de duas abas (`Trips`, `Matches`).

## Início rápido

### 1. Instale o plugin

```bash
dsh plugin add dsh-travel-recon
```

### 2. Execute com o exemplo incluído

Peça ao DeepSeek Harness no chat:

> Reconcile the bundled travel trips, invoices, and card transactions, and list mismatched receipts and days exceeding the daily limit.

O plugin lê os CSVs de exemplo em `samples/quickstart/input`, executa a conferência em três vias e verificações de política, e pode exportar o razão para `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`.

![dsh-travel-recon quickstart example](docs/assets/quickstart.png)

## Capacidades principais

- **Ingestão e deduplicação de três fontes**: `travel_ingest` carrega `trips_csv`, `invoices_csv` e `cards_csv` no armazenamento local e sinaliza viagens duplicadas com `E_TRAVEL_TRIP_DUPLICATE`.
- **Conferência em três vias de ±0.01 CNY**: `travel_match` cruza viagens, faturas e transações de cartão por `trip_id`, relatando `invoice_missing`, `card_missing` e `amount_mismatch`.
- **Quatro verificações de política somente leitura**: Cobre detecção de duplicidades (`travel_duplicate_check`), limite por pedido e exigência de fatura (`travel_policy_check`), reutilização de fatura/cartão entre viagens (`travel_reuse_check`) e teto diário de gastos por colaborador (`travel_daily_limit_check`).
- **Exportação Excel em duas abas**: `travel_export` grava `exports/travel-ledger.xlsx` contendo as planilhas `Trips` e `Matches` para arquivamento de auditoria.

## Como funciona

Com base nos serviços do host `tools` e `storageDomain`, o plugin roda totalmente de forma local: ingere os três arquivos CSV em armazenamento isolado, executa a conferência em três vias por `trip_id` e verificações de política somente leitura, e grava razões `.xlsx` com caminho protegido sob demanda.

![dsh-travel-recon workflow](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## Comandos, ferramentas e interface

| Ferramenta | Nível de risco | Finalidade |
|---|---|---|
| `travel_ingest` | R1 (Escrita local) | Ingere CSVs de viagens, faturas e cartões; sinaliza linhas com `trip_id` duplicado |
| `travel_match` | R1 (Escrita local) | Executa conferência em três vias de ±0.01 CNY por `trip_id` e registra tipos de exceção |
| `travel_duplicate_check` | R0 (Somente leitura) | Detecta registros duplicados de viagens e recibos |
| `travel_policy_check` | R0 (Somente leitura) | Valida limite por pedido (`max_order_cents`) e exigência de fatura (`require_invoice`) |
| `travel_reuse_check` | R0 (Somente leitura) | Identifica faturas ou transações de cartão reutilizadas em viagens diferentes |
| `travel_daily_limit_check` | R0 (Somente leitura) | Verifica o gasto diário por colaborador em relação a `cap_cents` |
| `travel_export` | R1 (Escrita local) | Exporta `exports/travel-ledger.xlsx` em duas abas (`Trips`, `Matches`) |

Consulte [docs/configuration.md](docs/configuration.md) para detalhes completos de parâmetros, variáveis de ambiente e códigos de erro.

## Configuração

Nenhum arquivo de configuração é necessário. Defina `DSH_TRAVEL_HOME` para substituir a raiz padrão de armazenamento local (`$DSH_HOME/storages/dsh-travel-recon`). Detalhes completos em [docs/configuration.md](docs/configuration.md).

## Limites de segurança, permissões e limitações conhecidas

- **Offline e zero rede**: Dados sensíveis de viagens de colaboradores e cartões corporativos permanecem estritamente em disco, sem chamadas externas.
- **Separação leitura/escrita**: Apenas ingestão, conferência e exportação gravam no armazenamento local (R1); todas as quatro verificações de auditoria são estritamente somente leitura (R0).
- **Exportações com caminho protegido**: `travel_export` rejeita caminhos inválidos ou fora dos limites com `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`.
- **Centavos inteiros em moeda única**: Os valores são conciliados em centavos inteiros de CNY (tolerância ±0.01 CNY) sem conversão cambial ao vivo.

## Compatibilidade

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node.js `>=24.9.0 <25` · Requer serviços do host `tools` e `storageDomain`
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **6,838** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-travel-recon); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

## Extensões e uso avançado

- Encadeie `travel_ingest` → `travel_match` → todas as quatro verificações somente leitura → `travel_export` para auditorias mensais repetíveis de viagens.
- Reexecute `travel_policy_check` e `travel_daily_limit_check` com `max_order_cents` e `cap_cents` por faixa sem reingerir os CSVs de origem.

## Perguntas frequentes

**P: Por que os limites (`max_order_cents`, `cap_cents`) são passados em centavos?**
R: Centavos inteiros evitam desvios de arredondamento de ponto flutuante na conferência de ±0.01 CNY e na agregação diária.

**P: As quatro verificações de política alteram os dados armazenados?**
R: Não. `travel_duplicate_check`, `travel_policy_check`, `travel_reuse_check` e `travel_daily_limit_check` são estritamente ferramentas R0 somente leitura.

**P: Onde é salvo o razão Excel exportado?**
R: Em `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (ou `exports/` sob `DSH_TRAVEL_HOME`).

## Ecossistema e interoperabilidade

- Combina com [dsh-payroll-audit](https://github.com/PerryLink/dsh-payroll-audit) e [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) para fluxos completos de auditoria financeira e de despesas.
- Explore todos os 99 plugins PerryLink DSH em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run check
```

`pnpm run check` executa `pnpm run lint && pnpm run typecheck && pnpm test && pnpm run gate:sku15`.

Licenciado sob [Apache-2.0](LICENSE).

<!-- automd:footer -->
