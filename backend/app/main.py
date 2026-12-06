"""FastAPI application: a read-only catalog API that the frontend can use optionally."""

from __future__ import annotations

import logging

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from .catalog import CatalogUnavailableError, load_catalog
from .schemas import Catalog, ErrorResponse, HealthResponse
from .settings import Settings, load_settings

logger = logging.getLogger("bundle_builder_api")

CATALOG_UNAVAILABLE = "The product catalog is currently unavailable."


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    app = FastAPI(
        title="Bundle Builder Catalog API",
        version="1.0.0",
        description="Serves the canonical product catalog used by the bundle builder.",
    )
    # Read-only API: explicit origins, GET only, no credentials.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_methods=["GET"],
        allow_headers=[],
        allow_credentials=False,
    )

    @app.get("/health", tags=["health"])
    def health() -> HealthResponse:
        return HealthResponse(status="ok")

    @app.get(
        "/api/v1/catalog",
        tags=["catalog"],
        response_model=Catalog,
        response_model_exclude_unset=True,
        responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"model": ErrorResponse}},
    )
    def get_catalog() -> Catalog:
        try:
            return load_catalog(settings.catalog_path)
        except CatalogUnavailableError:
            # Details (paths, validation errors) go to the server log, not to clients.
            logger.exception("Catalog unavailable")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=CATALOG_UNAVAILABLE
            ) from None

    return app


app = create_app()
