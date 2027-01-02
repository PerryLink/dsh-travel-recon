# dsh-travel-recon

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

यात्रा ऑर्डर, इनवॉइस और कॉर्पोरेट-कार्ड स्टेटमेंट का स्थानीय संग्रहण, डुप्लिकेट पहचान, तीन-तरफ़ा मिलान (±0.01 CNY), केवल-पठन नीति जांच और दो-शीट Excel लेज़र निर्यात।

![dsh-travel-recon टूल कार्ड](docs/assets/dsh-travel-recon-tool-card-2026-12-13.png)

## परिचय

`dsh-travel-recon` कॉर्पोरेट यात्रा व्यय ऑडिट के लिए DeepSeek Harness (DSH) का स्थानीय मिलान प्लगइन है। `trip_id` को मुख्य कुंजी मानकर यह यात्रा ऑर्डर, इनवॉइस और कॉर्पोरेट कार्ड लेन-देन को स्थानीय स्टोरेज में आयात करता है, ±0.01 CNY तीन-तरफ़ा मिलान व चार केवल-पठन नीति जांचें चलाता है, और `Trips` व `Matches` शीट वाला Excel लेज़र निर्यात करता है।

## त्वरित शुरुआत

### 1. प्लगइन इंस्टॉल करें

```bash
dsh plugin --profile <name> add dsh-travel-recon
```

### 2. अंतर्निहित नमूने के साथ चलाएं

DeepSeek Harness चैट में पूछें:

> 帮我用自带样例核对这趟差旅的订单、发票和卡流水，列出对不上的单据和超标的天数。

यह `samples/quickstart/input` से नमूना CSV पढ़कर मिलान व नीति जांच करेगा और `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` निर्यात कर सकता है।

![dsh-travel-recon क्विकस्टार्ट उदाहरण](docs/assets/quickstart.png)

## मुख्य क्षमताएं

- **तीन-स्रोत आयात और डुप्लिकेट रोकथाम**: `travel_ingest` `trips_csv`, `invoices_csv`, `cards_csv` आयात करता है और डुप्लिकेट पर `E_TRAVEL_TRIP_DUPLICATE` चिह्नित करता है।
- **±0.01 CNY तीन-तरफ़ा मिलान**: `travel_match` `invoice_missing`, `card_missing` और `amount_mismatch` की पहचान करता है।
- **चार केवल-पठन नीति जांचें**: डुप्लिकेट (`travel_duplicate_check`), प्रति-ऑर्डर सीमा व अनिवार्य इनवॉइस (`travel_policy_check`), क्रॉस-ट्रिप पुन: उपयोग (`travel_reuse_check`), और दैनिक कर्मचारी सीमा (`travel_daily_limit_check`)।
- **दो-शीट Excel लेज़र**: `travel_export` `Trips` और `Matches` वर्कशीट के साथ `exports/travel-ledger.xlsx` लिखता है।

## कार्यप्रणाली

होस्ट की `tools` और `storageDomain` सेवाओं पर पूरी तरह स्थानीय रूप से चलता है: पहले तीनों CSV अलग स्टोरेज में जाते हैं, फिर `trip_id` मिलान और चारों केवल-पठन जांचें होती हैं, और अंत में पथ-संरक्षित `.xlsx` निर्यात होता है।

![dsh-travel-recon कार्यप्रवाह](docs/assets/dsh-travel-recon-flow-v5-light.svg)

## कमांड, टूल और UI

| टूल | जोखिम स्तर | उद्देश्य |
| --- | --- | --- |
| `travel_ingest` | R1 (स्थानीय लेखन) | यात्रा, इनवॉइस और कार्ड CSV आयात करता है व डुप्लिकेट `trip_id` रोकता है |
| `travel_match` | R1 (स्थानीय लेखन) | `trip_id` के अनुसार ±0.01 CNY तीन-तरफ़ा मिलान चलाता है |
| `travel_duplicate_check` | R0 (केवल-पठन) | डुप्लिकेट यात्रा व रसीद प्रविष्टियां खोजता है |
| `travel_policy_check` | R0 (केवल-पठन) | `max_order_cents` और `require_invoice` नियम जांचता है |
| `travel_reuse_check` | R0 (केवल-पठन) | विभिन्न यात्राओं में पुन: प्रयुक्त इनवॉइस/कार्ड लेन-देन पहचानता है |
| `travel_daily_limit_check` | R0 (केवल-पठन) | प्रति कर्मचारी दैनिक व्यय की `cap_cents` से तुलना करता है |
| `travel_export` | R1 (स्थानीय लेखन) | दो-शीट (`Trips`, `Matches`) `exports/travel-ledger.xlsx` निर्यात करता है |

पूर्ण पैरामीटर व त्रुटि कोड [docs/configuration.md](docs/configuration.md) में देखें।

## कॉन्फ़िगरेशन

किसी कॉन्फ़िगरेशन फ़ाइल की आवश्यकता नहीं है। स्थानीय स्टोरेज रूट बदलने के लिए `DSH_TRAVEL_HOME` (डिफ़ॉल्ट `$DSH_HOME/storages/dsh-travel-recon`) सेट करें। विवरण [docs/configuration.md](docs/configuration.md) में हैं।

## सुरक्षा सीमाएं, अनुमतियां और ज्ञात सीमाएं

- **ऑफ़लाइन और शून्य नेटवर्क**: संवेदनशील यात्रा व कार्ड डेटा केवल स्थानीय डिस्क पर रहता है।
- **पठन/लेखन अलगाव**: आयात, मिलान और निर्यात R1 हैं; चारों ऑडिट जांचें R0 केवल-पठन हैं।
- **पथ-संरक्षित निर्यात**: अमान्य या सीमा-बाह्य पथ पर `E_TRAVEL_PATH_INVALID` / `E_TRAVEL_PATH_NOT_ALLOWED` लौटता है।
- **एकल-मुद्रा पूर्णांक सेंट**: ±0.01 CNY में गणना होती है, लाइव विदेशी मुद्रा रूपांतरण शामिल नहीं है।

## संगतता

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC डिफ़ॉल्ट मोड के अनुकूल) · Node.js `^24.22.3 || >=26.13.1` · होस्ट `tools` और `storageDomain` सेवाएं आवश्यक

## विस्तार और उन्नत उपयोग

- माह-अंत ऑडिट के लिए `travel_ingest` → `travel_match` → चारों केवल-पठन जांचें → `travel_export` को क्रमबद्ध चलाएं।
- स्रोत CSV को दोबारा आयात किए बिना विभिन्न `max_order_cents` और `cap_cents` के साथ नीति जांचें दोहराएं।

## FAQ

**प्र: `max_order_cents` और `cap_cents` को सेंट में क्यों दिया जाता है?**
उ: पूर्णांक सेंट फ्लोटिंग-पॉइंट राउंडिंग त्रुटियों से बचाता है और ±0.01 CNY मिलान को सटीक रखता है।

**प्र: क्या चारों नीति जांचें सहेजे गए डेटा को बदलती हैं?**
उ: नहीं, वे सभी R0 केवल-पठन टूल हैं।

**प्र: निर्यात की गई Excel फ़ाइल कहां मिलती है?**
उ: `$DSH_HOME/storages/dsh-travel-recon/exports/travel-ledger.xlsx` (या `DSH_TRAVEL_HOME/exports/`) में।

## इकोसिस्टम और अंतर-संचालनीयता

`dsh-payroll-audit` और `dsh-table-ingest` के साथ मिलकर व्यय ऑडिट वर्कफ़्लो बनाता है। पूर्ण सूची [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) लाइसेंस के अंतर्गत जारी।
