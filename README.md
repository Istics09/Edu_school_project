# 📚 Edupage Rendszer

Komplett iskolai adminisztrációs rendszer 3 felhasználói szereppel, JSON adatbázissal.

## ✨ Funkciók

### 🎓 Diák
- Saját jegyek megtekintése részletes megjegyzésekkel
- Osztály bejegyzéseinek olvasása

### 👨‍🏫 Tanár
- Saját diákjaik megtekintése
- Jegyek adása diákoknak **részletes megjegyzéssel** (pl. pontszám, hibák)
- **Órák létrehozása évfolyam alapján** (pl. 9. évfolyam, 9A és 9B osztályok)
- **Óra részletes kezelése:**
  - Tananyag leírása (mit fognak tanulni)
  - Jegyzetek és megjegyzések az órához
  - Diákok listázása az órához rendelt osztályokból
  - Gyors jegy beírás közvetlenül az óra nézetből
  - Diákok átlagának és jegyeinek áttekintése
- Automatikus diák hozzárendelés az órákhoz
- Bejegyzések írása osztályoknak

### 👔 Admin/Igazgató
- Teljes hozzáférés minden funkcióhoz
- **Új tanárok hozzáadása a rendszerhez**
- **Diákok hozzáadása (egyenként vagy tömeges import)**
  - Egyetlen diák hozzáadása automatikus óra-hozzárendeléssel
  - Teljes osztály importálása egyszerre (névlista alapján)
  - Automatikus felhasználónév és jelszó generálás
- Órák kezelése
- Minden adat megtekintése és módosítása

## 🚀 Telepítés

### Módszer 1: Docker (AJÁNLOTT! 🐳)

**Előny:** Működik Windows, Mac, Linux rendszereken egyformán. Nem kell PHP telepítés!

1. **Docker telepítése** (ha még nincs meg):
   - Windows/Mac: [Docker Desktop](https://www.docker.com/products/docker-desktop/)
   - Linux: `sudo apt install docker.io docker-compose`

2. **Fájlok letöltése** egy mappába:
   ```
   edupage/
   ├── api.php
   ├── index.html
   ├── Dockerfile
   ├── docker-compose.yml
   └── .gitignore
   ```

3. **Docker indítása**:
   ```bash
   cd edupage
   docker-compose up -d
   ```

4. **Megnyitás böngészőben**:
   ```
   http://localhost:8080
   ```

5. **Leállítás** (ha kell):
   ```bash
   docker-compose down
   ```

**Docker előnyei:**
- ✅ Egy parancs és fut
- ✅ Nem kell PHP telepítés
- ✅ Izolált környezet
- ✅ Ugyanúgy működik mindenhol

### Módszer 2: PHP beépített szerver

1. **PHP telepítése** (ha még nincs meg):
   - Windows: [PHP letöltés](https://windows.php.net/download/)
   - Mac: `brew install php`
   - Linux: `sudo apt install php`

2. **Fájlok elhelyezése**:
   ```
   edupage/
   ├── api.php
   └── index.html
   ```

3. **Szerver indítása**:
   ```bash
   cd edupage
   php -S localhost:8000
   ```

4. **Megnyitás böngészőben**:
   ```
   http://localhost:8000
   ```

### Módszer 3: Apache/Nginx webszerver

1. Másold a fájlokat a webszerver mappájába (pl. `/var/www/html/edupage`)
2. Győződj meg róla, hogy a `data/` mappa írható
3. Nyisd meg böngészőben: `http://localhost/edupage`

## 👤 Demo felhasználók

| Szerepkör | Felhasználónév | Jelszó | Leírás |
|-----------|----------------|--------|---------|
| Diák | `kovacs_janos` | `password` | 9A osztály |
| Diák | `nagy_anna` | `password` | 9A osztály |
| Diák | `szabo_peter` | `password` | 10B osztály |
| Tanár | `toth_maria` | `password` | Matematika tanár |
| Tanár | `kiss_bela` | `password` | Történelem tanár |
| Admin | `admin` | `admin` | Teljes jogosultság |

## 📁 Adatbázis

Az adatok **JSON fájlokban** tárolódnak a `data/` mappában:

- **data/users.json** - Felhasználók (diákok, tanárok, admin)
- **data/grades.json** - Jegyek (részletes megjegyzésekkel)
- **data/posts.json** - Tanári bejegyzések
- **data/teacher_students.json** - Tanár-diák kapcsolatok
- **data/classes.json** - Órák (évfolyam és osztálycsoport alapján)

### Új felhasználó hozzáadása kézzel

Szerkeszd a `data/users.json` fájlt:

```json
{
  "id": 7,
  "username": "uj_diak",
  "password": "$2y$10$...",
  "name": "Új Diák Neve",
  "role": "student",
  "class": "9A",
  "subject": null
}
```

**Jelszó hash generálása:**
```bash
php -r "echo password_hash('jelszo123', PASSWORD_DEFAULT);"
```

## 🔧 Testreszabás

### Új óra létrehozása (admin felületen keresztül)

1. Admin bejelentkezés
2. "Órák" → "+ Új óra létrehozása"
3. Kitöltés: Tantárgy, Évfolyam, Osztályok, Tananyag leírása
4. Automatikus: Minden diák hozzárendelése

### Új diák hozzáadása (admin felületen keresztül)

**Egyetlen diák:**
1. Admin → "Diákok hozzáadása" → "Egyetlen diák"
2. Automatikus óra-hozzárendelés

**Tömeges (osztály):**
1. Admin → "Diákok hozzáadása" → "Több diák egyszerre"
2. Névlista beillesztése
3. Automatikus: Felhasználónév, jelszó, órák

## 💡 Gyakori használati esetek

### Iskolaév kezdete - Új osztály hozzáadása

1. **Admin bejelentkezik**
2. "Diákok hozzáadása" → **"Több diák egyszerre"**
3. Kitölti:
   - Évfolyam: 6
   - Osztály: 6A
   - Beilleszti a diákok neveit
4. **Eredmény:** Minden diák automatikusan megkapja az összes 6. évfolyamos órát!

### Óra vezetése és jegyek beírása

1. **Tanár bejelentkezik**
2. "Óráim" → **Kattint egy órára** (pl. "Informatika - 9. évfolyam")
3. Látja:
   - Tananyag, jegyzetek
   - **Összes 9A-s és 9B-s diákot**
   - Minden diák mellett jegyeinek száma és átlaga
4. **Gyors jegy:** Megjegyzés + jegy választó → "Jegy beírása"
5. **Kész!** Nem kell keresgélni!

## 🐛 Hibakeresés

### Docker problémák

```bash
# Logok megtekintése
docker-compose logs

# Újraindítás
docker-compose restart

# Teljes újraépítés
docker-compose down
docker-compose up -d --build
```

### Fájl írási hiba

```bash
chmod 755 edupage/
chmod -R 777 edupage/data/
```

### Port foglalt

Ha a 8080 port foglalt, változtasd meg a `docker-compose.yml`-ben:
```yaml
ports:
  - "9000:80"  # Most 9000-es porton lesz elérhető
```

## 📋 API végpontok

Az `api.php` REST API-t biztosít:

| Végpont | Módszer | Leírás |
|---------|---------|--------|
| `/api.php?action=login` | POST | Bejelentkezés |
| `/api.php?action=logout` | POST | Kijelentkezés |
| `/api.php?action=grades` | GET | Jegyek lekérése |
| `/api.php?action=add-grade` | POST | Jegy hozzáadása |
| `/api.php?action=classes` | GET | Órák lekérése |
| `/api.php?action=add-class` | POST | Óra létrehozása |
| `/api.php?action=get-class-details&id=X` | GET | Óra részletei |
| `/api.php?action=quick-grade` | POST | Gyors jegy (óra nézetből) |
| `/api.php?action=add-student` | POST | Diák hozzáadása |
| `/api.php?action=bulk-add-students` | POST | Tömeges diák hozzáadás |
| `/api.php?action=add-teacher` | POST | Tanár hozzáadása |

## 🔒 Biztonsági megjegyzések

Éles használat előtt javasolt:
- HTTPS használata
- Erősebb jelszavak
- Session timeout
- Rate limiting
- CSRF token
- Input validáció
- Jelszó követelmények

## 🌟 Továbbfejlesztési ötletek

- 📧 E-mail értesítések
- 📊 Statisztikák és grafikonok
- 📅 Órarend kezelés
- 💬 Üzenetküldés
- 📎 Fájl feltöltés
- 📱 Mobilalkalmazás
- 🔔 Push értesítések
- 📋 CSV export
- 🎯 Hiányzások nyilvántartása
- 📝 Házi feladat kezelés

## 📝 Git setup

```bash
# Git repo inicializálása
git init

# Fájlok hozzáadása
git add .

# Első commit
git commit -m "Initial commit - Edupage rendszer"

# GitHub repo hozzáadása (ha van)
git remote add origin https://github.com/your-username/edupage.git
git push -u origin main
```

## 📄 Licensz

Szabad felhasználás oktatási célokra.

