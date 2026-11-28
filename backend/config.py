import os
from typing import Optional
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "OLIVINE"
    PROJECT_TAGLINE: str = "Your business. Your language. Your AI."
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    TIMEZONE: str = "Asia/Kolkata"
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Database
    # Default to MySQL as required by spec, with seamless SQLite fallback for local developer environments without MySQL daemon
    DB_HOST: str = "localhost"
    DB_PORT: int = 3306
    DB_USER: str = "root"
    DB_PASSWORD: str = ""
    DB_NAME: str = "olivine_db"
    DATABASE_URL: Optional[str] = None

    # OpenAI & LLM
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_MODEL: str = "gpt-4o"

    # Security
    # Set SECRET_KEY in the environment for every shared or production deployment.
    # The development default keeps a fresh local checkout usable, but is rejected
    # outside development by validate_runtime_security().
    SECRET_KEY: str = "local-development-only-change-me"
    ADMIN_EMAIL: Optional[str] = None
    ADMIN_PASSWORD: Optional[str] = None
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    class Config:
        env_file = ".env"
        extra = "allow"

    @property
    def get_database_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL
        # If user explicitly specifies a connection string in .env
        if self.DB_PASSWORD:
            return f"mysql+pymysql://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
        else:
            return f"mysql+pymysql://{self.DB_USER}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"

settings = Settings()


def get_cors_origins() -> list[str]:
    """Return explicit browser origins; credentials must never be paired with '*'."""
    return [origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()]


def validate_runtime_security() -> None:
    if settings.ENVIRONMENT.lower() != "development" and settings.SECRET_KEY == "local-development-only-change-me":
        raise RuntimeError("SECRET_KEY must be set outside the development environment")
