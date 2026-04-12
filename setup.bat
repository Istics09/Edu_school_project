@echo off
chcp 65001 >nul
echo.
echo 🚀 Edupage Rendszer Telepítő
echo ==============================
echo.

REM Docker ellenőrzés
where docker >nul 2>nul
if %errorlevel% equ 0 (
    echo ✅ Docker telepítve
    echo.
    echo Docker indítása...
    docker-compose up -d
    
    if %errorlevel% equ 0 (
        echo.
        echo ✅ Sikeres telepítés!
        echo.
        echo 📍 Nyisd meg a böngészőben:
        echo    http://localhost:8080
        echo.
        echo 👤 Demo bejelentkezés:
        echo    Diák:  kovacs_janos / password
        echo    Tanár: toth_maria / password
        echo    Admin: admin / admin
        echo.
        echo ⏹️  Leállítás: docker-compose down
        pause
    ) else (
        echo ❌ Hiba történt a Docker indításakor!
        pause
    )
) else (
    REM PHP ellenőrzés
    where php >nul 2>nul
    if %errorlevel% equ 0 (
        echo ✅ PHP telepítve
        echo ⚠️  Docker nincs telepítve, PHP szervert használunk
        echo.
        echo PHP szerver indítása...
        echo.
        echo ✅ Szerver fut!
        echo.
        echo 📍 Nyisd meg a böngészőben:
        echo    http://localhost:8000
        echo.
        echo 👤 Demo bejelentkezés:
        echo    Diák:  kovacs_janos / password
        echo    Tanár: toth_maria / password
        echo    Admin: admin / admin
        echo.
        echo ⏹️  Leállítás: Ctrl+C
        echo.
        
        php -S localhost:8000
    ) else (
        echo ❌ Sem Docker, sem PHP nincs telepítve!
        echo.
        echo Telepítési opciók:
        echo.
        echo 1️⃣  Docker (AJÁNLOTT^):
        echo    https://www.docker.com/products/docker-desktop/
        echo.
        echo 2️⃣  PHP:
        echo    https://windows.php.net/download/
        echo.
        pause
    )
)