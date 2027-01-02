# dsh-travel-recon

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Ingesta local de pedidos de viaje, facturas y extractos de tarjeta corporativa, deduplicación, cotejo a tres bandas (±0,01 CNY), comprobaciones de política en solo lectura y exportación de libro Excel de dos hojas.

![Tarjeta de herramienta dsh-travel-recon](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## Descripción general

`dsh-travel-recon` es un plugin local de conciliación de gastos de viaje para DeepSeek Harness (DSH). Usando `trip_id` como clave, importa pedidos de viaje, facturas y movimientos de tarjeta corporativa, ejecuta cotejo a tres bandas con tolerancia ±0,01 CNY, detecta duplicados, reutilización entre viajes, límites por pedido y topes diarios por empleado, y exporta un libro Excel con hojas `Trips` y `Matches`.

## Inicio rápido

### 1. Instalar el plugin

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. Ejecutar con la muestra incluida

Pide en el chat de DeepSeek Harness:

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

Leerá los CSV de ejemplo en `samples/quickstart/input`, ejecutará el cotejo y las comprobaciones, y podrá exportar el libro a `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`.

![Ejemplo de inicio rápido dsh-travel-recon](docs/assets/quickstart.png)

## Capacidades principales

- **Ingesta triple y deduplicación**: `travel_ingest` carga `trips_csv`, `invoices_csv` y `cards_csv`, señalando duplicados con `E_TRAVEL_TRIP_DUPLICATE`.
- **Cotejo a tres bandas (±0,01 CNY)**: `travel_match` informa `invoice_missing`, `card_missing` y `amount_mismatch`.
- **Cuatro controles de solo lectura**: duplicados (`travel_duplicate_check`), tope por pedido y factura obligatoria (`travel_policy_check`), reutilización entre viajes (`travel_reuse_check`) y tope diario por empleado (`travel_daily_limit_check`).
- **Exportación Excel de dos hojas**: `travel_export` genera `exports/travel-ledger.xlsx` (`Trips` y `Matches`).

## Cómo funciona

Basado en los servicios `tools` y `storageDomain` del host, opera 100% en local: ingesta los tres CSV en almacenamiento aislado, ejecuta el cotejo por `trip_id` y los cuatro escaneos de solo lectura, y exporta `.xlsx` con validación de ruta.

![Diagrama de flujo dsh-travel-recon](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## Comandos, herramientas e interfaz

| Herramienta | Nivel de riesgo | Propósito |
| --- | --- | --- |
| `travel_ingest` | R1 (escritura local) | Importa CSV de viajes, facturas y tarjetas; marca `trip_id` duplicados |
| `travel_match` | R1 (escritura local) | Ejecuta cotejo ±0,01 CNY por `trip_id` y registra excepciones |
| `travel_duplicate_check` | R0 (solo lectura) | Detecta viajes y comprobantes duplicados |
| `travel_policy_check` | R0 (solo lectura) | Valida `max_order_cents` y `require_invoice` |
| `travel_reuse_check` | R0 (solo lectura) | Identifica facturas o cargos reutilizados en distintos viajes |
| `travel_daily_limit_check` | R0 (solo lectura) | Comprueba el gasto diario por empleado frente a `cap_cents` |
| `travel_export` | R1 (escritura local) | Exporta `exports/travel-ledger.xlsx` con hojas `Trips` y `Matches` |

Consulta parámetros y códigos de error en [docs/configuration.md](docs/configuration.md).

## Configuración

No requiere archivo de configuración. Define `DSH_TRAVEL_HOME` para cambiar la raíz local (`$DSH_HOME/storages/dsh-travel-recon`). Más detalles en [docs/configuration.md](docs/configuration.md).

## Límites de seguridad, permisos y limitaciones conocidas

- **Sin conexión**: todos los datos de viaje y tarjetas permanecen en disco sin tráfico saliente.
- **Separación lectura/escritura**: ingesta, cotejo y exportación son R1; las cuatro comprobaciones son R0 de solo lectura.
- **Rutas protegidas**: `travel_export` rechaza rutas inválidas o fuera de rango con `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`.
- **Céntimos enteros en una sola divisa**: concilia en céntimos de CNY (±0,01 CNY) sin conversión FX en vivo.

## Compatibilidad

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (compatible con modo PTC predeterminado `0.4.1-alpha.1`) · Node.js `^24.22.3 || >=26.13.1` · Requiere servicios `tools` y `storageDomain`

## Extensiones y uso avanzado

- Encadena `travel_ingest` → `travel_match` → los cuatro controles de solo lectura → `travel_export` en auditorías mensuales.
- Reejecuta `travel_policy_check` y `travel_daily_limit_check` con distintos `max_order_cents` y `cap_cents` sin reimportar los CSV.

## FAQ

**P: ¿Por qué `max_order_cents` y `cap_cents` se pasan en céntimos?**
R: Los enteros evitan errores de coma flotante durante el cotejo de ±0,01 CNY.

**P: ¿Las cuatro comprobaciones modifican los datos guardados?**
R: No, son estrictamente herramientas R0 de solo lectura.

**P: ¿Dónde se guarda el Excel exportado?**
R: En `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (o `exports/` bajo `DSH_TRAVEL_HOME`).

## Ecosistema e interoperabilidad

Se combina con `dsh-payroll-audit` y `dsh-table-ingest` para flujos completos de auditoría de gastos. Catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run check
```

Licencia [Apache-2.0](LICENSE).
