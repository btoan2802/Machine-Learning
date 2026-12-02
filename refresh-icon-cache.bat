@echo off
REM Lam moi bo nho dem bieu tuong Windows (Icon Cache)
REM Cach chay: Chuot phai -> Run as administrator
chcp 65001 >nul
echo ========================================
echo   Lam moi bo nho dem Icon Windows
echo ========================================
echo.

echo [1/3] Dang dong Windows Explorer...
taskkill /f /im explorer.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/3] Dang xoa bo nho dem Icon...
del /f /q "%LOCALAPPDATA%\IconCache.db" >nul 2>&1
del /f /q "%LOCALAPPDATA%\Microsoft\Windows\Explorer\iconcache_*.db" >nul 2>&1
echo      Da xoa xong.

echo [3/3] Dang khoi dong lai Windows Explorer...
start explorer.exe
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo   Hoan tat! Bieu tuong da duoc lam moi.
echo   Neu chua cap nhat, hay nhan F5.
echo ========================================
pause
