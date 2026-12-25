// =========================================================================
// VOCP Learning Space — แถบบน เมนูด้านซ้าย และ Dashboard ทุกบทบาท (ตามภาพตัวอย่าง 14/12/2569)
// ไฟล์นี้อ่านข้อมูลเดิมมาแสดงเท่านั้น สูตร สิทธิ์ และการบันทึกยังอยู่ที่ index.html / counsel.js / Apps Script
// =========================================================================
const VP_ICONS = {
    home: '<path d="M3 11 12 3l9 8M5.500 9.500V20h13V9.500M9.500 20v-6h5v6"/>',
    doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
    lotus: '<path d="M12 19c-3.500-3-3.500-9 0-13 3.500 4 3.500 10 0 13ZM12 19c-4 0-6.500-3-6.500-8 1.800.3 3.200 1.200 4.200 2.500M12 19c4 0 6.500-3 6.500-8-1.800.3-3.200 1.200-4.200 2.500M5.600 13.500C4.300 13.500 3 13.800 2 14.300 3.500 17.500 7 19.300 12 19M18.400 13.500c1.300 0 2.600.3 3.600.8-1.500 3.200-5 5-10 4.700"/>',
    check: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M9 15.500l2 2 4-4"/>',
    cal: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.500h6V4zM9 10h6M9 14h6M9 17.500h4"/>',
    meditate: '<circle cx="12" cy="5.500" r="2.500"/><path d="M12 9c-3 0-4 2-4.500 6M12 9c3 0 4 2 4.500 6M8 15c1 1.500 7 1.500 8 0M4 18.500c0-1.500 2-2.500 4-2h8c2-.5 4 .5 4 2s-1.500 2-3 2H7c-1.500 0-3-.5-3-2Z"/>',
    chat: '<path d="M15.500 9.500c0 3-2.900 5.500-6.500 5.500-.9 0-1.700-.1-2.500-.4L3 16l1-3C3 12 2.500 10.800 2.500 9.500 2.500 6.500 5.400 4 9 4s6.500 2.500 6.500 5.500Z"/><path d="M17.500 9.200c2.400.7 4 2.500 4 4.800 0 1.200-.5 2.300-1.300 3.200l.8 2.800-3.200-1.200c-3 .8-6-.2-7.300-2.300"/>',
    bubble: '<path d="M21 11.500c0 4.100-4 7.500-9 7.500-1.200 0-2.400-.2-3.500-.6L4 20l1.200-3.700C3.800 15 3 13.300 3 11.500 3 7.400 7 4 12 4s9 3.400 9 7.500Z"/><path d="M8 11.500h.01M12 11.500h.01M16 11.500h.01" stroke-width="2.400"/>',
    idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="11" r="2"/><path d="M5.500 16c.5-1.700 5.500-1.700 6 0M14.500 10h4M14.500 14h4"/>',
    people: '<circle cx="9" cy="8" r="3.200"/><path d="M3 19c0-3.500 2.500-5.500 6-5.500s6 2 6 5.500"/><path d="M15.500 5.200a3 3 0 0 1 0 5.700M17.500 14c2.200.6 3.500 2.400 3.500 5"/>',
    group: '<circle cx="12" cy="8" r="3"/><path d="M6.500 19c0-3.300 2.200-5.200 5.500-5.200s5.500 1.900 5.500 5.200z"/><circle cx="5" cy="10" r="2"/><circle cx="19" cy="10" r="2"/><path d="M1.500 17c0-2.200 1.300-3.500 3.500-3.500M22.500 17c0-2.200-1.300-3.500-3.500-3.500"/>',
    gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 2.500l1.300 2.700 2.900-.7 1 2.800 2.800 1-.7 2.900L22 12l-2.700 1.300.7 2.900-2.800 1-1 2.800-2.900-.7L12 22l-1.300-2.700-2.900.7-1-2.800-2.800-1 .7-2.900L2 12l2.700-1.300-.7-2.900 2.800-1 1-2.800 2.900.7z"/>',
    teach: '<path d="M2 9.500 12 5l10 4.500L12 14zM6 11.500V17c3 2.500 9 2.500 12 0v-5.500M21 10v6"/>',
    logout: '<path d="M10 4H5v16h5M9.500 12H21M17 8l4 4-4 4"/>',
    play: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M10.500 9.500v5l4-2.500z" fill="currentColor"/>',
    bell: '<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7.500H4C4 16 6 15 6 10ZM10 20.500c.8 1 3.200 1 4 0"/>',
    user: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20.500c0-4 3-6 7.500-6s7.500 2 7.500 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>', right: '<path d="m9 5 7 7-7 7"/>', left: '<path d="m15 5-7 7 7 7"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.500l3.500 2"/>',
    layers: '<path d="m12 3 9 4.800-9 4.800-9-4.800zM3 12.200l9 4.800 9-4.800M3 16.500l9 4.800 9-4.800"/>',
    book: '<path d="M12 6.500C9.500 4.500 6 4.500 3 5v14c3-.5 6.500-.5 9 1.500 2.500-2 6-2 9-1.500V5c-3-.5-6.500-.5-9 1.500ZM12 6.500v14"/>',
    video: '<rect x="2.500" y="6" width="13" height="12" rx="2"/><path d="m15.500 10.500 6-3v9l-6-3"/>',
    headset: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.800" fill="currentColor"/><rect x="17" y="14" width="4" height="6" rx="1.800" fill="currentColor"/>',
    pen: '<path d="m4 20 1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500 17.500 10"/>',
    place: '<path d="M12 21.500c4.500-5 6.500-8.500 6.500-11.500a6.500 6.500 0 0 0-13 0c0 3 2 6.500 6.500 11.500Z"/><circle cx="12" cy="10" r="2.400"/>',
    data: '<ellipse cx="12" cy="5.500" rx="7.500" ry="2.800"/><path d="M4.500 5.500v13c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800v-13M4.500 10c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800M4.500 14.300c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800"/>',
    key: '<circle cx="8" cy="15.500" r="4.500"/><path d="m11.500 12.500 9-9M17 7l3 3M14.500 9.500l2 2"/>'
};
// 18b13: ชื่อบทบาทของผู้ใช้ปัจจุบัน + สถานะผู้อำนวยการหลักสูตร
function vpRoleText() { return VP_ROLE[currentSession.role] + (isDirector() ? ' · ผู้อำนวยการหลักสูตร' : ''); }
function vpIcon(k, cls) { return `<svg class="vp-i ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VP_ICONS[k] || VP_ICONS.doc}</svg>`; }

// ---------- เมนูหลัก ----------
const VP_NAV_ICONS = { director: 'data', reflect: 'bubble', overview: 'home', teaching: 'teach', materials: 'doc', sangha: 'lotus', attendance: 'check', homework: 'clip', practice_retreat: 'meditate', counseling_log: 'chat', students: 'people', admin_panel: 'gear' };
const VP_ROLE = { student: 'นักศึกษา ป.จว.', teacher: 'อาจารย์ผู้สอน', ta: 'ผู้ช่วยสอน (TA)', admin: 'ผู้ดูแลระบบ (Admin)' };
let vpSideOpen = false, vpBellOpen = false, vpWeek = null;

function vpSetOpen(which, open) {
    if (which === 'side') vpSideOpen = open; else vpBellOpen = open;
    const el = document.getElementById(which === 'side' ? 'vp-side' : 'vp-bell'), b = document.getElementById(which === 'side' ? 'vp-side-btn' : 'vp-bell-btn');
    if (el) el.classList.toggle('is-open', open);
    if (which === 'side') { const s = document.getElementById('vp-shade'); if (s) s.classList.toggle('is-open', open); if (open && el) el.querySelector('button')?.focus(); }
    if (b) b.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', e => { if (vpBellOpen && !e.target.closest('#vp-bell, #vp-bell-btn')) vpSetOpen('bell', false); });
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (vpBellOpen) vpSetOpen('bell', false); if (vpSideOpen) { vpSetOpen('side', false); document.getElementById('vp-side-btn')?.focus(); } });
function vpNav(id) {
    vpSideOpen = vpBellOpen = profileMenuOpen = false;
    if (id === 'teaching' && canGrade()) teachSubTab = 'home';
    goTab(id);
}

// ---------- งานที่รอ (นับจากข้อมูลเดิม) ----------
function vpPendingHomework() {
    const subs = appData.submissions || {}, out = [];
    (appData.assignments || []).filter(a => canManageSubject(a.subject)).forEach(a => (appData.students || []).forEach(st => {
        const s = subs[subKey(a.id, st.id)];
        if (s && (s.text || s.link) && !hasScore(s.score)) out.push(a);
    }));
    return out;
}
function vpPendingReflections() {
    const out = [];
    (appData.sessions || []).filter(s => subjectOfSession(s) && canManageSession(s)).forEach(ses => (appData.students || []).forEach(st => {
        const r = attRecord(st.id, ses.id);
        if (reflectionHasContent(r.reflection) && !(r.reflection && r.reflection.hidden) && !reflectionCommented(r)) out.push(ses);
    }));
    return out;
}
function vpPendingPractice() { return (appData.students || []).reduce((a, s) => a + practicePendingItems(s.id).items.length, 0); }
function vpGo(kind) {
    vpSideOpen = vpBellOpen = profileMenuOpen = false;
    if (kind === 'homework') { const a = vpPendingHomework()[0]; teachSubTab = 'homework'; if (a) { teachSubject = a.subject; teachAssignmentId = a.id; } return goTab('teaching'); }
    if (kind === 'reflections') { const s = vpPendingReflections()[0]; teachSubTab = 'reflections'; if (s) { teachReflSessionId = s.id; teachReflFilter = 'pending'; } return goTab('teaching'); }
    if (kind === 'practice' || kind === 'attendance' || kind === 'teachlog') { teachSubTab = kind; return goTab('teaching'); }
    if (kind === 'counsel') { csView = 'check'; return goTab('counseling_log'); }
    if (kind === 'backup' || kind === 'accounts' || kind === 'schedule') {
        currentTab = kind === 'schedule' ? 'overview' : 'admin_panel'; renderApp();
        const e = document.getElementById('vp-' + kind); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}
// รายการงาน: ใช้ทั้งกระดิ่งและการ์ด "งานที่รอตรวจ"
function vpTasks() {
    const role = currentSession.role;
    if (role === 'student') {
        const hw = studentPendingHomework(currentSession.userId).length;
        // 18a: งานที่ถูกส่งกลับแก้ไข/ไม่อนุมัติ และยังไม่ได้ส่งฉบับแก้ไข
        const uid = currentSession.userId, rvs = appData.reviews || {}, subs = appData.submissions || {};
        let hwBack = 0, prBack = 0, rfBack = 0;
        Object.keys(rvs).forEach(k => {
            const m = k.match(/^(.+?)_rv_([a-z]+)_(.+)$/), rv = rvs[k];
            if (!m || m[1] !== uid || !rv || (rv.status !== 'returned' && rv.status !== 'rejected')) return;
            if (m[2] === 'hw') { const sb = subs[`${m[3]}_${uid}`] || {}; if (!(String(sb.submittedAt || '') > String(rv.at || '') || String(sb.gradedAt || '') > String(rv.at || ''))) hwBack++; }
            else if (m[2] === 'rf') { const r = ((appData.attendance || {})[`${uid}_${m[3]}`] || {}).reflection; if (!(r && String(r.updatedAt || '') > String(rv.at || ''))) rfBack++; }
            else if (m[2] === 'r' || m[2] === 'y' || m[2] === 'd') {
                const st = (appData.practiceByUser || {})[uid] || {}, coll = { r: 'retreats', y: 'daily', d: 'daily30' }[m[2]];
                const x = (Array.isArray(st[coll]) ? st[coll] : []).find(z => z && String(z.id) === m[3]);
                if (x && !(pmEditedAt(x) > String(rv.at || '')) && !getPracticeCheck(uid, m[2], m[3])) prBack++;
            }
        });
        return [{ icon: 'clip', label: '🟠 การบ้านที่ส่งกลับให้แก้ไข', n: hwBack, go: "vpNav('homework')" },
            { icon: 'meditate', label: '🟠 บันทึกปฏิบัติธรรมที่ส่งกลับให้แก้ไข', n: prBack, go: "vpNav('practice_retreat')" },
            { icon: 'pen', label: '🟠 Reflection ประจำคาบที่ส่งกลับให้แก้ไข', n: rfBack, go: "vpNav('attendance')" },
            { icon: 'clip', label: 'การบ้านรายวิชาที่ยังไม่ได้ส่ง', n: hw, go: "vpNav('homework')" },
            { icon: 'chat', label: 'การบ้านฝึกให้การปรึกษา ชุดใหม่หรือขอให้ปรับ', n: csReady() ? csNavCount() : 0, go: "vpNav('counseling_log')" }];
    }
    const cs = { icon: 'bubble', tone: 'violet', label: 'บันทึกการปรึกษา', n: csReady() ? csNavCount() : 0, go: "vpGo('counsel')" };
    if (typeof rcIsSuper === 'function' && rcIsSuper()) {
        let n = 0; try { n = rcItems().filter(x => rcOpen(x.status)).length; } catch (e) {}
        const rcT = { icon: 'doc', tone: 'coral', label: 'ศูนย์ตรวจงานและอนุมัติ (รอตรวจ)', n, go: "vpNav('review_center')" };
        return canGrade() ? [rcT].concat(vpTasksStaff(cs)) : [rcT, cs];
    }
    if (!canGrade()) return [cs];
    return vpTasksStaff(cs);
}
function vpTasksStaff(cs) {
    return [{ icon: 'doc', tone: 'coral', label: 'ตรวจการบ้าน', n: vpPendingHomework().length, go: "vpGo('homework')" },
        { icon: 'pen', tone: 'gold', label: 'การสะท้อนรายคาบ', n: vpPendingReflections().length, go: "vpGo('reflections')" }, cs,
        { icon: 'meditate', tone: 'mint', label: 'บันทึกปฏิบัติธรรม', n: vpPendingPractice(), go: "vpGo('practice')" }];
}

// ---------- โครงหน้า: แถบบน + เมนูด้านซ้าย ----------
function vpShell(navItems, content) {
    const role = currentSession.role, replays = ensureDefaultReplays(appData).length, onReplay = currentTab === 'replays';
    const tasks = vpTasks().filter(t => t.n > 0);
    if (typeof v10BellItems === 'function') tasks.unshift(...v10BellItems()); // 18b10: ประกาศระดับ 2+ · คำตอบเสนอแนะ
    if (sfData && (typeof sfHasNew === 'function' ? sfHasNew() : sfData.hasNew)) tasks.unshift({ icon: 'bubble', label: sfData.hasNew ? 'มีคำอวยพรวันเกิดถึงท่าน' : 'มีคำตอบกลับจากเจ้าของวันเกิด', n: 'ใหม่', go: "vpSetOpen('bell', false); sfOpenInbox()" });
    return `
    <div class="vp-app">
        <header class="vp-top">
            <button type="button" id="vp-side-btn" class="vp-tbtn vp-only-narrow" onclick="vpSetOpen('side', !vpSideOpen)" aria-expanded="${vpSideOpen}" aria-controls="vp-side" aria-label="เปิดเมนูหลัก">${vpIcon('menu')}</button>
            <img src="logo.png?v=1211" alt="" class="vp-logo">
            <div class="vp-brand"><b>${VOCP_BRAND.name}</b><span>${VOCP_BRAND.sub}</span></div>
            <div class="vp-branch" aria-hidden="true"></div>
            <button type="button" class="vp-tbtn vp-replay" onclick="vpNav('replays')" ${onReplay ? 'aria-current="page"' : ''}>${vpIcon('play')}<span>คลิปย้อนหลัง</span></button>
            <div class="vp-pop">
                <button type="button" id="vp-bell-btn" class="vp-tbtn" onclick="toggleProfileMenu(false); vpSetOpen('bell', !vpBellOpen)" aria-expanded="${vpBellOpen}" aria-controls="vp-bell" aria-label="การแจ้งเตือน${tasks.length ? ` มี ${tasks.length} เรื่อง` : ''}">${vpIcon('bell')}${tasks.length ? '<i class="vp-dot"></i>' : ''}</button>
                <div id="vp-bell" class="vp-drop ${vpBellOpen ? 'is-open' : ''}"><b class="vp-drop-h">การแจ้งเตือน</b>
                    ${tasks.length ? tasks.map(t => `<button type="button" class="vp-drop-row" onclick="${t.go}">${vpIcon(t.icon)}<span>${t.label}</span><em>${t.n}</em></button>`).join('') : '<div class="vp-empty">ไม่มีเรื่องที่รอดำเนินการ</div>'}
                </div>
            </div>
            <div class="vp-pop">
                <button type="button" id="profile-menu-btn" class="vp-tbtn vp-me" onclick="vpSetOpen('bell', false); toggleProfileMenu()" aria-expanded="${profileMenuOpen}" aria-controls="profile-menu" aria-label="เมนูโปรไฟล์ ${escapeHTML(currentSession.displayName)}">${sfAvatar()}<span>${escapeHTML(currentSession.displayName)}</span>${vpIcon('down', 'vp-sm')}</button>
                <div id="profile-menu" class="vp-drop ${profileMenuOpen ? 'is-open' : ''}">
                    <div class="vp-drop-h"><b>${escapeHTML(currentSession.displayName)}</b><small>${vpRoleText()}<br>${escapeHTML(currentSession.subtitle || '')}</small></div>
                    ${sfMenu()}
                    <button type="button" class="vp-drop-row" onclick="vpNav('replays')">${vpIcon('play')}<span>คลิปย้อนหลัง</span><em>${replays}</em></button>
                    <button type="button" class="vp-drop-row" onclick="toggleProfileMenu(false); openChangePasswordModal()">${vpIcon('key')}<span>เปลี่ยนรหัสผ่าน</span></button>
                    ${typeof v10Feedback === 'function' && !currentSession.viewAs ? `<button type="button" class="vp-drop-row" onclick="toggleProfileMenu(false); v10Feedback()">${vpIcon('chat')}<span>เสนอแนะการใช้งานระบบ</span></button>` : ''}
                    <button type="button" class="vp-drop-row" onclick="handleLogout()">${vpIcon('logout')}<span>ออกจากระบบ</span></button>
                </div>
            </div>
        </header>
        <div class="vp-body">
            <div id="vp-shade" class="${vpSideOpen ? 'is-open' : ''}" onclick="vpSetOpen('side', false)"></div>
            <nav id="vp-side" class="${vpSideOpen ? 'is-open' : ''}" aria-label="เมนูหลัก">
                ${navItems.map((it, i) => `${it.special && !(navItems[i - 1] || {}).special ? '<hr><b class="vp-side-h">เมนูพิเศษ</b>' : ''}<button type="button" onclick="vpNav('${it.id}')" class="${it.num ? 'vp-numbered' : ''}${it.num === 1 ? ' vp-first' : ''}" ${currentTab === it.id ? 'aria-current="page"' : ''}>${it.num ? `<i class="vp-num" aria-hidden="true">${it.num}</i>` : vpIcon(it.id === 'students' && role === 'student' ? 'idcard' : it.id === 'teaching' && role === 'ta' ? 'clip' : VP_NAV_ICONS[it.id])}<span>${it.html || it.label}</span>${it.n ? `<em>${it.n}</em>` : ''}</button>`).join('')}
                <hr>${typeof v10SideBottom === 'function' ? v10SideBottom() : ''}<button type="button" onclick="handleLogout()">${vpIcon('logout')}<span>ออกจากระบบ</span></button>
                ${typeof v10SideVersion === 'function' ? v10SideVersion() : ''}
            </nav>
            <main class="vp-main"><div class="vp-wrap">
                ${role !== 'student' && serverOutdated() ? `<div class="mb-4 p-4 rounded-2xl bg-red-50 border-2 border-red-300 text-red-900 text-xs font-semibold">⚠️ ${escapeHTML(OUTDATED_MSG)}<div class="font-normal mt-1">เวอร์ชันที่เซิร์ฟเวอร์ใช้อยู่: ${escapeHTML(serverVersion || 'เก่ากว่า 27 พ.ย. 2569')} • ต้องการ: ${REQUIRED_SERVER_VERSION}</div></div>` : ''}
                ${content}
            </div></main>
        </div>
    </div>`;
}

// ---------- ส่วนประกอบ Dashboard ----------
function vpBanner() { return `<div class="vp-banner"><div><h1>${VP_ROLE[currentSession.role]}</h1>${isDirector() ? '<p style="font-weight:600;color:#0F5E48">ผู้อำนวยการหลักสูตร</p>' : ''}<span>${escapeHTML((appData.courseInfo || {}).batch || 'รุ่นที่ 1 • ภาคเรียนที่ 1/2569')}</span></div></div>`; }
function vpCardHead(icon, title) { return `<h3 class="vp-ch">${vpIcon(icon)}<span>${title}</span></h3>`; }
function vpBar(pct, cls) { return `<div class="vp-bar ${cls || ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(pct)}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`; }
function vpZoom(cls, label) { return `<a class="vp-btn ${cls || ''}" href="${escapeHTML(ONLINE_CLASS_URL)}" target="_blank" rel="noopener noreferrer">${vpIcon('video')}<span>${label}</span></a>`; }
function vpZoomInfo() { const c = appData.courseInfo || {}; return `Zoom ID: ${escapeHTML(c.zoomId || '954 258 8616')} • Passcode: ${escapeHTML(c.zoomPass || '2569')}`; }
function vpStat(tone, icon, label, value, unit) { return `<div class="vp-stat t-${tone}"><i>${vpIcon(icon)}</i><div><span>${label}</span><b>${value}${unit ? ` <small>${unit}</small>` : ''}</b></div></div>`; }
function vpSessions(mine) { return (appData.sessions || []).filter(s => s.date && (!mine || canManageSession(s))).sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.time || '').localeCompare(String(b.time || ''))); }
function vpNext(mine) { const t = getTodayISO(); return vpSessions(mine).find(s => s.date >= t) || null; }
function vpTime(s) { return escapeHTML(String(s.time || '-').replace(/:/g, '.').replace(' - ', ' – ')); }
function vpDay(iso) { return formatThaiDate(iso).replace(/ \d{4}$/, ''); }
function vpNextCard(title, mine, button) {
    const s = vpNext(mine);
    if (!s) return `<section class="vp-card">${vpCardHead('check', title)}<div class="vp-empty">ไม่มีคาบเรียนที่กำลังจะถึง</div></section>`;
    const [d, ...my] = formatThaiDate(s.date).split(' '), today = s.date === getTodayISO();
    return `<section class="vp-card">${vpCardHead('check', title)}
        <div class="vp-next"><div class="vp-date"><b>${d}</b><span>${my.join(' ')}</span>${today ? '<em>วันนี้</em>' : ''}</div>
            <div class="vp-next-i"><div>${vpIcon('clock')}${vpTime(s)}</div><div>${vpIcon('book')}<b>${escapeHTML(sessionShortLabel(s).code)}</b>${sessionNo(s) ? ` ครั้งที่ ${sessionNo(s)}` : ''}</div><small>${escapeHTML(sessionShortLabel(s).name)}</small>${isOnsiteSession(s) ? `<div>${vpIcon('place')}${escapeHTML(sessionPlace(s))}</div>` : ''}</div></div>
        ${button}</section>`;
}
// สัปดาห์ที่แสดง: เริ่มจากสัปดาห์ของคาบถัดไป แล้วเลื่อนได้
function vpAddDays(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return toDateISO(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
function vpMonday(iso) { const w = new Date(iso + 'T12:00:00').getDay(); return vpAddDays(iso, w === 0 ? -6 : 1 - w); }
function vpWeekStart() { return vpWeek || vpMonday((vpNext(false) || {}).date || getTodayISO()); }
function vpMoveWeek(n) { vpWeek = vpAddDays(vpWeekStart(), n * 7); renderApp(); }
function vpWeekCard(title) {
    const w = vpWeekStart(), all = vpSessions(false), days = [0, 1, 2, 3, 4, 5, 6].map(i => vpAddDays(w, i)), list = all.filter(s => s.date >= days[0] && s.date <= days[6]), today = getTodayISO();
    return `<section class="vp-card">${vpCardHead('cal', title)}
        <div class="vp-week"><button type="button" onclick="vpMoveWeek(-1)" aria-label="สัปดาห์ก่อนหน้า">${vpIcon('left')}</button>
            ${days.map((d, i) => `<div class="${list.some(s => s.date === d) ? 'has' : ''} ${d === today ? 'now' : ''}"><span>${['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'][i]}</span><b>${Number(d.slice(8))}</b><span>${vpDay(d).split(' ')[1]}</span></div>`).join('')}
            <button type="button" onclick="vpMoveWeek(1)" aria-label="สัปดาห์ถัดไป">${vpIcon('right')}</button></div>
        ${list.length ? `<div class="vp-wl">${list.map(s => { const L = sessionShortLabel(s); return `<div><em>${vpDay(s.date)}</em><div><b>${escapeHTML(L.code)}</b> <span>${escapeHTML(L.name)}</span></div><small>${vpTime(s)}</small></div>`; }).join('')}</div>` : '<div class="vp-empty">สัปดาห์นี้ไม่มีคาบเรียน</div>'}
    </section>`;
}
function vpTaskCard() {
    return `<section class="vp-card vp-headed">${vpCardHead('layers', 'งานที่รอตรวจ')}<div class="vp-list">${vpTasks().map(t => `<button type="button" onclick="${t.go}">${vpIcon(t.icon)}<span>${t.label}</span><em class="t-${t.tone}">${t.n}</em>${vpIcon('right', 'vp-sm')}</button>`).join('')}</div></section>`;
}
function vpTopicCard() {
    const list = csReady() ? csActiveTopics() : [], wait = csReady() ? csWaiting() : [];
    return `<section class="vp-card vp-topics">${vpCardHead('clip', 'การบ้านนักศึกษา (TA)')}
        <div>${list.length ? list.map(t => { const c = csColor(t.color), n = wait.filter(x => x.t.id === t.id).length; return `<button type="button" class="vp-topic" style="background:${c.bg}" onclick="vpGo('counsel')">${csIcon(t.icon, 34)}<span>${escapeHTML(t.title)}</span>${n ? `<em>รอ ${n}</em>` : ''}${vpIcon('right', 'vp-sm')}</button>`; }).join('') : '<div class="vp-empty">ยังไม่มีการบ้านฝึกให้การปรึกษา</div>'}
        <button type="button" class="vp-link" onclick="vpNav('teaching')">เปิดการบ้านรายวิชา →</button></div>
        <div class="vp-books"><b>ต้นไม้แห่ง<br>การเกื้อกูล</b></div></section>`;
}

// ---------- Dashboard แต่ละบทบาท ----------
function vpStudentDash() {
    const uid = currentSession.userId, t = practiceTotals(uid), pct = t.target ? Math.min(100, t.total / t.target * 100) : 0;
    const ready = csReady(), topics = ready ? csActiveTopics() : [], p = ready ? csProgress(uid) : { minutes: 0, completed: {} };
    const hwl = studentPendingHomework(uid), hw = hwl.length, due = hwl.map(a => a.dueDate).filter(d => d && d >= getTodayISO()).sort()[0], late = hwl.filter(a => a.dueDate && a.dueDate < getTodayISO()).length;
    return `${vpBanner()}${sfBirthdayCards()}${typeof v7QuickAccess === 'function' ? v7QuickAccess() : ''}<h2 class="vp-h">การเรียนรู้ของฉัน</h2>
    <div class="vp-g2">
        <section class="vp-grow pink"><div class="vp-art a-lotus"></div><div class="vp-grow-b"><h3>ดอกบัวแห่งการภาวนา</h3>
            <div class="vp-line">${vpIcon('check')}${fmtDays(t.total)} / ${PRACTICE_TARGET_DAYS} วัน</div><div class="vp-line">${vpIcon('clock')}${Math.round(t.total / 6) / 10} / ${PRACTICE_TARGET_DAYS * 8} ชั่วโมง</div>
            <div class="vp-prog">${vpBar(pct, 'pink')}<span>${Math.floor(pct)}%</span></div>
            <button type="button" class="vp-btn" onclick="vpNav('practice_retreat')">${vpIcon('lotus')}<span>บันทึกการภาวนา</span></button></div></section>
        <section class="vp-grow green"><div class="vp-art a-tree"></div><div class="vp-grow-b"><h3>ต้นไม้แห่งการเกื้อกูล</h3>
            <div class="vp-line">${vpIcon('clock')}${fmtHM(p.minutes)}</div><div class="vp-line">${vpIcon('layers')}ฝึกครบ ${topics.filter(x => p.completed[x.id]).length} จาก ${topics.length} ชุด</div>
            <button type="button" class="vp-btn" onclick="vpNav('counseling_log')">${vpIcon('headset')}<span>บันทึกการฝึก</span></button></div></section>
    </div>
    ${sfTeacherCard()}
    <div class="vp-g2">
        ${vpNextCard('ตารางเรียนครั้งถัดไป', false, vpZoom('wide', 'เข้าห้องเรียน Zoom') + `<p class="vp-note">${vpZoomInfo()}</p>`)}
        <section class="vp-card">${vpCardHead('clip', 'การบ้านของฉัน')}<div class="vp-hw">
            ${hw ? `<button type="button" class="vp-topic" style="background:#FDE9E4" onclick="vpNav('homework')">${vpIcon('clip')}<span>การบ้านรายวิชา${late ? `<small>เลยกำหนด ${late} ชิ้น</small>` : due ? `<small>กำหนดส่งใกล้สุด ${formatThaiDate(due)}</small>` : ''}</span><em class="warn">ยังไม่ส่ง ${hw} ชิ้น</em></button>` : ''}
            ${topics.map(x => { const s = csTopicStat(uid, x), c = csColor(x.color); return `<button type="button" class="vp-topic" style="background:${c.bg};color:${c.deep}" onclick="vpNav('counseling_log')">${csIcon(x.icon, 34)}<span>${escapeHTML(x.title)}</span>${s.status === 'revise' ? '<em class="warn">ขอให้ปรับ</em>' : s.done ? `<em class="ok">✓ ครบแล้ว</em>` : `<em>${s.n}/${x.minCount} ครั้ง</em>`}</button>`; }).join('')}
            ${hw || topics.length ? '' : '<div class="vp-empty">ยังไม่มีการบ้าน</div>'}
        </div></section>
    </div>`;
}
function vpStaffDash() {
    const role = currentSession.role, c = appData.courseInfo || {}, term = String(c.batch || 'รุ่นที่ 1 • ภาคเรียนที่ 1/2569').split('•').pop().trim();
    const row = (icon, label, go) => `<button type="button" onclick="${go}">${vpIcon(icon)}<span>${label}</span>${vpIcon('right', 'vp-sm')}</button>`;
    return `${vpBanner()}${sfBirthdayCards()}<div class="vp-hrow"><h2 class="vp-h">${role === 'ta' ? 'ภาพรวมผู้ช่วยสอน' : 'ภาพรวมหลักสูตร'}</h2><span class="vp-term">${escapeHTML(term)}</span></div>
    <div class="vp-g4">
        ${vpStat('mint', 'group', 'นักศึกษา', appData.studentCount || (appData.students || []).length, 'รูป/คน')}
        ${vpStat('gold', 'cal', 'ตารางเรียน', (appData.sessions || []).length, 'ครั้ง')}
        ${vpStat('violet', 'bubble', 'บันทึกการปรึกษา', (appData.logs || []).length, 'ฉบับ')}
        <div class="vp-stat t-sky"><i>${vpIcon('video')}</i><div><span>ห้องเรียนออนไลน์</span>${vpZoom('small', 'เข้า Zoom')}</div><p class="vp-note">${vpZoomInfo()}</p></div>
    </div>
    <div class="vp-g2 ${role === 'ta' ? 'even' : 'wide-left'}">${vpWeekCard(role === 'ta' ? 'ตารางเรียนประจำสัปดาห์' : 'ปฏิทินตารางเรียน')}
        ${role === 'ta' ? vpTopicCard() : role === 'teacher' ? vpTaskCard() : `<section class="vp-card">${vpCardHead('gear', 'การจัดการระบบ')}<div class="vp-list boxed">
            ${row('cal', 'จัดการตารางเรียน', "vpGo('schedule')")}${row('layers', 'ตั้งค่ารุ่นและภาคเรียน', 'vpOpenTerm()')}${row('people', 'จัดการสิทธิ์', "vpGo('accounts')")}${row('data', 'สำรองข้อมูล', "vpGo('backup')")}</div></section>`}
    </div>`;
}
function vpTeacherHome() {
    const st = appData.students || [], n = appData.studentCount || st.length, tasks = vpTasks(), topics = csReady() ? csActiveTopics() : [];
    const d30 = st.filter(s => { const t = practiceTotals(s.id); return t.total >= t.target; }).length;
    const tree = topics.length ? st.filter(s => { const p = csProgress(s.id); return topics.every(t => p.completed[t.id]); }).length : 0;
    const prog = (art, title, sub, v, go) => `<button type="button" class="vp-prow" onclick="${go}"><i class="vp-art ${art}"></i><div><h3>${title}</h3>${sub ? `<span>${sub}</span>` : ''}<b>${v} / ${n}</b>${vpBar(n ? v / n * 100 : 0)}</div></button>`;
    return `${sfBirthdayCards()}<div class="vp-hrow start"><h2 class="vp-h">ภาพรวมงานสอน</h2><span class="vp-subj">${escapeHTML(mySubjects().map(s => s.code).join(' • '))}</span></div>
    <div class="vp-g4 flat">
        ${vpStat('mint', 'group', 'นักศึกษา', n)}${vpStat('gold', 'book', 'รายวิชา', mySubjects().length)}${vpStat('coral', 'clip', 'การบ้านรอตรวจ', tasks[0].n)}${vpStat('violet', 'bubble', 'รอข้อเสนอแนะ', tasks[1].n)}
    </div>
    <div class="vp-g2">${prog('a-pond', `ปฏิบัติธรรมครบ ${PRACTICE_TARGET_DAYS} วัน`, '', d30, "vpGo('practice')")}${prog('a-bodhi', 'ต้นไม้แห่งการเกื้อกูล', 'ฝึกครบทุกชุด', tree, "csView = 'overview'; vpNav('counseling_log')")}</div>
    <div class="vp-g2">${vpNextCard('ตารางสอนครั้งถัดไป', true, `<button type="button" class="vp-btn wide" style="margin-bottom:.5rem" onclick="teachSessionId = '${escapeHTML((vpNext(true) || {}).id || '')}'; vpGo('teachlog')">${vpIcon('pen')}<span>ลงชื่อเข้าสอน</span></button><button type="button" class="vp-btn wide" onclick="teachSessionId = '${escapeHTML((vpNext(true) || {}).id || '')}'; vpGo('attendance')">${vpIcon('clip')}<span>เช็กชื่อนักศึกษา</span></button>`)}${vpTaskCard()}</div>`;
}

// ---------- Admin: ตั้งค่ารุ่นและภาคเรียน (บันทึกที่ courseInfo เดิม เซิร์ฟเวอร์รับเฉพาะ Admin) ----------
function vpOpenTerm() {
    if (currentSession?.role !== 'admin') return;
    const c = appData.courseInfo || {}, [a, b] = String(c.batch || '').split('•').map(x => x.trim());
    const f = (id, label, v) => `<div><label for="${id}" class="block font-bold mb-1">${label}</label><input id="${id}" type="text" required maxlength="200" value="${escapeHTML(v || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-cream-200"></div>`;
    openModal('ตั้งค่ารุ่นและภาคเรียน', `<form onsubmit="vpSaveTerm(event)" class="space-y-4 text-xs">${f('vt-a', 'รุ่น', a)}${f('vt-b', 'ภาคเรียน', b)}${f('vt-h', 'เวลาเรียนปกติ', c.classHours)}${f('vt-r', 'สถานที่ Onsite', c.classroom)}
        <p class="text-gray-600">ใช้แสดงในหน้า Login แถบภาพด้านบน และหัวข้อตารางเรียน ไม่กระทบคาบเรียนหรือข้อมูลนักศึกษา</p><button type="submit" class="vp-btn wide">บันทึก</button></form>`);
}
function vpSaveTerm(ev) {
    ev.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    if (!v('vt-a') || !v('vt-b')) return;
    appData.courseInfo = { ...appData.courseInfo, batch: `${v('vt-a')} • ${v('vt-b')}`, classHours: v('vt-h'), classroom: v('vt-r') };
    saveAppData(appData); closeModal(); showToast('บันทึกรุ่นและภาคเรียนแล้ว'); renderApp();
}
