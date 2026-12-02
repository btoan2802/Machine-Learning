@echo off
chcp 65001 >nul
title Cai dat moi truong - Chi Gian Van Kiem
cd /d "%~dp0"

set "AUTO_MODE=0"
if /i "%~1"=="--auto" set "AUTO_MODE=1"

echo ========================================================
echo       CAI DAT MOI TRUONG TU DONG - CHI GIAN VAN KIEM
echo ========================================================
echo.

REM Bo sung duong dan Node.js mac dinh neu PATH chua cap nhat
call :RefreshNodePath

echo [1/3] Dang kiem tra Node.js...
where node >nul 2>&1
if errorlevel 1 goto :InstallNode

for /f "delims=" %%v in ('node -v 2^>nul') do set "NODE_VER=%%v"
echo       Da tim thay Node.js %NODE_VER%

REM Kiem tra phien ban Node.js theo yeu cau cua Vite 7 (^20.19.0 hoac >=22.12.0)
node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit((a>22)||(a===22&&b>=12)||(a===20&&b>=19)?0:1)" >nul 2>&1
if errorlevel 1 goto :UpgradeNode
echo       Phien ban Node.js tuong thich.
echo.
goto :InstallDeps

:InstallNode
echo       Chua cai dat Node.js tren may tinh nay.
where winget >nul 2>&1
if errorlevel 1 goto :ManualNodeInstall

echo       Dang tu dong tai va cai dat Node.js LTS qua winget...
echo       (Neu hien bang hoi quyen Admin / UAC, vui long bam Yes)
echo.
winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
call :RefreshNodePath

where node >nul 2>&1
if errorlevel 1 goto :ManualNodeInstall

for /f "delims=" %%v in ('node -v 2^>nul') do set "NODE_VER=%%v"
echo       Da cai dat thanh cong Node.js %NODE_VER%
echo.
goto :InstallDeps

:UpgradeNode
echo       [CANH BAO] Node.js %NODE_VER% da cu. Project can Node.js ^>= 20.19 hoac ^>= 22.12.
where winget >nul 2>&1
if errorlevel 1 goto :ManualNodeInstall

echo       Dang tu dong nang cap Node.js LTS qua winget...
echo.
winget upgrade --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
if errorlevel 1 (
  winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
)
call :RefreshNodePath

node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit((a>22)||(a===22&&b>=12)||(a===20&&b>=19)?0:1)" >nul 2>&1
if errorlevel 1 goto :ManualNodeInstall

for /f "delims=" %%v in ('node -v 2^>nul') do set "NODE_VER=%%v"
echo       Da nang cap thanh cong len Node.js %NODE_VER%
echo.
goto :InstallDeps

:ManualNodeInstall
echo.
echo [!] Khong the tu dong cai dat Node.js.
echo     Vui long cai thu cong rat don gian theo 3 buoc:
echo     1. Trinh duyet se mo trang https://nodejs.org/
echo     2. Tai ban LTS (nut xanh ben trai) va cai dat (bam Next lien tuc).
echo     3. Cai xong, dong cua so nay va chay lai file setup.bat.
echo.
start "" "https://nodejs.org/"
pause
exit /b 1

:InstallDeps
echo [2/3] Dang kiem tra npm...
where npm >nul 2>&1
if errorlevel 1 (
  echo [LOI] Khong tim thay lenh npm. Vui long khoi dong lai cua so va chay lai setup.bat.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('call npm -v 2^>nul') do set "NPM_VER=%%v"
echo       Da san sang npm v%NPM_VER%
echo.

echo [3/3] Dang cai dat thu vien cho project (chi can mang lan dau)...
echo       Vui long doi 1-2 phut...
echo.
REM Bo qua tai file nhi phan Electron (~120MB) vi chi chay localhost tren trinh duyet
set "ELECTRON_SKIP_BINARY_DOWNLOAD=1"
call npm install
if errorlevel 1 (
  echo.
  echo [LOI] Cai dat thu vien that bai!
  echo       Vui long kiem tra ket noi mang Internet roi chay lai setup.bat.
  echo.
  pause
  exit /b 1
)

echo.
echo ========================================================
echo   CAI DAT HOAN TAT!
echo   Bay gio ban chi can nhap dup vao file "run.bat" de chay.
echo ========================================================
echo.
if "%AUTO_MODE%"=="0" pause
exit /b 0

:RefreshNodePath
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
if exist "%APPDATA%\npm" set "PATH=%APPDATA%\npm;%PATH%"
exit /b 0
