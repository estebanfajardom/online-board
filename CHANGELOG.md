# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Unreleased]

### Added
- Estructura inicial del repo (`backend/`, `frontend/`, `docs/`).
- `MEMORY.md` con el contexto completo del proyecto y reglas de trabajo.
- `docker-compose.yml` con infraestructura local (Redis, MinIO, Postgres).
- Backend Node.js + TypeScript con API REST en Express, Socket.IO, cola diaria en Redis, moderacion mock pluggable, uploads comprimidos con `sharp`, storage S3-compatible sobre MinIO y worker de rotacion con lock.
- Frontend React + Vite + TailwindCSS con mosaico en vivo, contador de cola/capacidad, formulario de upload, reacciones y reporte de imagen.
- Suite de pruebas con Vitest en backend y frontend para scoring de cola, capacidad diaria, moderacion mock, seleccion de slots, validacion de upload y renderizado basico del tablero.
- `backend/README.md` y `frontend/README.md` con instrucciones de uso local y scripts disponibles.
- Sistema de cuentas opcional con Prisma + Postgres real: registro, login con JWT y dashboard de historial para uploads asociados a usuario.
- Navegacion persistente en el frontend con `react-router-dom`, barra lateral en desktop y rutas nuevas para `Como funciona`, `Login`, `Registro` y `Mi cuenta`.
- Persistencia historica de uploads autenticados en Postgres (`UploadRecord`) al salir del slot, incluyendo likes, fire, vistas totales y timestamps finales.

### Changed
- Motor de rotacion del backend migrado de tick global a expiracion independiente por slot, con relleno inmediato de slots vacios y chequeo frecuente protegido por lock en Redis.
- Tablero del frontend rediseñado a tema oscuro con mosaico dominante, overlay compacto sobre cada imagen, HUD de telemetria discreto y upload en modal activado por boton flotante.
- Pruebas ampliadas para cubrir expiracion por slot, relleno inmediato de huecos, preservacion de slots no vencidos y apertura del modal de upload en frontend.
- Configuracion del producto ajustada a 1 solo slot dominante con duracion de 40 segundos por imagen (capacidad diaria resultante: 2,160 imagenes/dia).
- La barra superior (HUD) ya no muestra el contador de slots, ahora que solo hay uno.
- El slot principal del frontend ahora muestra la imagen completa con `object-fit: contain` y fondo oscuro de relleno, en lugar de recortarla con `cover`.
- El slot principal del frontend reemplazo el overlay inferior por un panel lateral separado para no tapar contenido real de la imagen, y ahora muestra un countdown en vivo calculado en cliente con `expiresAt`.
- Las reacciones en vivo ahora tienen un tope combinado por IP y por foto (`MAX_REACTIONS_PER_IP_PER_ITEM`), con rechazo explícito por socket cuando se alcanza el límite.
- Se endurecio el backend de reacciones: validacion runtime del payload de Socket.IO, manejo explicito de errores async y contador atomico por IP+foto para evitar carreras.
- Los defaults de configuracion del backend ahora reflejan el modelo actual de 1 slot / 40 segundos, y `CORS_ORIGIN` pasa a ser obligatorio en produccion.
- Se limpio `backend/tests/` de artefactos `.js` compilados y se amplio la suite con casos de concurrencia en reacciones y uploads exitosos con y sin bypass de rate limit.
- El worker de rotacion ahora usa un lock distribuido con token de propiedad y liberacion segura, tambien al retirar items reportados, para evitar que una instancia libere el lock de otra por error.
- Las reacciones en vivo ahora validan que el slot siga apuntando al mismo `itemId` despues del roundtrip a Redis, evitando sumar likes/fire a una imagen distinta si la rotacion cambia justo en ese intervalo.
- El orden interno de slots del tablero ahora es numerico (`slot-2` antes de `slot-10`) y el countdown visual redondea hacia arriba para no mostrar expiracion anticipada.
- `POST /api/images` ahora acepta `Authorization` opcional: si el token es valido, la subida queda ligada al `userId`; si falta o es invalido, sigue siendo anonima.
- El contador de visualizaciones ahora diferencia `concurrentViewers` de `totalViews`, acumulando vistas nuevas por item activo para poder persistirlas luego en el dashboard.
- El frontend ya no es una sola vista: el tablero vive en `HomePage` y el layout persistente muestra navegacion/contexto de sesion sin romper el flujo del slot dominante.

### Fixed
- El bucket S3-compatible (MinIO) se creaba sin policy de lectura pública, así que las imágenes servidas al frontend devolvían 403. Ahora `ensureBucketExists()` aplica una policy de `GetObject` público al arrancar el backend.
- `rotationService.start()` se llamaba antes de confirmar que `httpServer.listen()` bindeó el puerto. Si dos instancias del backend competían por el mismo puerto, la que perdía el bind igual quedaba corriendo el ciclo de rotación como proceso "zombie", consumiendo imágenes de la cola compartida en Redis sin servir nada. Ahora el worker solo arranca tras confirmar el bind exitoso del servidor HTTP.
- El loop periodico del worker ahora captura y loguea fallos async de `checkSlots()` en lugar de dejarlos como promesas rechazadas sin manejar.
- Las pruebas de reacciones y countdown quedaron alineadas con el comportamiento real del limite por foto y el nuevo redondeo del temporizador.
- La suite ahora cubre auth, rutas protegidas, upload asociado por token y persistencia del historial al salir del slot, para que la primera iteracion con Postgres no quede sin red de seguridad.
- La expiracion de slots ahora maneja fallos locales de Prisma/S3 por slot, loguea `itemId`/`slotId` y no aborta el resto del ciclo de rotacion.
- El registro de cuentas ahora normaliza nicknames a minusculas, responde conflictos con un mensaje generico y traduce constraints `P2002` de Prisma a 409 controlado.
- El frontend valida la sesion persistida antes de aceptarla, protege rutas con usuario y token, y muestra en login el mensaje de exito posterior al registro.
- El historial de uploads ahora devuelve solo los campos consumidos por el dashboard, evitando exponer columnas internas nuevas por accidente.
- El copy de `Como funciona` toma la duracion del slot desde `VITE_SLOT_DURATION_SECONDS` en vez de hardcodear el valor.
- El frontend ahora anuncia mensajes de login para lectores de pantalla, devuelve el foco al boton que abrio el modal de upload y endurece `localStorage`/fetch JSON para no romperse ante storage bloqueado o respuestas no JSON.
- El sidebar desktop y sus offsets ahora comparten una sola variable CSS para el ancho, evitando desincronias entre navegacion y contenido.
- El login del backend ahora ejecuta `bcrypt.compare` tambien cuando el email no existe, reduciendo la enumeracion de usuarios por timing.

### Added (dev tooling)
- `RATE_LIMIT_BYPASS_IPS`: lista de IPs exentas del límite diario de uploads, solo para pruebas locales (dejar vacío en producción).
