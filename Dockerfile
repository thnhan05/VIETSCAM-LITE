# VIETSCAM-LITE Multi-stage Production Dockerfile
# Works on Render, Railway, Fly.io, Hugging Face Spaces, Koyeb & Docker

FROM node:20-slim AS frontend-build

WORKDIR /build
COPY demo/frontend/package.json demo/frontend/package-lock.json* ./
RUN npm install --production=false
COPY demo/frontend/ .
RUN npm run build

# --- Python runtime ---
FROM python:3.11-slim

RUN apt-get update && \
    apt-get install -y --no-install-recommends libsodium-dev && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY sentinel_edge/ sentinel_edge/
COPY hub/ hub/
COPY federated/ federated/
COPY models/ models/
COPY demo/backend/ demo/backend/
COPY deploy_server.py .

COPY --from=frontend-build /build/dist /app/static

ENV PYTHONUNBUFFERED=1
ENV PORT=7860
EXPOSE 7860

CMD ["sh", "-c", "python -m uvicorn deploy_server:app --host 0.0.0.0 --port ${PORT:-7860}"]
