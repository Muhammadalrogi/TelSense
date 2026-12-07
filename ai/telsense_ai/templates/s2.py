"""Bilingual templates for Stage 02 (needs analysis & segmentation).

Every key is prefixed ``s2.`` and has both ``ar`` and ``en``. Churn wording must stay
probabilistic ("possible", "indicator" / "مؤشر محتمل") — never a certainty (§11).
"""

TEMPLATES: dict[str, dict[str, str]] = {
    # ---- explanations (one per segment, plus variants for the upgrade trigger) ----
    "s2.explanation.upgrade_required": {
        "en": "Data is expected to run out {days} days before renewal ({depletion})",
        "ar": "يُتوقع نفاد البيانات قبل التجديد بـ {days} أيام ({depletion})",
    },
    "s2.explanation.upgrade_required_fit": {
        "en": "Predicted usage of {predicted} GB exceeds the {allowance} GB allowance this cycle",
        "ar": "الاستهلاك المتوقع {predicted} GB يتجاوز سعة الباقة {allowance} GB في هذه الدورة",
    },
    "s2.explanation.upgrade_required_addons": {
        "en": "Bought extra data in {cycles} of the last {window} billing cycles",
        "ar": "اشترى بيانات إضافية في {cycles} من آخر {window} دورات فوترة",
    },
    "s2.explanation.downgrade_opportunity": {
        "en": "Usage has been under {pct}% of the allowance for {cycles} cycles",
        "ar": "الاستهلاك أقل من {pct}% من سعة الباقة لمدة {cycles} دورات",
    },
    "s2.explanation.optimal_plan": {
        "en": "The current plan reasonably matches expected usage ({predicted} GB this cycle)",
        "ar": "الباقة الحالية تتوافق بشكل معقول مع الاستهلاك المتوقع ({predicted} GB في هذه الدورة)",
    },
    "s2.explanation.optimal_plan_unlimited": {
        "en": "Unlimited plan; expected usage this cycle is {predicted} GB",
        "ar": "باقة غير محدودة؛ الاستهلاك المتوقع في هذه الدورة {predicted} GB",
    },
    "s2.explanation.insufficient_data": {
        "en": "Not enough history to classify reliably ({days} days)",
        "ar": "لا يوجد سجل كافٍ للتصنيف بشكل موثوق ({days} يوماً)",
    },
    "s2.explanation.insufficient_data_quality": {
        "en": "Data quality is too low to classify reliably (completeness {pct}%)",
        "ar": "جودة البيانات منخفضة ولا تسمح بتصنيف موثوق (الاكتمال {pct}%)",
    },
    # ---- plan suitability assessment ----
    "s2.assessment.over": {
        "en": "Predicted usage exceeds the allowance by about {gb} GB",
        "ar": "الاستهلاك المتوقع يتجاوز سعة الباقة بنحو {gb} GB",
    },
    "s2.assessment.fits": {
        "en": "Predicted usage uses about {pct}% of the allowance",
        "ar": "الاستهلاك المتوقع يستخدم نحو {pct}% من سعة الباقة",
    },
    "s2.assessment.under": {
        "en": "Predicted usage uses only about {pct}% of the allowance",
        "ar": "الاستهلاك المتوقع لا يتجاوز نحو {pct}% من سعة الباقة",
    },
    "s2.assessment.unlimited": {
        "en": "Unlimited plan — allowance fit does not apply",
        "ar": "باقة غير محدودة — لا تنطبق نسبة الملاءمة",
    },
    "s2.assessment.insufficient": {
        "en": "Plan fit cannot be assessed reliably yet",
        "ar": "لا يمكن تقييم ملاءمة الباقة بشكل موثوق بعد",
    },
    # ---- evidence ----
    "s2.evidence.fit_ratio": {
        "en": "Predicted usage {predicted} GB vs {allowance} GB allowance (fit {fit})",
        "ar": "الاستهلاك المتوقع {predicted} GB مقابل سعة {allowance} GB (نسبة الملاءمة {fit})",
    },
    "s2.evidence.depletion": {
        "en": "Data expected to run out on {depletion}, {days} days before renewal on {renewal}",
        "ar": "يُتوقع نفاد البيانات في {depletion}، قبل التجديد في {renewal} بـ {days} أيام",
    },
    "s2.evidence.addons": {
        "en": "Bought data add-ons in {cycles} of the last {window} billing cycles",
        "ar": "شراء إضافات بيانات في {cycles} من آخر {window} دورات فوترة",
    },
    "s2.evidence.downgrade_cycles": {
        "en": "Used under {pct}% of the allowance in {cycles} consecutive complete cycles",
        "ar": "استخدام أقل من {pct}% من سعة الباقة في {cycles} دورات مكتملة متتالية",
    },
    "s2.evidence.short_history": {
        "en": "Only {days} days of usage history (minimum {min_days})",
        "ar": "سجل الاستخدام {days} يوماً فقط (الحد الأدنى {min_days})",
    },
    "s2.evidence.low_quality": {
        "en": "Data completeness {pct}% (minimum {min_pct}%)",
        "ar": "اكتمال البيانات {pct}% (الحد الأدنى {min_pct}%)",
    },
    "s2.evidence.change": {
        "en": "Usage {direction} of {pct}% over the last {days} days vs the previous baseline",
        "ar": "{direction_ar} في الاستهلاك بنسبة {pct}% خلال آخر {days} أيام مقارنة بخط الأساس",
    },
    "s2.evidence.feedback": {
        "en": "Negative feedback ({type}) about: {topics}",
        "ar": "ملاحظة سلبية ({type}) حول: {topics}",
    },
    # ---- churn indicators (probabilistic wording only) ----
    "s2.churn.negative_price_feedback": {
        "en": "Possible churn indicator: negative feedback about price",
        "ar": "مؤشر محتمل لخطر الانتقال: ملاحظة سلبية عن السعر",
    },
    "s2.churn.depletion_frustration": {
        "en": "Possible churn indicator: complaint about running out of data while the plan is insufficient",
        "ar": "مؤشر محتمل لخطر الانتقال: شكوى من نفاد البيانات مع باقة غير كافية",
    },
    "s2.churn.usage_drop": {
        "en": "Possible churn indicator: usage dropped by {pct}% recently",
        "ar": "مؤشر محتمل لخطر الانتقال: انخفض الاستهلاك مؤخراً بنسبة {pct}%",
    },
    "s2.churn.recent_port_in": {
        "en": "Possible churn indicator: recently ported in ({months} months tenure)",
        "ar": "مؤشر محتمل لخطر الانتقال: انتقل إلينا مؤخراً (مدة الاشتراك {months} أشهر)",
    },
}
