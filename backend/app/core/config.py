import os
from pydantic_settings import BaseSettings
from typing import List, Optional

INSECURE_OR_EXAMPLE_KEYS = {
    "namma-voice-secure-dev-secret-key-change-in-production-2026",
    "your_production_secret_key_minimum_32_characters_long",
    "dev_secret_key_change_in_production_min_32_chars_long_1234567890",
    "4aaa5ed74d9bc6cf254852ea04d4339e5246233e7e3c67597c265e980d951b43",
    "replace_with_high_entropy_production_secret_key_minimum_64_bytes",
    "changethis",
    "secret",
}

from pathlib import Path

def _normalize_db_url(url: Optional[str]) -> str:
    if not url:
        backend_dir = Path(__file__).resolve().parent.parent.parent
        db_path = backend_dir / "namma_voice.db"
        return f"sqlite:///{db_path.as_posix()}"
    clean = url.strip()
    if clean.startswith("postgres://"):
        return clean.replace("postgres://", "postgresql://", 1)
    return clean

class Settings(BaseSettings):
    PROJECT_NAME: str = "NAMMA VOICE"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    
    # Secret Key (must be provided in production via environment variable)
    SECRET_KEY: str = os.getenv("SECRET_KEY", "").strip()
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Optional production admin credentials
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "").strip().lower()
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "").strip()

    # Database
    DATABASE_URL: str = _normalize_db_url(os.getenv("DATABASE_URL"))
    
    @property
    def SQLALCHEMY_DATABASE_URI(self) -> str:
        return _normalize_db_url(self.DATABASE_URL)

    # Uploads
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "uploads")
    MAX_FILE_SIZE_MB: int = 5
    ALLOWED_IMAGE_TYPES: List[str] = ["image/jpeg", "image/png", "image/webp"]

    # CORS origins: configured via ALLOWED_ORIGINS or CORS_ORIGINS env variable
    ALLOWED_ORIGINS: str = os.getenv("ALLOWED_ORIGINS") or os.getenv("CORS_ORIGINS") or ""

    @property
    def CORS_ORIGINS(self) -> List[str]:
        origins: List[str] = []
        raw_env = self.ALLOWED_ORIGINS or os.getenv("ALLOWED_ORIGINS") or os.getenv("CORS_ORIGINS") or ""
        if raw_env:
            for item in raw_env.split(","):
                cleaned = item.strip().rstrip("/")
                # Never allow wildcard '*' in production or explicit origin list
                if cleaned and cleaned != "*":
                    if cleaned not in origins:
                        origins.append(cleaned)
        
        # In development, also permit local frontend development origins
        if self.ENVIRONMENT.lower() == "development":
            local_origins = [
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:3000",
                "http://127.0.0.1:3000"
            ]
            for loc in local_origins:
                if loc not in origins:
                    origins.append(loc)
        
        return origins

    def __init__(self, **values):
        super().__init__(**values)
        self.DATABASE_URL = _normalize_db_url(self.DATABASE_URL)
        env = self.ENVIRONMENT.lower()
        if env == "production":
            # In production: SECRET_KEY must be provided from environment, >= 32 chars, and not in example blocklist
            if not self.SECRET_KEY:
                raise ValueError(
                    "FATAL ERROR: In production, SECRET_KEY environment variable is required and must not be empty."
                )
            if self.SECRET_KEY in INSECURE_OR_EXAMPLE_KEYS:
                raise ValueError(
                    "FATAL ERROR: The SECRET_KEY matches an insecure or example placeholder. "
                    "Generate and set a unique production key with at least 32 characters on your host."
                )
            if len(self.SECRET_KEY) < 32:
                raise ValueError(
                    f"FATAL ERROR: In production, SECRET_KEY must be at least 32 characters (got {len(self.SECRET_KEY)})."
                )
        else:
            # In development fallback for local testing
            if not self.SECRET_KEY:
                self.SECRET_KEY = "namma-voice-secure-dev-secret-key-change-in-production-2026"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
