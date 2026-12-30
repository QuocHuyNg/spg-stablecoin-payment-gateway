@echo off
title SPG - Tat du an & Xoa chay ngam
pushd "%~dp0"

echo ============================================================
echo   SPG - Dang tat toan bo container va xoa tien trinh ngam...
echo ============================================================
echo.

docker compose down --remove-orphans

echo.
echo Dang kiem tra va tat cac tien trinh chiem cong 3000, 3001, 3002, 4000, 4100 (neu co)...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 3000,3001,3002,4000,4100 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 4 } | ForEach-Object { try { Stop-Process -Id $_ -Force -ErrorAction Stop; Write-Host ('Da tat PID ' + $_) } catch {} }"

echo.
echo Trang thai container SPG hien tai:
docker ps -a --filter "name=spg-"
echo.
echo [HOAN TAT] Da tat du an va xoa sach chay ngam!
popd
echo.
pause
