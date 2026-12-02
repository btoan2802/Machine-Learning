@echo off
chcp 65001 >nul
REM Chi Gian Van Kiem - Script dong goi ung dung Windows (Electron)
cd /d "%~dp0"

echo === Build Vite ===
call npm run build || exit /b 1
echo.

echo === Dong goi ban cai dat Windows ===
call npx electron-builder --win --config.npmRebuild=false || exit /b 1
echo.

echo === Don dep file tam ===
if exist "release\builder-debug.yml" del "release\builder-debug.yml"
if exist "release\latest.yml" del "release\latest.yml"
for %%f in ("release\*.blockmap") do del "%%f"
echo Da don dep xong cac file metadata tam thoi.
echo.

echo === Hoan tat ===
dir release\
pause
