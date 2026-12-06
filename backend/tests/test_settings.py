from __future__ import annotations

from pathlib import Path

import pytest

from app.settings import (
    BACKEND_DIR,
    DEFAULT_CATALOG_PATH,
    DEFAULT_CORS_ORIGINS,
    load_settings,
)


def test_defaults(tmp_path: Path) -> None:
    settings = load_settings({}, env_file=tmp_path / "absent.env")
    assert settings.cors_origins == DEFAULT_CORS_ORIGINS
    assert settings.catalog_path == DEFAULT_CATALOG_PATH


def test_cors_origins_from_environment() -> None:
    settings = load_settings(
        {"CORS_ORIGINS": " http://localhost:5173/ , https://app.example ,"}, env_file=None
    )
    assert settings.cors_origins == ("http://localhost:5173", "https://app.example")


def test_wildcard_origin_is_rejected() -> None:
    with pytest.raises(ValueError, match="explicit origins"):
        load_settings({"CORS_ORIGINS": "*"}, env_file=None)


def test_env_file_is_read_and_environment_wins(tmp_path: Path) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text(
        "# comment\nCORS_ORIGINS=http://from-file:1\nCATALOG_PATH=data/catalog.json\n",
        encoding="utf-8",
    )
    settings = load_settings({"CORS_ORIGINS": "http://from-env:2"}, env_file=env_file)
    assert settings.cors_origins == ("http://from-env:2",)
    assert settings.catalog_path == (BACKEND_DIR / "data/catalog.json").resolve()
