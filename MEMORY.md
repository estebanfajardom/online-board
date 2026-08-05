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
- Reacciones simples (like/fuego), sin registro, por sesión, con límite de
  `MAX_REACTIONS_PER_IP_PER_ITEM` por IP por foto para evitar inflar métricas.
- **Mosaico de 4 slots en paralelo**, rotando cada 2 min, con reacciones habilitadas.
- Watermark leve con el nombre del sitio (evita uso como hosting gratuito) — futuro.
- Botón de reporte visible mientras la imagen está en pantalla.
- Captcha al subir (futuro, no bloqueante para el MVP local).
- Compartir mi turno (link único mientras tu imagen está en pantalla) — futuro.

## 5. Cola y rotación (decisiones clave)

- **Cola limitada al día**, no infinita (10,000 imágenes × 2 min ≈ 14 días de espera
  mataría la propuesta). Se calcula cuánto tiempo queda en el día → eso define los
  slots disponibles.
- **Cambio de diseño (post-MVP v1)**: se pasó de mosaico de 4 slots a **1 solo
  slot dominante a pantalla completa**. Motivo: con 4 marcas/imágenes mostrándose
  a la vez, podían aparecer lado a lado contenidos en conflicto (competidores
  directos, temas sensibles chocando entre sí) — riesgo real para la propuesta
  de "publicidad". Un solo slot también es más premium para quien paga (su
  imagen monopoliza toda la atención, no comparte pantalla).
  - Para no perder capacidad diaria, la duración por imagen bajó de 2 min. Se
    probó primero en 30s (2,880 img/día, igual que los 4 slots × 2min de
    antes) y se ajustó a **40 segundos** — la diferencia de capacidad (2,160
    vs 2,880 img/día) es irrelevante a esta escala, y 40s se siente menos
    apresurado para que la imagen sea llamativa. La fórmula
    `dailyCapacity = (86400 / SLOT_DURATION_SECONDS) * SLOT_COUNT` ya estaba
    escrita de forma genérica, así que este cambio es principalmente de
    configuración (`SLOT_COUNT=1`, `SLOT_DURATION_SECONDS=40`) + ajustes de
    layout en el frontend (que asumía una grilla de 4). Es trivial volver a
    ajustar este número más adelante con datos reales de uso.
  - Con `SLOT_COUNT=1`, `MAX_PRIORITY_SLOTS_SIMULTANEOUS` deja de tener
    relevancia práctica en el mosaico (ya no hay "varios slots" que competir),
    pero se deja el mecanismo intacto por si en el futuro se reintroduce más de
    un slot.
- Capacidad diaria: `(86400 / SLOT_DURATION_SECONDS) * SLOT_COUNT` = **2,160
  imágenes/día de capacidad total** (con la config actual: 1 slot × 40s). Se
  resetea a las 00:00.
- El contador debe mostrar: imágenes en cola + slots libres restantes hoy.
- **Cola como Redis sorted set**: `score = timestamp_llegada - (prioridad_pagada * PESO_GRANDE)`.
  Prioridad ≥1 siempre queda antes que las gratuitas, sin importar cuándo llegaron;
  dentro del mismo nivel de prioridad, desempata FIFO por timestamp.
- **Tope de slots de pago simultáneos en el mosaico** (ej. máx. 2 de 4): evita que un
  solo comprador monopolice el mosaico. Configurable por env var.
- Motor de rotación: un solo worker con lock (evita doble avance si se escala a
  varios procesos). Notifica a todos los clientes conectados vía WebSocket
  (Socket.IO), no polling.
  - **Corrección importante (post-MVP v1)**: cada slot tiene su **propio
    temporizador independiente** (`expiresAt` individual), NO un tick global que
    limpia y rellena los 4 slots a la vez. Cuando el tiempo de un slot puntual se
    cumple, SOLO ese slot se libera y se rellena con el siguiente ítem de la cola
    (si hay); los demás slots siguen su propio conteo sin verse afectados. Un slot
    vacío (sin nada esperando en cola) se rellena apenas entra algo nuevo, sin
    esperar a un ciclo global. Esto evita el efecto "los 4 cambian de golpe" y que
    una imagen recién subida quede esperando un ciclo completo en vez de ocupar un
    slot libre de inmediato.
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

- **Ramas (actualizado)**: se dejó de usar una rama `develop` permanente. El
  flujo ahora es `main` (estable) + una rama de feature por cada tanda de
  trabajo (ej. `feature/nombre-corto`), creada desde `main` y borrada (local y
  remota) después de mergear vía PR. Nunca commits directos a `main`.
- **Revisión**: CodeRabbit revisa cada PR contra `main`. Antes de mergear
  cualquier cosa: `/code-review` y `/security-review` obligatorios.
- **Pruebas unitarias**: obligatorias para lógica de negocio (scoring de cola,
  cálculo de capacidad diaria, pipeline de compresión, moderación mock, motor de
  rotación).
- **Git**: Claude solo sugiere los comandos (add/commit/pull/push) — el usuario los
  ejecuta manualmente, no se automatiza.
- **División de trabajo**: Codex escribe el código (prompts detallados que arma
  Claude); Claude planea, revisa y verifica, y hace ajustes menores puntuales.
- Estas reglas se van puliendo a medida que avanza el proyecto — cualquier cambio
  a esta sección se anota también en el CHANGELOG.

## 10. Diseño de interfaz (UI/UX) — decisiones v1 (actualizado en v2, ver §5)

- **Tema oscuro** (fondo casi negro), no claro. La imagen es la protagonista.
- **Un slot dominante ocupa toda la pantalla disponible** (ver §5 — se pasó de
  mosaico de 4 a 1 solo slot). La imagen se muestra **completa, sin recortar**
  (`object-fit: contain`, con fondo negro rellenando el espacio sobrante) — NO
  `object-fit: cover`, que recorta partes de la imagen para llenar el
  contenedor. Título/descripción/reacciones/reporte se muestran como una capa
  compacta superpuesta (ej. franja inferior con gradiente sobre la imagen), no
  como bloques de texto grandes que le quiten espacio a la imagen.
- **Estadísticas (cola, capacidad, slot) como HUD de telemetría**: una franja
  fina y discreta (arriba o en una esquina), tipografía pequeña, que no compita
  visualmente con la imagen.
- **Upload como botón flotante** (ej. "+" en una esquina) que abre un formulario
  **superpuesto** (modal/overlay con fondo oscurecido), no un panel fijo que
  ocupa espacio permanente en la pantalla.
- **Responsive**: resolución mínima soportada 1366×768, adaptando hacia arriba
  según el tamaño real de pantalla detectado (layout fluido, tipografía con
  `clamp()`, sin scroll horizontal).
- **Navegación vertical en el espacio libre a la derecha** (post-MVP v1): con
  el slot único centrado, queda espacio libre a los lados en pantallas anchas.
  Se aprovecha con una barra de navegación vertical persistente (no un
  mosaico ni una landing separada) con secciones: **Inicio** (el tablero
  actual), **Cómo funciona** (explicación estática de la mecánica), y
  (agregado en la iteración de cuentas) **Iniciar sesión/Registrarse** o
  **Mi cuenta/Dashboard** según el estado de sesión.

## 11. Sistema de cuentas (agregado post-MVP v1, sin pagos todavía)

- **Registro simple**: nickname + correo + contraseña. Sin verificación de
  email (no hay servicio de email configurado todavía) — la contraseña sí se
  hashea (bcrypt), pero no hay reset de contraseña ni 2FA en esta iteración.
- **Sesión**: token (JWT) guardado en el navegador, enviado en el header
  `Authorization` en requests protegidos. Nada de cookies/servidor de
  sesiones por ahora.
- **Postgres pasa a usarse de verdad** (venía corriendo en Docker Compose sin
  ningún uso desde el MVP inicial). Se usa Prisma como ORM (consistente con
  otros proyectos propios). Tablas: `User` (id, nickname único, email único,
  passwordHash, createdAt) y un registro histórico de subidas (`UploadRecord`
  o similar: id, userId nullable, título, descripción, reacciones finales,
  vistas totales, timestamps de subida/expiración).
- **Las subidas anónimas se mantienen** — loguearse es opcional. Si el
  usuario está logueado al subir, su imagen queda asociada a su cuenta para
  que aparezca en su dashboard; si no, sigue funcionando igual que hoy (sin
  cuenta, sin historial).
- **Persistencia del historial**: como las imágenes se borran del storage al
  salir de pantalla (diseño original, ver §5), el historial que se guarda en
  Postgres es solo metadata (título, descripción, contadores finales), nunca
  el archivo de la imagen. El registro se escribe en el momento en que el
  item sale del slot (expira o se elimina por reporte), no antes.
- **"Vistas totales"**: se define como el conteo acumulado de conexiones
  (viewers) distintas que estuvieron mirando esa imagen mientras estaba en
  pantalla — no el pico de espectadores concurrentes (`concurrentViewers`,
  que ya existía para otro propósito y se mantiene aparte).
- **Dashboard del usuario**: lista de sus subidas pasadas con título,
  descripción, reacciones (like/fire) y vistas totales. Sin filtros ni
  paginación todavía (agregar solo si hace falta).
- **Explícitamente NO en esta iteración**: pagos, prioridad real, upgrade de
  cuenta, recuperación de contraseña, verificación de email.

## 12. Pendientes / próximos temas

- Si más adelante se quiere volver a más de un slot simultáneo (más capacidad
  de exhibición), evaluar categorías/canales (§4) primero para evitar el
  problema de marcas/contenido conflictivo lado a lado que motivó el cambio a
  slot único (§5).
- Validación de demanda real (buscar comunidades/foros donde la gente ya pague por
  exposición similar) — sigue pendiente, recomendado hacer antes de invertir mucho
  más tiempo de desarrollo.
- Diseño de UI/wireframe del tablero completo.
- Definir el proveedor real de moderación a conectar cuando se pase de mock a real.
- Definir passarela de pago cuando se implemente monetización real.
