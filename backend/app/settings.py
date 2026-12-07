from datetime import date
from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration from env vars / `.env` (see `.env.example`). Never commit real values."""

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    database_url: str = "sqlite:///./telsense.db"
    jwt_secret: str = "dev-only-change-me"
    cors_origins: str = "http://localhost:5173"
    as_of_date: date = date(2026, 12, 7)
    llm_mode: Literal["off", "live"] = "off"
    llm_base_url: str = ""  # #29, e.g. https://api.groq.com/openai/v1
    llm_api_key: str = ""  # secret: only in local backend/.env or the host's env vars
    llm_model: str = ""
    seed_on_boot: bool = True
    policy_path: str | None = None

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
