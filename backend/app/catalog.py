"""Loads and validates the canonical catalog from shared/catalog.json (the single data source)."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import ValidationError

from .schemas import Catalog


class CatalogUnavailableError(RuntimeError):
    """The catalog file is missing, unreadable, not JSON, or fails validation."""


def load_catalog(path: Path) -> Catalog:
    """Returns the validated catalog, re-reading the file only when it changes on disk."""
    try:
        stat = path.stat()
    except OSError as error:
        raise CatalogUnavailableError(f"Catalog file is not accessible: {path}") from error
    return _load(path, stat.st_mtime_ns, stat.st_size)


@lru_cache(maxsize=4)
def _load(path: Path, _mtime_ns: int, _size: int) -> Catalog:
    # Failures raise and are therefore never cached; the next request retries.
    try:
        raw = path.read_bytes()
    except OSError as error:
        raise CatalogUnavailableError(f"Catalog file could not be read: {path}") from error
    try:
        return Catalog.model_validate_json(raw)
    except ValidationError as error:
        raise CatalogUnavailableError(f"Catalog failed validation: {error}") from error
