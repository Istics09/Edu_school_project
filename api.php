<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

session_start();

// ─── DATABASE ──────────────────────────────────────────────────────────────────

class DB {
    private static ?PDO $pdo = null;
    private static string $path = '/var/www/html/data/edupage.db';

    public static function get(): PDO {
        if (self::$pdo) return self::$pdo;
        $dir = dirname(self::$path);
        if (!is_dir($dir)) mkdir($dir, 0777, true);

        self::$pdo = new PDO('sqlite:' . self::$path);
        self::$pdo->setAttribute(PDO::ATTR_ERRMODE,            PDO::ERRMODE_EXCEPTION);
        self::$pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        self::$pdo->exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
        self::migrate();
        return self::$pdo;
    }

    private static function migrate(): void {
        $db = self::$pdo;
        $db->exec("
        CREATE TABLE IF NOT EXISTS users (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            username   TEXT UNIQUE NOT NULL,
            password   TEXT NOT NULL,
            name       TEXT NOT NULL,
            role       TEXT NOT NULL DEFAULT 'student',
            class      TEXT,
            subject    TEXT,
            email      TEXT,
            phone      TEXT,
            created_at TEXT DEFAULT (date('now'))
        );
        CREATE TABLE IF NOT EXISTS rooms (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT NOT NULL,
            code        TEXT NOT NULL,
            capacity    INTEGER NOT NULL DEFAULT 30,
            floor       INTEGER DEFAULT 0,
            description TEXT
        );
        CREATE TABLE IF NOT EXISTS schedule (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            teacher_id  INTEGER NOT NULL,
            room_id     INTEGER NOT NULL,
            day_of_week INTEGER NOT NULL,
            period      INTEGER NOT NULL,
            subject     TEXT NOT NULL,
            class_groups TEXT NOT NULL DEFAULT '[]'
        );
        CREATE TABLE IF NOT EXISTS grades (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id  INTEGER NOT NULL,
            teacher_id  INTEGER NOT NULL,
            subject     TEXT NOT NULL,
            value       INTEGER NOT NULL,
            type        TEXT NOT NULL DEFAULT 'egyéb',
            description TEXT,
            date        TEXT,
            created_at  TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS absences (
            id               INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id       INTEGER NOT NULL,
            date             TEXT NOT NULL,
            period           INTEGER NOT NULL,
            subject          TEXT NOT NULL,
            type             TEXT NOT NULL DEFAULT 'igazolatlan',
            reason           TEXT,
            reported_by      INTEGER NOT NULL,
            justified        INTEGER NOT NULL DEFAULT 0,
            justified_by     INTEGER,
            justified_at     TEXT,
            justified_reason TEXT,
            created_at       TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS messages (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            from_user_id INTEGER NOT NULL,
            to_user_id   INTEGER NOT NULL,
            subject      TEXT,
            content      TEXT NOT NULL,
            read         INTEGER NOT NULL DEFAULT 0,
            parent_id    INTEGER,
            created_at   TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS announcements (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            author_id  INTEGER NOT NULL,
            title      TEXT NOT NULL,
            content    TEXT NOT NULL,
            priority   TEXT NOT NULL DEFAULT 'normal',
            created_at TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS events (
            id             INTEGER PRIMARY KEY AUTOINCREMENT,
            title          TEXT NOT NULL,
            date           TEXT NOT NULL,
            end_date       TEXT,
            description    TEXT,
            type           TEXT DEFAULT 'egyéb',
            target_classes TEXT DEFAULT '[]',
            organizer_id   INTEGER NOT NULL,
            created_at     TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS documents (
            id             INTEGER PRIMARY KEY AUTOINCREMENT,
            title          TEXT NOT NULL,
            filename       TEXT NOT NULL,
            original_name  TEXT NOT NULL,
            size           INTEGER,
            type           TEXT,
            category       TEXT DEFAULT 'egyéb',
            description    TEXT,
            target_classes TEXT DEFAULT '[]',
            uploader_id    INTEGER NOT NULL,
            created_at     TEXT DEFAULT (datetime('now'))
        );
        ");
        self::seed();
    }

    private static function seed(): void {
        $db = self::$pdo;
        // Only seed if users table is empty
        $cnt = $db->query("SELECT COUNT(*) FROM users")->fetchColumn();
        if ($cnt > 0) return;

        $users = [
            // username       password      name               role       class     subject              email
            ['kovacs_janos', 'password', 'Kovács János',     'student',   '9.A',  null,           'kovacs.janos@iskola.hu'],
            ['nagy_anna',    'password', 'Nagy Anna',        'student',   '9.A',  null,           'nagy.anna@iskola.hu'],
            ['szabo_peter',  'password', 'Szabó Péter',      'student',   '10.B', null,           'szabo.peter@iskola.hu'],
            ['kiss_bela',    'password', 'Kiss Béla',        'student',   '10.B', null,           'kiss.bela@iskola.hu'],
            ['toth_maria',   'password', 'Tóth Mária',       'teacher',    null,  'Matematika',   'toth.maria@iskola.hu'],
            ['kiss_peter',   'password', 'Kiss Péter',       'teacher',    null,  'Magyar',       'kiss.peter@iskola.hu'],
            ['admin',        'admin',    'Horváth Igazgató', 'principal',  null,  null,           'igazgato@iskola.hu'],
        ];
        $ins = $db->prepare("INSERT INTO users (username,password,name,role,class,subject,email) VALUES (?,?,?,?,?,?,?)");
        foreach ($users as $u) {
            $ins->execute([$u[0], password_hash($u[1], PASSWORD_DEFAULT), $u[2], $u[3], $u[4], $u[5], $u[6]]);
        }

        // Get IDs
        $teacherId  = $db->query("SELECT id FROM users WHERE username='toth_maria'")->fetchColumn();
        $teacher2Id = $db->query("SELECT id FROM users WHERE username='kiss_peter'")->fetchColumn();
        $student1   = $db->query("SELECT id FROM users WHERE username='kovacs_janos'")->fetchColumn();
        $student2   = $db->query("SELECT id FROM users WHERE username='nagy_anna'")->fetchColumn();
        $student3   = $db->query("SELECT id FROM users WHERE username='szabo_peter'")->fetchColumn();
        $principalId= $db->query("SELECT id FROM users WHERE username='igazgato'")->fetchColumn();

        // Rooms
        $db->exec("INSERT INTO rooms (name,code,capacity,floor,description) VALUES
            ('Matematika terem','101',30,1,'Projektor, tábla, számítógép'),
            ('Informatika labor','201',25,2,'30 db számítógép, projektor'),
            ('Tornaterem','GYM',40,0,'Sport felszerelés'),
            ('Könyvtár','KONYVTAR',20,1,'Csendes tanulási tér')");

        $room1 = $db->query("SELECT id FROM rooms WHERE code='101'")->fetchColumn();
        $room2 = $db->query("SELECT id FROM rooms WHERE code='201'")->fetchColumn();

        // Schedule
        $si = $db->prepare("INSERT INTO schedule (teacher_id,room_id,day_of_week,period,subject,class_groups) VALUES (?,?,?,?,?,?)");
        $si->execute([$teacherId,  $room1, 1, 1, 'Matematika',      '["9.A"]']);
        $si->execute([$teacherId,  $room1, 1, 2, 'Matematika',      '["10.B"]']);
        $si->execute([$teacher2Id, $room2, 2, 1, 'Magyar irodalom', '["9.A"]']);
        $si->execute([$teacher2Id, $room2, 3, 3, 'Magyar irodalom', '["10.B"]']);

        // Grades – VALÓS INTEGER értékek!
        $gi = $db->prepare("INSERT INTO grades (student_id,teacher_id,subject,value,type,description,date) VALUES (?,?,?,?,?,?,?)");
        $gi->execute([$student1, $teacherId,  'Matematika',      4, 'témazáró',   'Algebrai kifejezések', '2024-10-15']);
        $gi->execute([$student1, $teacherId,  'Matematika',      5, 'röpdolgozat','Hatványozás',          '2024-11-03']);
        $gi->execute([$student2, $teacherId,  'Matematika',      3, 'témazáró',   'Algebrai kifejezések', '2024-10-15']);
        $gi->execute([$student1, $teacher2Id, 'Magyar irodalom', 5, 'szóbeli',    'Petőfi Sándor',        '2024-10-20']);
        $gi->execute([$student3, $teacher2Id, 'Magyar irodalom', 4, 'témazáró',   'Romantika',            '2024-10-22']);

        // Absences
        $ai = $db->prepare("INSERT INTO absences (student_id,date,period,subject,type,reason,reported_by,justified) VALUES (?,?,?,?,?,?,?,?)");
        $ai->execute([$student1, '2024-10-10', 1, 'Matematika',      'igazolt',      'Orvosi vizsgálat', $teacherId,  1]);
        $ai->execute([$student2, '2024-10-12', 2, 'Magyar irodalom', 'igazolatlan',  '',                 $teacher2Id, 0]);

        // Messages
        $mi = $db->prepare("INSERT INTO messages (from_user_id,to_user_id,subject,content) VALUES (?,?,?,?)");
        $mi->execute([$student1, $teacherId, 'Kérdés a házi feladatról', 'Tisztelt Tanárnő! A 45. oldal 5. feladata nem világos.']);
        $mi->execute([$teacherId, $student1, 'RE: Kérdés', 'Persze! Az x-et kell kifejezni. Holnap megnézzük.']);

        // Announcements
        $db->prepare("INSERT INTO announcements (author_id,title,content,priority) VALUES (?,?,?,?)")
           ->execute([$principalId, 'Tanári értekezlet', 'Holnap 15:00-kor tanári értekezlet a 201-es teremben.', 'high']);

        // Events
        $db->prepare("INSERT INTO events (title,date,end_date,description,type,target_classes,organizer_id) VALUES (?,?,?,?,?,?,?)")
           ->execute(['Osztálykirándulás – Visegrád','2024-11-15','2024-11-16',
                      'Két napos kirándulás. Szülői beleegyező szükséges.','kirándulás','["9.A"]',$teacher2Id]);
    }

    public static function uploadDir(): string {
        $d = '/var/www/html/data/uploads';
        if (!is_dir($d)) mkdir($d, 0777, true);
        return $d;
    }
}

// ─── HELPERS ───────────────────────────────────────────────────────────────────

function ok($extra = [])  { echo json_encode(array_merge(['success'=>true],  $extra)); exit; }
function err($msg)        { echo json_encode(['success'=>false,'message'=>$msg]); exit; }
function respond($d)      { echo json_encode($d); exit; }

function role(): string   { return strtolower(trim($_SESSION['user']['role'] ?? '')); }
function uid(): int       { return (int)($_SESSION['user']['id'] ?? 0); }
function isStaff(): bool  { $r = role(); return $r==='teacher' || $r==='principal'; }
function isPrincipal():bool{ return role()==='principal'; }
function isStudent(): bool { return role()==='student'; }
function guard(bool $ok, string $msg='Nincs jogosultság'): void { if(!$ok) err($msg); }

function jdec($col): array { return json_decode($col ?: '[]', true) ?: []; }

$db     = DB::get();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

// ─── PUBLIC ENDPOINTS ──────────────────────────────────────────────────────────

if ($action === 'login' && $method === 'POST') {
    $d    = json_decode(file_get_contents('php://input'), true);
    $stmt = $db->prepare("SELECT * FROM users WHERE username=?");
    $stmt->execute([$d['username'] ?? '']);
    $u = $stmt->fetch();
    if ($u && password_verify($d['password'] ?? '', $u['password'])) {
        unset($u['password']);
        $_SESSION['user'] = $u;
        ok(['user' => $u]);
    }
    err('Hibás felhasználónév vagy jelszó');
}

if ($action === 'logout' && $method === 'POST') { session_destroy(); ok(); }

if ($action === 'check-session') {
    isset($_SESSION['user']) ? ok(['user'=>$_SESSION['user']]) : respond(['success'=>false]);
}

if (!isset($_SESSION['user'])) err('Nincs bejelentkezve');
$user = $_SESSION['user'];

// ─── USERS ─────────────────────────────────────────────────────────────────────

if ($action === 'students') {
    $rows = $db->query("SELECT id,name,username,class,email FROM users WHERE role='student' ORDER BY class,name")->fetchAll();
    ok(['students' => $rows]);
}

if ($action === 'get-teachers') {
    $rows = $db->query("SELECT id,name,subject,email FROM users WHERE role IN ('teacher','principal') ORDER BY name")->fetchAll();
    ok(['teachers' => $rows]);
}

if ($action === 'users') {
    guard(isPrincipal());
    $rows = $db->query("SELECT id,username,name,role,class,subject,email,phone,created_at FROM users ORDER BY role,name")->fetchAll();
    ok(['users' => $rows]);
}

if ($action === 'add-user' && $method === 'POST') {
    guard(isPrincipal());
    $d = json_decode(file_get_contents('php://input'), true);
    $chk = $db->prepare("SELECT id FROM users WHERE username=?");
    $chk->execute([$d['username']]);
    if ($chk->fetch()) err('Ez a felhasználónév már foglalt');
    $db->prepare("INSERT INTO users (username,password,name,role,class,subject,email,phone) VALUES (?,?,?,?,?,?,?,?)")
       ->execute([$d['username'], password_hash($d['password'],PASSWORD_DEFAULT),
                  $d['name'],$d['role'],$d['class']??null,$d['subject']??null,$d['email']??'',$d['phone']??'']);
    ok();
}

if ($action === 'delete-user' && $method === 'POST') {
    guard(isPrincipal());
    $d = json_decode(file_get_contents('php://input'), true);
    if ((int)$d['id'] === uid()) err('Saját magadat nem törölheted');
    $db->prepare("DELETE FROM users WHERE id=?")->execute([(int)$d['id']]);
    ok();
}

if ($action === 'update-user' && $method === 'POST') {
    guard(isPrincipal());
    $d = json_decode(file_get_contents('php://input'), true);
    $parts = ["name=:name","email=:email","phone=:phone","class=:class","subject=:subj"];
    $params = [':name'=>$d['name'],':email'=>$d['email']??'',':phone'=>$d['phone']??'',
               ':class'=>$d['class']??null,':subj'=>$d['subject']??null,':id'=>(int)$d['id']];
    if (!empty($d['password'])) { $parts[] = "password=:pw"; $params[':pw'] = password_hash($d['password'],PASSWORD_DEFAULT); }
    $db->prepare("UPDATE users SET ".implode(',',$parts)." WHERE id=:id")->execute($params);
    ok();
}

if ($action === 'bulk-add-students-fast' && $method === 'POST') {
    guard(isPrincipal());
    $d     = json_decode(file_get_contents('php://input'), true);
    $cls   = trim($d['class_name']);
    $added = [];
    foreach (($d['students']??[]) as $entry) {
        $name  = trim(is_array($entry) ? $entry['name'] : $entry);
        $email = is_array($entry) ? ($entry['email']??null) : null;
        if (!$name) continue;
        $base  = preg_replace('/[^a-z0-9_]/','', iconv('UTF-8','ASCII//TRANSLIT', strtolower(str_replace(' ','_',$name))));
        $uname = $base; $c = 1;
        while ($db->prepare("SELECT id FROM users WHERE username=?")->execute([$uname]) && $db->query("SELECT id FROM users WHERE username='$uname'")->fetch()) {
            $uname = $base.$c++;
        }
        $pass = strtolower(mb_substr(explode(' ',$name)[0],0,50));
        $db->prepare("INSERT INTO users (username,password,name,role,class,email) VALUES (?,?,?,?,?,?)")
           ->execute([$uname, password_hash($pass,PASSWORD_DEFAULT), $name, 'student', $cls, $email??($uname.'@iskola.hu')]);
        $added[] = ['name'=>$name,'username'=>$uname,'password'=>$pass,'email'=>$email??($uname.'@iskola.hu')];
    }
    ok(['added'=>$added,'count'=>count($added)]);
}

// ─── ROOMS ─────────────────────────────────────────────────────────────────────

if ($action === 'rooms') {
    ok(['rooms' => $db->query("SELECT * FROM rooms ORDER BY code")->fetchAll()]);
}

if ($action === 'add-room' && $method === 'POST') {
    guard(isPrincipal());
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("INSERT INTO rooms (name,code,capacity,floor,description) VALUES (?,?,?,?,?)")
       ->execute([$d['name'],strtoupper($d['code']),(int)$d['capacity'],(int)($d['floor']??0),$d['description']??'']);
    ok();
}

if ($action === 'update-room' && $method === 'POST') {
    guard(isPrincipal());
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("UPDATE rooms SET name=?,code=?,capacity=?,floor=?,description=? WHERE id=?")
       ->execute([$d['name'],strtoupper($d['code']),(int)$d['capacity'],(int)($d['floor']??0),$d['description']??'',(int)$d['id']]);
    ok();
}

if ($action === 'delete-room' && $method === 'POST') {
    guard(isPrincipal());
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("DELETE FROM rooms WHERE id=?")->execute([(int)$d['id']]);
    ok();
}

// ─── SCHEDULE ──────────────────────────────────────────────────────────────────

if ($action === 'schedule') {
    $rows = $db->query("
        SELECT s.*, u.name AS teacher_name, r.name AS room_name, r.code AS room_code
        FROM schedule s
        LEFT JOIN users r2 ON 1=0
        LEFT JOIN users u ON u.id = s.teacher_id
        LEFT JOIN rooms r ON r.id = s.room_id
        ORDER BY s.day_of_week, s.period
    ")->fetchAll();

    foreach ($rows as &$r) $r['class_groups'] = jdec($r['class_groups']);

    if (isStudent()) {
        $cls = $user['class'];
        $rows = array_values(array_filter($rows, fn($r) => in_array($cls, $r['class_groups'])));
    } elseif (role() === 'teacher') {
        $rows = array_values(array_filter($rows, fn($r) => (int)$r['teacher_id'] === uid()));
    }
    ok(['schedule' => $rows]);
}

if ($action === 'add-schedule' && $method === 'POST') {
    guard(isStaff());
    $d = json_decode(file_get_contents('php://input'), true);
    $roomId  = (int)$d['room_id'];
    $groups  = $d['class_groups'] ?? [];

    // Ütközésvizsgálat
    $chk = $db->prepare("SELECT subject FROM schedule WHERE room_id=? AND day_of_week=? AND period=?");
    $chk->execute([$roomId, (int)$d['day_of_week'], (int)$d['period']]);
    if ($existing = $chk->fetch()) err("Ez a terem már foglalt ({$existing['subject']})!");

    // Kapacitás
    $room = $db->prepare("SELECT capacity FROM rooms WHERE id=?"); $room->execute([$roomId]); $cap = $room->fetchColumn();
    $warning = null;
    if ($cap) {
        $placeholders = implode(',', array_fill(0, count($groups), '?'));
        if ($placeholders) {
            $cnt = $db->prepare("SELECT COUNT(*) FROM users WHERE role='student' AND class IN ($placeholders)");
            $cnt->execute($groups);
            $studentCnt = (int)$cnt->fetchColumn();
            if ($studentCnt > $cap) $warning = "⚠️ Terem kapacitása ($cap fő) kevesebb mint a diákok száma ($studentCnt fő)!";
        }
    }

    $tid = isPrincipal() ? (int)($d['teacher_id'] ?? uid()) : uid();
    $db->prepare("INSERT INTO schedule (teacher_id,room_id,day_of_week,period,subject,class_groups) VALUES (?,?,?,?,?,?)")
       ->execute([$tid, $roomId, (int)$d['day_of_week'], (int)$d['period'], $d['subject'], json_encode($groups)]);
    ok(['warning'=>$warning]);
}

if ($action === 'delete-schedule' && $method === 'POST') {
    guard(isStaff());
    $d = json_decode(file_get_contents('php://input'), true);
    $row = $db->prepare("SELECT teacher_id FROM schedule WHERE id=?"); $row->execute([(int)$d['id']]); $r = $row->fetch();
    if (!$r) err('Nem található');
    if (!isPrincipal() && (int)$r['teacher_id'] !== uid()) err('Nincs jogosultságod');
    $db->prepare("DELETE FROM schedule WHERE id=?")->execute([(int)$d['id']]);
    ok();
}

// ─── GRADES ────────────────────────────────────────────────────────────────────

if ($action === 'grades') {
    $rows = $db->query("
        SELECT g.*, s.name AS student_name, t.name AS teacher_name
        FROM grades g
        LEFT JOIN users s ON s.id = g.student_id
        LEFT JOIN users t ON t.id = g.teacher_id
        ORDER BY g.subject, g.date DESC
    ")->fetchAll();

    // Ensure value is always int
    foreach ($rows as &$r) $r['value'] = (int)$r['value'];

    if (isStudent()) {
        $rows = array_values(array_filter($rows, fn($r) => (int)$r['student_id'] === uid()));
    } elseif (role() === 'teacher') {
        $rows = array_values(array_filter($rows, fn($r) => (int)$r['teacher_id'] === uid()));
    }
    ok(['grades' => $rows]);
}

if ($action === 'add-grade' && $method === 'POST') {
    guard(isStaff());
    $d = json_decode(file_get_contents('php://input'), true);
    $val = (int)($d['value'] ?? 0);
    if ($val < 1 || $val > 5) err('A jegy értéke 1 és 5 közé kell essen');
    $db->prepare("INSERT INTO grades (student_id,teacher_id,subject,value,type,description,date) VALUES (?,?,?,?,?,?,?)")
       ->execute([(int)$d['student_id'], uid(), $d['subject'], $val, $d['type']??'egyéb', $d['description']??'', $d['date']??date('Y-m-d')]);
    ok();
}

if ($action === 'delete-grade' && $method === 'POST') {
    guard(isStaff());
    $d = json_decode(file_get_contents('php://input'), true);
    $row = $db->prepare("SELECT teacher_id FROM grades WHERE id=?"); $row->execute([(int)$d['id']]); $r = $row->fetch();
    if (!$r) err('Nem található');
    if (!isPrincipal() && (int)$r['teacher_id'] !== uid()) err('Nincs jogosultságod');
    $db->prepare("DELETE FROM grades WHERE id=?")->execute([(int)$d['id']]);
    ok();
}

// ─── ABSENCES ──────────────────────────────────────────────────────────────────

if ($action === 'absences') {
    $rows = $db->query("
        SELECT a.*,
               s.name  AS student_name,
               r.name  AS reporter_name,
               j.name  AS justified_by_name
        FROM absences a
        LEFT JOIN users s ON s.id = a.student_id
        LEFT JOIN users r ON r.id = a.reported_by
        LEFT JOIN users j ON j.id = a.justified_by
        ORDER BY a.date DESC, a.period
    ")->fetchAll();

    foreach ($rows as &$r) $r['justified'] = (bool)$r['justified'];

    if (isStudent()) {
        $rows = array_values(array_filter($rows, fn($r) => (int)$r['student_id'] === uid()));
    } elseif (role() === 'teacher') {
        $rows = array_values(array_filter($rows, fn($r) => (int)$r['reported_by'] === uid()));
    }
    ok(['absences' => $rows]);
}

if ($action === 'add-absence' && $method === 'POST') {
    guard(isStaff(), 'Csak tanár vagy igazgató rögzíthet hiányzást (role: '.role().')');
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("INSERT INTO absences (student_id,date,period,subject,type,reason,reported_by,justified) VALUES (?,?,?,?,?,?,?,?)")
       ->execute([(int)$d['student_id'],$d['date'],(int)$d['period'],$d['subject'],$d['type'],$d['reason']??'',uid(),0]);
    ok();
}

if ($action === 'update-absence' && $method === 'POST') {
    guard(isStaff());
    $d  = json_decode(file_get_contents('php://input'), true);
    $id = (int)$d['id'];
    if (isset($d['justify'])) {
        if ($d['justify']) {
            $db->prepare("UPDATE absences SET type='igazolt',justified=1,justified_by=?,justified_at=datetime('now'),justified_reason=? WHERE id=?")
               ->execute([uid(), $d['reason']??'', $id]);
        } else {
            $db->prepare("UPDATE absences SET type='igazolatlan',justified=0,justified_by=NULL,justified_at=NULL,justified_reason=NULL WHERE id=?")
               ->execute([$id]);
        }
    } else {
        $db->prepare("UPDATE absences SET type=?,reason=? WHERE id=?")
           ->execute([$d['type']??'igazolatlan', $d['reason']??'', $id]);
    }
    ok();
}

if ($action === 'delete-absence' && $method === 'POST') {
    guard(isStaff());
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("DELETE FROM absences WHERE id=?")->execute([(int)$d['id']]);
    ok();
}

// ─── MESSAGES ──────────────────────────────────────────────────────────────────

if ($action === 'messages') {
    $rows = $db->prepare("
        SELECT m.*, f.name AS from_name, f.role AS from_role, t.name AS to_name, t.role AS to_role
        FROM messages m
        LEFT JOIN users f ON f.id = m.from_user_id
        LEFT JOIN users t ON t.id = m.to_user_id
        WHERE m.from_user_id=? OR m.to_user_id=?
        ORDER BY m.created_at ASC
    ");
    $rows->execute([uid(), uid()]);
    $msgs = $rows->fetchAll();
    foreach ($msgs as &$m) $m['read'] = (bool)$m['read'];
    ok(['messages' => $msgs]);
}

if ($action === 'send-message' && $method === 'POST') {
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("INSERT INTO messages (from_user_id,to_user_id,subject,content,parent_id) VALUES (?,?,?,?,?)")
       ->execute([uid(), (int)$d['to_user_id'], $d['subject']??'', $d['content'], $d['parent_id']??null]);
    ok();
}

if ($action === 'mark-message-read' && $method === 'POST') {
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("UPDATE messages SET read=1 WHERE to_user_id=? AND from_user_id=?")
       ->execute([uid(), (int)($d['from_user_id']??0)]);
    ok();
}

if ($action === 'unread-count') {
    $cnt = $db->prepare("SELECT COUNT(*) FROM messages WHERE to_user_id=? AND read=0");
    $cnt->execute([uid()]);
    ok(['count' => (int)$cnt->fetchColumn()]);
}

// ─── ANNOUNCEMENTS ─────────────────────────────────────────────────────────────

if ($action === 'announcements') {
    $rows = $db->query("
        SELECT a.*, u.name AS author_name FROM announcements a
        LEFT JOIN users u ON u.id = a.author_id
        ORDER BY a.created_at DESC
    ")->fetchAll();
    ok(['announcements' => $rows]);
}

if ($action === 'add-announcement' && $method === 'POST') {
    guard(isStaff());
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("INSERT INTO announcements (author_id,title,content,priority) VALUES (?,?,?,?)")
       ->execute([uid(), $d['title'], $d['content'], $d['priority']??'normal']);
    ok();
}

if ($action === 'delete-announcement' && $method === 'POST') {
    guard(isStaff());
    $d   = json_decode(file_get_contents('php://input'), true);
    $row = $db->prepare("SELECT author_id FROM announcements WHERE id=?"); $row->execute([(int)$d['id']]); $r = $row->fetch();
    if (!$r) err('Nem található');
    if (!isPrincipal() && (int)$r['author_id'] !== uid()) err('Nincs jogosultságod');
    $db->prepare("DELETE FROM announcements WHERE id=?")->execute([(int)$d['id']]);
    ok();
}

// ─── EVENTS ────────────────────────────────────────────────────────────────────

if ($action === 'events') {
    $rows = $db->query("
        SELECT e.*, u.name AS organizer_name FROM events e
        LEFT JOIN users u ON u.id = e.organizer_id
        ORDER BY e.date ASC
    ")->fetchAll();
    foreach ($rows as &$r) $r['target_classes'] = jdec($r['target_classes']);
    if (isStudent()) {
        $cls = $user['class'];
        $rows = array_values(array_filter($rows, fn($r) => empty($r['target_classes']) || in_array($cls, $r['target_classes'])));
    }
    ok(['events' => $rows]);
}

if ($action === 'add-event' && $method === 'POST') {
    guard(isStaff());
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("INSERT INTO events (title,date,end_date,description,type,target_classes,organizer_id) VALUES (?,?,?,?,?,?,?)")
       ->execute([$d['title'],$d['date'],$d['end_date']??null,$d['description']??'',$d['type']??'egyéb',json_encode($d['target_classes']??[]),uid()]);
    ok();
}

if ($action === 'delete-event' && $method === 'POST') {
    guard(isStaff());
    $d   = json_decode(file_get_contents('php://input'), true);
    $row = $db->prepare("SELECT organizer_id FROM events WHERE id=?"); $row->execute([(int)$d['id']]); $r = $row->fetch();
    if (!$r) err('Nem található');
    if (!isPrincipal() && (int)$r['organizer_id'] !== uid()) err('Nincs jogosultságod');
    $db->prepare("DELETE FROM events WHERE id=?")->execute([(int)$d['id']]);
    ok();
}

// ─── DOCUMENTS ─────────────────────────────────────────────────────────────────

if ($action === 'documents') {
    $rows = $db->query("
        SELECT d.*, u.name AS uploader_name FROM documents d
        LEFT JOIN users u ON u.id = d.uploader_id
        ORDER BY d.created_at DESC
    ")->fetchAll();
    foreach ($rows as &$r) $r['target_classes'] = jdec($r['target_classes']);
    if (isStudent()) {
        $cls = $user['class'];
        $rows = array_values(array_filter($rows, fn($r) => empty($r['target_classes']) || in_array($cls, $r['target_classes'])));
    }
    ok(['documents' => $rows]);
}

if ($action === 'upload-document' && $method === 'POST') {
    guard(isStaff());
    if (empty($_FILES['file'])) err('Nincs fájl');
    $file = $_FILES['file'];
    $ext  = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $allowed = ['pdf','doc','docx','xls','xlsx','ppt','pptx','txt','jpg','jpeg','png','zip'];
    if (!in_array($ext, $allowed)) err('Nem engedélyezett fájltípus');
    if ($file['size'] > 20*1024*1024) err('Max 20 MB');
    $safe = preg_replace('/[^a-zA-Z0-9_-]/','_', iconv('UTF-8','ASCII//TRANSLIT', pathinfo($file['name'],PATHINFO_FILENAME)));
    $fname = date('Ymd_His').'_'.$safe.'.'.$ext;
    if (!move_uploaded_file($file['tmp_name'], DB::uploadDir().'/'.$fname)) err('Mentés sikertelen');
    $tc = isset($_POST['target_classes']) ? json_decode($_POST['target_classes'],true) : [];
    $db->prepare("INSERT INTO documents (title,filename,original_name,size,type,category,description,target_classes,uploader_id) VALUES (?,?,?,?,?,?,?,?,?)")
       ->execute([$_POST['title']??$file['name'],$fname,$file['name'],$file['size'],$ext,$_POST['category']??'egyéb',$_POST['description']??'',json_encode($tc),uid()]);
    ok(['filename'=>$fname]);
}

if ($action === 'delete-document' && $method === 'POST') {
    guard(isStaff());
    $d   = json_decode(file_get_contents('php://input'), true);
    $row = $db->prepare("SELECT * FROM documents WHERE id=?"); $row->execute([(int)$d['id']]); $r = $row->fetch();
    if (!$r) err('Nem található');
    if (!isPrincipal() && (int)$r['uploader_id'] !== uid()) err('Nincs jogosultságod');
    $path = DB::uploadDir().'/'.$r['filename'];
    if (file_exists($path)) unlink($path);
    $db->prepare("DELETE FROM documents WHERE id=?")->execute([(int)$d['id']]);
    ok();
}

if ($action === 'download') {
    $fname  = basename($_GET['file']??'');
    $row    = $db->prepare("SELECT * FROM documents WHERE filename=?"); $row->execute([$fname]); $doc = $row->fetch();
    if (!$doc) { http_response_code(404); exit('Nem található'); }
    if (isStudent() && !empty(jdec($doc['target_classes'])) && !in_array($user['class'], jdec($doc['target_classes']))) {
        http_response_code(403); exit('Hozzáférés megtagadva');
    }
    $path = DB::uploadDir().'/'.$fname;
    if (!file_exists($path)) { http_response_code(404); exit('Fájl hiányzik'); }
    header('Content-Type: application/octet-stream');
    header('Content-Disposition: attachment; filename="'.$doc['original_name'].'"');
    header('Content-Length: '.filesize($path));
    readfile($path); exit;
}

// ─── CLASSES / STATS ───────────────────────────────────────────────────────────

if ($action === 'class-list') {
    $rows = $db->query("SELECT class, COUNT(*) AS count FROM users WHERE role='student' AND class IS NOT NULL GROUP BY class ORDER BY class")->fetchAll();
    ok(['classes' => $rows]);
}

if ($action === 'create-class') {
    guard(isPrincipal());
    $d    = json_decode(file_get_contents('php://input'), true);
    $name = trim($d['name']??'');
    if (!$name) err('Az osztály neve nem lehet üres');
    $chk  = $db->prepare("SELECT COUNT(*) FROM users WHERE role='student' AND class=?"); $chk->execute([$name]);
    if ($chk->fetchColumn() > 0) err("A(z) $name osztály már létezik");
    ok(['name'=>$name]);
}

if ($action === 'add-student-to-class' && $method === 'POST') {
    guard(isPrincipal());
    $d = json_decode(file_get_contents('php://input'), true);
    $db->prepare("UPDATE users SET class=? WHERE id=?")->execute([$d['class_name'],(int)$d['student_id']]);
    ok();
}

if ($action === 'stats') {
    $students = (int)$db->query("SELECT COUNT(*) FROM users WHERE role='student'")->fetchColumn();
    $teachers = (int)$db->query("SELECT COUNT(*) FROM users WHERE role='teacher'")->fetchColumn();
    $unread   = (int)$db->prepare("SELECT COUNT(*) FROM messages WHERE to_user_id=? AND read=0")->execute([uid()]) ? 
                $db->query("SELECT COUNT(*) FROM messages WHERE to_user_id=".uid()." AND read=0")->fetchColumn() : 0;
    $docs     = (int)$db->query("SELECT COUNT(*) FROM documents")->fetchColumn();
    $upcoming = (int)$db->query("SELECT COUNT(*) FROM events WHERE date>=date('now')")->fetchColumn();

    $avg = '-'; $myAbs = 0;
    if (isStudent()) {
        $r = $db->prepare("SELECT AVG(CAST(value AS REAL)) FROM grades WHERE student_id=?"); $r->execute([uid()]); $a = $r->fetchColumn();
        if ($a) $avg = round((float)$a, 2);
        $r2 = $db->prepare("SELECT COUNT(*) FROM absences WHERE student_id=?"); $r2->execute([uid()]); $myAbs = (int)$r2->fetchColumn();
    }
    ok(['students'=>$students,'teachers'=>$teachers,'unread_messages'=>$unread,
        'my_average'=>$avg,'my_absences'=>$myAbs,'documents'=>$docs,'upcoming_events'=>$upcoming]);
}

err('Ismeretlen kérés: '.htmlspecialchars($action));