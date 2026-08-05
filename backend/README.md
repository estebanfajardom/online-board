# Backend

API REST + Socket.IO del MVP de Online Board.

## Requisitos

- Node.js 20+
- Redis, MinIO y Postgres levantados con el `docker-compose.yml` de la raiz
- Copiar la raiz `.env.example` a `backend/.env`
- Correr `npx prisma migrate deploy` dentro de `backend/` para crear las tablas de cuentas e historial

## Variables usadas

El backend lee estas variables desde `backend/.env`:

- `PORT`
- `REDIS_URL`
- `DATABASE_URL`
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
- `MAX_REACTIONS_PER_IP_PER_ITEM`
- `MAX_UPLOAD_SIZE_MB`
- `MODERATION_PROVIDER`
- `REPORT_THRESHOLD`
- `ROTATION_CHECK_INTERVAL_MS`
- `ROTATION_LOCK_TTL_MS`
- `CORS_ORIGIN` (opcional)
  En `production` pasa a ser obligatorio.
- `JWT_SECRET`
- `JWT_EXPIRES_IN`

## Scripts

- `npm run dev`: inicia API + Socket.IO + worker de rotacion
- `npm run build`: compila TypeScript
- `npm start`: ejecuta la build compilada
- `npm test`: corre Vitest
- `npm run prisma:generate`: genera el cliente de Prisma
- `npm run prisma:migrate`: crea/aplica la migracion local en desarrollo

## Notas del MVP

- Al arrancar, el backend verifica si el bucket configurado existe y lo crea si hace falta.
- La rotacion corre dentro del mismo proceso Node. No hace falta un worker separado para este prototipo local.
- Cada slot rota de forma independiente con `expiresAt` propio; un loop corto revisa expiraciones y rellena slots vacios apenas hay cola.
- Si `NODE_ENV=production`, el backend exige `CORS_ORIGIN` antes de arrancar.
- La moderacion real no existe todavia; `MODERATION_PROVIDER=mock` habilita el flujo simulado pedido en `MEMORY.md`.
- Prisma usa el Postgres del `docker-compose.yml` para `User` y `UploadRecord`.
- Las subidas pueden seguir siendo anonimas; si llega un `Authorization: Bearer <token>` valido en `POST /api/images`, el upload queda asociado a la cuenta para que luego aparezca en `GET /api/me/uploads`.
