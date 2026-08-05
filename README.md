# Online Board

Página de imágenes rotativas: cualquiera sube una imagen gratis (sin registro,
límite por IP), se muestra en un mosaico de 4 slots durante 2 minutos y se borra.
Contexto completo, decisiones y reglas del proyecto: ver [MEMORY.md](./MEMORY.md).
Historial de cambios: ver [CHANGELOG.md](./CHANGELOG.md).

## Estructura

```
online-board/
├── backend/     # API + worker de rotación + WebSocket (Node.js + TypeScript)
├── frontend/    # Tablero (React + Vite + TypeScript)
├── docs/        # Prompts de trabajo, notas de arquitectura
├── docker-compose.yml   # Infra local: Redis, MinIO (S3-compatible), Postgres
└── .env.example
```

## Cómo correr en local

1. `docker compose up -d` (levanta Redis, MinIO y Postgres).
2. `cp .env.example backend/.env` y `cp .env.example frontend/.env` (ajustar si hace falta).
3. `cd backend && npm install && npm run dev`
4. `cd frontend && npm install && npm run dev`

## Ramas y flujo de trabajo

- `main`: estable. `develop`: integración — todo push nuevo va acá primero.
- Antes de mergear a `main`: CodeRabbit + `/code-review` + `/security-review`.
- Ver reglas completas en [MEMORY.md §9](./MEMORY.md#9-reglas-de-trabajo-del-proyecto).
