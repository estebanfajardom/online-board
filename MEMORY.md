# MEMORY — Proyecto Online Board (imágenes rotativas)

> Este archivo es la memoria viva del proyecto. Se actualiza a medida que avanzamos.
> Cambios funcionales/técnicos concretos van en [CHANGELOG.md](./CHANGELOG.md), no acá.
> Acá va: la idea, decisiones tomadas y por qué, reglas de trabajo del equipo.

## 1. Idea base

Página web donde cualquier persona sube una imagen gratis, sin registro (máx. 10/día
por IP), con título y descripción. La imagen se muestra en un **mosaico de 4 slots**
en paralelo durante 2 minutos y luego se borra del servidor, entrando la siguiente
imagen en cola. Monetización: Google Ads + pagos opcionales (más intentos, prioridad
en cola, más duración).

Investigación previa: no existe nada idéntico. Lo más parecido es Million Dollar
Homepage (pixeles fijos, sin cola/rotación) y Time Square Billboard (pago desde el
inicio, pantalla física). El hueco es la combinación: gratis + límite por IP + cola
pública + pago para extender/priorizar.

## 2. Riesgos identificados

1. **Moderación sin registro** = mayor riesgo (contenido ilegal/NSFW/spam). Moderación
   automática desde el día 1, no como parche.
2. **Valor publicitario cuestionable** sin métricas → contador de vistas en vivo por
   imagen.
3. **Pago que compite con lo gratis**: si el pago satura la cola, lo gratis se siente
   invisible → **tope de slots de pago simultáneos** en el mosaico (ver §5).
4. **Rate limit por IP fácil de evadir** (VPN/proxies) → captcha + fingerprinting,
   sabiendo que nunca es 100% efectivo.
5. **Copyright/DMCA**: gente sube contenido con derechos de terceros → necesita
   proceso de takedown, no solo moderación de contenido.
6. **Abuso del botón de reporte** (censura por trolling) → threshold de N reportes
   antes de actuar automáticamente.
7. **Google AdSense es exigente con contenido de usuarios** → cola de revisión humana
   para casos ambiguos (score de moderación en zona gris), para no arriesgar la cuenta
   de Ads completa.

## 3. Modelo de monetización (multi-capa, futuro — no en el MVP)

- Gratis: 10 imágenes/día por IP.
- Impulso barato: ~$1 USD = 10 subidas extra al día.
- Prioridad de pago: saltar posiciones en la cola.
- Duración extendida: 5-10 min en vez de 2.
- Packs combinados con descuento.

**Nota MVP**: el prototipo local NO implementa cobros reales. Se dejan los campos y
la lógica de prioridad listos (ver §5) pero sin pasarela de pago.

## 4. Producto — funcionalidades

- Contador de vistas en vivo por imagen.
- Historial/estadísticas simples para quien sube.
- Categorías/canales (arte, negocios, memes, personal) — futuro, no MVP.
- Reacciones simples (like/fuego), sin registro, por sesión.
- **Mosaico de 4 slots en paralelo**, rotando cada 2 min, con reacciones habilitadas.
- Watermark leve con el nombre del sitio (evita uso como hosting gratuito) — futuro.
- Botón de reporte visible mientras la imagen está en pantalla.
- Captcha al subir (futuro, no bloqueante para el MVP local).
- Compartir mi turno (link único mientras tu imagen está en pantalla) — futuro.

## 5. Cola y rotación (decisiones clave)

- **Cola limitada al día**, no infinita (10,000 imágenes × 2 min ≈ 14 días de espera
  mataría la propuesta). Se calcula cuánto tiempo queda en el día → eso define los
  slots disponibles.
- Capacidad diaria con 4 slots × 2 min: 1,440 min ÷ 2 = 720 img/día/slot × 4 =
  **2,880 imágenes/día de capacidad total**. Se resetea a las 00:00.
- El contador debe mostrar: imágenes en cola + slots libres restantes hoy.
- **Cola como Redis sorted set**: `score = timestamp_llegada - (prioridad_pagada * PESO_GRANDE)`.
  Prioridad ≥1 siempre queda antes que las gratuitas, sin importar cuándo llegaron;
  dentro del mismo nivel de prioridad, desempata FIFO por timestamp.
- **Tope de slots de pago simultáneos en el mosaico** (ej. máx. 2 de 4): evita que un
  solo comprador monopolice el mosaico. Configurable por env var.
- Motor de rotación: un solo worker con lock (evita doble avance si se escala a
  varios procesos). Cada N segundos saca el siguiente → marca "mostrando ahora" →
  notifica a todos los clientes conectados vía WebSocket (Socket.IO), no polling.
- Borrado: al terminar el tiempo de exhibición, el worker borra el archivo del
  storage inmediatamente. TTL/lifecycle rule como respaldo (10 min) por si el
  borrado activo falla.

## 6. Almacenamiento — cálculos de referencia

- Sin compresión, cola diaria llena (2,880 × 5MB): ~14.4 GB/día (tráfico, no pico).
- Con compresión (~300KB promedio tras pipeline sharp): ~844 MB/día.
- Pico de almacenamiento real en un instante dado (peor caso, cola del día llena
  esperando comprimida): ~844 MB — prácticamente gratis en cualquier object storage.
- Conclusión: la compresión no es opcional, es lo que hace viable el storage.

## 7. Moderación de contenido (para cuando se conecte un proveedor real)

Opciones evaluadas (todas con free tier): Google Cloud Vision SafeSearch (1,000
usos/mes gratis), ModerateContent.com (>1M imágenes/mes gratis, sin cuenta cloud),
Azure AI Content Safety (5,000/mes gratis), Amazon Rekognition (5,000/mes gratis),
Sightengine (free tier + subcategorías granulares).

**Recomendación**: arrancar con Google SafeSearch o ModerateContent; migrar a
Sightengine/Azure si crece.

**Para el MVP local**: se implementa una **interfaz de moderación pluggable**, con un
proveedor "mock" (aprueba/rechaza simulado, sin llamadas reales a internet) para que
todo el flujo funcione sin necesidad de crear cuentas cloud todavía. El día que se
conecte un proveedor real, solo se agrega una implementación nueva detrás de la
misma interfaz.

## 8. Infraestructura y hosting — decisión

- **Ahora (fase local)**: todo en Docker Compose — Redis, MinIO (API compatible con
  S3/R2, para no depender de una cuenta cloud todavía) y Postgres (para más adelante,
  cuentas/stats). Backend y frontend corren con `npm run dev` en la máquina (no
  containerizados) para hot-reload rápido.
- **Después (fase deploy, al final del proyecto)**: Frontend → Vercel (conectado a
  GitHub, deploy automático en push a `main`, igual que el proyecto de la banda).
  Backend/worker/WebSocket → Railway o Render (proceso persistente 24/7, también
  conectado a GitHub). Storage → Cloudflare R2 (free tier cubre el escenario de
  pico calculado en §6). Cola/Redis → Upstash (free tier) o Redis del propio
  Railway/Render. Dominio → donde sea más barato (Hostinger solo para el dominio,
  no su plan de hosting compartido — ese plan es para WordPress/PHP, no sirve para
  un backend Node.js con procesos persistentes).
- Migrar de MinIO a R2 en producción es solo cambiar endpoint/credenciales: ambos
  hablan el protocolo S3.

## 9. Reglas de trabajo del proyecto

- **Ramas**: `main` (estable/producción) y `develop` (integración). Todo push nuevo
  va primero a `develop`, nunca directo a `main`.
- **Revisión**: CodeRabbit revisa PRs contra `develop`. Antes de mergear cualquier
  cosa: `/code-review` y `/security-review` obligatorios.
- **Pruebas unitarias**: obligatorias para lógica de negocio (scoring de cola,
  cálculo de capacidad diaria, pipeline de compresión, moderación mock, motor de
  rotación).
- **Git**: Claude solo sugiere los comandos (add/commit/pull/push) — el usuario los
  ejecuta manualmente, no se automatiza.
- **División de trabajo**: Codex escribe el código (prompts detallados que arma
  Claude); Claude planea, revisa y verifica, y hace ajustes menores puntuales.
- Estas reglas se van puliendo a medida que avanza el proyecto — cualquier cambio
  a esta sección se anota también en el CHANGELOG.

## 10. Pendientes / próximos temas

- Diseño final del mosaico de 4 slots (interacción, reacciones, transiciones).
- Validación de demanda real (buscar comunidades/foros donde la gente ya pague por
  exposición similar) — sigue pendiente, recomendado hacer antes de invertir mucho
  más tiempo de desarrollo.
- Diseño de UI/wireframe del tablero completo.
- Definir el proveedor real de moderación a conectar cuando se pase de mock a real.
- Definir passarela de pago cuando se implemente monetización real.
