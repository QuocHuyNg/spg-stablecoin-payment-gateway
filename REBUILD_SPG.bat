@echo off
title SPG - Build lai code & Khoi chay
pushd "%~dp0"

echo ============================================================
echo   SPG - Build lai image sau khi sua code & khoi chay...
echo ============================================================
echo.

set COMPOSE_BAKE=false
docker compose up -d --build
if errorlevel 1 (
  echo.
  echo [LOI] Build/khoi chay that bai!
  popd
  pause
  exit /b 1
)

docker compose exec -T api npx prisma db push --schema=prisma/schema.prisma
docker compose exec -T signer node prisma/seed.mjs
docker compose ps
popd
echo.
pause

