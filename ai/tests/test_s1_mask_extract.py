import pytest

from telsense_ai.s1.extract import extract_signals, normalize_arabic
from telsense_ai.s1.mask import mask_text


def test_mask_phone_and_email():
    assert mask_text("كلموني على 0551234567 أو test@x.com") == "كلموني على [PHONE] أو [EMAIL]"
    assert "[PHONE]" in mask_text("+966 55 123 4567") and "[PHONE]" in mask_text("٠٥٥١٢٣٤٥٦٧")


@pytest.mark.parametrize(
    "text",
    ["551234567", "966551234567", "00966551234567", "055-123-4567", "+966-55-123-4567", "05 5123 4567"],
)
def test_mask_phone_variants(text):
    assert mask_text(f"call {text} now") == "call [PHONE] now"


def test_mask_names():
    assert mask_text("اسمي أحمد العتيبي وعندي مشكلة") == "اسمي [NAME] وعندي مشكلة"
    assert mask_text("Hi, my name is John Smith.") == "Hi, my name is [NAME]."
    assert mask_text("My Name Is Sara") == "My Name Is [NAME]"


def test_mask_leaves_other_numbers_and_is_idempotent():
    text = "الباقة 150 جيجا بسعر 300 ريال"
    assert mask_text(text) == text
    once = mask_text("رقمي 0551234567")
    assert mask_text(once) == once


def test_normalize_arabic():
    assert normalize_arabic("إضافةٌ أخرى") == "اضافه اخري"


def test_extract_spec_example():
    needs, sentiment, topics = extract_signals("الباقة تخلص قبل نهاية الشهر وأضطر أشتري إضافات")
    assert needs == ["more_data"] and sentiment == "negative" and {"allowance", "addons"} <= set(topics)


def test_extract_positive_english():
    assert extract_signals("Great service, thanks")[1] == "positive"


def test_extract_neutral():
    assert extract_signals("استخدامي بسيط، أغلبه واتساب وتصفح") == ([], "neutral", [])


@pytest.mark.parametrize(
    "text,need,topic",
    [
        ("السعر غالي مرة", "lower_price", "price"),
        ("I travel a lot, need roaming", "roaming", "roaming"),
        ("النت بطيء جدا", "better_speed", "speed"),
        ("Data runs out every month", "more_data", "allowance"),
    ],
)
def test_extract_needs(text, need, topic):
    needs, sentiment, topics = extract_signals(text)
    assert need in needs and topic in topics and sentiment == "negative"


def test_extract_masked_placeholder_is_ignored():
    assert extract_signals("Please call me on [PHONE] about coverage at home")[2] == ["service"]
