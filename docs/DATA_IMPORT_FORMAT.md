# TelSense data import format (V2 prototype)

> **ملخص بالعربي:** هذي الصيغة اللي تصدّر فيها أي شركة اتصالات بياناتها من أنظمتها وترفعها على TelSense: ملفات CSV داخل ملف ZIP واحد (أو الملفات نفسها مرفوعة مع بعض). فيه أربعة ملفات إلزامية (العملاء، الاشتراكات، الاستهلاك اليومي، الباقات) وأربعة اختيارية (الفواتير، الإضافات، الملاحظات، عروض المنافسين). إذا نقص ملف أو عمود إلزامي ينرفض الاستيراد كامل. أما الصف الغلط فيتخطّى ويتسجّل سببه ويكمل الاستيراد. البيانات الاصطناعية للعرض (#12) تنولّد بنفس الصيغة وتمر بنفس مسار الاستيراد. **كل القيم في العينات افتراضية.**

**Status:** proposed (spec §7, §16.4), under team review. The import reader that enforces these rules is #14 (A1); the synthetic generator that produces this format is #12 (C2); the upload API is #20 (B6).

**Demo story:** any operator exports these files from its billing, CRM and usage systems and uploads them. TelSense validates, normalises, analyses and recommends. The demo's synthetic data is produced in exactly this format and goes through the same import, so nothing is special-cased for the demo.

Samples: [`docs/samples/import/`](samples/import/) (3 customers) and [`docs/samples/import-sample.zip`](samples/import-sample.zip) (the same CSVs at the zip root). **All sample values are hypothetical** (spec §10.2): plan prices, competitor offers and usage are illustrative, not real market data.

---

## 1. Delivery

- One `.zip` with the CSV files **at the root**, **or** the CSV files uploaded together in one request.
- File names are fixed and lower-case (table below). Unknown files are ignored and reported as a warning.
- Encoding UTF-8; a BOM is allowed, which covers Excel's "CSV UTF-8" export. Comma-separated, one header row (required), CRLF or LF line endings.
- Column order is free. Header names are matched case-insensitively after trimming spaces. Extra columns are ignored.
- An empty cell means "not provided" (`null`), or the column's default where one is listed.

## 2. Value formats

| Kind | Format | Example |
|---|---|---|
| Date | `YYYY-MM-DD` | `2026-11-21` |
| Timestamp | ISO-8601 with offset or `Z` | `2026-11-28T18:05:00Z` |
| Boolean | `true` / `false` / `1` / `0` / `yes` / `no` (case-insensitive) | `true` |
| Decimal | `.` as the decimal separator, no thousands separator | `0.67` |
| Money | Saudi riyals, before VAT, decimal | `300` |
| Data volume | MB (`data_mb`, `roaming_data_mb`) or GB (`*_gb`). TelSense converts with **1 GB = 1024 MB** | `6144` MB = `6.0` GB |
| List inside a cell | items separated by `\|` | `Free social media\|5 GB roaming` |
| Region | Arabic or English name, or the region id, all normalised by TelSense | `Riyadh`, `الرياض`, `riyadh`, `مكة`, `Eastern Province` |
| Provider | `self` (the importing operator), `stc`, `mobily`, `zain`, `mvno_other` | `self` |

Region ids (spec §16.2): `riyadh · makkah · madinah · eastern · qassim · asir · tabuk · hail · northern · jazan · najran · bahah · jawf`. Common aliases such as `Mecca`, `Makkah`, `الشرقية`, `Al Jouf` and `Jizan` are accepted.

IDs are the operator's own, kept as given. The samples use the TelSense prefixes (`CUS-`, `PLN-`, `OFR-C-`, `FDB-`).

## 3. Files

★ = required file / required column.

| File | Required | Columns |
|---|---|---|
| `customers.csv` | ★ | ★customer_id, ★region, city, ★tenure_months, current_provider (default `self`), previous_provider, ported_in, preferred_language (`ar`/`en`, default `ar`), consent_sms, consent_email, consent_app_push, is_synthetic |
| `subscriptions.csv` | ★ | ★customer_id, ★plan_id, ★start_date, ★cycle_start_day (1–28), status (`active`) |
| `usage_daily.csv` | ★ | ★customer_id, ★date, data_mb **or** data_gb (one required per row), voice_minutes, sms_count, roaming_data_mb |
| `plans.csv` | ★ | ★plan_id, provider (default `self`), ★name_en, name_ar, ★monthly_price_sar, data_allowance_gb (empty = unlimited), voice_minutes, benefits_en, benefits_ar, is_internal (default `true`), valid_from, valid_to |
| `billing.csv` | | ★customer_id, ★cycle_start, ★cycle_end, ★plan_charge_sar, addon_charge_sar |
| `addons.csv` | | ★customer_id, ★name, ★data_gb, ★price_sar, ★purchased_at |
| `feedback.csv` | | feedback_id, ★customer_id, ★type (`complaint`/`suggestion`/`survey`/`call_transcript`/`general`), ★text, ★received_at |
| `competitor_offers.csv` | | ★offer_id, ★provider (`stc`/`mobily`/`zain`/`mvno_other`), ★plan_name, ★monthly_price_sar, data_allowance_gb, benefits, eligibility, valid_until, ★source_url, ★last_verified_at, is_synthetic |

### 3.1 `customers.csv`: one row per customer

| Column | Type | Notes |
|---|---|---|
| ★customer_id | text | Unique. Every child file refers to it. |
| ★region | text | Name or id; see §2. An unknown region rejects the row. |
| city | text | Free text. |
| ★tenure_months | integer ≥ 0 | Months with the operator. |
| current_provider | provider | Default `self`. |
| previous_provider | provider | Empty if unknown. |
| ported_in | boolean | Empty if unknown. |
| preferred_language | `ar`/`en` | Default `ar`. Used for notification drafts. |
| consent_sms, consent_email, consent_app_push | boolean | Contact consent per channel. Empty = `false`. |
| is_synthetic | boolean | `true` for demo data. Default `false` for an operator import. |

```csv
customer_id,region,city,tenure_months,current_provider,previous_provider,ported_in,preferred_language,consent_sms,consent_email,consent_app_push,is_synthetic
CUS-000123,Riyadh,Riyadh,26,self,,false,ar,true,true,false,true
```

### 3.2 `subscriptions.csv`: the customer's current plan

| Column | Type | Notes |
|---|---|---|
| ★customer_id | text | Must exist in `customers.csv`. |
| ★plan_id | text | Must exist in `plans.csv`. |
| ★start_date | date | Subscription start. |
| ★cycle_start_day | integer 1–28 | Billing cycle starts on this day each month and renews on the same day of the next month. |
| status | text | `active`; other values are reserved. |

One active subscription per customer. If a customer has several rows, the last row wins and a warning is reported.

```csv
customer_id,plan_id,start_date,cycle_start_day,status
CUS-000123,PLN-150,2024-10-21,21,active
```

### 3.3 `usage_daily.csv`: one row per customer per day

| Column | Type | Notes |
|---|---|---|
| ★customer_id | text | Must exist in `customers.csv`. |
| ★date | date | |
| data_mb / data_gb | decimal ≥ 0 | Provide **one**. `data_mb` is converted with `/1024`. If both are given, `data_gb` is used. |
| voice_minutes | integer ≥ 0 | Default 0. |
| sms_count | integer ≥ 0 | Default 0. |
| roaming_data_mb | decimal ≥ 0 | Default 0. |

Send at least the last **90 days** where available. Fewer than **30 days** is accepted, but the customer is classified `insufficient_data` (spec §9.2; the threshold is `segmentation.min_history_days` in `policy.yaml`, proposed).

```csv
customer_id,date,data_mb,data_gb,voice_minutes,sms_count,roaming_data_mb
CUS-000123,2026-11-21,5120,,34,2,0
CUS-000245,2026-11-21,,0.71,22,1,0
```

### 3.4 `plans.csv`: the plan catalogue

| Column | Type | Notes |
|---|---|---|
| ★plan_id | text | Unique. |
| provider | provider | Default `self`. |
| ★name_en | text | |
| name_ar | text | Defaults to `name_en` if empty. |
| ★monthly_price_sar | decimal ≥ 0 | Before VAT. |
| data_allowance_gb | decimal ≥ 0 | **Empty = unlimited.** Unlimited plans are never divided by an allowance (no fit ratio). |
| voice_minutes | integer ≥ 0 | Empty = unlimited / not applicable. |
| benefits_en, benefits_ar | list | `\|`-separated, paired by position. |
| is_internal | boolean | Default `true` (the importing operator's own plans). |
| valid_from, valid_to | date | Empty `valid_to` = still offered. |

```csv
plan_id,provider,name_en,name_ar,monthly_price_sar,data_allowance_gb,voice_minutes,benefits_en,benefits_ar,is_internal,valid_from,valid_to
PLN-150,self,Data 150,بيانات 150,300,150,1500,Free social media|5 GB roaming,تواصل اجتماعي مجاني|5 جيجا تجوال,true,2026-01-01,
PLN-UNL,self,Unlimited,غير محدود,450,,,Unlimited local calls|20 GB roaming,مكالمات محلية بلا حدود|20 جيجا تجوال,true,2026-01-01,
```

### 3.5 `billing.csv` (optional): one row per customer per closed cycle

| Column | Type | Notes |
|---|---|---|
| ★customer_id | text | |
| ★cycle_start, ★cycle_end | date | `cycle_end` ≥ `cycle_start`. |
| ★plan_charge_sar | decimal ≥ 0 | |
| addon_charge_sar | decimal ≥ 0 | Default 0. |

```csv
customer_id,cycle_start,cycle_end,plan_charge_sar,addon_charge_sar
CUS-000123,2026-10-21,2026-11-20,300,30
```

### 3.6 `addons.csv` (optional): one row per add-on purchase

| Column | Type | Notes |
|---|---|---|
| ★customer_id | text | |
| ★name | text | e.g. `10GB`. |
| ★data_gb | decimal ≥ 0 | |
| ★price_sar | decimal ≥ 0 | |
| ★purchased_at | date | Repeated purchases across cycles are a signal for segment A (spec §9.2). |

```csv
customer_id,name,data_gb,price_sar,purchased_at
CUS-000123,10GB,10,30,2026-11-15
```

### 3.7 `feedback.csv` (optional): complaints, surveys, call notes

| Column | Type | Notes |
|---|---|---|
| feedback_id | text | Optional. |
| ★customer_id | text | |
| ★type | enum | `complaint`, `suggestion`, `survey`, `call_transcript`, `general`. |
| ★text | text | Arabic or English, as received. Quote the cell if it contains commas. |
| ★received_at | timestamp | |

Personal data: **do not send names or phone numbers in columns.** Any phone number, e-mail or name pattern found inside `text` is masked on import, before the text is stored or sent to any model.

```csv
feedback_id,customer_id,type,text,received_at
FDB-000001,CUS-000123,complaint,الباقة تخلص قبل نهاية الشهر وأضطر أشتري إضافات,2026-11-28T18:05:00Z
```

### 3.8 `competitor_offers.csv` (optional): public competitor offers

| Column | Type | Notes |
|---|---|---|
| ★offer_id | text | |
| ★provider | `stc`/`mobily`/`zain`/`mvno_other` | |
| ★plan_name | text | |
| ★monthly_price_sar | decimal ≥ 0 | |
| data_allowance_gb | decimal ≥ 0 | Empty = unlimited. |
| benefits | list | `\|`-separated. |
| eligibility | text | e.g. `Port-in only`. |
| valid_until | date | |
| ★source_url | URL | Where the offer was published. |
| ★last_verified_at | timestamp | When someone last checked it. |
| is_synthetic | boolean | Sample offers are `true`, and their `plan_name` starts with `Sample —`. |

Only **public** offers belong here. A better competitor offer alone is never treated as evidence that a customer will leave (spec §11).

```csv
offer_id,provider,plan_name,monthly_price_sar,data_allowance_gb,benefits,eligibility,valid_until,source_url,last_verified_at,is_synthetic
OFR-C-0042,mvno_other,Sample — 120GB,75,120,Free social media,New lines and port-in,2026-12-31,https://example.com/synthetic/OFR-C-0042,2026-12-01T09:00:00Z,true
```

## 4. Validation rules (implemented in #14 / A1)

| Problem | Result |
|---|---|
| Missing required **file** or required **column** | The whole import is rejected with `import_format_error`, naming the file and column. |
| Unparseable number, date or boolean; negative usage, price or volume; unknown enum value | Row skipped, reported as an error. |
| Unknown region | Row skipped, reported as an error. |
| Child row (`subscriptions`, `usage_daily`, `billing`, `addons`, `feedback`) with an unknown `customer_id` | Row skipped, reported as an error. |
| Subscription with an unknown `plan_id` | Row skipped, reported as an error. A customer without a valid subscription is not imported. |
| Usage row with neither `data_mb` nor `data_gb` | Row skipped, reported as an error. |
| Duplicate `(customer_id, date)` in usage | Last row wins, reported as a **warning**. |
| Fewer than 30 days of usage | Imported, classified `insufficient_data`. |
| ZIP entry with `..` or an absolute path | Rejected (never extracted outside the temp folder). |

Each reported problem has the shape `{file, row, column, reason}`. `row` is the **1-based line number including the header**, so the first data row is `2`. `column` is `null` when the whole row is affected. The import continues after row errors. `rows_total` counts data rows across all files, and `rows_rejected` counts the skipped rows.

```json
{"file": "usage_daily.csv", "row": 14, "column": "data_mb", "reason": "negative value"}
```

## 5. What TelSense derives (not sent by the operator)

- `region` → region id. `data_mb` → GB. The current cycle and renewal date come from `cycle_start_day` and the analysis date (`AS_OF_DATE`, fixed at `2026-12-07` for the demo).
- Add-on count over the last 90 days, data-quality completeness, and needs, sentiment and topics extracted from feedback text (keyword rules while `LLM_MODE=off`).
- Forecasts, segments, recommendations and alerts (stages 02 and 03). Estimates are always labelled as estimates.

## 6. The sample files

| Customer | Region | Plan | Usage shape | Expected segment |
|---|---|---|---|---|
| `CUS-000123` | Riyadh | `PLN-150` (150 GB, 300 SAR), cycle day 21 | 90 days. Earlier cycles ≈ 5.0–5.6 GB/day; current cycle (from 2026-11-21) 6000–6400 MB/day. Two 10 GB add-ons (30 SAR each) and the Arabic complaint from spec §16.4 | `upgrade_required` |
| `CUS-000245` | مكة (Makkah) | `PLN-100` (100 GB, 200 SAR), cycle day 5 | 90 days at ≈ 0.67 GB/day (≈ 20 GB per cycle), given in `data_gb` | `downgrade_opportunity` |
| `CUS-000404` | Qassim | `PLN-025` (25 GB, 75 SAR), cycle day 25 | Port-in from `zain`, only 12 days of usage. Its feedback contains a phone number that must be masked | `insufficient_data` |

Plans: `PLN-010` 10 GB/50 SAR, `PLN-025` 25/75, `PLN-050` 50/100, `PLN-100` 100/200, `PLN-150` 150/300, `PLN-200` 200/350, `PLN-UNL` unlimited/450. Competitor offers: `OFR-C-0042` (`mvno_other`, Sample — 120GB, 75 SAR) and `OFR-C-0043` (`zain`, Sample — 200GB + roaming, 320 SAR).

The same customer IDs are the golden customers in the synthetic generator (#12), so backend tests can name them. The phone number in the sample feedback (`0500000000`) is a placeholder.
