"""Application configuration for CivicFix Lite Flask backend."""

import os
from datetime import timedelta

from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT_DIR = os.path.dirname(BASE_DIR)

load_dotenv(os.path.join(ROOT_DIR, ".env"))
load_dotenv(os.path.join(BASE_DIR, ".env"))


def _resolve_sqlite_uri(raw_url: str | None) -> str:
    instance_dir = os.path.join(BASE_DIR, "instance")
    os.makedirs(instance_dir, exist_ok=True)
    if not raw_url:
        return f"sqlite:///{os.path.join(instance_dir, 'civicfix_lite.db')}"
    if raw_url.startswith("sqlite:///") and not os.path.isabs(raw_url.replace("sqlite:///", "", 1)):
        filename = os.path.basename(raw_url.replace("sqlite:///", "", 1)) or "civicfix_lite.db"
        return f"sqlite:///{os.path.join(instance_dir, filename)}"
    return raw_url


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "civicfix-lite-dev-secret-change-in-prod")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "civicfix-lite-jwt-secret-change-in-prod")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        hours=int(os.environ.get("JWT_ACCESS_TOKEN_EXPIRES_HOURS", "24"))
    )

    SQLALCHEMY_DATABASE_URI = _resolve_sqlite_uri(os.environ.get("DATABASE_URL"))
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    UPLOAD_FOLDER = os.path.abspath(
        os.path.join(BASE_DIR, os.environ.get("UPLOAD_FOLDER", "uploads"))
    )
    LOG_DIR = os.path.join(BASE_DIR, "logs")
    MAX_CONTENT_LENGTH = int(os.environ.get("MAX_CONTENT_LENGTH_MB", "5")) * 1024 * 1024
    ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
    AUTO_SEED = os.environ.get("AUTO_SEED", "true").lower() in {"1", "true", "yes"}

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
        ).split(",")
        if origin.strip()
    ]


class TestingConfig(Config):
    TESTING = True
    AUTO_SEED = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)
