# Catalog API (optional)

A read-only FastAPI service that serves the canonical catalog from `../shared/catalog.json`.
The frontend works without it. When `VITE_API_BASE_URL` is set, it fetches the catalog from
here and falls back to its bundled copy if the API fails.

## Endpoints

| Method | Path              | Response                                                      |
| ------ | ----------------- | ------------------------------------------------------------- |
| GET    | `/health`         | `200 {"status": "ok"}`                                        |
| GET    | `/api/v1/catalog` | `200` with the canonical catalog JSON (same contract as the frontend Zod schema); `503 {"detail": "..."}` if the catalog file is missing, malformed or invalid |
| GET    | `/docs`, `/openapi.json` | Generated OpenAPI documentation                        |

## Commands (from the repository root)

```sh
npm run setup:api     # create backend/.venv (Python 3.12 or 3.13) and install requirements-dev.txt
npm run dev:api       # API on http://127.0.0.1:8000 with auto-reload
npm run dev:full      # API + Vite dev server, frontend pointed at the API
npm run test:api      # pytest
npm run lint:api      # ruff check + ruff format --check
npm run format:api    # ruff format + ruff check --fix
```

`setup:api` uses `$PYTHON` if set, otherwise Python 3.12 (`py -3.12` / `python3.12`), then 3.13.
Nothing is installed outside `backend/.venv`. CI runs 3.12; 3.13 was verified locally with the
same pins (pytest, Ruff, a live server smoke test). Python 3.14+ is not supported yet.

## Configuration

Settings come from environment variables, or from an optional `backend/.env` (see
`.env.example`). Real environment variables take precedence over the file.

- `CORS_ORIGINS`: comma-separated origins allowed to call the API. Defaults to the Vite dev
  origins `http://localhost:5173` and `http://127.0.0.1:5173`. A wildcard is rejected.
- `CATALOG_PATH`: catalog file, relative to `backend/`. Defaults to `../shared/catalog.json`.

## Layout

```text
app/settings.py   environment settings (CORS origins, catalog path)
app/schemas.py    Pydantic contract mirroring the frontend Zod schema
app/catalog.py    load + validate the catalog file (cached until the file changes)
app/main.py       FastAPI app factory, CORS, routes
tests/            pytest suite
```
