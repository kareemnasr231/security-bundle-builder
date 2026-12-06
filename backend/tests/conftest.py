from __future__ import annotations

import json
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.settings import DEFAULT_CATALOG_PATH, Settings


@pytest.fixture
def canonical() -> dict[str, Any]:
    """A fresh copy of the canonical catalog JSON."""
    return json.loads(DEFAULT_CATALOG_PATH.read_text(encoding="utf-8"))


@pytest.fixture
def client() -> TestClient:
    return TestClient(create_app(Settings()))


@pytest.fixture
def client_for(tmp_path: Path) -> Callable[[str], TestClient]:
    """A client whose catalog file contains the given text."""

    def make(content: str) -> TestClient:
        path = tmp_path / "catalog.json"
        path.write_text(content, encoding="utf-8")
        return TestClient(create_app(Settings(catalog_path=path)))

    return make
