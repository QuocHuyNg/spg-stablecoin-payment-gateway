@echo off
title SPG - Khoi chay nhanh (5 giay)
pushd "%~dp0"

echo ============================================================
echo   SPG - Stablecoin Payment Gateway (Ethereum Sepolia)
echo   Dang khoi chay nhanh 10 container (khong build lai)...
echo ============================================================
echo.

set COMPOSE_BAKE=false
docker compose up -d
if errorlevel 1 (
  echo.
  echo [LOI] Khong the khoi chay Docker Compose. Hay kiem tra Docker Desktop da mo chua!
  popd
  pause
  exit /b 1
)

echo.
echo [1/2] Dang dong bo Prisma Schema...
docker compose exec -T api npx prisma db push --schema=prisma/schema.prisma

echo.
echo [2/2] Dang dong bo Seed & dia chi vi HD tu Signer...
docker compose exec -T signer node prisma/seed.mjs

echo.
echo ============================================================
echo   DU AN DA SAN SANG!
echo   - Shop A (TechGear VN):     http://localhost:3001
echo   - Shop B (FashionHub):      http://localhost:3002
echo   - Merchant Dashboard:       http://localhost:3000/merchant
echo   - Gateway Admin Console:    http://localhost:3000/admin
echo ============================================================
echo.
docker compose ps
popd
echo.
pause
