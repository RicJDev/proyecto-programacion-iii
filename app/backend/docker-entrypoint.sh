#!/bin/sh
set -e

echo "Sincronizando esquema de base de datos..."
tries=0
until pnpm exec prisma db push; do
  tries=$((tries + 1))
  if [ "$tries" -ge 10 ]; then
    echo "No se pudo conectar a la base de datos tras $tries intentos." >&2
    exit 1
  fi
  echo "Base de datos no disponible, reintentando en 3s ($tries/10)..."
  sleep 3
done

echo "Cargando datos esenciales..."
pnpm exec prisma db seed

echo "Iniciando backend..."
exec node dist/index.js
