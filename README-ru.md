# dsh-travel-recon

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Локальный импорт командировочных заказов, счетов и выписок по корпоративным картам, дедупликация, трёхсторонняя сверка (±0,01 CNY), проверки политики только для чтения и экспорт Excel-книги на два листа.

![Карточка инструмента dsh-travel-recon](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## Обзор

`dsh-travel-recon` — локальный плагин сверки командировочных расходов для DeepSeek Harness (DSH). По ключу `trip_id` он загружает заказы, счета и транзакции по корпоративным картам, выполняет трёхстороннюю сверку (±0,01 CNY), проверяет дубликаты, повторное использование документов между поездками, лимиты на заказ и дневные лимиты сотрудников, а затем экспортирует Excel-реестр (`Trips`, `Matches`).

## Быстрый старт

### 1. Установите плагин

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. Запустите на встроенном примере

Напишите в чате DeepSeek Harness:

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

Плагин прочитает примеры CSV из `samples/quickstart/input`, выполнит сверку и проверки политики и при необходимости экспортирует `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`.

![Пример быстрого старта dsh-travel-recon](docs/assets/quickstart.png)

## Основные возможности

- **Тройной импорт и защита от дублей**: `travel_ingest` загружает `trips_csv`, `invoices_csv` и `cards_csv`, отмечая повторы кодом `E_TRAVEL_TRIP_DUPLICATE`.
- **Трёхсторонняя сверка (±0,01 CNY)**: `travel_match` выявляет `invoice_missing`, `card_missing` и `amount_mismatch`.
- **Четыре проверки только для чтения**: дубликаты (`travel_duplicate_check`), лимит на заказ и обязательность счёта (`travel_policy_check`), повторное использование между поездками (`travel_reuse_check`) и дневной лимит (`travel_daily_limit_check`).
- **Экспорт Excel на два листа**: `travel_export` создаёт `exports/travel-ledger.xlsx` (`Trips`, `Matches`).

## Как это работает

Работает полностью локально через сервисы хоста `tools` и `storageDomain`: три CSV загружаются в изолированное хранилище, затем выполняются сверка по `trip_id`, четыре проверки только для чтения и защищённый экспорт `.xlsx`.

![Схема работы dsh-travel-recon](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## Команды, инструменты и интерфейс

| Инструмент | Уровень риска | Назначение |
| --- | --- | --- |
| `travel_ingest` | R1 (локальная запись) | Загружает CSV поездок, счетов и карт; блокирует дубли `trip_id` |
| `travel_match` | R1 (локальная запись) | Выполняет сверку ±0,01 CNY по `trip_id` и фиксирует расхождения |
| `travel_duplicate_check` | R0 (только чтение) | Выявляет дублирующиеся поездки и квитанции |
| `travel_policy_check` | R0 (только чтение) | Проверяет `max_order_cents` и `require_invoice` |
| `travel_reuse_check` | R0 (только чтение) | Находит счета или операции, повторно использованные в разных поездках |
| `travel_daily_limit_check` | R0 (только чтение) | Сверяет дневные расходы сотрудника с `cap_cents` |
| `travel_export` | R1 (локальная запись) | Экспортирует `exports/travel-ledger.xlsx` (`Trips`, `Matches`) |

Полные параметры и коды ошибок см. в [docs/configuration.md](docs/configuration.md).

## Конфигурация

Файл конфигурации не требуется. Задайте `DSH_TRAVEL_HOME` для изменения локального каталога (`$DSH_HOME/storages/dsh-travel-recon`). Подробнее в [docs/configuration.md](docs/configuration.md).

## Границы безопасности, права и известные ограничения

- **Полностью офлайн**: данные поездок и корпоративных карт хранятся строго на диске без сетевых запросов.
- **Разделение чтения и записи**: импорт, сверка и экспорт — R1; четыре проверки — R0 только для чтения.
- **Защита путей экспорта**: недопустимые пути отклоняются с `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`.
- **Целые центы одной валюты**: расчёты ведутся в центах CNY (±0,01 CNY) без онлайн-конвертации валют.

## Совместимость

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (совместимо с режимом PTC по умолчанию `0.4.1-alpha.1`) · Node.js `^24.22.3 || >=26.13.1` · Требуются сервисы `tools` и `storageDomain`

## Расширение и продвинутое использование

- Для ежемесячного аудита объединяйте `travel_ingest` → `travel_match` → четыре проверки → `travel_export`.
- Повторно запускайте `travel_policy_check` и `travel_daily_limit_check` с разными `max_order_cents` и `cap_cents` без повторного импорта CSV.

## FAQ

**В: Почему `max_order_cents` и `cap_cents` задаются в центах?**
О: Целочисленные центы исключают ошибки округления при сверке ±0,01 CNY.

**В: Изменяют ли четыре проверки сохранённые данные?**
О: Нет, все они относятся к инструментам R0 только для чтения.

**В: Где сохраняется экспортированный Excel?**
О: В `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (или `exports/` внутри `DSH_TRAVEL_HOME`).

## Экосистема и совместимость

Работает в связке с `dsh-payroll-audit` и `dsh-table-ingest` для комплексного аудита расходов. Полный каталог см. в [docs/family.md](docs/family.md).

## Разработка и лицензия

```bash
pnpm install
pnpm run check
```

Лицензия [Apache-2.0](LICENSE).
