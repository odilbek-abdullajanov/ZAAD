from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    database_url: str = Field(...)
    redis_url: str = Field(...)

    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: str = ""

    jwt_secret_key: str = Field(...)
    jwt_algorithm: str = "HS256"
    jwt_expire_hours: int = 24

    super_admin_username: str = "superadmin"
    super_admin_password: str = "changeme123"

    app_url: str = "http://localhost:8000"
    customer_app_url: str = "https://menu.zaad.uz"
    environment: Literal["development", "staging", "production"] = "development"
    log_level: str = "INFO"
    default_language: Literal["uz", "ru"] = "uz"

    bot_ipc_channel: str = "bot_commands"

    waiter_bot_token: str | None = None
    waiter_bot_username: str | None = None

    # Landing / Platform Bot
    landing_bot_token: str | None = None

    # Google Gemini AI
    gemini_api_key: str | None = "AQ.Ab8RN6JIKh6C9MS4e8AkcXzbWsaiOgLeLm9_1ShWubRSc6uXrw"
    gemini_model: str = "gemini-3-flash-preview"
    ai_max_tokens: int = 2000
    ai_rate_limit_per_minute: int = 10

    # Groq AI
    groq_api_key: str | None = None
    groq_model: str = "llama-3.3-70b-versatile"



@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
