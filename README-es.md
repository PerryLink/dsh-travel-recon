# dsh-travel-recon

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | Español | [Português](README-pt.md) | [हिन्दी](README-hi.md)

Ingesta de órdenes de viaje, facturas y tarjetas corporativas, deduplicación, conciliación a tres bandas (±0.01 CNY), verificaciones de políticas de solo lectura y exportación de libro mayor Excel de dos hojas.

![dsh-travel-recon tool card](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## Descripción general

`dsh-travel-recon` es un complemento local de conciliación de DeepSeek Harness (DSH) para la auditoría de gastos de viaje corporativos. Indexado por `trip_id`, ingiere órdenes de viaje, facturas y extractos de tarjetas corporativas en almacenamiento local, ejecuta conciliación a tres bandas de ±0.01 CNY, comprueba duplicados, reutilización entre viajes, límites por orden y topes diarios por empleado, y exporta un libro mayor Excel de dos hojas (`Trips`, `Matches`).

## Inicio rápido

### 1. Instala el complemento

```bash
dsh plugin add dsh-travel-recon
```

### 2. Ejecuta con el ejemplo incluido

Pide a DeepSeek Harness en el chat:

> Reconcile the bundled travel trips, invoices, and card transactions, and list mismatched receipts and days exceeding the daily limit.

El complemento lee los CSV de ejemplo en `samples/quickstart/input`, ejecuta la conciliación a tres bandas y las comprobaciones de políticas, y puede exportar el libro mayor a `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`.

![dsh-travel-recon quickstart example](docs/assets/quickstart.png)

## Capacidades principales

- **Ingesta y deduplicación de tres fuentes**: `travel_ingest` carga `trips_csv`, `invoices_csv` y `cards_csv` en el almacenamiento local y marca los viajes duplicados con `E_TRAVEL_TRIP_DUPLICATE`.
- **Conciliación a tres bandas de ±0.01 CNY**: `travel_match` vincula viajes, facturas y transacciones con tarjeta mediante `trip_id`, informando `invoice_missing`, `card_missing` y `amount_mismatch`.
- **Cuatro comprobaciones de políticas de solo lectura**: Cubre detección de duplicados (`travel_duplicate_check`), límite por orden y requisito de factura (`travel_policy_check`), reutilización de facturas/tarjetas entre viajes (`travel_reuse_check`) y límite diario de gasto por empleado (`travel_daily_limit_check`).
- **Exportación Excel de dos hojas**: `travel_export` genera `exports/travel-ledger.xlsx` con las hojas `Trips` y `Matches` para archivo de auditoría.

## Cómo funciona

Impulsado por los servicios del host `tools` y `storageDomain`, el complemento se ejecuta completamente en local: ingiere los tres flujos CSV en almacenamiento aislado, ejecuta la conciliación a tres bandas por `trip_id` y análisis de políticas de solo lectura, y escribe libros mayores `.xlsx` protegidos por ruta bajo demanda.

![dsh-travel-recon workflow](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## Comandos, herramientas e interfaz

| Herramienta | Nivel de riesgo | Propósito |
|---|---|---|
| `travel_ingest` | R1 (Escritura local) | Ingiere CSVs de viajes, facturas y tarjetas; marca filas con `trip_id` duplicado |
| `travel_match` | R1 (Escritura local) | Ejecuta conciliación a tres bandas de ±0.01 CNY por `trip_id` y registra tipos de excepción |
| `travel_duplicate_check` | R0 (Solo lectura) | Detecta entradas duplicadas de viajes y recibos |
| `travel_policy_check` | R0 (Solo lectura) | Valida el tope por orden (`max_order_cents`) y el requisito de factura (`require_invoice`) |
| `travel_reuse_check` | R0 (Solo lectura) | Identifica facturas o transacciones de tarjeta reutilizadas en diferentes viajes |
| `travel_daily_limit_check` | R0 (Solo lectura) | Verifica el gasto diario por empleado frente a `cap_cents` |
| `travel_export` | R1 (Escritura local) | Exporta `exports/travel-ledger.xlsx` de dos hojas (`Trips`, `Matches`) |

Consulta [docs/configuration.md](docs/configuration.md) para ver detalles completos de parámetros, variables de entorno y códigos de error.

## Configuración

No se requiere archivo de configuración. Establece `DSH_TRAVEL_HOME` para anular la raíz de almacenamiento local predeterminada (`$DSH_HOME/storages/dsh-travel-recon`). Todos los detalles de referencia están en [docs/configuration.md](docs/configuration.md).

## Límites de seguridad, permisos y limitaciones conocidas

- **Sin conexión y cero red**: Los datos confidenciales de viajes de empleados y tarjetas corporativas permanecen estrictamente en disco sin llamadas salientes.
- **Separación de lectura/escritura**: Solo ingesta, conciliación y exportación escriben en almacenamiento local (R1); las cuatro comprobaciones de auditoría son estrictamente de solo lectura (R0).
- **Exportaciones protegidas por ruta**: `travel_export` rechaza rutas inválidas o fuera de límites con `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`.
- **Centavos enteros en una sola moneda**: Los importes se concilian en centavos enteros de CNY (tolerancia de ±0.01 CNY) sin conversión de divisas en vivo.

## Compatibilidad

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node.js `>=24.9.0 <25` · Requiere servicios del host `tools` y `storageDomain`
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **6,838** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-travel-recon); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

## Extensiones y uso avanzado

- Encadena `travel_ingest` → `travel_match` → las cuatro comprobaciones de solo lectura → `travel_export` para auditorías mensuales repetibles de viajes.
- Vuelve a ejecutar `travel_policy_check` y `travel_daily_limit_check` con `max_order_cents` y `cap_cents` específicos por nivel sin volver a ingerir los CSV originales.

## Preguntas frecuentes

**P: ¿Por qué los límites (`max_order_cents`, `cap_cents`) se pasan en centavos?**
R: Los centavos enteros evitan desviaciones de redondeo de punto flotante durante la conciliación de ±0.01 CNY y la agregación diaria.

**P: ¿Las cuatro comprobaciones de políticas modifican los datos almacenados?**
R: No. `travel_duplicate_check`, `travel_policy_check`, `travel_reuse_check` y `travel_daily_limit_check` son estrictamente herramientas R0 de solo lectura.

**P: ¿Dónde se guarda el libro mayor Excel exportado?**
R: En `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (o `exports/` bajo `DSH_TRAVEL_HOME`).

## Ecosistema e interoperabilidad

- Se combina con [dsh-payroll-audit](https://github.com/PerryLink/dsh-payroll-audit) y [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) para flujos integrales de auditoría financiera y de gastos.
- Explora los 99 complementos PerryLink DSH en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run check
```

`pnpm run check` ejecuta `pnpm run lint && pnpm run typecheck && pnpm test && pnpm run gate:sku15`.

Licenciado bajo [Apache-2.0](LICENSE).

<!-- automd:footer -->
