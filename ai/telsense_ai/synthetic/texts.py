"""Feedback sentences per scenario (#12). Arabic as customers write it, plus English. Fictitious."""

from __future__ import annotations

# scenario -> list of (type, ar, en)
FEEDBACK: dict[str, list[tuple[str, str, str]]] = {
    "depletion": [
        ("complaint", "الباقة تخلص قبل نهاية الشهر وأضطر أشتري إضافات", "My data runs out before the end of the month"),
        ("complaint", "النت يخلص بسرعة وأنا أحتاجه للشغل", "My data finishes too fast and I need it for work"),
    ],
    "addons": [
        ("complaint", "كل شهر أشتري باقة إضافية، تعبت", "I have to buy an add-on every month"),
        ("suggestion", "ودي باقة أكبر بسعر معقول بدل الإضافات", "I'd like a bigger plan at a fair price instead of add-ons"),
    ],
    "spike": [
        ("general", "استهلاكي زاد هالأسبوع بسبب السفر والبث", "My usage went up this week because of streaming"),
    ],
    "optimal": [
        ("survey", "الخدمة ممتازة شكراً", "Great service, thank you"),
        ("survey", "راضي عن الباقة والسرعة", "Happy with my plan and the speed"),
    ],
    "optimal_competitor": [
        ("complaint", "السعر غالي مقارنة بالاستخدام", "The price is high for what I use"),
        ("general", "شفت عرض أرخص عند شركة ثانية", "I saw a cheaper offer from another company"),
    ],
    "downgrade": [
        ("complaint", "أدفع على باقة كبيرة وما أستخدم نصها", "I pay for much more data than I use"),
        ("suggestion", "أبي باقة أصغر وأرخص", "I want a smaller, cheaper plan"),
    ],
    "insufficient": [
        ("general", "مشترك جديد، أبي أعرف وش الباقة المناسبة لي", "New customer, which plan suits me?"),
    ],
}

# Fake phone number used to exercise PII masking on import (#14). Not a real number.
FAKE_PHONE = "0551234567"
PHONE_SUFFIX_AR = " تواصلوا معي على {phone}"
PHONE_SUFFIX_EN = " please call me on {phone}"
