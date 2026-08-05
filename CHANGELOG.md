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
