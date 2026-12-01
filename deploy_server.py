"""VIETSCAM-LITE Production Deployment Server.

Serves the FastAPI fraud-detection backend (/api/*, /ws/*), Federated Hub (/hub/*),
and built React SPA frontend (/) from a single unified ASGI process.
Supports Render, Railway, Fly.io, Hugging Face Spaces, Koyeb, and Docker.
"""

import os
import sys
from pathlib import Path

os.environ.setdefault("DISABLE_MAIN_SPA_FALLBACK", "1")
sys.path.insert(0, str(Path(__file__).resolve().parent))

import uvicorn
from fastapi import HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from demo.backend.main import app
from hub.server import app as hub_app

# Mount federated learning hub under /hub
app.mount("/hub", hub_app)

# Locate built React static bundle (prefer /static, fallback to demo/frontend/dist)
_ROOT = Path(__file__).resolve().parent
static_dir = _ROOT / "static"
if not static_dir.exists():
    static_dir = _ROOT / "demo" / "frontend" / "dist"

if static_dir.exists():
    assets_dir = static_dir / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/", include_in_schema=False)
    async def serve_index() -> FileResponse:
        return FileResponse(
            str(static_dir / "index.html"),
            headers={"Cache-Control": "no-cache, no-store, must-revalidate"},
        )

    @app.get("/{path:path}", include_in_schema=False)
    async def serve_spa(path: str) -> FileResponse:
        if path.startswith(("api/", "ws/", "hub/", "docs", "openapi.json", "redoc")):
            raise HTTPException(status_code=404, detail="Not Found")
        file_path = (static_dir / path).resolve()
        try:
            file_path.relative_to(static_dir.resolve())
        except ValueError:
            raise HTTPException(status_code=403, detail="Forbidden")
        if file_path.is_file():
            return FileResponse(str(file_path))
        return FileResponse(str(static_dir / "index.html"))


port = int(os.environ.get("PORT", 8000))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=port)
