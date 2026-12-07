"""Bilingual templates for Stage 03 (offer optimization). Keys prefixed ``s3.``, ar + en.

All monetary values are estimates; wording never promises outcomes or states churn as certain.
"""

_TYPES_AR = {
    "upgrade_plan": "ترقية الباقة",
    "downgrade_plan": "تخفيض الباقة",
    "keep_plan": "الإبقاء على الباقة",
    "discount_current_plan": "خصم على الباقة الحالية",
    "temporary_promotion": "عرض ترويجي مؤقت",
    "extra_data": "بيانات إضافية مجانية",
    "personalized_addon": "إضافة بيانات مخصّصة",
    "roaming_benefit": "مزايا تجوال",
    "service_benefit": "ميزة خدمية",
    "competitive_match": "مجاراة عرض منافس",
    "no_action": "لا إجراء",
}

TEMPLATES: dict[str, dict[str, str]] = {
    # ---- one-line summaries (used for alternatives) ----
    "s3.summary.upgrade_plan": {"en": "Upgrade to {plan} ({price} SAR/month)", "ar": "ترقية إلى {plan_ar} ({price} ريال/شهر)"},
    "s3.summary.downgrade_plan": {"en": "Move to {plan} ({price} SAR/month)", "ar": "الانتقال إلى {plan_ar} ({price} ريال/شهر)"},
    "s3.summary.keep_plan": {"en": "Keep the current plan", "ar": "الإبقاء على الباقة الحالية"},
    "s3.summary.discount_current_plan": {"en": "{pct}% discount on the current plan", "ar": "خصم {pct}% على الباقة الحالية"},
    "s3.summary.temporary_promotion": {"en": "{pct}% promotional discount for one cycle", "ar": "خصم ترويجي {pct}% لدورة واحدة"},
    "s3.summary.extra_data": {"en": "{gb} GB free extra data this cycle", "ar": "{gb} GB بيانات إضافية مجانية لهذه الدورة"},
    "s3.summary.personalized_addon": {"en": "Add {gb} GB for {price} SAR until renewal", "ar": "إضافة {gb} GB بسعر {price} ريال حتى التجديد"},
    "s3.summary.roaming_benefit": {"en": "Roaming benefit on the current plan", "ar": "ميزة تجوال على الباقة الحالية"},
    "s3.summary.service_benefit": {"en": "Service benefit on the current plan", "ar": "ميزة خدمية على الباقة الحالية"},
    "s3.summary.competitive_match": {"en": "{pct}% discount to match a competitor offer", "ar": "خصم {pct}% لمجاراة عرض منافس"},
    "s3.summary.no_action": {"en": "No action — the plan fits", "ar": "لا إجراء — الباقة مناسبة"},
    # ---- reasons ----
    "s3.reason.shortfall": {
        "en": "Expected shortfall is about {gb} GB this cycle",
        "ar": "العجز المتوقع نحو {gb} GB في هذه الدورة",
    },
    "s3.reason.addon_cheaper": {
        "en": "Expected shortfall is only {gb} GB; an add-on is cheaper than upgrading",
        "ar": "العجز المتوقع {gb} GB فقط، والإضافة أوفر للعميل من الترقية",
    },
    "s3.reason.upgrade_covers": {
        "en": "{plan} covers the expected next-cycle need of {need} GB",
        "ar": "{plan_ar} تغطي الاحتياج المتوقع للدورة القادمة {need} GB",
    },
    "s3.reason.downgrade_fits": {
        "en": "Expected need of {need} GB fits in {plan} with room to spare",
        "ar": "الاحتياج المتوقع {need} GB يناسب {plan_ar} مع هامش كافٍ",
    },
    "s3.reason.saving": {
        "en": "Estimated customer saving of {saving} SAR/month",
        "ar": "توفير تقديري للعميل {saving} ريال/شهر",
    },
    "s3.reason.retention_signal": {
        "en": "Possible churn-risk indicators present (score {score})",
        "ar": "توجد مؤشرات محتملة لخطر الانتقال (الدرجة {score})",
    },
    "s3.reason.competitor": {
        "en": "A public competitor offer at {price} SAR/month fits this customer's need",
        "ar": "يوجد عرض منافس معلن بسعر {price} ريال/شهر يناسب احتياج العميل",
    },
    "s3.reason.roaming": {
        "en": "The customer used roaming data recently",
        "ar": "استخدم العميل بيانات التجوال مؤخراً",
    },
    "s3.reason.plan_fits": {
        "en": "The current plan fits the expected usage",
        "ar": "الباقة الحالية تناسب الاستهلاك المتوقع",
    },
    "s3.reason.keep_baseline": {
        "en": "Baseline option: no change to plan or price",
        "ar": "خيار مرجعي: بدون تغيير في الباقة أو السعر",
    },
    "s3.reason.revenue": {
        "en": "Estimated revenue change of {delta} SAR/month",
        "ar": "تغير تقديري في الإيراد {delta} ريال/شهر",
    },
    # ---- customer-benefit descriptions ----
    "s3.benefit.saving": {"en": "Estimated saving of {saving} SAR/month", "ar": "توفير تقديري {saving} ريال/شهر"},
    "s3.benefit.extra_data": {"en": "{gb} GB extra data, avoiding running out before renewal", "ar": "{gb} GB إضافية تجنّب نفاد البيانات قبل التجديد"},
    "s3.benefit.coverage": {"en": "Enough data for the expected need without add-ons", "ar": "بيانات كافية للاحتياج المتوقع دون إضافات"},
    "s3.benefit.service": {"en": "A relevant benefit at no extra cost", "ar": "ميزة ذات صلة بدون تكلفة إضافية"},
    "s3.benefit.none": {"en": "No change for the customer", "ar": "لا تغيير للعميل"},
    # ---- offer benefit items ----
    "s3.benefit_item.roaming": {"en": "1 GB roaming data per month", "ar": "1 GB بيانات تجوال شهرياً"},
    # ---- retention notes (estimates, never guarantees) ----
    **{
        f"s3.retention_note.{t}": {
            "en": f"Estimated retention effect of '{t.replace('_', ' ')}' — an estimate, not a measured result",
            "ar": f"أثر تقديري على الاحتفاظ لخيار «{ar}» — تقدير وليس نتيجة مقيسة",
        }
        for t, ar in _TYPES_AR.items()
    },
}
