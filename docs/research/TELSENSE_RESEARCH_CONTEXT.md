# TelSense V2 | Market evidence and decision economics

Team Knights · Evidence cut-off 7 December 2026 · Working research context for Track 01.

## Product and evidence boundary

The canonical product reference is TELSENSE_MASTER_CONTEXT.md v2.0.0-draft, 7 December 2026. V1 was a browser-only complaints prototype. V2 is proposed internal B2B decision support for an operator employee. Use authorized, minimized records or explicitly synthetic demo data. Findings below are external measurements. All customer prices, costs, acceptance and retention assumptions in the model are hypothetical. No V2 performance, contracts or savings have been measured.

## Research method and evidence ledger

We checked original regulator tables, issuer disclosures, a UK regulator’s longitudinal analysis, a field experiment, vendor documentation and live price cards. For dates and sections join the source IDs below to the reference register. Live pages accessed 7 December 2026; where a publication day was not displayed it is not inferred. The pitch selects ten findings from this ledger. Prefer within-source comparisons with the same unit, period and denominator. Preserve rounding.

| Metric / geography (Saudi unless stated) | Value | Reporting period | Source / section | Interpretation limit |
|---|---|---|---|---|
| Saudi mobile subscriptions | 68.2m; +7% YoY | 2024 | S1; S17 repeats market figure | Lines, including multiple subscriptions; the 2025 stc report date does not update the measurement year. |
| Saudi telecom market | SAR 84bn | 2025 | S5, Notable Numbers | Telecom sector value, not telecom software revenue or addressable spend. S1 covers a broader ICT market; do not derive growth from unlike totals. |
| Mobile data per person per month | 48 GB → 53 GB; +5 GB or +10.42% | 2024 → 2025 | S3; S2, digital infrastructure | Growth derived from rounded annual averages. No individual trajectory or usage quantiles. |
| Mobile package allowance distribution | 51–100 GB 24%; unlimited 23.8%; 21–50 GB 12.9%; 11–20 GB 9.4%; 101–300 GB 7.9% | 2025 | S2, packages, p. 10 | Five leading published categories, not exhaustive. Contracted allowance, not volume used. |
| Value for money, data-only / bundled | stc 72% / 78%; Mobily 78% / 80%; Zain 80% / 82% | 2025 field survey | S4, value-for-money table | Perceived features and quality relative to cost. Not price-only satisfaction, objective savings, or mismatch. No pooled national estimate. |
| Overall CSAT | stc 83%; Mobily 80%; Zain 79% | 2025 field survey | S4, CSAT figure | Provider-level survey score, not churn or a measured effect of price. |
| Complaint escalation per 100,000 subscriptions | stc 5; Mobily 10; Zain 27 | 2025 | S4, escalations | Only escalations to CST; no verified split into billing, price, or plan suitability in this table. |
| Seasonal use | 1,394 MB per person per day | Hajj 2026 | S16, season summary | Makkah and holy sites only; event population, no paired individual normal-period baseline. |
| Operator subscriber base | Mobily 14.4m (12.3m prepaid; 2.1m postpaid); Q3 2026 15.1m | FY2025; Q3 2026 | S14 p. 2; S20 p. 11 | Issuer reporting definitions. Counts inform pilot strata; not unique national consumers. |
| Zain KSA subscriber base | 8.1m vs 9.3m prior year | 2025 and 2024 | S15 p. 71 | Net base change mixes acquisitions and disconnections; cannot estimate gross churn. |
| Portability | 1,565,800 numbers transferred between operators | 2022 historical | S18, number portability; S13, service definition | Historical porting count as stated in narrative. Do not assign all transfers to dissatisfied mobile users. No recent harmonized national churn rate verified. |
| United Kingdom, allowance use | About 67% never exhausted their monthly data allowance in the observed contract or PAYG tariff | Jan 2019–Jun 2023 | S6, p. 17, fig. 9 and text | 5% random sample of active residential customers from participating providers in two tranches. Non-exhaustion can be rational insurance; not a Saudi rate. |
| Non-Saudi field experiment | Three-month churn 10% treatment vs 6% control; +4 percentage points | published 2016 | S7, abstract | Plan recommendation can increase switching salience; causal within experiment, not transferable effect size. |

## Problem size and commercial opportunity

The Saudi evidence establishes scale, heterogeneous package choices, rising mean consumption, and measured perceptions of value. The unknown denominator is eligible customer-cycles with a demonstrably better feasible contract. Do not multiply 68.2m by a UK utilization rate. Estimate prevalence from a stratified operator sample across prepaid/postpaid, plan size, tenure, geography and season. Reprice observed cycles against plans available on that date including add-ons, roaming, VAT treatment, expiry, fair-use limits, bundles and eligibility. Include an explicit value for peak headroom and survey willingness to trade it away. Report weighted estimates, confidence intervals, and coverage of missing records. Observe repeat top-ups, unexpected depletion and complaint reasons separately. An unlimited plan has no meaningful finite utilization ratio. For censored demand after throttling or depletion, observed bytes understate unconstrained demand.

An addressable B2B market estimate needs the number of procuring operators, eligible bases, pilot conversion and annual software budgets. A defensible bottom-up revenue model is contracted operators × eligible active lines × agreed SAR per line-month × 12, plus separately priced implementation. None of those procurement assumptions are validated. Include integration costs and operator bargaining power. An existing operator with a mature decision engine may buy an audit or forecasting module rather than a new platform.

## Track fit and three-stage decision path

1. **Collect and prepare.** Normalize billing-cycle boundaries, plan inventory and contract rules, daily usage, add-ons, roaming and opt-in survey answers. Reconcile units and duplicate accounts, timestamp public competitor terms, tokenize IDs, redact free text. Feedback supplies context. Validate free-tier suitability before choosing hosting. Synthetic data only for demonstration.
2. **Forecast and segment (1.2).** Compare last-cycle carry-forward and a weekday-adjusted recent-rate forecast. Estimate a range, depletion date and alert lead time. Score A when forecast/allowance ≥1, recurrent add-ons or predicted early depletion; C when ≤0.5 for two cycles; otherwise B. These are draft thresholds. Route sparse history/low quality to insufficient_data. For zero-use or unlimited products skip division and test relevant constraints. Backtest seasonality on future cycles, calibrate false alerts, never infer travel with certainty from a spike.
3. **Optimize and explain (1.1).** For existing users compare qualified internal plans and public alternatives. For a new user use budget, expected usage, calls, roaming and stated preferences for a provisional shortlist with uncertainty; avoid confident behavioral segmentation. Filter offers by price, eligibility, expiry and permissions. Include no contact. Show customer savings and operator margin separately. Employee reviews, customer consents, and the demo simulates notification. Geography shows needs distribution only. Challenge 1.3 coverage prediction and a consumer coverage map are outside measured scope.

## Unit economics and financially comparable offers

ARPU = period service revenue / average active lines. Contribution = revenue minus variable network, fulfilment and benefit costs. CLV is expected discounted future contribution weighted by survival, net of future servicing costs. CAC is incremental acquisition spend divided by new customers. Historical CAC is sunk; only include demonstrably avoided replacement acquisition expenditure, and never count the same value twice. Churn = exits / opening eligible base under a defined inactivity rule; retention = surviving members of that same cohort / opening cohort. NBO chooses an eligible offer; NBA also allows review, a reminder or silence. Segment fit informs options; choose on incremental profit subject to customer benefit, consent and service-quality constraints. Score causal uplift, not merely propensity to leave.

All prices below are illustrative SAR per cycle, before tax, without device instalments. Customer spends and operator service revenue are equal in this simplified ledger. Actual invoices require consistent tax treatment. For A assume no baseline top-up; having a usable extra 30 GB is a benefit but not cash savings. A currently pays 300 for 150 GB and expects 180 GB. B pays 120 for 50 GB and expects 45 GB. C pays 200 for 100 GB and expects 20 GB for two cycles. Verify predicted peak and other bundled rights before downsizing. Baseline contributions A/B/C = 160/65/110 SAR. Negative delivery-cost changes denote hypothetical savings in providing a lower tier, not a credit for unused bytes.

For a customer who accepts, first-cycle contribution change **dM = new price − current price − incremental delivery cost**. Price concessions already reduce revenue and are not deducted again. Model the following six cycles as a short-horizon block, no discounting, assumed common baseline probability of remaining for the block p0=80%. Conditional survival after action = p0+d. Baseline and action monthly margins in that block are m0 and m1. Temporary offers expire, recurring plans keep their new margins. Incremental future retention component due purely to d = 6 × d × m1; change in contribution of already-surviving customers = 6 × p0 × (m1−m0). Total incremental expected contribution = dM + both components. Assumed uplifts d = −2, +2, +6 percentage points for conservative/moderate/optimistic. No-action d=0. Break-even d = [−dM − 6p0(m1−m0)] / (6m1). Feasible d ranges from −80 to +20 points; values above 20 are unattainable under these assumptions. No-action first-cycle price is the current revenue and spend. For an offered cohort multiply conditional revenue by acceptance: expected current-cycle revenue = current price + acceptance × (new price−current price). These are decision illustrations, not forecasts.

| Segment | Action | Current → new revenue/spend | Cash saving | Δ delivery cost | Δ first margin | Future margin | Conservative Δprofit | Moderate Δprofit | Optimistic Δprofit | Break-even uplift (pp) | Customer value / risk |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | Stay on 150 GB | 300 → 300 | 0 | 0 | 0 | 160 | 0.00 | 0.00 | 0.00 | — | 30 GB short if forecast holds |
| A | Upgrade to 200 GB | 300 → 335 | -35 | 8 | 27 | 187 | 134.16 | 179.04 | 223.92 | -13.96 | recurring, 20 GB buffer |
| A | Grant 30 GB once | 300 → 300 | 0 | 6 | -6 | 160 | -25.20 | 13.20 | 51.60 | 0.62 | covers shortfall |
| A | 30 GB add-on | 300 → 315 | -15 | 6 | 9 | 160 | -10.20 | 28.20 | 66.60 | -0.94 | one cycle |
| A | 30 GB trial | 300 → 305 | -5 | 7 | -2 | 160 | -21.20 | 17.20 | 55.60 | 0.21 | one cycle including fulfilment |
| B | Stay / suppress contact | 120 → 120 | 0 | 0 | 0 | 65 | 0.00 | 0.00 | 0.00 | — | 50 GB plan, 45 GB forecast |
| B | 10 SAR credit | 120 → 110 | 10 | 0 | -10 | 65 | -17.80 | -2.20 | 13.40 | 2.56 | one cycle |
| B | Benefit voucher | 120 → 120 | 0 | 3 | -3 | 65 | -10.80 | 4.80 | 20.40 | 0.77 | assume customer uses it |
| B | Match public rival price | 120 → 105 | 15 | 1 | -16 | 65 | -23.80 | -8.20 | 7.40 | 4.10 | one-cycle match; illustrative competitor, verify conditions |
| C | Stay on 100 GB | 200 → 200 | 0 | 0 | 0 | 110 | 0.00 | 0.00 | 0.00 | — | 20 GB forecast in two cycles |
| C | 50 GB downgrade | 200 → 100 | 100 | -10 | -90 | 20 | -524.40 | -519.60 | -514.80 | 435.00 | recurring, lower delivery cost is an assumption |
| C | 20% credit | 200 → 160 | 40 | 0 | -40 | 110 | -53.20 | -26.80 | -0.40 | 6.06 | one cycle |
| C | Tailored 40 GB plan | 200 → 175 | 25 | -4 | -21 | 89 | -132.48 | -111.12 | -89.76 | 22.81 | recurring; validate spare headroom |

**Interpretation.** Segment A’s free one-cycle 30 GB grant costs 6 SAR now. With assumed six-month contribution of 960 SAR, break-even uplift is 0.625 percentage points. At +2 points its expected future retention component is 19.20 SAR and total gain 13.20 SAR before execution costs. Supplying 30 GB on a congested cell or in roaming can be substantially costlier. The paid upgrade can increase revenue, yet a temporary spike may not justify recurring customer expense. In B, a 10 SAR credit needs 2.56 points; a 3 SAR relevant benefit needs 0.77. Avoid discounting customers who would stay anyway. In C, a 100 SAR recurring downgrade saves the customer 1,200 SAR over 12 unchanged cycles but erodes long-term contribution. Offer transparent suitable alternatives; document when customer welfare and the operator’s margin objective diverge. Applying offer profitability as a test of commercial subsidy should never conceal eligible lower-priced plans.

**Economic sensitivity beyond inference.** For 10,000 eligible A customers, assume 20% accept a single 30 GB grant and no effect on nonacceptors. Moderate gross incremental value = 2,000 × 13.20 = 26,400 SAR over the seven-cycle horizon. Conservative = 2,000 × (−25.20) = −50,400; optimistic = 2,000 × 51.60 = 103,200. If campaign execution costs 4,000 SAR, moderate net is 22,400 before platform overhead. Break-even uptake = 4,000 / (10,000 × 13.20) ≈ 3.03% at assumed uplift. Break-even retention uplift at 20% acceptance = (6 + 4,000/2,000)/960 ≈ 0.833 percentage points. Do not extrapolate the accepted-only illustration to experimental causal estimates. In practice compare all assigned users, including contacted nonacceptors who may leave.

**Intelligent Data Allocation** is exploratory. Unused contracted GB are not an inventory of transferable network capacity. A separately authorized promotional allowance requires policy, tariff and billing support, capacity/time/location validation, cost and fairness review. Preserve each customer’s contractual rights.

## AI workload and implementation budget

One candidate primary model across three optional language tasks, GPT-6.1 Terra, benchmarked at USD 1 input / 5 output per million standard text tokens (S11). No model or vendor is approved. Software processes all eligible lines monthly; daily event detection can be deterministic. Forecasting, arithmetic, eligibility checks and final price calculations are performed outside the LLM. S1 language task normalizes unusual scrubbed feedback; S2 explains ambiguous segment evidence; S3 generates a grounded explanation from a small eligible offer set. Percentages can overlap. One call per triggered stage. All tokens including billed reasoning/output must be measured in pilot. No batch/caching discounts assumed.
| Stage | Share triggered | Input/call | Output/call | USD/triggered call | USD per screened line |
|---|---|---|---|---|---|
| 01 | 10% | 600 | 100 | 0.00110 | 0.00011 |
| 02 | 20% | 800 | 150 | 0.00155 | 0.00031 |
| 03 | 30% | 1000 | 200 | 0.00200 | 0.00060 |

One monthly pass averages 0.60 calls, 520 input and 100 output tokens per line, or USD 0.00102. Baseline: one unconditional joint call per line, 1,600 input / 300 output, USD 0.00310. Both are hypothetical workloads for the same decision set; compare quality and alert coverage. If every stage fires, total = USD 0.00465, above baseline. Flat input × frequency / 1m plus output × frequency / 1m gives each bill. Annual = monthly × 12.

| Lines/month | Calls | Input tokens | Output tokens | S1 USD | S2 USD | S3 USD | Monthly USD | Annual USD | Baseline monthly USD |
|---|---|---|---|---|---|---|---|---|---|
| 10,000 | 6,000 | 5,200,000 | 1,000,000 | 1.10 | 3.10 | 6.00 | 10.20 | 122.40 | 31.00 |
| 100,000 | 60,000 | 52,000,000 | 10,000,000 | 11.00 | 31.00 | 60.00 | 102.00 | 1,224.00 | 310.00 |
| 1,000,000 | 600,000 | 520,000,000 | 100,000,000 | 110.00 | 310.00 | 600.00 | 1,020.00 | 12,240.00 | 3,100.00 |

Baseline annual USD 372 / 3,720 / 37,200 respectively. Rate-check each model and deployment tier before quoting, especially recycled V1 estimates. The conditional design saves about 67.1% in this modeled workload; this is not a measured saving. Compare also a no-LLM rules-only policy: zero language inference, unknown forecast/recommendation quality and review time. Cache unchanged catalog summaries, validate schema in code, batch offline only when discount/latency verified; rerun on meaningful change and monitor extra alerts, retries and tokens by Arabic text length.

**Infrastructure and delivery.** Public small sandbox reference: Lightsail 2 GB Linux with IPv4 USD 12/month and entry managed DB USD 15/month (S12, S21). USD 27/month or 324/year before inference, backups, egress and tax. At 10k, illustrative minimum sandbox bill 37.20 USD/month; sizing at 100k and 1m unverified. Do not position these entry tiers as production or authorized Saudi-region hosting. MVP free database constraint remains pending; this paid example benchmarks cost only. For planning, 2 engineers × 20 days × 1,000 SAR/day plus 5 analyst days × 800 = 44,000 SAR one-off, all assumed; excludes operator integration/security approval. Optional 1% of 100k requiring two minutes human review at assumed 80 SAR/hour = 2,666.67 SAR/month. Total recurring = inference + compute + storage/backups + secure connectivity + observability + human QA + support + messaging. Obtain local quotes, data boundary approval and concurrency/load tests. Set go-live break-even as experimentally measured monthly contribution uplift > monthly operating costs + implementation amortization over agreed months.

## Competitive comparison
| Comparator | Established capability | Overlap and gap to test | Design implication |
|---|---|---|---|
| Teradata / stc (S8) | Historical Saudi NBO using more than ten analytical models, including affinity and propensity. | Local operator precedent. No public evidence in this case of TelSense-style downgrade decision ledger. | Show budget, forecast, rejected alternatives and margin assumptions together. |
| Pega / Vodafone (S9) | Always-on personalized decisioning across customer touchpoints. | Production next-best-action precedent. Vendor results lack TelSense-equivalent denominators. | Benchmark against incumbent decision rules and no contact. |
| CST plan comparison (S10) | User-facing matching by usage, lifestyle and budget. | Direct local comparator for cold start. An operator employee workflow with billing-cycle evidence serves a different buyer. | Use dated public offers; treat customer preferences explicitly. |
| Adobe telecom personalization (S19) | Audience profiles and intent signals for upgrade, renewals and churn. | Cross-channel orchestration overlaps. Usage depletion forecast and per-offer audit are evaluation questions. | Test forecast lead time, not generic personalization claims. |

Differentiation hypotheses: Arabic/English employee explanations tied to cycle evidence, fair downgrade options, calibrated abstention, versioned local tariffs, and a decision ledger reconciling customer and operator outcomes. A missing feature in public marketing copy is not proof of exclusivity.

## Pilot and evaluation

Chronological split by account and billing cutoff; exclude future bills, post-offer actions and leakage. Test A/B/C and cold start separately. Shadow mode first, then randomize eligible accounts within segment and plan type to business as usual, rules only, or TelSense-assisted review. Freeze eligibility, offer catalogue, outcome horizon and primary metrics before allocation. Use assignment-based estimates, confidence intervals, attrition checks and subgroup review. Calculate sample size from baseline churn, minimum economically meaningful difference and desired statistical power. Review early harm, complaints and harmful subgroup deltas.

| KPI | Definition | Inputs | Comparator | Limitation |
|---|---|---|---|---|
| Forecast error | MAE in GB and WAPE = sum abs error / sum actual | Forecast frozen at day 7/14; final usage | Last-cycle and weekday run rate | Censored demand; WAPE undefined at zero denominator |
| Early depletion | Precision, recall and median days of warning | Time-stamped predictions and depletion | Static threshold alert | Unlimited plans excluded; count false alarms |
| Suitability classification | Macro-F1 plus per-segment recall, confusion matrix, abstention | Blinded reviewers, contract terms, future usage | Simple utilization bands | Inter-rater disagreement; stratify sparse data |
| Offer acceptance | Unique accepted / delivered eligible offers | Assignment, delivery and acceptance logs | Same-channel rules campaign | Delivery and selection bias; report intent-to-treat too |
| Customer savings | Mean baseline minus actual comparable bill across assigned lines | All fees, add-ons, expiry and discounts | Randomized holdout at same horizon | Consumption and seasonality may change |
| Satisfaction | Same-question CSAT and value-for-money by arm | Pre-set survey and response rates | Contemporaneous control | Nonresponse and experience effects |
| Retention / churn | Opening cohort active at day 90 / opening cohort; exits / opening cohort | Activation, port-out, disconnect, inactivity | Control, stratified prepaid/postpaid | Define involuntary churn, repeat SIMs and inactivity |
| Service revenue / ARPU | Net billed service revenue per assigned line; separately standard ARPU | Billing, active lines and credits | Control over same cycles | Gross revenue can rise as margins fall |
| Offer contribution | Incremental revenue less delivery, incentive, campaign and review costs | Billing, incremental cost ledger, assignment | No-contact/control contribution | Marginal network costs and long-run survival uncertain |
| Employee productivity | Median minutes per reviewed case; accepted without edits and error rate | Timestamp and quality audit | Same tasks in manual review | Include correction and escalations |
| Latency | p50/p95 end-to-end and stage times | Request, queue and completion logs | Batch deadline and deterministic workflow | Report queue delays, retries separately |
| Processing cost | Inference + allocated compute / screened lines; also per recommendation | Metered tokens and infra bills | Rules-only and one-call arms | Include failed calls and idle compute |
| Completeness | Valid required fields / required fields by line; report coverage | Schema and validation log | Ingestion baseline | Missingness can concentrate by segment |

## What the team must obtain

De-identified customer-cycle panel; comparable catalogue with tax and short-lived promotions; actual add-on and depletion frequency; suitable-plan ground truth; opt-in budget/headroom preferences; tagged complaints; voluntary exits and port-outs; incremental data and benefit cost; gross margin and labor rates; Arabic model quality and usage logs. Request adequate history for seasonal holdout. Confirm supplier pricing, data location, commercial eligibility and approval policy. The earlier report’s complaint-triage wage proxy, fines, old inference quote and simulated task times do not establish V2 savings. Customer loyalty and service improvements are downstream outcomes.

## Source register

1. [CST · ICT Indicators Forum 2025, 2024 national market indicators, 12 May 2025](https://www.cst.gov.sa/en/media-center/news/CST-180B-SAR-is-the-Size-of-the-Communications-and-Technology-Market-in-2024)
2. [CST · Saudi Internet 2025, 18 July 2026, Mobile Internet Packages (PDF p. 10) and Internet Digital Infrastructure](https://www.cst.gov.sa/knowledge-center/reports/saudi-internet-25)
3. [CST · Saudi Internet 2024, 12 May 2025, Digital Infrastructure](https://www.cst.gov.sa/knowledge-center/reports/saudi-internet-24)
4. [CST · CX Index 2025, 12 July 2026, CSAT, escalations, information availability and value-for-money tables](https://www.cst.gov.sa/knowledge-center/reports/cx-index-2025)
5. [CST · Telecom Sector, Notable Numbers, 2025, undated live page](https://www.cst.gov.sa/en/about/what-we-do/telecom)
6. [Ofcom · Monitoring Consumer Outcomes in the Mobile Sector, 22 October 2024, pp. 6 and 17](https://www.ofcom.org.uk/siteassets/resources/documents/consultations/category-3-4-weeks/232279-ofcoms-future-approach-to-mobile-markets/associated-documents/report-monitoring-consumer-outcomes-in-the-mobile-sector.pdf?v=403679#page=17)
7. [Ascarza, Iyengar & Schleicher · The Perils of Proactive Churn Prevention Using Plan Recommendations, Journal of Marketing Research, 2016, field experiment / abstract](https://business.columbia.edu/faculty/research/perils-proactive-churn-prevention-using-plan-recommendations-evidence-field)
8. [Teradata · Saudi Telecom Company Calls on Digitalization to Deliver Better Customer Experiences, Providing the Next Best Offer, historical vendor case, publication day unverified](https://assets.teradata.com/resourceCenter/downloads/CaseStudies/CaseStudy_EB9988_Saudi_Telecom_Company_Calls_on_Digitalization_to_Deliver_Better_Customer_Experiences.pdf)
9. [Pega · Vodafone: Transforming to Always-on Customer Engagement, vendor case, publication day unverified](https://www.pega.com/customers/vodafone-marketing)
10. [CST · User Awareness, public plan comparison, live service, undated](https://www.cst.gov.sa/knowledge-center/user-awareness)
11. [OpenAI · GPT-6.1 Terra, text pricing per million tokens, live model card](https://developers.openai.com/api/docs/models/gpt-6.1-terra)
12. [AWS · Amazon Lightsail Pricing, Linux with public IPv4 and managed databases, live tariff](https://aws.amazon.com/lightsail/pricing/)
13. [CST · National Numbering Plan, Number Portability, live page](https://www.cst.gov.sa/en/about/numbering)
14. [Mobily · FY 2025 financial results, February 2026, p. 2](https://www.saudiexchange.sa/Resources/fsPdf/19852_481_2026-02-16_15-57-44_ar.pdf#page=2)
15. [Zain KSA · Annual Report 2025, March 2026, p. 71](https://sa.zain.com/sites/default/files/media/2026-03/Zain_KSA_AR25_English%20Combined%5B90%5D_13.pdf#page=71)
16. [CST · Success of the ICT Plans for 2026 Hajj Season, season summary, May 2026](https://www.cst.gov.sa/en/media-center/news/H-E-AlSwaha-Announced-the-Success-of-the-ICT-Plans-for-2026-Hajj-Season)
17. [stc · Annual Report 2025, March 2026, p. 25, market overview](https://www.saudiexchange.sa/Resources/fsPdf/480_0_2026-03-14_03-58-38_Ar.pdf#page=25)
18. [CST · Annual Report 2022, number portability, § 5-1-5-2, annual series; published 2023, day unverified](https://www.cst.gov.sa/-/media/cst-website-app/data/media/Reports/CST%20Publications/AR/AnnualReport2022#page=98)
19. [Adobe · Personalize Telecom Experiences, telecom use case, undated vendor capabilities](https://business.adobe.com/industries/telecom/personalize-experiences.html)
20. [Mobily · Q3 2026 earnings presentation, November 2026, p. 11](https://mobily.com.sa/wps/wcm/connect/1a8aa300-a2ed-46ec-8a30-9d8b092b9486/Earnings%2BPresentation%2BQ3%2B2026%2B-%2Bweb.pdf?CACHEID=ROOTWORKSPACE-1a8aa300-a2ed-46ec-8a30-9d8b092b9486-q5YzwEh&MOD=AJPERES#page=11)
21. [AWS · Choosing a Lightsail database, Micro tier, live documentation](https://docs.aws.amazon.com/en_en/lightsail/latest/userguide/amazon-lightsail-choosing-a-database.html)

### Audit notes for reuse

- Operator cross-check: stc’s Q4 2025 earnings presentation, operational highlights p. 5, reports 30.0m Saudi mobile subscriptions including 1.3m machine-to-machine, versus 28.3m total in Q4 2024. These are stc figures. M2M inclusion illustrates why adding unlike operator denominators is unsafe. [Issuer presentation, FY 2025](https://www.stc.com/content/dam/groupsites/en/pdf/EarningsPresentationQ4-2025En.pdf#page=5).
- Public Saudi data on stand-alone satisfaction with **price alone**, the prevalence of excess allowances, surprise top-ups and mismatch-attributable billing complaints or churn were not verified. The value-for-money table cannot fill those cells. Number portability shows switching is feasible. A port is an event; customers can change lines without porting or port more than once.
- Use a revision-dated public market snapshot. Compare regular and promotional price, duration, all-network vs app-specific GB, roaming, VAT convention and expiry. If any materially relevant term is missing, mark the comparator as uncertain and avoid a cheapest-plan claim.
- Independent arithmetic checks: conditional input per line = 0.1×600 + 0.2×800 + 0.3×1,000 = 520. Output = 0.1×100 + 0.2×150 + 0.3×200 = 100. For one million lines, 520m input × USD 1/million + 100m output × USD 5/million = USD 1,020. For daily unconditional repeats at 30 passes, cost scales by 30 before retries, caching or additional triggers. Do not compare annual API bills with seven-cycle profit without aligning cohorts, currency and horizons.
- At a zero-lift prior the A grant loses 6 SAR per acceptor before outreach. At the moderate prior the C recurring 50 GB downgrade yields −519.60 SAR over the modeled horizon: immediate change −90, future mix effect −432, future uplift +2.40. A commercially unattractive subsidy does not remove a customer’s option to choose a suitable cheaper plan. In B a recurring competitor match should be re-run with the lower future margin; the table models one cycle only.
- Historical V1's three differently priced calls and staff sorting time address a separate workflow. Prices in this research were checked independently against the candidate model card. Arabic API traffic, token counts, budgets and timings are not measured. Unit test eligibility logic and independently review a stratified sample of Arabic explanations before estimating automation rates.
