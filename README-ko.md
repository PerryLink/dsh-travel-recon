# dsh-travel-recon

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

출장 주문, 영수증, 법인카드 내역의 로컬 수집·중복 제거·3자 대사(±0.01 CNY 허용 오차)·읽기 전용 규정 점검 및 2시트 Excel 감사 원장 내보내기를 제공합니다.

![dsh-travel-recon 도구 카드](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## 개요

`dsh-travel-recon`은 기업 출장비 정산 및 감사를 위한 DeepSeek Harness(DSH) 로컬 대사 플러그인입니다. `trip_id`를 기본 키로 출장 주문, 영수증, 법인카드 내역을 로컬 저장소에 수집해 ±0.01 CNY 3자 대사, 중복·타 출장 재사용·건별 한도·일별 한도 점검을 수행하고 `Trips`와 `Matches` 2시트 Excel 원장을 내보냅니다.

## 빠른 시작

### 1. 플러그인 설치

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. 내장 샘플로 실행

DeepSeek Harness 대화에 다음을 입력하세요:

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

`samples/quickstart/input` 샘플 CSV를 읽어 3자 대사와 규정 점검을 수행하고 `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`로 내보낼 수 있습니다.

![dsh-travel-recon 퀵스타트 예시](docs/assets/quickstart.png)

## 핵심 기능

- **3종 데이터 수집 및 중복 차단**: `travel_ingest`가 `trips_csv`, `invoices_csv`, `cards_csv`를 수집하며 중복 `trip_id`를 `E_TRAVEL_TRIP_DUPLICATE`로 표시합니다.
- **±0.01 CNY 허용 오차 3자 대사**: `travel_match`가 `invoice_missing`, `card_missing`, `amount_mismatch`를 분류합니다.
- **4가지 읽기 전용 규정 점검**: 중복(`travel_duplicate_check`), 건별 상한 및 영수증 필수(`travel_policy_check`), 타 출장 재사용(`travel_reuse_check`), 직원별 일일 한도(`travel_daily_limit_check`).
- **2시트 Excel 원장 내보내기**: `travel_export`가 `Trips`와 `Matches` 시트를 포함한 `exports/travel-ledger.xlsx`를 생성합니다.

## 동작 원리

호스트의 `tools` 및 `storageDomain` 서비스를 사용해 완전 로컬에서 실행됩니다. 3종 CSV를 격리 저장소에 수집한 뒤 `trip_id` 기준 3자 대사와 4가지 읽기 전용 점검을 수행하고 경로 보호된 `.xlsx` 원장을 내보냅니다.

![dsh-travel-recon 워크플로](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## 명령, 도구 및 UI

| 도구명 | 위험 등급 | 역할 |
| --- | --- | --- |
| `travel_ingest` | R1(로컬 쓰기) | 출장·영수증·카드 CSV 수집 및 중복 `trip_id` 차단 |
| `travel_match` | R1(로컬 쓰기) | `trip_id` 기준 ±0.01 CNY 3자 대사 및 차이 유형 기록 |
| `travel_duplicate_check` | R0(읽기 전용) | 중복 출장 및 중복 영수증 검사 |
| `travel_policy_check` | R0(읽기 전용) | `max_order_cents` 및 `require_invoice` 기준 건별 규정 점검 |
| `travel_reuse_check` | R0(읽기 전용) | 서로 다른 출장 간 영수증/카드 내역 재사용 탐지 |
| `travel_daily_limit_check` | R0(읽기 전용) | 직원·일자별 지출 총액의 `cap_cents` 초과 여부 점검 |
| `travel_export` | R1(로컬 쓰기) | `Trips` / `Matches` 2시트 `exports/travel-ledger.xlsx` 내보내기 |

전체 파라미터와 오류 코드는 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 설정

별도 설정 파일은 필요하지 않습니다. 저장 경로를 변경하려면 환경 변수 `DSH_TRAVEL_HOME`(기본값 `$DSH_HOME/storages/dsh-travel-recon`)을 설정하세요. 자세한 내용은 [docs/configuration.md](docs/configuration.md)에 있습니다.

## 보안 경계, 권한 및 알려진 제한

- **완전 로컬 오프라인**: 출장 및 법인카드 데이터는 외부로 전송되지 않고 로컬에만 보관됩니다.
- **읽기/쓰기 분리**: 수집·대사·내보내기는 R1, 4가지 감사 점검은 모두 R0 읽기 전용입니다.
- **엄격한 내보내기 경로 보호**: 잘못되거나 범위를 벗어난 경로는 `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED`를 반환합니다.
- **단일 통화 정수 센트**: CNY 정수 센트(±0.01 CNY)로 대사하며 실시간 환율 환산은 포함하지 않습니다.

## 호환성

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`(`0.4.1-alpha.1` PTC 기본 모드 지원) · Node.js `^24.22.3 || >=26.13.1` · 호스트 `tools` 및 `storageDomain` 서비스 필요

## 확장 및 고급 사용

- 월말 감사 시 `travel_ingest` → `travel_match` → 4가지 읽기 전용 점검 → `travel_export` 순으로 파이프라인을 구성할 수 있습니다.
- 직급·도시별 기준에 따라 `max_order_cents`와 `cap_cents`를 바꿔가며 원본 재수집 없이 반복 점검할 수 있습니다.

## FAQ

**Q: `max_order_cents`와 `cap_cents`를 센트(분) 단위로 전달하는 이유는 무엇인가요?**
A: 정수 센트 계산으로 부동소수점 오차를 방지하고 ±0.01 CNY 대사 정확도를 보장하기 위함입니다.

**Q: 4가지 규정 점검이 저장된 데이터를 수정하나요?**
A: 아니요. 모두 R0 읽기 전용 도구입니다.

**Q: 내보낸 Excel 파일은 어디에 저장되나요?**
A: 기본 경로는 `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx`(또는 `DSH_TRAVEL_HOME/exports/`)입니다.

## 생태계 및 상호운용성

`dsh-payroll-audit`, `dsh-table-ingest` 등과 함께 기업 경비 감사 워크플로를 구성할 수 있습니다. 전체 목록은 [docs/family.md](docs/family.md)를 참고하세요.

## 개발 및 라이선스

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) 라이선스로 배포됩니다.
