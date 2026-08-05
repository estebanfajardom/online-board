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

### Fixed
- El bucket S3-compatible (MinIO) se creaba sin policy de lectura pública, así que las imágenes servidas al frontend devolvían 403. Ahora `ensureBucketExists()` aplica una policy de `GetObject` público al arrancar el backend.
- `rotationService.start()` se llamaba antes de confirmar que `httpServer.listen()` bindeó el puerto. Si dos instancias del backend competían por el mismo puerto, la que perdía el bind igual quedaba corriendo el ciclo de rotación como proceso "zombie", consumiendo imágenes de la cola compartida en Redis sin servir nada. Ahora el worker solo arranca tras confirmar el bind exitoso del servidor HTTP.
- El loop periodico del worker ahora captura y loguea fallos async de `checkSlots()` en lugar de dejarlos como promesas rechazadas sin manejar.
- Las pruebas de reacciones y countdown quedaron alineadas con el comportamiento real del limite por foto y el nuevo redondeo del temporizador.

### Added (dev tooling)
- `RATE_LIMIT_BYPASS_IPS`: lista de IPs exentas del límite diario de uploads, solo para pruebas locales (dejar vacío en producción).
