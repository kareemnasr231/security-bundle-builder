from __future__ import annotations

import json
import os
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.main import CATALOG_UNAVAILABLE, create_app
from app.settings import Settings


def test_health(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_catalog_returns_the_canonical_json_unchanged(
    client: TestClient, canonical: dict[str, Any]
) -> None:
    response = client.get("/api/v1/catalog")
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/json"
    # Same keys, camelCase names, absent optional fields stay absent (no nulls added).
    assert response.json() == canonical


def test_catalog_contract_details(client: TestClient) -> None:
    body = client.get("/api/v1/catalog").json()
    products = {p["id"]: p for p in body["products"]}

    assert [s["id"] for s in body["steps"]] == ["cameras", "plan", "sensors", "protection"]
    assert products["wyze-cam-pan-v3"]["pricing"] == {
        "type": "one-time",
        "priceCents": 3498,
        "compareAtCents": 3998,
    }
    assert [v["id"] for v in products["wyze-cam-v4"]["variants"]] == ["white", "grey", "black"]
    assert products["cam-unlimited"]["maxQuantity"] == 1
    assert products["cam-unlimited"]["pricing"]["interval"] == "month"
    assert products["wyze-cam-v4"]["image"]["fullWidthScale"] == 0.97
    assert "description" not in products["wyze-sense-hub"]
    assert body["defaultConfiguration"]["items"]["wyze-cam-pan-v3:white"] == 2
    assert body["shipping"] == {"label": "Fast Shipping", "priceCents": 0, "compareAtCents": 599}


@pytest.mark.parametrize(
    "content",
    [
        pytest.param("{not json", id="malformed-json"),
        pytest.param("[]", id="wrong-shape"),
        pytest.param('{"schemaVersion": 1}', id="incomplete"),
    ],
)
def test_unloadable_catalog_returns_503_without_leaking_details(
    client_for: Callable[[str], TestClient], content: str
) -> None:
    response = client_for(content).get("/api/v1/catalog")
    assert response.status_code == 503
    assert response.json() == {"detail": CATALOG_UNAVAILABLE}


def test_invalid_catalog_data_returns_503(
    client_for: Callable[[str], TestClient], canonical: dict[str, Any]
) -> None:
    canonical["products"][0]["pricing"]["priceCents"] = "27.98"
    response = client_for(json.dumps(canonical)).get("/api/v1/catalog")
    assert response.status_code == 503


def test_missing_catalog_returns_503(tmp_path: Path) -> None:
    client = TestClient(create_app(Settings(catalog_path=tmp_path / "missing.json")))
    response = client.get("/api/v1/catalog")
    assert response.status_code == 503
    assert str(tmp_path) not in response.text


def test_catalog_recovers_once_the_file_is_fixed(tmp_path: Path, canonical: dict[str, Any]) -> None:
    path = tmp_path / "catalog.json"
    path.write_text("{broken", encoding="utf-8")
    client = TestClient(create_app(Settings(catalog_path=path)))
    assert client.get("/api/v1/catalog").status_code == 503

    path.write_text(json.dumps(canonical), encoding="utf-8")
    os.utime(path, ns=(1, 1_000_000_000))  # guarantee a different mtime
    assert client.get("/api/v1/catalog").status_code == 200


def test_cors_allows_configured_origin_only() -> None:
    client = TestClient(create_app(Settings(cors_origins=("http://localhost:5173",))))
    allowed = client.get("/api/v1/catalog", headers={"Origin": "http://localhost:5173"})
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "access-control-allow-credentials" not in allowed.headers

    other = client.get("/api/v1/catalog", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in other.headers


def test_cors_preflight_permits_get_only() -> None:
    client = TestClient(create_app(Settings(cors_origins=("http://localhost:5173",))))
    headers = {"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET"}
    ok = client.options("/api/v1/catalog", headers=headers)
    assert ok.status_code == 200
    assert "GET" in ok.headers["access-control-allow-methods"]

    post = client.options(
        "/api/v1/catalog", headers={**headers, "Access-Control-Request-Method": "POST"}
    )
    assert post.status_code == 400


def test_only_read_endpoints_exist(client: TestClient) -> None:
    assert client.post("/api/v1/catalog").status_code == 405


def test_openapi_documents_the_endpoints(client: TestClient) -> None:
    schema = client.get("/openapi.json").json()
    assert set(schema["paths"]) == {"/health", "/api/v1/catalog"}
    assert "503" in schema["paths"]["/api/v1/catalog"]["get"]["responses"]
    assert client.get("/docs").status_code == 200
