"""Synthetic operator exports for the demo and the end-to-end tests (#12). All data is fictitious.

Names are re-exported lazily so `python -m telsense_ai.synthetic.generate` runs without a runpy warning.
"""

_EXPORTS = {
    "GOLDEN_CUSTOMERS", "GOLDEN_EXPECTATIONS", "GOLDEN_LIVE", "SCENARIO_SHARES", "EXPECTED_SEGMENT",
    "build_customers", "build_live_customers", "generate_dataset", "generate_live_pack",
}

__all__ = sorted(_EXPORTS)


def __getattr__(name: str):
    if name in _EXPORTS:
        from . import generate

        return getattr(generate, name)
    raise AttributeError(name)
