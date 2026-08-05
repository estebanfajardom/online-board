# Backend

API REST + Socket.IO del MVP de Online Board.

## Requisitos

- Node.js 20+
- Redis, MinIO y Postgres levantados con el `docker-compose.yml` de la raiz
- Copiar la raiz `.env.example` a `backend/.env`

## Variables usadas

El backend lee estas variables desde `backend/.env`:

- `PORT`
- `REDIS_URL`
- `S3_ENDPOINT`
- `S3_REGION`
- `S3_ACCESS_KEY_ID`
- `S3_SECRET_ACCESS_KEY`
- `S3_BUCKET`
- `S3_FORCE_PATH_STYLE`
- `SLOT_COUNT`
- `SLOT_DURATION_SECONDS`
- `MAX_PRIORITY_SLOTS_SIMULTANEOUS`
- `DAILY_CAPACITY_RESET_TIMEZONE`
- `FREE_UPLOADS_PER_IP_PER_DAY`
- `MAX_UPLOAD_SIZE_MB`
- `MODERATION_PROVIDER`
- `REPORT_THRESHOLD`
- `ROTATION_LOCK_TTL_MS`
- `CORS_ORIGIN` (opcional)

## Scripts

- `npm run dev`: inicia API + Socket.IO + worker de rotacion
- `npm run build`: compila TypeScript
- `npm start`: ejecuta la build compilada
- `npm test`: corre Vitest

## Notas del MVP

- Al arrancar, el backend verifica si el bucket configurado existe y lo crea si hace falta.
- La rotacion corre dentro del mismo proceso Node. No hace falta un worker separado para este prototipo local.
- La moderacion real no existe todavia; `MODERATION_PROVIDER=mock` habilita el flujo simulado pedido en `MEMORY.md`.
