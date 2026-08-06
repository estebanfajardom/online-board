# Frontend

Cliente React + Vite del MVP de Online Board.

## Requisitos

- Node.js 20+
- Backend corriendo en `http://localhost:4000`
- Copiar la raiz `.env.example` a `frontend/.env`

## Variables usadas

- `VITE_API_URL`
- `VITE_WS_URL`
- `VITE_SLOT_COUNT`
- `VITE_SLOT_DURATION_SECONDS`
- `VITE_MAX_UPLOAD_SIZE_MB`

## Scripts

- `npm run dev`: inicia Vite
- `npm run build`: compila TypeScript y genera la build
- `npm run preview`: sirve la build localmente
- `npm test`: corre Vitest + Testing Library

## Notas del MVP

- El tablero hace una carga inicial por REST y luego se mantiene sincronizado por Socket.IO.
- La UI usa tema oscuro, HUD de telemetria, routing con `react-router-dom` y un boton flotante que abre el upload dentro de un modal.
- La vista actual prioriza un unico slot dominante con imagen completa (`object-fit: contain`) sobre fondo oscuro.
- La validacion del formulario se hace en cliente para UX, pero la validacion real vive tambien en el backend.
- `AuthContext` guarda token + usuario en `localStorage`; si hay sesion, el upload manda `Authorization` y la app habilita el dashboard `/mi-cuenta`.
