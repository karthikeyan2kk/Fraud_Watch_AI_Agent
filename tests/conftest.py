from __future__ import annotations

from pathlib import Path

import pandas as pd
import pytest

FIXTURES_DIR = Path(__file__).parent / "fixtures"


@pytest.fixture(autouse=True)
def _dummy_provider_credentials(monkeypatch: pytest.MonkeyPatch) -> None:
    """Ensure LLM client construction never fails on missing credentials.

    Tests should never depend on a real environment .env file (which may or
    may not exist, and may belong to a different project entirely). Client
    constructors only require a non-empty key string; they don't validate it
    unless a real network call is made, and tests that need specific LLM
    behavior already inject a fake client or mock the HTTP layer.
    """

    monkeypatch.setenv("OPENAI_API_KEY", "sk-test-dummy-key-for-unit-tests")
    monkeypatch.delenv("CLAUDE_API_KEY", raising=False)
    monkeypatch.delenv("LLM_PROVIDER", raising=False)


@pytest.fixture
def orders_df() -> pd.DataFrame:
    return pd.read_csv(FIXTURES_DIR / "orders.csv")


@pytest.fixture
def customers_df() -> pd.DataFrame:
    return pd.read_csv(FIXTURES_DIR / "customers.csv")


@pytest.fixture
def products_df() -> pd.DataFrame:
    return pd.read_csv(FIXTURES_DIR / "products.csv")
