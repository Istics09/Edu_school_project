#!/bin/bash

echo "🚀 Edupage Rendszer Telepítő"
echo "=============================="
echo ""

# Ellenőrzés: Docker telepítve van-e
if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
    echo "✅ Docker telepítve"
    echo ""
    echo "Docker indítása..."
    docker-compose up -d
    
    if [ $? -eq 0 ]; then
        echo ""
        echo "✅ Sikeres telepítés!"
        echo ""
        echo "📍 Nyisd meg a böngészőben:"
        echo "   http://localhost:8080"
        echo ""
        echo "👤 Demo bejelentkezés:"
        echo "   Diák:  kovacs_janos / password"
        echo "   Tanár: toth_maria / password"
        echo "   Admin: admin / admin"
        echo ""
        echo "⏹️  Leállítás: docker-compose down"
    else
        echo "❌ Hiba történt a Docker indításakor!"
    fi

# Ha nincs Docker, ellenőrizzük a PHP-t
elif command -v php &> /dev/null; then
    echo "✅ PHP telepítve"
    echo "⚠️  Docker nincs telepítve, PHP szervert használunk"
    echo ""
    echo "PHP szerver indítása..."
    echo ""
    echo "✅ Szerver fut!"
    echo ""
    echo "📍 Nyisd meg a böngészőben:"
    echo "   http://localhost:8000"
    echo ""
    echo "👤 Demo bejelentkezés:"
    echo "   Diák:  kovacs_janos / password"
    echo "   Tanár: toth_maria / password"
    echo "   Admin: admin / admin"
    echo ""
    echo "⏹️  Leállítás: Ctrl+C"
    echo ""
    
    # PHP szerver indítása
    php -S localhost:8000

else
    echo "❌ Sem Docker, sem PHP nincs telepítve!"
    echo ""
    echo "Telepítési opciók:"
    echo ""
    echo "1️⃣  Docker (AJÁNLOTT):"
    echo "   Windows/Mac: https://www.docker.com/products/docker-desktop/"
    echo "   Linux: sudo apt install docker.io docker-compose"
    echo ""
    echo "2️⃣  PHP:"
    echo "   Windows: https://windows.php.net/download/"
    echo "   Mac: brew install php"
    echo "   Linux: sudo apt install php"
    echo ""
fi