const API_URL = 'api.php';
let currentUser = null;
let currentPage = 'dashboard';

async function init() {
    const res = await fetch(`${API_URL}?action=check-session`);
    const data = await res.json();
    if (data.success) { currentUser = data.user; showApp(); }
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}?action=login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: document.getElementById('username').value,
            password: document.getElementById('password').value
        })
    });
    const data = await res.json();
    if (data.success) { currentUser = data.user; showApp(); }
    else alert(data.message);
});

async function logout() {
    await fetch(`${API_URL}?action=logout`, { method: 'POST' });
    location.reload();
}

function showApp() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('appContainer').classList.add('active');
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userAvatar').textContent = currentUser.name.split(' ').map(n => n[0]).join('');
    const badge = document.getElementById('userBadge');
    const roleNames = { student: 'Diák', teacher: 'Tanár', principal: 'Igazgató' };
    badge.textContent = roleNames[currentUser.role];
    badge.className = `user-badge badge-${currentUser.role}`;
    renderNavigation();
    loadPage('dashboard');
}

function renderNavigation() {
    const nav = document.getElementById('sidebarNav');
    const pages = [
        { id: 'dashboard',     icon: '🏠', label: 'Kezdőlap' },
        { id: 'schedule',      icon: '📅', label: 'Órarend' },
        { id: 'grades',        icon: '📝', label: 'Jegyek' },
        { id: 'absences',      icon: '📋', label: 'Hiányzások' },
        { id: 'messages',      icon: '💬', label: 'Üzenetek' },
        { id: 'events',        icon: '🗓️', label: 'Események' },
        { id: 'documents',     icon: '📁', label: 'Dokumentumok' },
    ];
    if (currentUser.role !== 'student') {
        pages.push({ id: 'announcements', icon: '📢', label: 'Hírfal' });
        pages.push({ id: 'classes',       icon: '👥', label: 'Osztályok' });
    }
    if (currentUser.role === 'principal') {
        pages.push({ id: 'rooms', icon: '🏫', label: 'Termek' });
        pages.push({ id: 'users', icon: '👤', label: 'Felhasználók' });
    }
    nav.innerHTML = pages.map(p => `
        <div class="nav-item ${p.id === currentPage ? 'active' : ''}" onclick="loadPage('${p.id}')">
            <span>${p.icon}</span><span>${p.label}</span>
        </div>`).join('');
}

async function loadPage(pageId) {
    currentPage = pageId;
    renderNavigation();
    const content = document.getElementById('pageContent');
    content.innerHTML = `<div style="text-align:center;padding:60px;color:var(--text-light)">⏳ Betöltés...</div>`;
    const loaders = {
        dashboard: loadDashboard, schedule: loadSchedule, grades: loadGrades,
        absences: loadAbsences, messages: loadMessages, announcements: loadAnnouncements,
        classes: loadClasses, rooms: loadRooms, users: loadUsers,
        events: loadEvents, documents: loadDocuments
    };
    if (loaders[pageId]) await loaders[pageId](content);
}

// ── HELPERS ──────────────────────────────────────────────────────────────────

function notify(msg, type = 'success') {
    const el = document.createElement('div');
    el.className = `alert alert-${type}`;
    Object.assign(el.style, { position:'fixed', top:'20px', right:'20px', zIndex:'9999', minWidth:'260px' });
    el.innerHTML = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
}

function closeModal(id) {
    const m = document.getElementById(id);
    if (m) m.remove();
}

// ── DASHBOARD ────────────────────────────────────────────────────────────────

async function loadDashboard(container) {
    const stats = await apiFetch('stats');
    const s = stats || {};

    const roleCards = {
        student: `
            <div class="stat-card" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">
                <div class="stat-label">Átlagom</div>
                <div class="stat-value">${s.my_average??'-'}</div>
            </div>
            <div class="stat-card" style="background:linear-gradient(135deg,#ef4444,#dc2626)">
                <div class="stat-label">Hiányzásaim</div>
                <div class="stat-value">${s.my_absences??0}</div>
            </div>`,
        teacher: `
            <div class="stat-card" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">
                <div class="stat-label">Diákok</div>
                <div class="stat-value">${s.students??0}</div>
            </div>`,
        principal: `
            <div class="stat-card" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">
                <div class="stat-label">Diákok</div>
                <div class="stat-value">${s.students??0}</div>
            </div>
            <div class="stat-card" style="background:linear-gradient(135deg,#10b981,#059669)">
                <div class="stat-label">Tanárok</div>
                <div class="stat-value">${s.teachers??0}</div>
            </div>`
    };

    container.innerHTML = `
        <div class="page-header">
            <h1>🏠 Kezdőlap</h1>
            <p>Üdvözöllek, <strong>${currentUser.name}</strong>! Ma ${new Date().toLocaleDateString('hu-HU',{year:'numeric',month:'long',day:'numeric'})} van.</p>
        </div>
        <div class="card-grid" style="margin-bottom:24px">
            ${roleCards[currentUser.role]||''}
            <div class="stat-card" style="background:linear-gradient(135deg,#3b82f6,#2563eb)">
                <div class="stat-label">Olvasatlan üzenet</div>
                <div class="stat-value">${s.unread_messages??0}</div>
            </div>
            <div class="stat-card" style="background:linear-gradient(135deg,#f59e0b,#d97706)">
                <div class="stat-label">Közelgő esemény</div>
                <div class="stat-value">${s.upcoming_events??0}</div>
            </div>
        </div>
        <div class="card">
            <div class="card-header"><h3>⚡ Gyors hivatkozások</h3></div>
            <div style="display:flex;gap:12px;flex-wrap:wrap;">
                <button onclick="loadPage('schedule')"  class="btn-primary btn-sm">📅 Órarend</button>
                <button onclick="loadPage('grades')"    class="btn-primary btn-sm">📝 Jegyek</button>
                <button onclick="loadPage('messages')"  class="btn-secondary btn-sm">💬 Üzenetek ${s.unread_messages>0?`<span style="background:#ef4444;color:white;border-radius:9px;padding:1px 6px;font-size:11px">${s.unread_messages}</span>`:''}</button>
                <button onclick="loadPage('events')"    class="btn-secondary btn-sm">🗓️ Események</button>
                <button onclick="loadPage('documents')" class="btn-secondary btn-sm">📁 Dokumentumok</button>
            </div>
        </div>`;
}

// ── SCHEDULE ─────────────────────────────────────────────────────────────────

async function loadSchedule(container) {
    const data = await apiFetch('schedule');
    const canEdit = currentUser.role !== 'student';
    let html = `<div class="page-header"><h1>📅 Órarend</h1><p>Heti órarend</p>
        ${canEdit ? `<div class="page-actions">
            <button onclick="openAddScheduleModal()" class="btn-primary btn-sm">+ Óra hozzáadása</button>
        </div>` : ''}
    </div>`;

    if (data.success && data.schedule.length > 0) {
        const days    = ['Hétfő','Kedd','Szerda','Csütörtök','Péntek'];
        const periods = [...new Set(data.schedule.map(s => s.period))].sort((a,b)=>a-b);

        html += '<div class="card"><div class="schedule-grid">';
        html += '<div class="schedule-cell schedule-header"></div>';
        days.forEach(d => html += `<div class="schedule-cell schedule-header">${d}</div>`);

        periods.forEach(period => {
            html += `<div class="schedule-cell schedule-time">${period}. óra</div>`;
            for (let day = 1; day <= 5; day++) {
                const l = data.schedule.find(s => s.day_of_week === day && s.period === period);
                if (l) {
                    html += `<div class="schedule-cell"><div class="schedule-lesson">
                        <strong>${l.subject}</strong>
                        <small>${l.room_code||''}</small>
                        ${canEdit ? `<small style="color:var(--danger);cursor:pointer" onclick="deleteSchedule(${l.id})">🗑️ Törlés</small>` : ''}
                    </div></div>`;
                } else {
                    html += '<div class="schedule-cell"></div>';
                }
            }
        });
        html += '</div></div>';
    } else {
        html += emptyState('📅', 'Nincs órarend', canEdit ? '' : 'Még nem hoztak létre órarendet.');
    }
    container.innerHTML = html;
}

async function deleteSchedule(id) {
    if (!confirm('Biztosan törlöd ezt az órát az órarendből?')) return;
    const res = await postFetch('delete-schedule', { id });
    if (res.success) { loadPage('schedule'); notify('Óra törölve.'); }
    else alert(res.message || 'Hiba');
}

// ── GRADES ───────────────────────────────────────────────────────────────────

async function loadGrades(container) {
    const data = await apiFetch('grades');
    const isTeacher = currentUser.role !== 'student';

    let html = `
        <div class="page-header">
            <h1>📝 Jegyek</h1>
            <p>${isTeacher ? 'Osztályzatok kezelése' : 'Saját jegyeid'}</p>
            ${isTeacher ? `<div class="page-actions"><button onclick="openAddGradeModal()" class="btn-primary btn-sm">+ Jegy beírása</button></div>` : ''}
        </div>`;

    if (!data.success || !data.grades || data.grades.length === 0) {
        container.innerHTML = html + emptyState('📝','Nincs beírt jegy');
        return;
    }

    // Group by subject
    const bySubject = {};
    data.grades.forEach(g => {
        const key = g.subject;
        if (!bySubject[key]) bySubject[key] = [];
        bySubject[key].push(g);
    });

    if (!isTeacher) {
        // Student view: subject cards with average
        html += '<div class="card-grid">';
        Object.entries(bySubject).forEach(([subject, grades]) => {
            const vals = grades.map(g => Number(g.value)).filter(v => !isNaN(v) && v > 0);
            const avg  = vals.length ? (vals.reduce((a,b) => a+b, 0) / vals.length).toFixed(2) : '-';
            const avgNum  = parseFloat(avg);
            const avgColor = avgNum >= 4.5 ? 'var(--success)' : avgNum >= 3 ? 'var(--warning)' : 'var(--danger)';
            html += `
                <div class="card" style="margin-bottom:0">
                    <div class="card-header">
                        <h3>${subject}</h3>
                        <span style="font-size:24px;font-weight:700;color:${avgColor}">${avg}</span>
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:8px;">
                        ${grades.map(g => {
                            const v = Number(g.value);
                            return `<div title="${g.description||''}\n${g.date||''}" style="
                                width:40px;height:40px;border-radius:8px;display:flex;align-items:center;
                                justify-content:center;font-weight:700;font-size:18px;cursor:default;
                                background:${gradeColor(v)};color:white;">${v}</div>`;
                        }).join('')}
                    </div>
                    <div style="margin-top:8px;font-size:12px;color:var(--text-light)">${grades.length} jegy</div>
                </div>`;
        });
        html += '</div>';
    } else {
        // Teacher/principal view: full table grouped by subject
        Object.entries(bySubject).forEach(([subject, grades]) => {
            const vals = grades.map(g => Number(g.value)).filter(v => !isNaN(v) && v > 0);
            const avg  = vals.length ? (vals.reduce((a,b) => a+b, 0) / vals.length).toFixed(2) : '-';
            html += `
                <div class="card">
                    <div class="card-header">
                        <h3>📖 ${subject}</h3>
                        <span style="font-size:18px;font-weight:700;color:var(--primary)">Átlag: ${avg}</span>
                    </div>
                    <div class="table-container">
                        <table><thead><tr>
                            <th>Diák</th><th>Jegy</th><th>Típus</th><th>Leírás</th><th>Dátum</th><th></th>
                        </tr></thead><tbody>`;
            grades.forEach(g => {
                const v = Number(g.value);
                html += `<tr>
                    <td><strong>${g.student_name||'?'}</strong></td>
                    <td><span style="display:inline-flex;width:36px;height:36px;border-radius:8px;background:${gradeColor(v)};
                        color:white;font-weight:700;font-size:18px;align-items:center;justify-content:center;">${v||'?'}</span></td>
                    <td><span class="badge badge-info">${g.type||'egyéb'}</span></td>
                    <td>${g.description||'-'}</td>
                    <td>${g.date||'-'}</td>
                    <td><button onclick="deleteGrade(${g.id})" class="btn-danger btn-sm" style="padding:4px 10px">✕</button></td>
                </tr>`;
            });
            html += '</tbody></table></div></div>';
        });
    }
    container.innerHTML = html;
}

function gradeColor(v) {
    const n = parseInt(v, 10);
    if (n === 5) return '#10b981';
    if (n === 4) return '#3b82f6';
    if (n === 3) return '#f59e0b';
    if (n === 2) return '#ef4444';
    if (n === 1) return '#991b1b';
    return '#6b7280';
}

async function openAddGradeModal() {
    const students = await apiFetch('students');
    let opts = students.success
        ? students.students.map(s => `<option value="${s.id}">${s.name} (${s.class||'?'})</option>`).join('')
        : '';

    inject(`
        <div class="modal show" id="gradeModal">
          <div class="modal-content">
            <div class="modal-header">
              <h2>Jegy beírása</h2>
              <button class="close-btn" onclick="closeModal('gradeModal')">×</button>
            </div>
            <form id="gradeForm">
              <div class="form-group"><label>Diák *</label>
                <select id="gStudent" required><option value="">Válassz...</option>${opts}</select></div>
              <div class="form-group"><label>Tantárgy *</label>
                <input type="text" id="gSubject" required placeholder="pl. Matematika"></div>
              <div class="form-row" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
                <div class="form-group"><label>Jegy *</label>
                  <select id="gValue" required>
                    <option value="5">5 – Jeles</option>
                    <option value="4">4 – Jó</option>
                    <option value="3" selected>3 – Közepes</option>
                    <option value="2">2 – Elégséges</option>
                    <option value="1">1 – Elégtelen</option>
                  </select></div>
                <div class="form-group"><label>Típus</label>
                  <select id="gType">
                    <option value="témazáró">Témazáró</option>
                    <option value="röpdolgozat">Röpdolgozat</option>
                    <option value="szóbeli">Szóbeli</option>
                    <option value="házi feladat">Házi feladat</option>
                    <option value="egyéb">Egyéb</option>
                  </select></div>
              </div>
              <div class="form-group"><label>Dátum *</label>
                <input type="date" id="gDate" required value="${today()}"></div>
              <div class="form-group"><label>Megjegyzés</label>
                <input type="text" id="gDesc" placeholder="Opcionális leírás..."></div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary">Beírás</button>
                <button type="button" class="btn-secondary" onclick="closeModal('gradeModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('gradeForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await postFetch('add-grade', {
            student_id:  +document.getElementById('gStudent').value,
            subject:     document.getElementById('gSubject').value,
            value:       parseInt(document.getElementById('gValue').value, 10),
            type:        document.getElementById('gType').value,
            date:        document.getElementById('gDate').value,
            description: document.getElementById('gDesc').value
        });
        if (res.success) {
            closeModal('gradeModal');
            loadPage('grades');
            notify('✓ Jegy sikeresen beírva!');
        } else alert(res.message || 'Hiba történt');
    });
}

async function deleteGrade(id) {
    if (!confirm('Biztosan törlöd ezt a jegyet?')) return;
    const res = await postFetch('delete-grade', { id });
    if (res.success) { loadPage('grades'); notify('Jegy törölve.'); }
    else alert(res.message || 'Hiba');
}

// ── ABSENCES ─────────────────────────────────────────────────────────────────

async function loadAbsences(container) {
    const data = await apiFetch('absences');
    let html = `
        <div class="page-header">
            <h1>📋 Hiányzások</h1>
            <p>Mulasztások nyilvántartása</p>
            ${currentUser.role !== 'student' ? `<div class="page-actions">
                <button onclick="openAddAbsenceModal()" class="btn-primary btn-sm">+ Hiányzás rögzítése</button>
            </div>` : ''}
        </div>`;

    if (data.success && data.absences.length > 0) {
        const total      = data.absences.length;
        const justified  = data.absences.filter(a => a.type === 'igazolt').length;
        const unjustified= data.absences.filter(a => a.type === 'igazolatlan').length;
        const late       = data.absences.filter(a => a.type === 'késés').length;

        html += `<div class="card-grid">
            <div class="stat-card" style="background:linear-gradient(135deg,#3b82f6,#2563eb)"><div class="stat-label">Összes</div><div class="stat-value">${total}</div></div>
            <div class="stat-card" style="background:linear-gradient(135deg,#10b981,#059669)"><div class="stat-label">Igazolt</div><div class="stat-value">${justified}</div></div>
            <div class="stat-card" style="background:linear-gradient(135deg,#ef4444,#dc2626)"><div class="stat-label">Igazolatlan</div><div class="stat-value">${unjustified}</div></div>
            <div class="stat-card" style="background:linear-gradient(135deg,#f59e0b,#d97706)"><div class="stat-label">Késések</div><div class="stat-value">${late}</div></div>
        </div>`;

        html += '<div class="card"><div class="card-header"><h3>Részletes lista</h3></div><div class="table-container"><table><thead><tr>';
        if (currentUser.role !== 'student') html += '<th>Diák</th>';
        html += '<th>Dátum</th><th>Óra</th><th>Tantárgy</th><th>Típus</th><th>Indok</th>';
        if (currentUser.role !== 'student') html += '<th>Rögzítette</th><th>Műveletek</th>';
        html += '</tr></thead><tbody>';

        const typeColor = { igazolt:'success', igazolatlan:'danger', 'késés':'warning' };
        data.absences.forEach(a => {
            html += '<tr>';
            if (currentUser.role !== 'student') html += `<td><strong>${a.student_name||'?'}</strong></td>`;
            html += `<td>${a.date}</td><td>${a.period}. óra</td><td>${a.subject}</td>
                <td><span class="badge badge-${typeColor[a.type]||'info'}">${a.type}</span></td>
                <td>${a.reason||'-'}</td>`;
            if (currentUser.role !== 'student') {
                html += `<td><small>${a.reporter_name||'?'}</small></td>`;
                html += `<td style="white-space:nowrap">
                    ${a.type !== 'igazolt'
                        ? `<button onclick="justifyAbsence(${a.id})" class="btn-success btn-sm" style="padding:4px 8px" title="Igazolás">✓ Igazol</button> `
                        : ''}
                    <button onclick="deleteAbsence(${a.id})" class="btn-danger btn-sm" style="padding:4px 8px">✕</button>
                </td>`;
            }
            html += '</tr>';
        });
        html += '</tbody></table></div></div>';
    } else {
        html += emptyState('📋','Nincs hiányzás','Jelenleg nincsenek rögzített hiányzások.');
    }
    container.innerHTML = html;
}

async function openAddAbsenceModal() {
    const data = await apiFetch('students');
    const byClass = {};
    if (data.success) data.students.forEach(s => { (byClass[s.class]??=[]).push(s); });
    let opts = Object.keys(byClass).sort().map(c =>
        `<optgroup label="${c}">${byClass[c].map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}</optgroup>`
    ).join('');

    inject(`
        <div class="modal show" id="absenceModal">
          <div class="modal-content">
            <div class="modal-header"><h2>Hiányzás rögzítése</h2>
              <button class="close-btn" onclick="closeModal('absenceModal')">×</button></div>
            <form id="absenceForm">
              <div class="form-group"><label>Diák *</label>
                <select id="absenceStudent" required><option value="">Válassz...</option>${opts}</select></div>
              <div class="form-group"><label>Dátum *</label>
                <input type="date" id="absenceDate" required value="${today()}"></div>
              <div class="form-group"><label>Tanítási óra *</label>
                <select id="absencePeriod" required>
                  <option value="">Válassz órát...</option>
                  ${[1,2,3,4,5,6,7,8].map(i=>`<option value="${i}">${i}. óra</option>`).join('')}
                </select></div>
              <div class="form-group"><label>Tantárgy *</label>
                <input type="text" id="absenceSubject" required placeholder="pl. Matematika"></div>
              <div class="form-group"><label>Típus *</label>
                <select id="absenceType" required>
                  <option value="igazolatlan">Igazolatlan</option>
                  <option value="igazolt">Igazolt</option>
                  <option value="késés">Késés</option>
                </select></div>
              <div class="form-group"><label>Indok</label>
                <textarea id="absenceReason" rows="3" placeholder="Opcionális..."></textarea></div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary">Rögzítés</button>
                <button type="button" class="btn-secondary" onclick="closeModal('absenceModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('absenceForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await postFetch('add-absence', {
            student_id: +document.getElementById('absenceStudent').value,
            date:       document.getElementById('absenceDate').value,
            period:     +document.getElementById('absencePeriod').value,
            subject:    document.getElementById('absenceSubject').value,
            type:       document.getElementById('absenceType').value,
            reason:     document.getElementById('absenceReason').value
        });
        if (res.success) { closeModal('absenceModal'); loadPage('absences'); notify('✓ Hiányzás rögzítve!'); }
        else alert(res.message || 'Hiba');
    });
}

// ── MESSAGES ─────────────────────────────────────────────────────────────────

async function loadMessages(container) {
    const data = await apiFetch('messages');
    let html = `<div class="page-header"><h1>💬 Üzenetek</h1><p>Beszélgetések</p>
        <div class="page-actions"><button onclick="openNewMessageModal()" class="btn-primary btn-sm">+ Új üzenet</button></div></div>`;

    if (data.success && data.messages.length > 0) {
        const convs = {};
        data.messages.forEach(m => {
            const otherId = m.from_user_id === currentUser.id ? m.to_user_id : m.from_user_id;
            (convs[otherId] ??= []).push(m);
        });
        html += '<div class="card">';
        Object.keys(convs).forEach(otherIdStr => {
            const oid  = parseInt(otherIdStr, 10);
            const msgs = convs[oid].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            const last = msgs[0];
            const name = last.from_user_id === currentUser.id ? last.to_name : last.from_name;
            const unread = msgs.filter(m => !m.read && m.to_user_id === currentUser.id).length;
            html += `<div class="message-item" onclick="openConversation(${oid}, '${(name||'').replace(/'/g,"\\'")}')">
                <div class="message-header">
                    <span class="message-sender">${name||'?'} ${unread > 0 ? `<span style="background:#ef4444;color:white;border-radius:9px;padding:1px 7px;font-size:11px">${unread}</span>` : ''}</span>
                    <span class="message-time">${last.created_at}</span>
                </div>
                <div class="message-content" style="color:${unread>0?'var(--text)':'var(--text-light)'}">${last.content.substring(0, 100)}${last.content.length > 100 ? '…' : ''}</div>
            </div>`;
        });
        html += '</div>';
    } else {
        html += emptyState('💬','Nincs üzenet');
    }
    container.innerHTML = html;
}

async function openNewMessageModal() {
    const data = await apiFetch('get-teachers');
    let opts = data.success ? data.teachers.map(t => `<option value="${t.id}">${t.name}</option>`).join('') : '';
    inject(`
        <div class="modal show" id="msgModal">
          <div class="modal-content">
            <div class="modal-header"><h2>Új üzenet</h2>
              <button class="close-btn" onclick="closeModal('msgModal')">×</button></div>
            <form id="msgForm">
              <div class="form-group"><label>Címzett</label>
                <select id="msgTo" required><option value="">Válassz...</option>${opts}</select></div>
              <div class="form-group"><label>Tárgy</label>
                <input type="text" id="msgSubject" required></div>
              <div class="form-group"><label>Üzenet</label>
                <textarea id="msgContent" rows="6" required></textarea></div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary">Küldés</button>
                <button type="button" class="btn-secondary" onclick="closeModal('msgModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('msgForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await postFetch('send-message', {
            to_user_id: +document.getElementById('msgTo').value,
            subject:    document.getElementById('msgSubject').value,
            content:    document.getElementById('msgContent').value
        });
        closeModal('msgModal'); loadPage('messages');
    });
}

async function openConversation(otherId, otherName) {
    const otherIdInt = parseInt(otherId, 10);
    // Mark as read
    await postFetch('mark-message-read', { message_id: 0 }); // server ignores 0 but triggers read logic

    const data = await apiFetch('messages');
    const conv = data.messages.filter(m =>
        (m.from_user_id === currentUser.id && m.to_user_id === otherIdInt) ||
        (m.from_user_id === otherIdInt      && m.to_user_id === currentUser.id)
    ).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    let thread = conv.map(m => {
        const sent = m.from_user_id === currentUser.id;
        return `<div class="message-item ${sent ? 'sent' : 'received'}">
            <div class="message-header">
                <span class="message-sender">${sent ? 'Te' : otherName}</span>
                <span class="message-time">${m.created_at}</span>
            </div>
            <div class="message-content">${m.content}</div>
        </div>`;
    }).join('');

    inject(`
        <div class="modal show" id="convModal">
          <div class="modal-content" style="max-width:800px">
            <div class="modal-header"><h2>💬 ${otherName}</h2>
              <button class="close-btn" onclick="closeModal('convModal')">×</button></div>
            <div class="message-thread" id="msgThread">${thread || '<p style="text-align:center;color:var(--text-light);padding:20px">Még nincs üzenet ebben a beszélgetésben.</p>'}</div>
            <form id="replyForm">
              <div class="form-group">
                <textarea id="replyContent" rows="3" placeholder="Válasz..." required></textarea></div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary">Küldés</button>
                <button type="button" class="btn-secondary" onclick="closeModal('convModal')">Bezárás</button>
              </div>
            </form>
          </div>
        </div>`);

    const threadEl = document.getElementById('msgThread');
    if (threadEl) threadEl.scrollTop = threadEl.scrollHeight;

    document.getElementById('replyForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const content = document.getElementById('replyContent').value.trim();
        if (!content) return;
        await postFetch('send-message', {
            to_user_id: otherIdInt,
            subject:    'RE: Válasz',
            content
        });
        closeModal('convModal');
        openConversation(otherIdInt, otherName); // reopen with new message
    });
}

// ── ANNOUNCEMENTS ────────────────────────────────────────────────────────────

async function loadAnnouncements(container) {
    const data = await apiFetch('announcements');
    const canPost = currentUser.role !== 'student';
    let html = `<div class="page-header"><h1>📢 Hírfal</h1><p>Belső közlemények</p>
        ${canPost ? `<div class="page-actions"><button onclick="openAnnModal()" class="btn-primary btn-sm">+ Új közlemény</button></div>` : ''}</div>`;

    if (data.success && data.announcements.length > 0) {
        const prioLabel = { low:'Alacsony', normal:'Normál', high:'Fontos' };
        const prioColor = { low:'info', normal:'success', high:'danger' };
        data.announcements.forEach(a => {
            html += `
                <div class="card" style="border-left:4px solid var(--${prioColor[a.priority]||'info'})">
                    <div class="card-header">
                        <h3>${a.title}</h3>
                        <span class="badge badge-${prioColor[a.priority]||'info'}">${prioLabel[a.priority]||a.priority}</span>
                    </div>
                    <p style="line-height:1.6">${a.content}</p>
                    <div style="margin-top:12px;font-size:13px;color:var(--text-light);display:flex;justify-content:space-between;align-items:center">
                        <span>✍️ ${a.author_name}</span>
                        <span>${a.created_at}</span>
                    </div>
                    ${canPost ? `<div style="margin-top:8px"><button onclick="deleteAnn(${a.id})" class="btn-danger btn-sm">Törlés</button></div>` : ''}
                </div>`;
        });
    } else {
        html += emptyState('📢','Nincs közlemény','Jelenleg nincsenek közzétett közlemények.');
    }
    container.innerHTML = html;
}

async function openAnnModal() {
    inject(`
        <div class="modal show" id="annModal">
          <div class="modal-content">
            <div class="modal-header"><h2>Új közlemény</h2>
              <button class="close-btn" onclick="closeModal('annModal')">×</button></div>
            <form id="annForm">
              <div class="form-group"><label>Cím *</label>
                <input type="text" id="annTitle" required></div>
              <div class="form-group"><label>Tartalom *</label>
                <textarea id="annContent" rows="6" required></textarea></div>
              <div class="form-group"><label>Prioritás</label>
                <select id="annPriority">
                  <option value="low">Alacsony</option>
                  <option value="normal" selected>Normál</option>
                  <option value="high">Fontos / Sürgős</option>
                </select></div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary">Közzététel</button>
                <button type="button" class="btn-secondary" onclick="closeModal('annModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('annForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await postFetch('add-announcement', {
            title:    document.getElementById('annTitle').value,
            content:  document.getElementById('annContent').value,
            priority: document.getElementById('annPriority').value
        });
        if (res.success) { closeModal('annModal'); loadPage('announcements'); notify('✓ Közlemény közzétéve!'); }
        else alert(res.message);
    });
}

async function deleteAnn(id) {
    if (!confirm('Törli a közleményt?')) return;
    const res = await postFetch('delete-announcement', { id });
    if (res.success) { loadPage('announcements'); notify('Közlemény törölve.'); }
}

// ── ROOMS ────────────────────────────────────────────────────────────────────

async function loadRooms(container) {
    const data = await apiFetch('rooms');
    let html = `<div class="page-header"><h1>🏫 Termek</h1><p>Termek és kapacitások</p>
        <div class="page-actions">
            <button onclick="openRoomModal()" class="btn-primary btn-sm">+ Új terem</button>
        </div></div>`;

    if (data.success && data.rooms.length > 0) {
        html += '<div class="card-grid">';
        data.rooms.forEach(r => {
            const pct = Math.min(100, Math.round((r.occupied||0) / r.capacity * 100));
            html += `
                <div class="card" style="margin-bottom:0">
                    <div class="card-header">
                        <h3>${r.name}</h3>
                        <span class="badge badge-info">${r.code}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;margin-bottom:8px">
                        <span>👥 Kapacitás</span><strong>${r.capacity} fő</strong>
                    </div>
                    ${r.description ? `<p style="font-size:13px;color:var(--text-light);margin-bottom:8px">${r.description}</p>` : ''}
                    <div style="display:flex;gap:8px;margin-top:12px">
                        <button onclick="openRoomModal(${JSON.stringify(r).replace(/"/g,'&quot;')})" class="btn-secondary btn-sm">Szerkesztés</button>
                        <button onclick="deleteRoom(${r.id})" class="btn-danger btn-sm">Törlés</button>
                    </div>
                </div>`;
        });
        html += '</div>';
    } else {
        html += emptyState('🏫','Nincs terem','Még nem adtak hozzá termet.');
    }
    container.innerHTML = html;
}

function openRoomModal(room = null) {
    const edit = !!room;
    inject(`
        <div class="modal show" id="roomModal">
          <div class="modal-content">
            <div class="modal-header">
              <h2>${edit ? 'Terem szerkesztése' : 'Új terem'}</h2>
              <button class="close-btn" onclick="closeModal('roomModal')">×</button>
            </div>
            <form id="roomForm">
              <div class="form-row" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
                <div class="form-group"><label>Terem neve *</label>
                  <input type="text" id="rName" required value="${room?.name||''}"></div>
                <div class="form-group"><label>Kód *</label>
                  <input type="text" id="rCode" required placeholder="pl. T101" value="${room?.code||''}"></div>
              </div>
              <div class="form-group"><label>Kapacitás (fő) *</label>
                <input type="number" id="rCapacity" required min="1" max="200" value="${room?.capacity||30}"></div>
              <div class="form-group"><label>Leírás</label>
                <input type="text" id="rDesc" placeholder="pl. Számítástechnikai terem" value="${room?.description||''}"></div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary">${edit ? 'Mentés' : 'Hozzáadás'}</button>
                <button type="button" class="btn-secondary" onclick="closeModal('roomModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('roomForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            name:        document.getElementById('rName').value,
            code:        document.getElementById('rCode').value,
            capacity:    +document.getElementById('rCapacity').value,
            description: document.getElementById('rDesc').value
        };
        if (edit) payload.id = room.id;
        const res = await postFetch(edit ? 'update-room' : 'add-room', payload);
        if (res.success) { closeModal('roomModal'); loadPage('rooms'); notify(`✓ Terem ${edit?'frissítve':'hozzáadva'}!`); }
        else alert(res.message || 'Hiba');
    });
}

async function deleteRoom(id) {
    if (!confirm('Biztosan törlöd a termet?')) return;
    const res = await postFetch('delete-room', { id });
    if (res.success) { loadPage('rooms'); notify('Terem törölve.'); }
    else alert(res.message || 'Hiba');
}

// ── USERS / BULK IMPORT ───────────────────────────────────────────────────────

async function loadUsers(container) {
    const data = await apiFetch('users');
    let html = `
        <div class="page-header">
            <h1>👤 Felhasználók</h1>
            <p>Felhasználók kezelése</p>
            <div class="page-actions">
                <button onclick="openBulkModal()" class="btn-success btn-sm">📥 Osztály import</button>
                <button onclick="openAddUserModal()" class="btn-primary btn-sm">+ Új felhasználó</button>
            </div>
        </div>`;

    if (data.success && data.users && data.users.length > 0) {
        const byRole = { student: [], teacher: [], principal: [] };
        data.users.forEach(u => (byRole[u.role]??=[]).push(u));
        const roleLabel = { student:'Diákok', teacher:'Tanárok', principal:'Igazgatók' };

        ['principal','teacher','student'].forEach(role => {
            const users = byRole[role];
            if (!users || !users.length) return;
            html += `<div class="card"><div class="card-header"><h3>${roleLabel[role]} (${users.length})</h3></div>
                <div class="table-container"><table><thead><tr>
                    <th>Név</th><th>Felhasználónév</th><th>Osztály</th><th>Email</th><th></th>
                </tr></thead><tbody>`;
            users.forEach(u => {
                html += `<tr>
                    <td><strong>${u.name}</strong></td>
                    <td><code>${u.username}</code></td>
                    <td>${u.class||'-'}</td>
                    <td>${u.email||'-'}</td>
                    <td><button onclick="deleteUser(${u.id},'${u.name}')" class="btn-danger btn-sm" style="padding:4px 10px">✕</button></td>
                </tr>`;
            });
            html += '</tbody></table></div></div>';
        });
    } else {
        html += emptyState('👤','Nincs felhasználó');
    }
    container.innerHTML = html;
}

function openAddUserModal() {
    inject(`
        <div class="modal show" id="addUserModal">
          <div class="modal-content">
            <div class="modal-header"><h2>Új felhasználó</h2>
              <button class="close-btn" onclick="closeModal('addUserModal')">×</button></div>
            <form id="addUserForm">
              <div class="form-group"><label>Teljes név *</label>
                <input type="text" id="uName" required></div>
              <div class="form-group"><label>Felhasználónév *</label>
                <input type="text" id="uUsername" required></div>
              <div class="form-group"><label>Jelszó *</label>
                <input type="password" id="uPassword" required></div>
              <div class="form-row" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
                <div class="form-group"><label>Szerepkör *</label>
                  <select id="uRole" required onchange="toggleClassField()">
                    <option value="student">Diák</option>
                    <option value="teacher">Tanár</option>
                    <option value="principal">Igazgató</option>
                  </select></div>
                <div class="form-group" id="classFieldWrap"><label>Osztály</label>
                  <input type="text" id="uClass" placeholder="pl. 9.A"></div>
              </div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary">Hozzáadás</button>
                <button type="button" class="btn-secondary" onclick="closeModal('addUserModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('addUserForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await postFetch('add-user', {
            name:     document.getElementById('uName').value,
            username: document.getElementById('uUsername').value,
            password: document.getElementById('uPassword').value,
            role:     document.getElementById('uRole').value,
            class:    document.getElementById('uClass').value
        });
        if (res.success) { closeModal('addUserModal'); loadPage('users'); notify('✓ Felhasználó hozzáadva!'); }
        else alert(res.message || 'Hiba');
    });
}

function toggleClassField() {
    const role = document.getElementById('uRole')?.value;
    const wrap = document.getElementById('classFieldWrap');
    if (wrap) wrap.style.display = role === 'student' ? '' : 'none';
}

async function deleteUser(id, name) {
    if (!confirm(`Biztosan törlöd: ${name}?`)) return;
    const res = await postFetch('delete-user', { id });
    if (res.success) { loadPage('users'); notify(`${name} törölve.`); }
    else alert(res.message || 'Hiba');
}

// Bulk (CSV-szerű) osztály import
function openBulkModal() {
    inject(`
        <div class="modal show" id="bulkModal">
          <div class="modal-content">
            <div class="modal-header"><h2>📥 Osztály tömeges importálása</h2>
              <button class="close-btn" onclick="closeModal('bulkModal')">×</button></div>
            <form id="bulkForm">
              <div class="form-group"><label>Osztály neve *</label>
                <input type="text" id="bulkClass" required placeholder="pl. 9.A"></div>
              <div class="form-group">
                <label>Diákok listája *
                  <small style="font-weight:400;color:var(--text-light)"> – soronként egy név, vagy CSV (Teljes Név;email)</small>
                </label>
                <textarea id="bulkNames" rows="12" required placeholder="Kovács János\nNagy Péter\nSzabó Anna\n\n-- vagy CSV formátum --\nKovács János;kovacs@iskola.hu\nNagy Péter;nagy@iskola.hu"></textarea>
              </div>
              <div class="alert alert-info">
                <strong>ℹ️ Automatikus</strong> – felhasználónév és jelszó generálva. Az eredmény a hozzáadás után jelenik meg.
              </div>
              <div class="modal-footer">
                <button type="submit" class="btn-success">Import indítása</button>
                <button type="button" class="btn-secondary" onclick="closeModal('bulkModal')">Mégse</button>
              </div>
            </form>
            <div id="bulkResult" class="hidden"></div>
          </div>
        </div>`);

    document.getElementById('bulkForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const rawLines = document.getElementById('bulkNames').value.split('\n').map(l => l.trim()).filter(Boolean);
        const students = rawLines.map(line => {
            const parts = line.split(';');
            return { name: parts[0].trim(), email: parts[1]?.trim() || null };
        });

        const res = await postFetch('bulk-add-students-fast', {
            class_name: document.getElementById('bulkClass').value,
            students
        });

        if (res.success) {
            document.getElementById('bulkForm').classList.add('hidden');
            let table = `
                <div class="alert alert-success"><strong>✓ Sikeres!</strong> ${res.count} diák importálva.</div>
                <div class="table-container"><table>
                    <thead><tr><th>Név</th><th>Felhasználónév</th><th>Jelszó</th><th>Email</th></tr></thead>
                    <tbody>`;
            res.added.forEach(s => {
                table += `<tr>
                    <td>${s.name}</td>
                    <td><code>${s.username}</code></td>
                    <td><code>${s.password}</code></td>
                    <td>${s.email||'-'}</td>
                </tr>`;
            });
            table += `</tbody></table></div>
                <div style="margin-top:12px;font-size:13px;color:var(--text-light)">
                    💡 Mentsd el ezeket az adatokat, a jelszavak nem lesznek újra megjelenítve!
                </div>
                <div class="modal-footer">
                    <button onclick="copyCredentials()" class="btn-secondary">📋 Másolás</button>
                    <button onclick="closeModal('bulkModal');loadPage('users')" class="btn-primary">Bezárás</button>
                </div>`;
            const resultEl = document.getElementById('bulkResult');
            resultEl.innerHTML = table;
            resultEl.classList.remove('hidden');
            // Store for copy
            window._lastImport = res.added;
        } else {
            alert(res.message || 'Import sikertelen');
        }
    });
}

function copyCredentials() {
    if (!window._lastImport) return;
    const text = window._lastImport.map(s => `${s.name}\t${s.username}\t${s.password}`).join('\n');
    navigator.clipboard.writeText(text).then(() => notify('📋 Vágólapra másolva!'));
}

// ── CLASSES ───────────────────────────────────────────────────────────────────

async function loadClasses(container) {
    const data = await apiFetch('students');
    const isP  = currentUser.role === 'principal';
    let html = `
        <div class="page-header">
            <h1>👥 Osztályok</h1>
            <p>Osztályok és diákok áttekintése</p>
            ${isP ? `<div class="page-actions">
                <button onclick="openAddScheduleModal()" class="btn-primary btn-sm">📅 Óra hozzáadása</button>
            </div>` : currentUser.role==='teacher' ? `<div class="page-actions">
                <button onclick="openAddScheduleModal()" class="btn-primary btn-sm">📅 Saját óra hozzáadása</button>
            </div>` : ''}
        </div>`;

    if (data.success && data.students && data.students.length > 0) {
        const byClass = {};
        data.students.forEach(s => (byClass[s.class||'Nincs osztály']??=[]).push(s));
        Object.keys(byClass).sort().forEach(cls => {
            const students = byClass[cls];
            html += `
                <div class="card">
                    <div class="card-header">
                        <h3>📚 ${cls}</h3>
                        <span class="badge badge-info">${students.length} fő</span>
                    </div>
                    <div class="table-container"><table><thead><tr>
                        <th>Név</th><th>Felhasználónév</th><th>Email</th>
                        ${isP?'<th></th>':''}
                    </tr></thead><tbody>
                        ${students.map(s=>`<tr>
                            <td>${s.name}</td>
                            <td><code>${s.username||'-'}</code></td>
                            <td>${s.email||'-'}</td>
                            ${isP?`<td><button onclick="moveStudent(${s.id},'${s.name}')" class="btn-secondary btn-sm" style="padding:4px 8px">Áthelyezés</button></td>`:''}
                        </tr>`).join('')}
                    </tbody></table></div>
                </div>`;
        });
    } else {
        html += emptyState('👥','Nincs diák','Még nincsenek diákok az adatbázisban.');
    }
    container.innerHTML = html;
}

async function justifyAbsence(id) {
    const reason = prompt('Igazolás indoka (pl. orvosi igazolás):');
    if (reason === null) return; // cancelled
    const res = await postFetch('update-absence', { id, type: 'igazolt', reason });
    if (res.success) { loadPage('absences'); notify('✓ Hiányzás igazolva!'); }
    else alert(res.message || 'Hiba');
}

async function deleteAbsence(id) {
    if (!confirm('Biztosan törlöd ezt a hiányzást?')) return;
    const res = await postFetch('delete-absence', { id });
    if (res.success) { loadPage('absences'); notify('Hiányzás törölve.'); }
    else alert(res.message || 'Hiba');
}

// ── CLASSES ───────────────────────────────────────────────────────────────────

async function loadClasses(container) {
    const data = await apiFetch('students');
    const isP  = currentUser.role === 'principal';
    const isT  = currentUser.role === 'teacher';
    let html = `
        <div class="page-header">
            <h1>👥 Osztályok</h1>
            <p>Osztályok és diákok áttekintése</p>
            <div class="page-actions">
                ${isP ? `<button onclick="openCreateClassModal()" class="btn-success btn-sm">+ Új osztály</button>` : ''}
                ${isP || isT ? `<button onclick="openAddScheduleModal()" class="btn-primary btn-sm">📅 Óra hozzáadása</button>` : ''}
            </div>
        </div>`;

    if (data.success && data.students && data.students.length > 0) {
        const byClass = {};
        data.students.forEach(s => (byClass[s.class||'Nincs osztály']??=[]).push(s));
        Object.keys(byClass).sort().forEach(cls => {
            const students = byClass[cls];
            html += `
                <div class="card">
                    <div class="card-header">
                        <h3>📚 ${cls}</h3>
                        <span class="badge badge-info">${students.length} fő</span>
                    </div>
                    <div class="table-container"><table><thead><tr>
                        <th>Név</th><th>Felhasználónév</th><th>Email</th>
                        ${isP?'<th></th>':''}
                    </tr></thead><tbody>
                        ${students.map(s=>`<tr>
                            <td>${s.name}</td>
                            <td><code>${s.username||'-'}</code></td>
                            <td>${s.email||'-'}</td>
                            ${isP?`<td><button onclick="moveStudent(${s.id},'${s.name.replace(/'/g,"\\'")}','${cls}')" class="btn-secondary btn-sm" style="padding:4px 8px">Áthelyezés</button></td>`:''}
                        </tr>`).join('')}
                    </tbody></table></div>
                </div>`;
        });
    } else {
        html += emptyState('👥','Nincs diák','Még nincsenek diákok. Adj hozzá a Felhasználók menüpontban.');
    }
    container.innerHTML = html;
}

function openCreateClassModal() {
    inject(`
        <div class="modal show" id="createClassModal">
          <div class="modal-content" style="max-width:420px">
            <div class="modal-header"><h2>+ Új osztály</h2>
              <button class="close-btn" onclick="closeModal('createClassModal')">×</button></div>
            <form id="createClassForm">
              <div class="form-group">
                <label>Osztály neve *</label>
                <input type="text" id="newClassName" required placeholder="pl. 11.C">
                <small style="color:var(--text-light)">Az osztály akkor válik teljessé, ha diákokat adsz hozzá.</small>
              </div>
              <div class="alert alert-info" style="margin-top:12px">
                💡 Az osztály létrehozása után a <strong>Felhasználók</strong> menüben tudsz diákokat importálni ebbe az osztályba.
              </div>
              <div class="modal-footer">
                <button type="submit" class="btn-success">Létrehozás</button>
                <button type="button" class="btn-secondary" onclick="closeModal('createClassModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('createClassForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('newClassName').value.trim();
        const res  = await postFetch('create-class', { name });
        if (res.success) {
            closeModal('createClassModal');
            notify(`✓ "${res.name}" osztály létrehozva! Adj hozzá diákokat a Felhasználók menüben.`);
        } else alert(res.message || 'Hiba');
    });
}

async function moveStudent(studentId, name, currentClass) {
    const cls = prompt(`"${name}" áthelyezése\nJelenlegi osztály: ${currentClass}\nÚj osztály (pl. 10.A):`);
    if (!cls || cls.trim() === currentClass) return;
    const res = await postFetch('add-student-to-class', { student_id: studentId, class_name: cls.trim() });
    if (res.success) { loadPage('classes'); notify(`✓ ${name} áthelyezve: ${cls.trim()}`); }
    else alert(res.message);
}

async function openAddScheduleModal() {
    const [roomsRes, teachersRes] = await Promise.all([apiFetch('rooms'), apiFetch('get-teachers')]);
    const rooms    = roomsRes.success    ? roomsRes.rooms    : [];
    const teachers = teachersRes.success ? teachersRes.teachers : [];
    const days  = ['','Hétfő','Kedd','Szerda','Csütörtök','Péntek'];
    const isPri = currentUser.role === 'principal';

    inject(`
        <div class="modal show" id="schedModal">
          <div class="modal-content">
            <div class="modal-header"><h2>📅 Óra hozzáadása az órarendhez</h2>
              <button class="close-btn" onclick="closeModal('schedModal')">×</button></div>
            <form id="schedForm">
              <div class="form-group"><label>Tantárgy *</label>
                <input type="text" id="sSubject" required placeholder="pl. Matematika"></div>
              ${isPri ? `<div class="form-group"><label>Tanár *</label>
                <select id="sTeacher" required>
                  <option value="">Válassz...</option>
                  ${teachers.map(t=>`<option value="${t.id}">${t.name}</option>`).join('')}
                </select></div>` : ''}
              <div class="form-row" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
                <div class="form-group"><label>Nap *</label>
                  <select id="sDay" required>
                    <option value="">Válassz...</option>
                    ${days.slice(1).map((d,i)=>`<option value="${i+1}">${d}</option>`).join('')}
                  </select></div>
                <div class="form-group"><label>Óra *</label>
                  <select id="sPeriod" required>
                    ${[1,2,3,4,5,6,7,8].map(i=>`<option value="${i}">${i}. óra</option>`).join('')}
                  </select></div>
              </div>
              <div class="form-group"><label>Terem *</label>
                <select id="sRoom" required>
                  <option value="">Válassz termet...</option>
                  ${rooms.map(r=>`<option value="${r.id}">${r.name} (${r.code}) – ${r.capacity} fő</option>`).join('')}
                </select></div>
              <div class="form-group"><label>Osztályok * <small style="font-weight:400">(vesszővel elválasztva, pl. 9.A,9.B)</small></label>
                <input type="text" id="sClasses" required placeholder="9.A"></div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary">Hozzáadás</button>
                <button type="button" class="btn-secondary" onclick="closeModal('schedModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('schedForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const cls = document.getElementById('sClasses').value.split(',').map(s=>s.trim()).filter(Boolean);
        const payload = {
            subject:       document.getElementById('sSubject').value,
            day_of_week:   +document.getElementById('sDay').value,
            period:        +document.getElementById('sPeriod').value,
            room_id:       +document.getElementById('sRoom').value,
            class_groups:  cls,
        };
        if (isPri) payload.teacher_id = +document.getElementById('sTeacher').value;
        const res = await postFetch('add-schedule', payload);
        if (res.success) {
            closeModal('schedModal');
            loadPage('schedule');
            if (res.warning) notify(res.warning, 'warning');
            else notify('✓ Óra hozzáadva az órarendhez!');
        } else alert(res.message);
    });
}

// ── EVENTS ────────────────────────────────────────────────────────────────────

async function loadEvents(container) {
    const data = await apiFetch('events');
    const canEdit = currentUser.role !== 'student';
    let html = `
        <div class="page-header">
            <h1>🗓️ Iskolai események</h1>
            <p>Kirándulások, értekezletek, programok</p>
            ${canEdit ? `<div class="page-actions">
                <button onclick="openEventModal()" class="btn-primary btn-sm">+ Új esemény</button>
            </div>` : ''}
        </div>`;

    if (data.success && data.events.length > 0) {
        const typeIcon = { kirándulás:'🚌', értekezlet:'📋', ünnepség:'🎉', verseny:'🏆', egyéb:'📌' };
        const today = new Date().toISOString().split('T')[0];
        const upcoming = data.events.filter(e => e.date >= today);
        const past     = data.events.filter(e => e.date < today);

        if (upcoming.length) {
            html += '<h3 style="margin-bottom:16px;color:var(--text-light)">Közelgő események</h3>';
            upcoming.forEach(e => html += eventCard(e, typeIcon, canEdit));
        }
        if (past.length) {
            html += '<h3 style="margin-bottom:16px;margin-top:8px;color:var(--text-light)">Korábbi események</h3>';
            past.forEach(e => html += eventCard(e, typeIcon, canEdit));
        }
    } else {
        html += emptyState('🗓️','Nincs esemény','Jelenleg nincsenek rögzített iskolai események.');
    }
    container.innerHTML = html;
}

function eventCard(e, typeIcon, canEdit) {
    const icon = typeIcon[e.type] || '📌';
    const cls  = e.target_classes?.length ? e.target_classes.join(', ') : 'Mindenki';
    const end  = e.end_date ? ` – ${e.end_date}` : '';
    return `
        <div class="card" style="border-left:4px solid var(--primary)">
            <div class="card-header">
                <h3>${icon} ${e.title}</h3>
                <span class="badge badge-info">${e.type}</span>
            </div>
            <div style="display:flex;gap:24px;flex-wrap:wrap;font-size:14px;margin-bottom:8px">
                <span>📅 <strong>${e.date}${end}</strong></span>
                <span>👥 ${cls}</span>
                <span>✍️ ${e.organizer_name}</span>
            </div>
            <p style="color:var(--text-light);line-height:1.6">${e.description||''}</p>
            ${canEdit ? `<div style="margin-top:12px">
                <button onclick="deleteEvent(${e.id})" class="btn-danger btn-sm">Törlés</button>
            </div>` : ''}
        </div>`;
}

async function openEventModal() {
    const studRes = await apiFetch('class-list');
    const classes = studRes.success ? studRes.classes : [];
    const types   = ['kirándulás','értekezlet','ünnepség','verseny','egyéb'];

    inject(`
        <div class="modal show" id="eventModal">
          <div class="modal-content">
            <div class="modal-header"><h2>🗓️ Új esemény</h2>
              <button class="close-btn" onclick="closeModal('eventModal')">×</button></div>
            <form id="eventForm">
              <div class="form-group"><label>Megnevezés *</label>
                <input type="text" id="evTitle" required></div>
              <div class="form-row" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
                <div class="form-group"><label>Kezdő dátum *</label>
                  <input type="date" id="evDate" required value="${today()}"></div>
                <div class="form-group"><label>Záró dátum (opcionális)</label>
                  <input type="date" id="evEndDate"></div>
              </div>
              <div class="form-group"><label>Típus</label>
                <select id="evType">
                  ${types.map(t=>`<option value="${t}">${t}</option>`).join('')}
                </select></div>
              <div class="form-group"><label>Leírás</label>
                <textarea id="evDesc" rows="4" placeholder="Részletek, teendők, tudnivalók..."></textarea></div>
              <div class="form-group"><label>Érintett osztályok <small style="font-weight:400">(üres = mindenki)</small></label>
                <div style="display:flex;flex-wrap:wrap;gap:8px" id="classChecks">
                  ${classes.map(c=>`
                    <label style="display:flex;align-items:center;gap:4px;font-weight:400;cursor:pointer">
                      <input type="checkbox" value="${c.name}" style="width:auto;padding:0"> ${c.name} (${c.count} fő)
                    </label>`).join('')}
                </div>
              </div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary">Mentés</button>
                <button type="button" class="btn-secondary" onclick="closeModal('eventModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('eventForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const checked = [...document.querySelectorAll('#classChecks input:checked')].map(i=>i.value);
        const res = await postFetch('add-event', {
            title:          document.getElementById('evTitle').value,
            date:           document.getElementById('evDate').value,
            end_date:       document.getElementById('evEndDate').value || null,
            type:           document.getElementById('evType').value,
            description:    document.getElementById('evDesc').value,
            target_classes: checked,
        });
        if (res.success) { closeModal('eventModal'); loadPage('events'); notify('✓ Esemény létrehozva!'); }
        else alert(res.message);
    });
}

async function deleteEvent(id) {
    if (!confirm('Törli az eseményt?')) return;
    const res = await postFetch('delete-event', { id });
    if (res.success) { loadPage('events'); notify('Esemény törölve.'); }
}

// ── DOCUMENTS ────────────────────────────────────────────────────────────────

async function loadDocuments(container) {
    const data = await apiFetch('documents');
    const canUpload = currentUser.role !== 'student';
    let html = `
        <div class="page-header">
            <h1>📁 Dokumentumok</h1>
            <p>Letölthető anyagok, körlevelek, engedélyek</p>
            ${canUpload ? `<div class="page-actions">
                <button onclick="openUploadModal()" class="btn-primary btn-sm">⬆️ Feltöltés</button>
            </div>` : ''}
        </div>`;

    if (data.success && data.documents.length > 0) {
        const catIcon = { házi_feladat:'📝', kirándulás:'🚌', körlevél:'📢', 'vizsga anyag':'📖', egyéb:'📄' };
        const byCat = {};
        data.documents.forEach(d => (byCat[d.category??'egyéb']??=[]).push(d));

        Object.entries(byCat).forEach(([cat, docs]) => {
            html += `<div class="card">
                <div class="card-header">
                    <h3>${catIcon[cat]||'📄'} ${cat.charAt(0).toUpperCase()+cat.slice(1)}</h3>
                    <span class="badge badge-info">${docs.length} fájl</span>
                </div>
                <div class="table-container"><table><thead><tr>
                    <th>Cím</th><th>Fájl</th><th>Méret</th><th>Osztály</th><th>Feltöltő</th><th>Dátum</th><th></th>
                </tr></thead><tbody>`;
            docs.forEach(d => {
                const sz   = d.size > 1048576 ? (d.size/1048576).toFixed(1)+' MB' : Math.round(d.size/1024)+' KB';
                const cls  = d.target_classes?.length ? d.target_classes.join(', ') : 'Mindenki';
                const icon = {pdf:'📕',doc:'📘',docx:'📘',xls:'📗',xlsx:'📗',
                              ppt:'📙',pptx:'📙',jpg:'🖼️',jpeg:'🖼️',png:'🖼️',zip:'🗜️'}[d.type]||'📄';
                html += `<tr>
                    <td><strong>${d.title}</strong>${d.description?`<br><small style="color:var(--text-light)">${d.description}</small>`:''}</td>
                    <td>${icon} <code style="font-size:12px">.${d.type}</code></td>
                    <td>${sz}</td>
                    <td>${cls}</td>
                    <td><small>${d.uploader_name}</small></td>
                    <td><small>${d.created_at?.substring(0,10)}</small></td>
                    <td style="white-space:nowrap">
                        <a href="api.php?action=download&file=${encodeURIComponent(d.filename)}" 
                           class="btn-primary btn-sm" style="text-decoration:none;padding:6px 12px">⬇️ Letöltés</a>
                        ${canUpload ? `<button onclick="deleteDoc(${d.id})" class="btn-danger btn-sm" style="margin-left:4px">✕</button>` : ''}
                    </td>
                </tr>`;
            });
            html += '</tbody></table></div></div>';
        });
    } else {
        html += emptyState('📁','Nincs dokumentum','Még nem töltöttek fel anyagokat.');
    }
    container.innerHTML = html;
}

async function openUploadModal() {
    const studRes = await apiFetch('class-list');
    const classes = studRes.success ? studRes.classes : [];
    const cats    = ['házi_feladat','kirándulás','körlevél','vizsga anyag','egyéb'];

    inject(`
        <div class="modal show" id="uploadModal">
          <div class="modal-content">
            <div class="modal-header"><h2>⬆️ Dokumentum feltöltése</h2>
              <button class="close-btn" onclick="closeModal('uploadModal')">×</button></div>
            <form id="uploadForm" enctype="multipart/form-data">
              <div class="form-group"><label>Cím *</label>
                <input type="text" id="docTitle" required></div>
              <div class="form-group"><label>Fájl * <small style="font-weight:400">(max 20 MB – PDF, Word, Excel, PPT, kép, ZIP)</small></label>
                <input type="file" id="docFile" required accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.zip"></div>
              <div class="form-row" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
                <div class="form-group"><label>Kategória</label>
                  <select id="docCat">
                    ${cats.map(c=>`<option value="${c}">${c}</option>`).join('')}
                  </select></div>
              </div>
              <div class="form-group"><label>Leírás</label>
                <input type="text" id="docDesc" placeholder="Opcionális rövid leírás..."></div>
              <div class="form-group"><label>Látható osztályok <small style="font-weight:400">(üres = mindenki)</small></label>
                <div style="display:flex;flex-wrap:wrap;gap:8px" id="docClsChecks">
                  ${classes.map(c=>`
                    <label style="display:flex;align-items:center;gap:4px;font-weight:400;cursor:pointer">
                      <input type="checkbox" value="${c.name}" style="width:auto;padding:0"> ${c.name}
                    </label>`).join('')}
                </div>
              </div>
              <div id="uploadProgress" class="hidden">
                <div class="alert alert-info">⏳ Feltöltés folyamatban...</div>
              </div>
              <div class="modal-footer">
                <button type="submit" class="btn-primary" id="uploadBtn">Feltöltés</button>
                <button type="button" class="btn-secondary" onclick="closeModal('uploadModal')">Mégse</button>
              </div>
            </form>
          </div>
        </div>`);

    document.getElementById('uploadForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const file = document.getElementById('docFile').files[0];
        if (!file) return alert('Válassz fájlt!');

        document.getElementById('uploadProgress').classList.remove('hidden');
        document.getElementById('uploadBtn').disabled = true;

        const checked = [...document.querySelectorAll('#docClsChecks input:checked')].map(i=>i.value);
        const fd = new FormData();
        fd.append('file',            file);
        fd.append('title',           document.getElementById('docTitle').value);
        fd.append('category',        document.getElementById('docCat').value);
        fd.append('description',     document.getElementById('docDesc').value);
        fd.append('target_classes',  JSON.stringify(checked));

        const res = await fetch(`${API_URL}?action=upload-document`, { method:'POST', body: fd });
        const data = await res.json();
        if (data.success) {
            closeModal('uploadModal'); loadPage('documents'); notify('✓ Dokumentum feltöltve!');
        } else alert(data.message || 'Feltöltési hiba');
    });
}

async function deleteDoc(id) {
    if (!confirm('Törli a dokumentumot?')) return;
    const res = await postFetch('delete-document', { id });
    if (res.success) { loadPage('documents'); notify('Dokumentum törölve.'); }
}

// ── UTILITY ───────────────────────────────────────────────────────────────────

async function apiFetch(action) {
    const res = await fetch(`${API_URL}?action=${action}`);
    return res.json();
}

async function postFetch(action, body) {
    const res = await fetch(`${API_URL}?action=${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    return res.json();
}

function inject(html) {
    document.body.insertAdjacentHTML('beforeend', html);
}

function emptyState(icon, title, sub = '') {
    return `<div class="card"><div class="empty-state">
        <div class="empty-state-icon">${icon}</div>
        <h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}
    </div></div>`;
}

function today() {
    return new Date().toISOString().split('T')[0];
}

init();