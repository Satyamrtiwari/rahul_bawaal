from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Aaple Rahul Saheb — Jansamvad Portal API"
    app_version: str = "1.0.0"
    environment: str = "development"

    database_url: str = f"sqlite:///{(BACKEND_DIR / 'data' / 'portal.db').as_posix()}"
    upload_dir: str = str(BACKEND_DIR / "uploads")
    max_upload_size_mb: int = 5

    ticket_prefix: str = "ARS"
    ticket_start_number: int = 1001

    admin_username: str = "admin"
    admin_password: str = "ars@2026"
    admin_full_name: str = "Office Admin"

    jwt_secret_key: str = "change-this-secret-in-production-ars-2026"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 720

    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:3000,http://127.0.0.1:3000"
    )

    google_sheets_enabled: bool = False
    google_sheet_id: str = ""
    google_credentials_file: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024


settings = Settings()
