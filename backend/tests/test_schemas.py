from __future__ import annotations

import copy
from collections.abc import Callable
from typing import Any

import pytest
from pydantic import ValidationError

from app.catalog import CatalogUnavailableError, load_catalog
from app.schemas import Catalog
from app.settings import DEFAULT_CATALOG_PATH


def test_canonical_catalog_is_valid() -> None:
    catalog = load_catalog(DEFAULT_CATALOG_PATH)
    assert len(catalog.products) == 9
    assert catalog.default_configuration.version == 1


def test_missing_file_raises_catalog_unavailable(tmp_path) -> None:
    with pytest.raises(CatalogUnavailableError):
        load_catalog(tmp_path / "nope.json")


def _product(data: dict[str, Any], product_id: str) -> dict[str, Any]:
    return next(p for p in data["products"] if p["id"] == product_id)


Mutation = Callable[[dict[str, Any]], None]

INVALID: dict[str, Mutation] = {
    "unknown field": lambda d: d["products"][0].update(color="red"),
    "string cents": lambda d: d["products"][0]["pricing"].update(priceCents="2798"),
    "fractional cents": lambda d: d["products"][0]["pricing"].update(priceCents=27.98),
    "negative cents": lambda d: d["shipping"].update(priceCents=-1),
    "compare-at not above price": lambda d: d["products"][0]["pricing"].update(compareAtCents=2798),
    "bad id": lambda d: d["products"][0].update(id="Wyze Cam"),
    "duplicate product id": lambda d: d["products"].append(copy.deepcopy(d["products"][0])),
    "duplicate variant id": lambda d: d["products"][0]["variants"].append(
        copy.deepcopy(d["products"][0]["variants"][0])
    ),
    "unknown step category": lambda d: d["steps"][0].update(categoryId="nope"),
    "unknown product category": lambda d: d["products"][0].update(categoryId="nope"),
    "duplicate review order": lambda d: d["categories"][1].update(
        reviewOrder=d["categories"][0]["reviewOrder"]
    ),
    "unknown default line": lambda d: d["defaultConfiguration"]["items"].update(
        {"wyze-cam-v4:purple": 1}
    ),
    "default above maxQuantity": lambda d: d["defaultConfiguration"]["items"].update(
        {"cam-unlimited": 2}
    ),
    "unknown active variant": lambda d: d["defaultConfiguration"]["activeVariant"].update(
        {"wyze-cam-v4": "purple"}
    ),
    "missing active variant": lambda d: d["defaultConfiguration"]["activeVariant"].pop(
        "wyze-cam-v4"
    ),
    "unsupported version": lambda d: d["defaultConfiguration"].update(version=2),
    "scale out of range": lambda d: _product(d, "wyze-cam-v4")["image"].update(fullWidthScale=3),
    # Parity with the Zod schema (parseLineKey and .optional()).
    "trailing separator on a product without variants": lambda d: d["defaultConfiguration"][
        "items"
    ].update({"wyze-sense-hub:": 1}),
    "null optional field": lambda d: d["products"][0].update(badge=None),
}


@pytest.mark.parametrize("mutate", INVALID.values(), ids=INVALID.keys())
def test_invalid_catalogs_are_rejected(canonical: dict[str, Any], mutate: Mutation) -> None:
    mutate(canonical)
    with pytest.raises(ValidationError):
        Catalog.model_validate(canonical)
