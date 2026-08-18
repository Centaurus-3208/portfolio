from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """应用配置，可通过 .env 覆盖。"""

    database_url: str = "sqlite:///./data/econometrics_lab.db"
    upload_dir: str = "./data/uploads"
    backend_url: str = "http://localhost:8000"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
