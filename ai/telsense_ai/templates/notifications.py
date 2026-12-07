"""Customer notification drafts, one per RecommendationType (no_action/keep_plan send nothing).

Rules (#17): ar + en, at most 160 characters each after rendering, polite, no customer name,
no phone number. Prices and allowances are filled from the offer.
"""

TEMPLATES: dict[str, dict[str, str]] = {
    "notification.generic": {
        "ar": "عميلنا العزيز، لدينا عرض مناسب لاستخدامك. تواصل معنا لمعرفة التفاصيل.",
        "en": "Dear customer, we have an offer that suits your usage. Contact us for details.",
    },
    "notification.personalized_addon": {
        "en": "Your usage is higher than usual this month. Add {gb} GB for a special price of {price} SAR until renewal.",
        "ar": "استهلاكك هذا الشهر أعلى من المعتاد. أضف {gb} GB بسعر خاص {price} ريال حتى تاريخ التجديد.",
    },
    "notification.upgrade_plan": {
        "en": "Your usage is growing. Plan {plan} gives you more data for {price} SAR a month, so you don't run out before renewal.",
        "ar": "استهلاكك في ازدياد. باقة {plan} تمنحك بيانات أكثر بـ {price} ريال شهرياً حتى لا ينفد رصيدك قبل التجديد.",
    },
    "notification.downgrade_plan": {
        "en": "A plan that better fits your usage could save you {saving} SAR a month: {plan}.",
        "ar": "باقة أنسب لاستخدامك قد توفر لك {saving} ريال شهرياً: {plan}.",
    },
    "notification.discount_current_plan": {
        "en": "Thank you for being with us. Enjoy {pct}% off your current plan.",
        "ar": "شكراً لبقائك معنا. استمتع بخصم {pct}% على باقتك الحالية.",
    },
    "notification.temporary_promotion": {
        "en": "A special offer for you: {pct}% off your plan for the next billing cycle.",
        "ar": "عرض خاص لك: خصم {pct}% على باقتك لدورة الفوترة القادمة.",
    },
    "notification.extra_data": {
        "en": "You're close to your data limit. Get {gb} GB extra at no cost until renewal.",
        "ar": "اقتربت من نفاد رصيد بياناتك. احصل على {gb} GB إضافية مجاناً حتى التجديد.",
    },
    "notification.competitive_match": {
        "en": "We value you: get {pct}% off your current plan, keeping all your data and benefits.",
        "ar": "نقدّر بقاءك معنا: احصل على خصم {pct}% على باقتك الحالية مع الاحتفاظ بكامل بياناتك ومزاياك.",
    },
    "notification.roaming_benefit": {
        "en": "Travelling soon? Enjoy a roaming benefit on your current plan at no extra cost.",
        "ar": "مسافر قريباً؟ استمتع بميزة تجوال على باقتك الحالية بدون تكلفة إضافية.",
    },
    "notification.service_benefit": {
        "en": "A new benefit is available on your current plan at no extra cost.",
        "ar": "تتوفر لك ميزة جديدة على باقتك الحالية بدون تكلفة إضافية.",
    },
}
