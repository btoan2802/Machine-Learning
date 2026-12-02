@echo off
chcp 65001 >nul
title Chi Gian Van Kiem - Localhost
cd /d "%~dp0"

REM Bo sung duong dan Node.js mac dinh neu PATH chua cap nhat
call :RefreshNodePath

REM Kiem tra Node.js va node_modules - neu chua co thi tu dong chay setup.bat
set "NEED_SETUP=0"
where node >nul 2>&1
if errorlevel 1 set "NEED_SETUP=1"
if not exist "node_modules\.bin\vite.cmd" set "NEED_SETUP=1"

if "%NEED_SETUP%"=="0" goto :StartServer

echo Chua cai dat moi truong hoac thu vien. Dang tu dong chay setup.bat...
echo.
call "%~dp0setup.bat" --auto
if errorlevel 1 exit /b 1
call :RefreshNodePath

:StartServer
echo ========================================================
echo               CHI GIAN VAN KIEM - DANG KHOI DONG
echo ========================================================
echo.
echo  - Trinh duyet se tu dong mo tai: http://localhost:5173
echo  - Vui long cho phep quyen Camera (Allow) khi trinh duyet hoi.
echo  - Nhan phim Tab tren trinh duyet de mo bang cau hinh.
echo  - GIU NGUYEN cua so nay khi dang choi. Dong cua so de tat.
echo.
echo ========================================================
echo.

call npm run dev -- --open
if errorlevel 1 goto :RunError
exit /b 0

:RunError
echo.
echo [LOI] Khong the khoi dong server!
echo       Thu chay lai file setup.bat de cai lai thu vien.
echo.
pause
exit /b 1

:RefreshNodePath
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
if exist "%APPDATA%\npm" set "PATH=%APPDATA%\npm;%PATH%"
exit /b 0
