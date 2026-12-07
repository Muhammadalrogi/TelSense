"""Alert reasons (§11). Every alert explains why, with values.

Wording rules: a competitor offer "may be more suitable" — never that the customer will leave;
churn is a "possible indicator (not a confirmed intention)".
"""

TEMPLATES: dict[str, dict[str, str]] = {
    "alert.data_depletion_risk": {
        "en": "Data expected to run out on {depletion}, before renewal on {renewal}",
        "ar": "يُتوقع نفاد البيانات في {depletion} قبل التجديد في {renewal}",
    },
    "alert.usage_spike": {
        "en": "Usage rose {pct}% above the usual level since {since}",
        "ar": "ارتفع الاستهلاك بنسبة {pct}% عن المعتاد منذ {since}",
    },
    "alert.overprovisioned": {
        "en": "Predicted usage of {predicted} GB uses only {pct}% of the {allowance} GB allowance",
        "ar": "الاستهلاك المتوقع {predicted} GB لا يتجاوز {pct}% من سعة الباقة {allowance} GB",
    },
    "alert.competitor_offer": {
        "en": "A public competitor offer at {price} SAR/month may be more suitable for this customer's need (current plan {current} SAR)",
        "ar": "عرض منافس معلن بسعر {price} ريال/شهر قد يكون أنسب لاحتياج العميل (الباقة الحالية {current} ريال)",
    },
    "alert.repeated_addons": {
        "en": "Bought extra data in {cycles} of the last {window} billing cycles",
        "ar": "اشترى بيانات إضافية في {cycles} من آخر {window} دورات فوترة",
    },
    "alert.negative_feedback_price_fit": {
        "en": "Recent feedback shows dissatisfaction with {topics}",
        "ar": "تشير ملاحظات حديثة إلى عدم رضا عن {topics_ar}",
    },
    "alert.needs_change": {
        "en": "Usage dropped {pct}% below the usual level since {since}; the need may be changing",
        "ar": "انخفض الاستهلاك بنسبة {pct}% عن المعتاد منذ {since}؛ قد يكون الاحتياج في تغيّر",
    },
    "alert.offer_available": {
        "en": "A personalized offer is ready for review: {summary}",
        "ar": "يتوفر عرض مخصّص جاهز للمراجعة: {summary_ar}",
    },
    "alert.churn_risk": {
        "en": "Possible churn-risk indicator (not a confirmed intention): score {score} from {count} signals",
        "ar": "مؤشر محتمل لخطر الانتقال (وليس تأكيداً): الدرجة {score} من {count} إشارات",
    },
    # topic names used inside alert.negative_feedback_price_fit
    "alert.topic.price": {"en": "price", "ar": "السعر"},
    "alert.topic.allowance": {"en": "the data allowance", "ar": "سعة البيانات"},
}
