# dsh-travel-recon

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Ingestão local de pedidos de viagem, faturas e extratos de cartão corporativo, deduplicação, conferência em três vias (±0,01 CNY), checagens de política somente leitura e exportação de planilha Excel em duas abas.

![Cartão de ferramenta dsh-travel-recon](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## Visão geral

`dsh-travel-recon` é um plugin local de conciliação de despesas de viagem para o DeepSeek Harness (DSH). Indexado por `trip_id`, importa pedidos de viagem, faturas e faturas de cartão corporativo, executa conferência em três vias com tolerância ±0,01 CNY, detecta duplicidades, reúso entre viagens, tetos por pedido e limites diários por colaborador, e exporta planilha Excel (`Trips`, `Matches`).

## Início rápido

### 1. Instalar o plugin

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. Executar com a amostra incluída

Envie no chat do DeepSeek Harness:

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

O plugin lerá os CSVs de `samples/quickstart/input`, executará a conferência e checagens de política, e poderá exportar para `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`.

![Exemplo de início rápido dsh-travel-recon](docs/assets/quickstart.png)

## Recursos principais

- **Ingestão tripla e deduplicação**: `travel_ingest` carrega `trips_csv`, `invoices_csv` e `cards_csv`, sinalizando duplicatas com `E_TRAVEL_TRIP_DUPLICATE`.
- **Conferência em três vias (±0,01 CNY)**: `travel_match` aponta `invoice_missing`, `card_missing` e `amount_mismatch`.
- **Quatro checagens somente leitura**: duplicidades (`travel_duplicate_check`), limite por pedido e fatura obrigatória (`travel_policy_check`), reúso entre viagens (`travel_reuse_check`) e teto diário por colaborador (`travel_daily_limit_check`).
- **Exportação Excel em duas abas**: `travel_export` gera `exports/travel-ledger.xlsx` (`Trips` e `Matches`).

## Como funciona

Com os serviços `tools` e `storageDomain` do host, executa 100% localmente: grava os três CSVs em armazenamento isolado, realiza conferência por `trip_id` e as quatro auditorias somente leitura, e exporta `.xlsx` com validação de caminho.

![Fluxo de trabalho dsh-travel-recon](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## Comandos, ferramentas e interface

| Ferramenta | Nível de risco | Finalidade |
| --- | --- | --- |
| `travel_ingest` | R1 (escrita local) | Importa CSVs de viagens, faturas e cartão; sinaliza `trip_id` duplicados |
| `travel_match` | R1 (escrita local) | Executa conferência ±0,01 CNY por `trip_id` e registra divergências |
| `travel_duplicate_check` | R0 (somente leitura) | Detecta viagens e recibos duplicados |
| `travel_policy_check` | R0 (somente leitura) | Valida `max_order_cents` e `require_invoice` |
| `travel_reuse_check` | R0 (somente leitura) | Identifica faturas ou transações reutilizadas em viagens diferentes |
| `travel_daily_limit_check` | R0 (somente leitura) | Verifica gasto diário por colaborador contra `cap_cents` |
| `travel_export` | R1 (escrita local) | Exporta `exports/travel-ledger.xlsx` com abas `Trips` e `Matches` |

Parâmetros completos e códigos de erro em [docs/configuration.md](docs/configuration.md).

## Configuração

Nenhum arquivo de configuração é necessário. Defina `DSH_TRAVEL_HOME` para alterar a raiz local (`$DSH_HOME/storages/dsh-travel-recon`). Mais detalhes em [docs/configuration.md](docs/configuration.md).

## Limites de segurança, permissões e limitações conhecidas

- **Offline e sem rede**: dados sensíveis de viagem e cartão corporativo permanecem somente em disco local.
- **Separação leitura/escrita**: ingestão, conferência e exportação são R1; as quatro auditorias são R0 somente leitura.
- **Exportação com guarda de caminho**: `travel_export` rejeita caminhos inválidos com `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`.
- **Centavos inteiros em moeda única**: concilia em centavos de CNY (±0,01 CNY), sem câmbio em tempo real.

## Compatibilidade

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (compatível com modo PTC padrão `0.4.1-alpha.1`) · Node.js `^24.22.3 || >=26.13.1` · Requer serviços `tools` e `storageDomain`

## Extensões e uso avançado

- Encadeie `travel_ingest` → `travel_match` → quatro checagens somente leitura → `travel_export` em auditorias mensais.
- Reexecute `travel_policy_check` e `travel_daily_limit_check` com diferentes `max_order_cents` e `cap_cents` sem reimportar os CSVs.

## FAQ

**P: Por que `max_order_cents` e `cap_cents` são informados em centavos?**
R: Centavos inteiros evitam erros de ponto flutuante na conferência de ±0,01 CNY.

**P: As quatro checagens alteram os dados armazenados?**
R: Não, são ferramentas R0 estritamente somente leitura.

**P: Onde fica salvo o Excel exportado?**
R: Em `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (ou `exports/` em `DSH_TRAVEL_HOME`).

## Ecossistema e interoperabilidade

Integra-se a `dsh-payroll-audit` e `dsh-table-ingest` em fluxos de auditoria de despesas. Catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run check
```

Licenciado sob [Apache-2.0](LICENSE).
