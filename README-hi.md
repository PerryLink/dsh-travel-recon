# dsh-travel-recon

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | [Español](README-es.md) | [Português](README-pt.md) | हिन्दी

यात्रा आदेश, इनवॉइस और कॉर्पोरेट-कार्ड इन्जेस्ट, डिडुप्लिकेशन, तीन-तरफ़ा मिलान (±0.01 CNY), केवल-पठन नीति जाँच, और दो-शीट Excel लेजर एक्सपोर्ट।

![dsh-travel-recon tool card](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## अवलोकन

`dsh-travel-recon` कॉर्पोरेट यात्रा व्यय ऑडिटिंग के लिए एक स्थानीय DeepSeek Harness (DSH) मिलान प्लगइन है। `trip_id` द्वारा कुंजीबद्ध, यह यात्रा आदेश, इनवॉइस और कॉर्पोरेट कार्ड विवरण को स्थानीय स्टोरेज में ग्रहण करता है, ±0.01 CNY तीन-तरफ़ा मिलान चलाता है, डुप्लिकेट, क्रॉस-ट्रिप पुन: उपयोग, प्रति-आदेश सीमा और दैनिक कर्मचारी सीमा की जाँच करता है, और दो-शीट (`Trips`, `Matches`) Excel लेजर एक्सपोर्ट करता है।

## त्वरित शुरुआत

### 1. प्लगइन इंस्टॉल करें

```bash
dsh plugin add dsh-travel-recon
```

### 2. बंडल किए गए नमूने के साथ चलाएँ

चैट में DeepSeek Harness से पूछें:

> Reconcile the bundled travel trips, invoices, and card transactions, and list mismatched receipts and days exceeding the daily limit.

प्लगइन `samples/quickstart/input` के अंतर्गत नमूना CSV पढ़ता है, तीन-तरफ़ा मिलान और नीति जाँच चलाता है, और लेजर को `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` पर एक्सपोर्ट कर सकता है।

![dsh-travel-recon quickstart example](docs/assets/quickstart.png)

## मुख्य क्षमताएँ

- **तीन-स्रोत इन्जेस्ट और डिड्यूप**: `travel_ingest` स्थानीय स्टोरेज में `trips_csv`, `invoices_csv` और `cards_csv` लोड करता है और डुप्लिकेट यात्राओं को `E_TRAVEL_TRIP_DUPLICATE` के साथ फ़्लैग करता है।
- **±0.01 CNY तीन-तरफ़ा मिलान**: `travel_match` `trip_id` के अनुसार यात्राओं, इनवॉइस और कार्ड लेन-देन को जोड़ता है, और `invoice_missing`, `card_missing`, व `amount_mismatch` रिपोर्ट करता है।
- **चार केवल-पठन नीति जाँच**: डुप्लिकेट पहचान (`travel_duplicate_check`), प्रति-आदेश सीमा और इनवॉइस आवश्यकता (`travel_policy_check`), क्रॉस-ट्रिप इनवॉइस/कार्ड पुन: उपयोग (`travel_reuse_check`), और प्रति-कर्मचारी दैनिक व्यय सीमा (`travel_daily_limit_check`) शामिल हैं।
- **दो-शीट Excel एक्सपोर्ट**: `travel_export` ऑडिट आर्काइविंग के लिए `Trips` और `Matches` दोनों वर्कशीट वाली `exports/travel-ledger.xlsx` लिखता है।

## यह कैसे काम करता है

होस्ट की `tools` और `storageDomain` सेवाओं द्वारा संचालित, यह प्लगइन पूरी तरह स्थानीय रूप से चलता है: यह तीन CSV फ़ीड को अलग स्टोरेज में ग्रहण करता है, `trip_id` तीन-तरफ़ा मिलान और केवल-पठन नीति स्कैन चलाता है, और मांग पर पथ-सुरक्षित `.xlsx` लेजर लिखता है।

![dsh-travel-recon workflow](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## कमांड, टूल और UI

| टूल | जोखिम स्तर | उद्देश्य |
|---|---|---|
| `travel_ingest` | R1 (स्थानीय लेखन) | यात्रा, इनवॉइस और कार्ड CSV ग्रहण करता है; डुप्लिकेट `trip_id` पंक्तियों को फ़्लैग करता है |
| `travel_match` | R1 (स्थानीय लेखन) | प्रति `trip_id` ±0.01 CNY तीन-तरफ़ा मिलान चलाता है और अपवाद प्रकार रिकॉर्ड करता है |
| `travel_duplicate_check` | R0 (केवल-पठन) | डुप्लिकेट यात्रा और रसीद प्रविष्टियों का पता लगाता है |
| `travel_policy_check` | R0 (केवल-पठन) | प्रति-आदेश सीमा (`max_order_cents`) और इनवॉइस आवश्यकता (`require_invoice`) सत्यापित करता है |
| `travel_reuse_check` | R0 (केवल-पठन) | विभिन्न यात्राओं में पुन: उपयोग किए गए इनवॉइस या कार्ड लेन-देन की पहचान करता है |
| `travel_daily_limit_check` | R0 (केवल-पठन) | `cap_cents` के विरुद्ध प्रति-कर्मचारी दैनिक व्यय की जाँच करता है |
| `travel_export` | R1 (स्थानीय लेखन) | दो-शीट (`Trips`, `Matches`) `exports/travel-ledger.xlsx` एक्सपोर्ट करता है |

पूर्ण पैरामीटर विवरण, पर्यावरण चर और त्रुटि कोड के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

किसी कॉन्फ़िगरेशन फ़ाइल की आवश्यकता नहीं है। डिफ़ॉल्ट स्थानीय स्टोरेज रूट (`$DSH_HOME/storages/dsh-travel-recon`) को ओवरराइड करने के लिए `DSH_TRAVEL_HOME` सेट करें। पूर्ण संदर्भ विवरण [docs/configuration.md](docs/configuration.md) में हैं।

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **ऑफ़लाइन और शून्य नेटवर्क**: संवेदनशील कर्मचारी यात्रा और कॉर्पोरेट कार्ड डेटा शून्य बाहरी कॉल के साथ सख्ती से डिस्क पर रहता है।
- **पठन/लेखन पृथक्करण**: केवल इन्जेस्ट, मिलान और एक्सपोर्ट स्थानीय स्टोरेज में लिखते हैं (R1); सभी चार ऑडिट जाँच सख्ती से केवल-पठन (R0) हैं।
- **पथ-सुरक्षित एक्सपोर्ट**: `travel_export` अमान्य या सीमा से बाहर के पथों को `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED` के साथ अस्वीकार करता है।
- **एकल-मुद्रा पूर्णांक सेंट**: बिना लाइव FX रूपांतरण के राशियों का मिलान पूर्णांक CNY सेंट (±0.01 CNY सहिष्णुता) में किया जाता है।

## संगतता

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node.js `>=24.9.0 <25` · होस्ट `tools` और `storageDomain` सेवाओं की आवश्यकता है
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **6,838** (2026-10-31 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-travel-recon); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

## एक्सटेंशन और उन्नत उपयोग

- दोहराने योग्य माह-अंत यात्रा ऑडिट के लिए `travel_ingest` → `travel_match` → सभी चार केवल-पठन जाँच → `travel_export` को श्रृंखलाबद्ध करें।
- स्रोत CSV को दोबारा ग्रहण किए बिना स्तर-विशिष्ट `max_order_cents` और `cap_cents` के साथ `travel_policy_check` और `travel_daily_limit_check` को पुनः चलाएँ।

## अक्सर पूछे जाने वाले प्रश्न

**प्रश्न: सीमाएँ (`max_order_cents`, `cap_cents`) सेंट में क्यों पास की जाती हैं?**
उत्तर: पूर्णांक सेंट ±0.01 CNY मिलान और दैनिक समेकन के दौरान फ़्लोटिंग-पॉइंट राउंडिंग त्रुटि से बचाते हैं।

**प्रश्न: क्या चारों नीति जाँच संग्रहीत डेटा को बदलती हैं?**
उत्तर: नहीं। `travel_duplicate_check`, `travel_policy_check`, `travel_reuse_check`, और `travel_daily_limit_check` सख्ती से R0 केवल-पठन टूल हैं।

**प्रश्न: एक्सपोर्ट किया गया Excel लेजर कहाँ सहेजा जाता है?**
उत्तर: `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (या `DSH_TRAVEL_HOME` के अंतर्गत `exports/`) में।

## इकोसिस्टम और इंटरऑपरेबिलिटी

- संपूर्ण व्यय और वित्तीय ऑडिट वर्कफ़्लो के लिए [dsh-payroll-audit](https://github.com/PerryLink/dsh-payroll-audit) और [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) के साथ काम करता है।
- [docs/family.md](docs/family.md) में सभी 99 PerryLink DSH प्लगइन ब्राउज़ करें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run check
```

`pnpm run check` `pnpm run lint && pnpm run typecheck && pnpm test && pnpm run gate:sku15` निष्पादित करता है।

[Apache-2.0](LICENSE) के तहत लाइसेंस प्राप्त।

<!-- automd:footer -->
