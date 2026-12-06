"""Environment-based settings (no secrets). Real environment variables override backend/.env."""

from __future__ import annotations

import os
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
DEFAULT_CATALOG_PATH = BACKEND_DIR.parent / "shared" / "catalog.json"
DEFAULT_CORS_ORIGINS = ("http://localhost:5173", "http://127.0.0.1:5173")


@dataclass(frozen=True)
class Settings:
    catalog_path: Path = DEFAULT_CATALOG_PATH
    cors_origins: tuple[str, ...] = DEFAULT_CORS_ORIGINS


def read_env_file(path: Path) -> dict[str, str]:
    """Minimal KEY=VALUE reader for an optional local .env file (comments and blanks skipped)."""
    if not path.is_file():
        return {}
    values: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, _, value = stripped.partition("=")
        values[key.strip()] = value.strip().strip("\"'")
    return values


def load_settings(
    environ: Mapping[str, str] | None = None, env_file: Path | None = BACKEND_DIR / ".env"
) -> Settings:
    values = read_env_file(env_file) if env_file else {}
    values.update(os.environ if environ is None else environ)

    origins = tuple(
        origin.strip().rstrip("/")
        for origin in values.get("CORS_ORIGINS", "").split(",")
        if origin.strip()
    )
    if "*" in origins:
        raise ValueError("CORS_ORIGINS must list explicit origins; '*' is not allowed")

    catalog_path = values.get("CATALOG_PATH", "").strip()
    return Settings(
        catalog_path=(BACKEND_DIR / catalog_path).resolve()
        if catalog_path
        else DEFAULT_CATALOG_PATH,
        cors_origins=origins or DEFAULT_CORS_ORIGINS,
    )
