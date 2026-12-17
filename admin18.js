/* ═════════════════════════════════════════════════════════════════════
 * 18a · Super Admin — ศูนย์ตรวจงานและอนุมัติ · Dashboard · Quick Review · สลับมุมมองผู้ใช้งาน
 * - หน้าเว็บนี้แสดงผลเท่านั้น: ทุกคำสั่งตรวจสิทธิ์ที่เซิร์ฟเวอร์ (Review.gs) และบันทึก Audit ในนามของ Super Admin เอง
 * - เนื้อหา Reflection/บันทึกปฏิบัติธรรม ไม่อยู่ในข้อมูลของ Admin: เปิดอ่านทีละรายการผ่าน lmsReviewRead (เฉพาะที่ส่งตรวจแล้ว)
 * - ไม่ตรวจหรืออนุมัติอัตโนมัติ: ทุกการตรวจต้องกดยืนยันเอง
 * ═════════════════════════════════════════════════════════════════════ */
const RC_ST = {
    approved: { i: '🟢', t: 'ตรวจแล้ว / อนุมัติแล้ว', bg: '#E6F4EA', fg: '#1E5B36' },
    pending: { i: '🟡', t: 'รอตรวจ', bg: '#FFF6D6', fg: '#7A5A00' },
    returned: { i: '🟠', t: 'ส่งกลับแก้ไข', bg: '#FFE9D6', fg: '#8A3F00' },
    resubmitted: { i: '🔵', t: 'ส่งแก้ไขแล้ว', bg: '#E2EEFF', fg: '#1D4E89' },
    rejected: { i: '🔴', t: 'ไม่อนุมัติ', bg: '#FDE4E4', fg: '#8E1F1F' },
    noevidence: { i: '🔴', t: 'ขาดหลักฐาน', bg: '#FDE4E4', fg: '#8E1F1F' },
    missing: { i: '⚪', t: 'ยังไม่ส่ง', bg: '#F1F1EE', fg: '#555' }
};
const RC_KIND = { homework: 'การบ้าน', practice: 'ปฏิบัติธรรม', reflection: 'Reflection ประจำคาบ' };
const RC_SEC = { r: 'ส่วนที่ 1 ปฏิบัติธรรม ณ สถานปฏิบัติธรรม', y: 'ส่วนที่ 3 ปฏิบัติประจำวัน', d: 'ส่วนที่ 4 วิปัสสนา 30 วัน' };
const RC_DEFAULT_F = { kind: '', status: 'open', subject: '', teacher: '', group: '', q: '', from: '', to: '' };
let rc = null;

function rcIsSuper() { return !!(currentSession && currentSession.superAdmin && !currentSession.viewAs && currentSession.role === 'admin'); }
function rcLsKey() { return 'vocp18a_rc_' + (currentSession && currentSession.userId); }
function rcInit() {
    const owner = currentSession && currentSession.userId;
    if (rc && rc.owner === owner) return rc;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(rcLsKey()) || '{}'); } catch (e) {}
    rc = { owner, view: 'list', f: Object.assign({}, RC_DEFAULT_F, saved.f || {}), pos: saved.pos || '', summary: null, sumBusy: false,
        busy: false, err: null, drafts: {}, content: {}, contentBusy: '', tplOpen: false, perf: {} };
    return rc;
}
/** ล้างสถานะเมื่อสลับบัญชี/มุมมอง (กันข้อมูลค้างข้ามบัญชี) */
function rcReset() { rc = null; document.body.classList.remove('rc-quick'); }
function rcPersist() { try { localStorage.setItem(rcLsKey(), JSON.stringify({ f: rc.f, pos: rc.pos })); } catch (e) {} }
function rcDirty() { return !!(rc && Object.keys(rc.drafts).some(k => rc.drafts[k] && rc.drafts[k].dirty)); }
/** เตือนก่อนออกจากหน้าตรวจถ้ามีข้อความที่ยังไม่บันทึก */
function rcGuardLeave() { return !rcDirty() || confirm('มีข้อความที่ยังไม่ได้บันทึก — ต้องการออกจากหน้านี้หรือไม่?'); }
window.addEventListener('beforeunload', e => { if (rcDirty()) { e.preventDefault(); e.returnValue = ''; } });

function rcNavItems(role, navItems) {
    if (!rcIsSuper()) return;
    rcInit();
    let n = 0;
    try { n = rcItems().filter(x => rcOpen(x.status)).length; } catch (e) {}
    navItems.splice(1, 0, { id: 'review_center', label: 'ศูนย์ตรวจงานและอนุมัติ', n });
}

/* ───────── รหัสรุ่นของรายการ (ต้องตรงกับ Review.gs lmsRvBase_) ───────── */
function rcTok(x) { return x ? String(x.at || x.gradedAt || '') + ':' + (Array.isArray(x.history) ? x.history.length : String(x.score === undefined ? '' : x.score)) : ''; }
function rcBase(a, b) { return rcTok(a) + '/' + rcTok(b); }
function rcOpen(st) { return st === 'pending' || st === 'resubmitted' || st === 'noevidence'; }
function rcRv(key) { return (appData.reviews || {})[key] || null; }
function rcStuMap() { const m = {}; (appData.students || []).forEach(s => { m[s.id] = s; }); return m; }
/** ใส่รหัสรายการใน onclick อย่างปลอดภัย (รหัสมาจากข้อมูลที่นักศึกษาบันทึกเอง) */
function rcJs(v) { return String(v == null ? '' : v).replace(/[^A-Za-z0-9 _:.\-]/g, c => '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4)); }
function rcAfter(a, b) { return String(a || '') > String(b || ''); }

/* ───────── รวบรวมรายการตรวจจากข้อมูลที่ Admin มีอยู่แล้ว (ไม่เรียกเซิร์ฟเวอร์เพิ่ม) ───────── */
let rcCache = { src: null, items: [] };
function rcItems() {
    const src = [appData.students, appData.practiceByUser, appData.submissions, appData.assignments, appData.attendance, appData.reviews, appData.sessions];
    if (rcCache.src && rcCache.src.every((x, i) => x === src[i]) && rcCache.n === rcCache.items.length) return rcCache.items;
    const items = [], stu = rcStuMap(), reviews = appData.reviews || {};
    // การบ้าน
    (appData.assignments || []).forEach(a => {
        (appData.students || []).forEach(st => {
            const key = `${a.id}_${st.id}`, sub = (appData.submissions || {})[key];
            const sent = !!(sub && (sub.text || sub.link) && sub.submittedAt);
            const rvKey = `${st.id}_rv_hw_${a.id}`, rv = reviews[rvKey];
            let status = 'missing';
            if (sent) {
                if (sub.gradedAt && !(rv && rv.status === 'returned' && !rcAfter(sub.gradedAt, rv.at))) status = rcAfter(sub.submittedAt, sub.gradedAt) ? 'resubmitted' : 'approved';
                else if (rv && rv.status === 'returned') status = rcAfter(sub.submittedAt, rv.at) ? 'resubmitted' : 'returned';
                else status = 'pending';
            }
            const due = String(a.dueDate || '').slice(0, 10);
            items.push({ uid: 'hw:' + key, kind: 'homework', sid: st.id, key, rvKey, subject: a.subject || '', title: a.title || 'การบ้าน', date: sent ? String(sub.submittedAt).slice(0, 10) : due,
                status, late: !!(sent && due && String(sub.submittedAt).slice(0, 10) > due), a, sub: sub || null, base: rcBase(sent ? { gradedAt: sub.gradedAt, score: sub.score } : null, rv) });
        });
    });
    // ปฏิบัติธรรม: ส่วนที่ 1 ทุกรายการ · ส่วนที่ 3/4 เฉพาะรายการที่ต้องให้ผู้ตรวจยืนยันก่อนนับชั่วโมง
    Object.keys(appData.practiceByUser || {}).forEach(sid => {
        if (!stu[sid] || typeof pmLedger !== 'function') return;
        let L; try { L = pmLedger(sid); } catch (e) { return; }
        const add = (type, x, need) => {
            const chkKey = `${sid}_chk_${type}_${x.id}`, rvKey = `${sid}_rv_${type}_${x.id}`, chk = reviews[chkKey], rv = reviews[rvKey];
            const cs = pmConfirmState(sid, type, x);
            if (!need && !chk && !rv) return;
            let status;
            if (cs === 'ok') status = 'approved';
            else if (cs === 'changed') status = 'resubmitted';
            else if (rv && (rv.status === 'returned' || rv.status === 'rejected')) status = rcAfter(pmEditedAt(x), rv.at) ? (type === 'r' && !pmHasEvidence(x) ? 'noevidence' : 'resubmitted') : rv.status;
            else status = type === 'r' && !pmHasEvidence(x) ? 'noevidence' : 'pending';
            const mins = type === 'r' ? retreatMinutes(x) : ((L.info[x.id] || {}).net || 0);
            items.push({ uid: 'pr:' + chkKey, kind: 'practice', type, sid, key: chkKey, rvKey, subject: 'จว 002', x, L, mins,
                title: RC_SEC[type] + (x.place ? ' · ' + x.place : ''), date: String(x.startDate || x.date || ''), status, base: rcBase(chk, rv) });
        };
        L.retreats.forEach(r => add('r', r, true));
        L.daily.forEach(x => add('y', x, !!(L.info[x.id] && L.info[x.id].hold)));
        L.d30.forEach(x => add('d', x, !!(L.info[x.id] && L.info[x.id].hold)));
    });
    // Reflection ประจำคาบ (เฉพาะที่นักศึกษาส่งแล้ว · เนื้อหาไม่อยู่ในข้อมูลของ Admin)
    const sesMap = {}; (appData.sessions || []).forEach(s => { sesMap[s.id] = s; });
    Object.keys(appData.attendance || {}).forEach(k => {
        const rec = appData.attendance[k], i = k.indexOf('_');
        if (!rec || !reflectionHasContent(rec.reflection) || i < 0) return;
        const sid = k.slice(0, i), sesId = k.slice(i + 1), ses = sesMap[sesId];
        if (!stu[sid]) return;
        const rvKey = `${sid}_rv_rf_${sesId}`, rv = reviews[rvKey];
        let status = 'pending';
        if (rv && rv.status === 'returned') status = rcAfter(rec.reflection.updatedAt, rv.at) ? 'resubmitted' : 'returned';
        else if (rv && rv.status === 'reviewed') status = rcAfter(rec.reflection.updatedAt, rv.at) ? 'resubmitted' : 'approved';
        else if (reflectionCommented(rec)) status = 'approved'; // อาจารย์ประจำวิชาให้ข้อเสนอแนะแล้ว
        items.push({ uid: 'rf:' + k, kind: 'reflection', sid, key: k, rvKey, subject: ses ? subjectOfSession(ses) : '', title: 'Reflection · ' + (ses ? ses.title || '' : sesId),
            date: ses ? String(ses.date || '') : '', status, ses, base: rcBase(null, rv) });
    });
    items.forEach(x => { const s = stu[x.sid] || {}; x.stu = s; x.group = typeof classGroupOf === 'function' ? classGroupOf(s) : ''; });
    items.sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.stu.code || '').localeCompare(String(b.stu.code || '')) || a.uid.localeCompare(b.uid));
    rcCache = { src, items, n: items.length };
    return items;
}

function rcTeacherSubjects(tid) {
    const t = ((rc.summary && rc.summary.staff) || []).find(x => x.id === tid);
    return t ? t.subjects || [] : [];
}
function rcFilter(items, f, ignoreStatus) {
    const q = String(f.q || '').trim().toLowerCase(), tsub = f.teacher ? rcTeacherSubjects(f.teacher) : null;
    return items.filter(x => {
        if (f.kind && x.kind !== f.kind) return false;
        if (f.subject && x.subject !== f.subject) return false;
        if (tsub && tsub.indexOf(x.subject) < 0) return false;
        if (f.group && String(x.group) !== String(f.group)) return false;
        if (f.from && x.date && x.date < f.from) return false;
        if (f.to && x.date && x.date > f.to) return false;
        if (q && ![x.stu.code, x.stu.name, x.stu.nickname, x.title, x.subject].join(' ').toLowerCase().includes(q)) return false;
        if (!ignoreStatus) {
            if (f.status === 'open') { if (!rcOpen(x.status)) return false; }
            else if (f.status === 'all') { if (x.status === 'missing') return false; }
            else if (f.status && x.status !== f.status) return false;
        }
        return true;
    });
}

/* ───────── Dashboard + รายการ ───────── */
function rcBadge(st) { const m = RC_ST[st] || RC_ST.pending; return `<span class="rc-badge" style="background:${m.bg};color:${m.fg}">${m.i} ${m.t}</span>`; }
function rcCss() {
    if (document.getElementById('rc-css')) return '';
    const c = document.createElement('style'); c.id = 'rc-css';
    c.textContent = `.rc-badge{display:inline-flex;align-items:center;gap:.25rem;border-radius:999px;padding:.1rem .55rem;font-size:.72rem;font-weight:800;white-space:nowrap}
.rc-card{display:flex;flex-direction:column;align-items:flex-start;gap:.1rem;border:2px solid #E3D9BE;background:#FFFDF6;border-radius:1rem;padding:.6rem .8rem;text-align:left;min-height:4.2rem;cursor:pointer}
.rc-card:hover,.rc-card.on{border-color:#2F6B4F;background:#F1FBF5}.rc-card b{font-size:1.35rem;color:#22402F;line-height:1.1}.rc-card span{font-size:.75rem;color:#4b5563;font-weight:700}
.rc-in{border:1px solid #CBBF9E;border-radius:.6rem;padding:.35rem .5rem;font-size:.8rem;background:#fff;min-width:0}
.rc-btn{border-radius:999px;padding:.45rem .9rem;font-weight:800;font-size:.8rem;border:1px solid #9AA89E;background:#fff;white-space:nowrap}
.rc-btn:disabled{opacity:.45;cursor:not-allowed}.rc-pri{background:#2F6B4F;color:#fff;border-color:#2F6B4F}.rc-warn{background:#B45309;color:#fff;border-color:#B45309}.rc-dng{background:#fff;color:#9B1C1C;border-color:#9B1C1C}
.rc-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.5rem;align-items:center;padding:.55rem .7rem;border-bottom:1px solid #EFE7D2;cursor:pointer}.rc-row:hover{background:#FAF6EA}
.rc-bar{height:.55rem;border-radius:999px;background:#E9E3D0;overflow:hidden}.rc-bar>i{display:block;height:100%;background:#2F6B4F}
.rc-actions{position:sticky;bottom:0;z-index:5;background:#FFFDF6;border-top:2px solid #E3D9BE;padding:.6rem;display:flex;flex-wrap:wrap;gap:.4rem;justify-content:flex-end}
body.rc-quick #ol-count,body.rc-quick #sync-badge{display:none!important}
@media (max-width:640px){.rc-actions{padding-bottom:calc(.6rem + env(safe-area-inset-bottom))}.rc-actions .rc-btn{flex:1 1 calc(50% - .4rem)}}`;
    document.head.appendChild(c);
    return '';
}
function rcLoadSummary(force) {
    if (!rcIsSuper() || rc.sumBusy || (rc.summary && !force)) return;
    rc.sumBusy = true;
    lmsCall('lmsSuperSummary').then(d => { if (rc && rc.owner === currentSession.userId) { rc.summary = d; rc.sumErr = ''; } })
        .catch(e => { if (rc) rc.sumErr = e.message; })
        .finally(() => { if (rc) { rc.sumBusy = false; if (document.getElementById('rc-sw-list')) rcSwList(); else if (currentTab === 'review_center' && rc.view === 'list') renderApp(); } });
}

function rcRender() {
    rcInit(); rcCss(); rcLoadSummary();
    const t0 = performance.now();
    const out = rc.view === 'quick' ? rcQuickHtml() : rcListHtml();
    document.body.classList.toggle('rc-quick', rc.view === 'quick');
    rc.perf.render = Math.round(performance.now() - t0);
    return out;
}

function rcHeader() {
    const s = currentSession;
    return `<div class="p-4 rounded-2xl border-2 flex flex-wrap items-center gap-3" style="background:#F4F8F1;border-color:#B9D2BE">
        <div class="flex-1 min-w-[14rem]">
            <h2 class="text-lg font-bold text-earth-800">ศูนย์ตรวจงานและอนุมัติ</h2>
            <p class="text-xs text-gray-700">🛡 <b>${escapeHTML(s.displayName || '')}</b> · Super Admin · <b>โหมดจัดการ (Manage Mode)</b> — ทุกการตรวจบันทึกในนามของท่านและมีประวัติย้อนหลัง</p>
        </div>
        <button type="button" class="rc-btn rc-pri" onclick="rcOpenSwitcher()">🔀 สลับมุมมองผู้ใช้งาน</button>
        <button type="button" class="rc-btn" onclick="rcTemplates()">✏️ ข้อความ Feedback สำเร็จรูป</button>
    </div>`;
}

function rcListHtml() {
    const all = rcItems(), base = rcFilter(all, rc.f, true), f = rc.f;
    const cnt = st => base.filter(x => x.status === st).length;
    const open = base.filter(x => rcOpen(x.status));
    const cards = [
        ['open', 'รอตรวจทั้งหมด', open.length, { status: 'open', kind: '' }],
        ['hw', 'การบ้านรอตรวจ', open.filter(x => x.kind === 'homework').length, { status: 'open', kind: 'homework' }],
        ['pr', 'ปฏิบัติธรรมรออนุมัติ', open.filter(x => x.kind === 'practice').length, { status: 'open', kind: 'practice' }],
        ['rf', 'Reflection รอตรวจ', open.filter(x => x.kind === 'reflection').length, { status: 'open', kind: 'reflection' }],
        ['ev', '🔴 ขาดหลักฐาน', cnt('noevidence'), { status: 'noevidence', kind: '' }],
        ['rt', '🟠 ส่งกลับแก้ไข', cnt('returned'), { status: 'returned', kind: '' }],
        ['rs', '🔵 ส่งแก้ไขแล้ว', cnt('resubmitted'), { status: 'resubmitted', kind: '' }],
        ['ok', '🟢 ตรวจแล้ว', cnt('approved'), { status: 'approved', kind: '' }],
        ['ms', '⚪ ยังไม่ส่ง (การบ้าน)', cnt('missing'), { status: 'missing', kind: 'homework' }]
    ];
    const cs = typeof csNavCount === 'function' ? csNavCount() : 0;
    const c = (rc.summary && rc.summary.counts) || null;
    const people = c ? [['นักศึกษา', c.students], ['อาจารย์', c.teachers], ['TA', c.tas], ['สังฆมิตตา', c.sangha], ['ออนไลน์', typeof olCount === 'number' ? olCount : '–'],
        ['ยังไม่เคยเข้าสู่ระบบ', c.neverLoggedIn], ['ยังไม่เปลี่ยนรหัสผ่าน', c.notChangedPassword]] : null;
    const list = rcFilter(all, f);
    const subjects = (typeof SUBJECTS !== 'undefined' ? SUBJECTS : []).map(s => s.code);
    const groups = Array.from(new Set(all.map(x => x.group).filter(Boolean))).sort((a, b) => a - b);
    const teachers = ((rc.summary && rc.summary.staff) || []).filter(x => x.role === 'teacher');
    const sel = (id, opts, val, label) => `<label class="text-[11px] font-bold text-gray-600 flex flex-col gap-0.5">${label}<select class="rc-in" onchange="rcSetF('${id}',this.value)">${opts.map(([v, t]) => `<option value="${escapeHTML(String(v))}"${String(v) === String(val) ? ' selected' : ''}>${escapeHTML(t)}</option>`).join('')}</select></label>`;
    return `<div class="space-y-4">${rcHeader()}
    <div class="bg-white p-4 rounded-2xl border-2 border-sage-200 space-y-3">
        <div class="text-sm font-bold text-earth-800">ผู้ใช้งาน</div>
        ${people ? `<div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">${people.map(([t, n]) => `<div class="rc-card" style="cursor:default"><b>${n}</b><span>${t}</span></div>`).join('')}</div>`
            : `<div class="text-xs text-gray-500">${rc.sumErr ? '⚠️ โหลดจำนวนผู้ใช้งานไม่สำเร็จ: ' + escapeHTML(rc.sumErr) + ` <button class="rc-btn" onclick="rcLoadSummary(true)">ลองอีกครั้ง</button>` : 'กำลังโหลดจำนวนผู้ใช้งาน…'}</div>`}
        <div class="text-sm font-bold text-earth-800 pt-1">งานที่ต้องตรวจ <span class="text-xs font-normal text-gray-500">(กดการ์ดเพื่อกรอง · นับตามตัวกรองด้านล่าง ไม่นับซ้ำ)</span></div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            ${cards.map(([id, t, n, set]) => `<button type="button" class="rc-card${f.status === set.status && f.kind === set.kind ? ' on' : ''}" onclick='rcCard(${JSON.stringify(set)})'><b>${n}</b><span>${t}</span></button>`).join('')}
            <button type="button" class="rc-card" onclick="rcGo('counseling_log')"><b>${cs}</b><span>บันทึกการปรึกษารอตรวจ ↗</span></button>
        </div>
    </div>
    <div class="bg-white p-4 rounded-2xl border-2 border-sage-200 space-y-3">
        <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2 items-end">
            <label class="text-[11px] font-bold text-gray-600 flex flex-col gap-0.5 col-span-2">ค้นหา (รหัส ชื่อ ชื่อเล่น งาน)<input class="rc-in" type="search" value="${escapeHTML(f.q)}" placeholder="เช่น 01-002 หรือ ชื่อเล่น" oninput="rcSetQ(this.value)"></label>
            ${sel('kind', [['', 'ทุกประเภท'], ['homework', 'การบ้าน'], ['practice', 'ปฏิบัติธรรม'], ['reflection', 'Reflection']], f.kind, 'ประเภทงาน')}
            ${sel('status', [['open', 'ยังไม่ได้ตรวจ'], ['all', 'ทุกสถานะที่ส่งแล้ว'], ['pending', '🟡 รอตรวจ'], ['resubmitted', '🔵 ส่งแก้ไขแล้ว'], ['returned', '🟠 ส่งกลับแก้ไข'], ['noevidence', '🔴 ขาดหลักฐาน'], ['rejected', '🔴 ไม่อนุมัติ'], ['approved', '🟢 ตรวจแล้ว'], ['missing', '⚪ ยังไม่ส่ง']], f.status, 'สถานะ')}
            ${sel('subject', [['', 'ทุกรายวิชา']].concat(subjects.map(s => [s, s])), f.subject, 'รายวิชา')}
            ${sel('teacher', [['', 'ทุกอาจารย์']].concat(teachers.map(t => [t.id, t.name])), f.teacher, 'อาจารย์')}
            ${sel('group', [['', 'ทุกกลุ่ม']].concat(groups.map(g => [g, 'กลุ่ม ' + g])), f.group, 'กลุ่ม')}
            <label class="text-[11px] font-bold text-gray-600 flex flex-col gap-0.5">รุ่น / ภาคเรียน<select class="rc-in" disabled title="ระบบนี้มีรุ่นที่ 1 ภาคเรียนเดียว"><option>รุ่นที่ 1</option></select></label>
            <label class="text-[11px] font-bold text-gray-600 flex flex-col gap-0.5">ตั้งแต่วันที่<input class="rc-in" type="date" value="${escapeHTML(f.from)}" onchange="rcSetF('from',this.value)"></label>
            <label class="text-[11px] font-bold text-gray-600 flex flex-col gap-0.5">ถึงวันที่<input class="rc-in" type="date" value="${escapeHTML(f.to)}" onchange="rcSetF('to',this.value)"></label>
            <button type="button" class="rc-btn" onclick="rcClearF()">ล้างตัวกรอง</button>
        </div>
        <div class="flex flex-wrap items-center gap-2 justify-between">
            <div class="text-sm font-bold text-earth-800">${list.length} รายการ</div>
            <button type="button" class="rc-btn rc-pri" ${list.length ? '' : 'disabled'} onclick="rcQuick()">▶ เริ่มตรวจด่วน (Quick Review)</button>
        </div>
        <div class="border border-cream-200 rounded-xl overflow-hidden">${list.length ? list.slice(0, 300).map(x => `
            <div class="rc-row" role="button" tabindex="0" onclick="rcQuick('${rcJs(x.uid)}')" onkeydown="if(event.key==='Enter')rcQuick('${rcJs(x.uid)}')">
                <div class="min-w-0"><div class="text-sm font-bold text-gray-800 truncate">${escapeHTML(x.stu.code || '')} ${escapeHTML(x.stu.name || '')}${x.stu.nickname ? ' (' + escapeHTML(x.stu.nickname) + ')' : ''}</div>
                <div class="text-xs text-gray-600 truncate">${RC_KIND[x.kind]} · ${escapeHTML(x.subject || '-')} · ${escapeHTML(x.title)}${x.date ? ' · ' + escapeHTML(formatThaiDate(x.date)) : ''}${x.late ? ' · <b class="text-red-700">ส่งช้า</b>' : ''}</div></div>
                <div>${rcBadge(x.status)}</div></div>`).join('') + (list.length > 300 ? `<div class="p-2 text-xs text-gray-500">แสดง 300 รายการแรก — ใช้ตัวกรองเพื่อดูรายการอื่น</div>` : '')
            : '<div class="p-6 text-center text-sm text-gray-500">ไม่มีรายการตามตัวกรองนี้</div>'}</div>
    </div></div>`;
}
window.rcSetF = function (k, v) { rc.f[k] = v; rcPersist(); renderApp(); };
let rcQTimer = null;
window.rcSetQ = function (v) { rc.f.q = v; rcPersist(); clearTimeout(rcQTimer); rcQTimer = setTimeout(() => { const el = document.activeElement, pos = el && el.selectionStart; renderApp(); const n = document.querySelector('input[type=search].rc-in'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }, 250); };
window.rcCard = function (set) { Object.assign(rc.f, set); rcPersist(); renderApp(); };
window.rcClearF = function () { rc.f = Object.assign({}, RC_DEFAULT_F); rcPersist(); renderApp(); };
window.rcGo = function (tab) { if (!rcGuardLeave()) return; document.body.classList.remove('rc-quick'); currentTab = tab; renderApp(); window.scrollTo(0, 0); };

/* ───────── Quick Review ───────── */
function rcQueue() {
    // ลำดับคงที่ตลอดรอบตรวจ: รายการที่ตรวจแล้วยังอยู่ในคิว (นับความคืบหน้า) จนกลับไปหน้ารายการ
    const all = rcItems();
    const live = {}; all.forEach(x => { live[x.uid] = x; });
    rc.queue = (rc.queue || []).filter(u => live[u]);
    return rc.queue.map(u => live[u]);
}
window.rcQuick = function (uid) {
    const list = rcFilter(rcItems(), rc.f);
    rc.queue = list.map(x => x.uid);
    if (uid && rc.queue.indexOf(uid) < 0) rc.queue.unshift(uid);
    rc.pos = uid || (rc.queue.indexOf(rc.pos) >= 0 ? rc.pos : rc.queue[0] || '');
    rc.view = 'quick'; rc.err = null; rcPersist(); renderApp(); window.scrollTo(0, 0);
};
window.rcBack = function () { if (!rcGuardLeave()) return; rc.drafts = {}; rc.view = 'list'; rc.err = null; renderApp(); };
window.rcMove = function (d) {
    const q = rcQueue(), i = q.findIndex(x => x.uid === rc.pos);
    const it = q[i];
    if (it && rc.drafts[it.uid] && rc.drafts[it.uid].dirty && !confirm('มีข้อความที่ยังไม่ได้บันทึก — ต้องการไปรายการอื่นโดยไม่บันทึกหรือไม่?')) return;
    if (it) delete rc.drafts[it.uid];
    const j = Math.min(q.length - 1, Math.max(0, i + d));
    rc.pos = q[j] ? q[j].uid : ''; rc.err = null; rcPersist(); renderApp(); window.scrollTo(0, 0);
};
function rcDraft(it) {
    if (!rc.drafts[it.uid]) {
        const rv = rcRv(it.rvKey) || {};
        rc.drafts[it.uid] = { dirty: false, reason: '', feedback: it.kind === 'homework' ? String((it.sub && it.sub.feedback) || '') : String(rv.feedback || ''),
            score: it.kind === 'homework' && it.sub && it.sub.score !== undefined ? String(it.sub.score) : '' };
    }
    return rc.drafts[it.uid];
}
window.rcInput = function (uid, k, v) { let d = rc.drafts[uid]; if (!d) { const it = rcItems().find(x => x.uid === uid); if (!it) return; d = rcDraft(it); } d[k] = v; d.dirty = true; };
window.rcTpl = function (uid, v) { if (!v) return; const d = rc.drafts[uid]; d.feedback = d.feedback ? d.feedback.replace(/\s*$/, '\n') + v : v; d.dirty = true; renderApp(); };

function rcHist(it) {
    const rows = [];
    [rcRv(it.rvKey), it.kind === 'practice' ? rcRv(it.key) : null].forEach(x => (x && Array.isArray(x.history) ? x.history : []).forEach(h => rows.push(h)));
    if (it.kind === 'homework' && it.sub && it.sub.gradedAt) rows.push({ act: 'ให้คะแนน ' + (it.sub.score === '' || it.sub.score == null ? '-' : it.sub.score), by: it.sub.gradedBy, at: it.sub.gradedAt });
    rows.sort((a, b) => String(a.at).localeCompare(String(b.at)));
    const ACT = { check: 'ตรวจแล้ว', confirm: 'อนุมัติชั่วโมง', emoji: 'ตรวจแล้ว', revoke: 'ยกเลิกการอนุมัติ', approved: 'อนุมัติ', returned: 'ส่งกลับแก้ไข', rejected: 'ไม่อนุมัติ', graded: 'ให้คะแนน', reviewed: 'ตรวจแล้ว' };
    return rows.length ? `<ol class="text-xs text-gray-700 space-y-1 list-decimal pl-5">${rows.map(h => `<li>${escapeHTML(ACT[h.act] || h.act)} · ${escapeHTML(h.by || '')} · ${h.at ? escapeHTML(new Date(h.at).toLocaleString('th-TH')) : ''}${h.reason ? ' · เหตุผล: ' + escapeHTML(h.reason) : ''}</li>`).join('')}</ol>` : '<div class="text-xs text-gray-500">ยังไม่มีประวัติการตรวจ</div>';
}
function rcContentBox(it, open) {
    if (!currentSession.contentReviewer) return `<div class="text-xs text-gray-500">🔒 เนื้อหาส่วนบุคคลเปิดอ่านได้เฉพาะผู้ตรวจที่ได้รับมอบหมาย (ตั้งค่าโดยผู้ดูแลระบบ)</div>`;
    if (!open) return `<div class="text-xs text-gray-500">🔒 นักศึกษายังไม่ได้ส่งเนื้อหารายการนี้ให้ตรวจ — ไม่เปิดอ่านบันทึกส่วนตัว/ฉบับร่าง</div>`;
    const c = rc.content[it.uid];
    if (!c) return `<button type="button" class="rc-btn" ${rc.contentBusy ? 'disabled' : ''} onclick="rcReadContent('${rcJs(it.uid)}')">📖 เปิดอ่านเนื้อหาที่ส่งตรวจ</button>
        <span class="text-[11px] text-gray-500">ระบบจะบันทึกการเปิดอ่าน (ไม่คัดลอกเนื้อหา)</span>`;
    const LB = { gained: 'สิ่งที่ได้เรียนรู้', struck: 'สิ่งที่ประทับใจ/สะดุดใจ', applied: 'การนำไปใช้', message: 'ข้อความถึงอาจารย์', before: 'ก่อน', during: 'ระหว่าง', after: 'หลัง', reflectionComment: 'ข้อเสนอแนะเดิมของอาจารย์' };
    const flat = Object.assign({}, c, c.reflection && typeof c.reflection === 'object' ? c.reflection : {});
    if (c.reflection && typeof c.reflection === 'object') delete flat.reflection;
    const txt = Object.keys(flat).filter(k => k !== 'updatedAt' && flat[k]).map(k => (LB[k] ? LB[k] + ': ' : '') + String(flat[k])).join('\n\n');
    return `<div class="p-3 rounded-xl text-sm whitespace-pre-wrap" style="background:#FAF6EA;border:1px solid #E3D9BE">${escapeHTML(txt || '(ไม่มีข้อความ)')}</div>`;
}
window.rcReadContent = async function (uid) {
    const it = rcQueue().find(x => x.uid === uid); if (!it || rc.contentBusy) return;
    rc.contentBusy = uid; renderApp();
    try {
        const p = it.kind === 'practice' ? { kind: 'practice', studentId: it.sid, coll: { r: 'retreats', y: 'daily', d: 'daily30' }[it.type], id: it.x.id } : { kind: 'reflection', key: it.key };
        const d = await lmsCall('lmsReviewRead', p);
        rc.content[uid] = d.content || {};
    } catch (e) { showToast(e.message, 'error'); }
    rc.contentBusy = ''; renderApp();
};

function rcDetail(it) {
    const row = (k, v) => v === '' || v == null ? '' : `<div class="flex gap-2 text-sm"><span class="text-gray-600 shrink-0 w-32">${k}</span><span class="font-semibold text-gray-800 min-w-0" style="overflow-wrap:anywhere">${v}</span></div>`;
    if (it.kind === 'homework') {
        const a = it.a, sub = it.sub || {};
        return row('งาน', escapeHTML(a.title || '')) + row('รายวิชา', escapeHTML(a.subject || '')) + row('กำหนดส่ง', a.dueDate ? escapeHTML(formatThaiDate(a.dueDate)) : '-')
            + row('ส่งเมื่อ', sub.submittedAt ? escapeHTML(new Date(sub.submittedAt).toLocaleString('th-TH')) + (it.late ? ' <b class="text-red-700">· ส่งช้า</b>' : ' <span class="text-green-800">· ตรงเวลา</span>') : '<span class="text-gray-500">ยังไม่ส่ง</span>')
            + row('คะแนนเต็ม', escapeHTML(String(a.maxScore || '-')))
            + (sub.link ? row('ไฟล์แนบ', safeLink(sub.link) ? `<a class="underline text-blue-800" href="${escapeHTML(safeLink(sub.link))}" target="_blank" rel="noopener noreferrer">เปิดไฟล์แนบ ↗</a>` : escapeHTML(sub.link)) : '')
            + (sub.text ? `<div class="mt-2 p-3 rounded-xl text-sm whitespace-pre-wrap" style="background:#FAF6EA;border:1px solid #E3D9BE">${escapeHTML(sub.text)}</div>` : '');
    }
    if (it.kind === 'practice') {
        const x = it.x, L = it.L;
        const share = pmShare(x) === 'submitted';
        let dup = '';
        if (it.type === 'r') {
            const o = L.retreats.filter(r => r.id !== x.id && r.startDate && x.startDate && r.startDate <= (x.endDate || x.startDate) && (r.endDate || r.startDate) >= x.startDate);
            if (o.length) dup = `<div class="p-2 rounded-lg text-xs font-bold" style="background:#FDE4E4;color:#8E1F1F">⚠️ วันที่ซ้อนกับรายการปฏิบัติธรรมอื่น ${o.length} รายการ — ตรวจสอบก่อนอนุมัติเพื่อไม่ให้นับชั่วโมงซ้ำ</div>`;
        }
        const inf = L.info[x.id];
        if (inf && inf.overlapWith && inf.overlapWith.length) dup += `<div class="p-2 rounded-lg text-xs" style="background:#FFF6D6">เวลาซ้อนทับ: ${inf.overlapWith.map(w => escapeHTML(w.label) + ' ' + w.minutes + ' นาที').join(' · ')} (ระบบหักส่วนที่ซ้ำแล้ว)</div>`;
        const pct = Math.min(100, Math.round(L.total / Math.max(1, L.target) * 100));
        return row('ส่วน', escapeHTML(RC_SEC[it.type])) + (x.place ? row('สถานที่', escapeHTML(x.place)) : '') + (x.form ? row('รูปแบบ', escapeHTML(x.form)) : '')
            + row('วันที่', escapeHTML(it.type === 'r' ? formatThaiDate(x.startDate || '') + (x.endDate && x.endDate !== x.startDate ? ' – ' + formatThaiDate(x.endDate) : '') : formatThaiDate(x.date || '')))
            + (it.type === 'r' ? row('จำนวน', `${Number(x.days) || 0} วัน ${Number(x.hours) || 0} ชม.`) : row('เวลา', escapeHTML((x.start || x.startTime || '') + '–' + (x.end || x.endTime || ''))))
            + row('ชั่วโมงที่คำนวณ', fmtHM(it.mins)) + (inf && inf.pending ? row('หมายเหตุระบบ', escapeHTML(inf.pending)) : '')
            + (it.type === 'r' ? row('หลักฐาน', pmHasEvidence(x) ? `<a class="underline text-blue-800" href="${escapeHTML(String(x.docLink).trim())}" target="_blank" rel="noopener noreferrer">เปิดหลักฐาน (รูป/PDF) ↗</a>` : '<b class="text-red-700">ยังไม่มีหลักฐาน — อนุมัติไม่ได้</b>') : '')
            + (x.note ? row('หมายเหตุ', escapeHTML(x.note)) : '') + row('การส่งตรวจ', share ? 'ส่งให้ตรวจแล้ว' : 'บันทึกส่วนตัว (ไม่แสดงเนื้อหา)') + dup
            + `<div class="mt-2"><div class="text-xs font-bold text-gray-600 mb-1">ความก้าวหน้าของนักศึกษา: ${fmtHM(L.total)} / ${fmtHM(L.target)} (${pct}%)${L.pendingTotal ? ' · รอยืนยัน ' + fmtHM(L.pendingTotal) : ''}</div><div class="rc-bar"><i style="width:${pct}%"></i></div></div>`
            + `<div class="mt-3">${rcContentBox(it, share)}</div>`;
    }
    const ses = it.ses || {};
    return row('คาบ', escapeHTML(ses.title || '')) + row('วันที่', ses.date ? escapeHTML(formatThaiDate(ses.date)) : '') + row('รายวิชา', escapeHTML(it.subject || '-'))
        + `<div class="mt-3">${rcContentBox(it, true)}</div>`;
}

function rcActionsHtml(it, q, i) {
    const b = rc.busy ? 'disabled' : '', u = rcJs(it.uid);
    const nav = `<button type="button" class="rc-btn" ${b || (i <= 0 ? 'disabled' : '')} onclick="rcMove(-1)">◀ ก่อนหน้า</button>
        <button type="button" class="rc-btn" ${b || (i >= q.length - 1 ? 'disabled' : '')} onclick="rcMove(1)">ข้าม / ถัดไป ▶</button>`;
    let acts = '';
    if (it.kind === 'homework' && it.sub && it.sub.submittedAt) {
        acts = `<button type="button" class="rc-btn" ${b} onclick="rcAct('${u}','grade',false)">💾 บันทึก</button>
            <button type="button" class="rc-btn rc-pri" ${b} onclick="rcAct('${u}','grade',true)">💾 บันทึกและถัดไป</button>
            <button type="button" class="rc-btn rc-warn" ${b} onclick="rcAct('${u}','return',true)">↩ ส่งกลับแก้ไขและถัดไป</button>`;
    } else if (it.kind === 'practice') {
        acts = it.status === 'approved'
            ? `<button type="button" class="rc-btn rc-dng" ${b} onclick="rcAct('${u}','revoke',false)">ยกเลิกการอนุมัติ (ต้องระบุเหตุผล)</button>`
            : `<button type="button" class="rc-btn rc-pri" ${b || (it.type === 'r' && !pmHasEvidence(it.x) ? 'disabled' : '')} onclick="rcAct('${u}','approve',true)">✔ อนุมัติและถัดไป</button>
               <button type="button" class="rc-btn rc-warn" ${b} onclick="rcAct('${u}','return',true)">↩ ส่งกลับแก้ไขและถัดไป</button>
               <button type="button" class="rc-btn rc-dng" ${b} onclick="rcAct('${u}','reject',false)">✖ ไม่อนุมัติ</button>`;
    } else if (it.kind === 'reflection') {
        acts = currentSession.contentReviewer ? `<button type="button" class="rc-btn rc-pri" ${b} onclick="rcAct('${u}','reviewed',true)">✔ ตรวจแล้วและถัดไป</button>
            <button type="button" class="rc-btn rc-warn" ${b} onclick="rcAct('${u}','return',true)">↩ ส่งกลับแก้ไขและถัดไป</button>` : '';
    }
    return `<div class="rc-actions">${nav}<span class="flex-1"></span>${acts}<button type="button" class="rc-btn" ${b} onclick="rcBack()">☰ กลับไปรายการ</button></div>`;
}

function rcQuickHtml() {
    const q = rcQueue();
    if (!q.length) { rc.view = 'list'; return rcListHtml(); }
    let i = q.findIndex(x => x.uid === rc.pos);
    if (i < 0) { i = 0; rc.pos = q[0].uid; }
    const it = q[i], d = rcDraft(it), done = q.filter(x => !rcOpen(x.status) && x.status !== 'missing').length;
    const pct = Math.round(done / q.length * 100);
    const tpls = (appData.reviewTemplates || []);
    const st = it.stu;
    const isHw = it.kind === 'homework', canWrite = !(it.kind === 'reflection' && !currentSession.contentReviewer) && !(isHw && !(it.sub && it.sub.submittedAt));
    return `<div class="space-y-3">${rcHeader()}
    <div class="bg-white rounded-2xl border-2 border-sage-200 overflow-hidden">
        <div class="p-4 space-y-2 border-b border-cream-200">
            <div class="flex flex-wrap items-center gap-2 justify-between">
                <div class="text-sm font-bold text-earth-800">ตรวจแล้ว ${done}/${q.length} · รายการที่ ${i + 1}</div>${rcBadge(it.status)}
            </div>
            <div class="rc-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
        </div>
        <div class="p-4 grid gap-4 lg:grid-cols-5">
            <div class="lg:col-span-3 space-y-1.5">
                <div class="text-base font-bold text-gray-900">${escapeHTML(st.code || '')} ${escapeHTML(st.name || '')}${st.nickname ? ' (' + escapeHTML(st.nickname) + ')' : ''}${it.group ? ' · กลุ่ม ' + escapeHTML(String(it.group)) : ''}</div>
                <div class="text-xs font-bold text-sage-800">${RC_KIND[it.kind]}</div>
                ${rcDetail(it)}
            </div>
            <div class="lg:col-span-2 space-y-3">
                ${rc.err ? `<div class="p-3 rounded-xl text-sm" style="background:#FDE4E4;color:#8E1F1F" role="alert"><b>บันทึกไม่สำเร็จ:</b> ${escapeHTML(rc.err.msg)}<div class="mt-2 flex gap-2 flex-wrap">
                    ${rc.err.conflict ? `<button type="button" class="rc-btn" onclick="rcReload()">โหลดข้อมูลล่าสุด</button>` : `<button type="button" class="rc-btn rc-pri" onclick="rcAct('${rcJs(rc.err.uid)}','${rc.err.op}',${rc.err.next})">ลองอีกครั้ง</button>`}</div>
                    <div class="text-[11px] mt-1">ข้อความที่พิมพ์ไว้ยังอยู่ครบ</div></div>` : ''}
                ${canWrite ? `${isHw ? `<label class="block text-xs font-bold text-gray-700">คะแนน (เต็ม ${escapeHTML(String(it.a.maxScore || '-'))})
                    <input class="rc-in w-full mt-1" type="number" min="0" ${it.a.maxScore ? `max="${escapeHTML(String(it.a.maxScore))}"` : ''} step="0.5" value="${escapeHTML(d.score)}" oninput="rcInput('${rcJs(it.uid)}','score',this.value)"></label>` : ''}
                <label class="block text-xs font-bold text-gray-700">ข้อเสนอแนะถึงนักศึกษา (Feedback)
                    <select class="rc-in w-full mt-1" onchange="rcTpl('${rcJs(it.uid)}',this.value)"><option value="">＋ แทรกข้อความสำเร็จรูป…</option>${tpls.map(t => `<option value="${escapeHTML(t)}">${escapeHTML(t)}</option>`).join('')}</select>
                    <textarea class="rc-in w-full mt-1" rows="4" oninput="rcInput('${rcJs(it.uid)}','feedback',this.value)">${escapeHTML(d.feedback)}</textarea></label>
                <label class="block text-xs font-bold text-gray-700">เหตุผล (จำเป็นเมื่อส่งกลับ ไม่อนุมัติ ยกเลิกการอนุมัติ หรือแก้คะแนน)
                    <input class="rc-in w-full mt-1" value="${escapeHTML(d.reason)}" oninput="rcInput('${rcJs(it.uid)}','reason',this.value)" maxlength="500"></label>` : `<div class="text-xs text-gray-500">${isHw ? 'นักศึกษายังไม่ได้ส่งงานนี้' : 'บัญชีนี้ยังไม่ได้รับมอบหมายให้ตรวจ Reflection'}</div>`}
                <details class="text-sm"><summary class="font-bold text-gray-700 cursor-pointer">ประวัติการตรวจ</summary><div class="mt-2">${rcHist(it)}</div></details>
            </div>
        </div>
        ${rcActionsHtml(it, q, i)}
    </div></div>`;
}

window.rcReload = async function () { rc.err = null; try { await refreshFromServer(true); } catch (e) {} renderApp(); };

const RC_CONFIRM = {
    revoke: 'ยืนยันยกเลิกการอนุมัติชั่วโมงรายการนี้? ชั่วโมงจะไม่ถูกนับจนกว่าจะอนุมัติใหม่ (เก็บประวัติไว้ทั้งหมด)',
    reject: 'ยืนยันไม่อนุมัติรายการนี้?',
    approve: 'ยืนยันอนุมัติชั่วโมงรายการนี้?'
};
window.rcAct = async function (uid, op, next) {
    if (rc.busy) return;
    const q = rcQueue(), it = q.find(x => x.uid === uid);
    if (!it) return;
    const d = rcDraft(it), reason = String(d.reason || '').trim();
    const needReason = op === 'return' || op === 'reject' || op === 'revoke' || (op === 'grade' && it.sub && it.sub.gradedAt && String(it.sub.score ?? '') !== String(d.score ?? ''));
    if (needReason && !reason) { showToast('กรุณาระบุเหตุผลก่อน', 'error'); document.querySelector('input[maxlength="500"].rc-in')?.focus(); return; }
    if (RC_CONFIRM[op] && !confirm(RC_CONFIRM[op])) return;
    const body = { kind: it.kind, op, key: it.key, base: it.base, reason, feedback: d.feedback };
    if (it.kind === 'practice' && op === 'approve') body.sig = pmItemSig(it.type, it.x);
    if (op === 'grade') body.score = d.score;
    rc.busy = true; rc.err = null; renderApp();
    const t0 = performance.now();
    try {
        const r = await lmsCall('lmsReviewAct', body);
        rc.perf.save = Math.round(performance.now() - t0);
        const patch = (coll, key, val) => {
            if (!val) return;
            appData[coll] = Object.assign({}, appData[coll] || {}, { [key]: val });
            if (syncSnapshot && syncSnapshot[coll]) syncSnapshot[coll][key] = JSON.stringify(val);
        };
        patch('reviews', it.rvKey, r.rv);
        if (r.check) patch('reviews', it.key, r.check);
        if (r.submission) patch('submissions', it.key, r.submission);
        delete rc.drafts[uid];
        rc.busy = false;
        showToast('บันทึกแล้ว', 'success');
        if (next) {
            const q2 = rcQueue(), i = q2.findIndex(x => x.uid === uid), rest = q2.slice(i + 1).concat(q2.slice(0, i));
            const n = rest.find(x => rcOpen(x.status)) || q2[Math.min(q2.length - 1, i + 1)];
            if (n) rc.pos = n.uid;
            rcPersist();
        }
        renderApp(); if (next) window.scrollTo(0, 0);
    } catch (e) {
        rc.busy = false;
        if (e.auth) return handleAuthExpired(e.message);
        rc.err = { msg: e.message || 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้', uid, op, next, conflict: /มีผู้ตรวจ|โหลดรายการใหม่|อนุมัติแล้ว/.test(e.message || '') };
        renderApp();
    }
};

/* ───────── ข้อความ Feedback สำเร็จรูป (Super Admin เพิ่ม แก้ไข ลบ) ───────── */
window.rcTemplates = function () {
    const list = (appData.reviewTemplates || []).slice();
    openModal('ข้อความ Feedback สำเร็จรูป', `<div class="space-y-2 text-sm">
        <p class="text-xs text-gray-600">หนึ่งบรรทัดต่อหนึ่งข้อความ (สูงสุด 60 ข้อความ) · ใช้แทรกในช่อง Feedback เท่านั้น ระบบไม่ส่งหรืออนุมัติให้อัตโนมัติ</p>
        <textarea id="rc-tpl" class="rc-in w-full" rows="10">${escapeHTML(list.join('\n'))}</textarea>
        <div class="flex justify-end gap-2"><button type="button" class="rc-btn" onclick="closeModal()">ยกเลิก</button><button type="button" id="rc-tpl-save" class="rc-btn rc-pri" onclick="rcTemplatesSave()">บันทึก</button></div></div>`);
};
window.rcTemplatesSave = async function () {
    const btn = document.getElementById('rc-tpl-save'); if (!btn || btn.disabled) return;
    btn.disabled = true;
    const lines = document.getElementById('rc-tpl').value.split('\n').map(s => s.trim()).filter(Boolean);
    try { const r = await lmsCall('lmsReviewTemplatesSet', { list: lines }); appData.reviewTemplates = r.list; closeModal(); showToast('บันทึกข้อความสำเร็จรูปแล้ว', 'success'); renderApp(); }
    catch (e) { btn.disabled = false; showToast(e.message, 'error'); }
};

/* ───────── สลับมุมมองผู้ใช้งาน (View Mode · ดูอย่างเดียว 30 นาที) ───────── */
window.rcOpenSwitcher = function () {
    rcInit(); rcLoadSummary();
    openModal('สลับมุมมองผู้ใช้งาน', `<div class="space-y-2 text-sm">
        <p class="text-xs text-gray-600">ดูหน้าจอแบบที่ผู้ใช้งานเห็น · <b>ดูอย่างเดียว (View Mode)</b> สูงสุด 30 นาที · ไม่ใช้รหัสผ่านของผู้อื่น · ระบบบันทึกการเข้าดูทุกครั้ง · เนื้อหาส่วนตัวยังถูกซ่อน</p>
        <div class="flex gap-2 flex-wrap"><input id="rc-sw-q" class="rc-in flex-1 min-w-[12rem]" type="search" placeholder="ค้นหา รหัส ชื่อ ชื่อเล่น กลุ่ม รายวิชา บทบาท" oninput="rcSwList()">
        <select id="rc-sw-r" class="rc-in" onchange="rcSwList()"><option value="">ทุกบทบาท</option><option value="student">นักศึกษา</option><option value="sangha">สังฆมิตตา</option><option value="teacher">อาจารย์</option><option value="ta">TA</option><option value="admin">Admin</option></select></div>
        <div id="rc-sw-list" class="max-h-[55vh] overflow-auto border border-cream-200 rounded-xl"></div></div>`, true);
    rcSwList();
    setTimeout(() => document.getElementById('rc-sw-q')?.focus(), 50);
};
window.rcSwList = function () {
    const el = document.getElementById('rc-sw-list'); if (!el) return;
    const q = String(document.getElementById('rc-sw-q').value || '').trim().toLowerCase(), r = document.getElementById('rc-sw-r').value;
    const RL = { student: 'นักศึกษา', teacher: 'อาจารย์', ta: 'TA', admin: 'Admin' };
    const rows = (appData.students || []).map(s => {
        const sangha = typeof isSanghamitta === 'function' && isSanghamitta(s);
        const g = typeof classGroupOf === 'function' ? classGroupOf(s) : '';
        return { id: s.id, role: 'student', sangha, label: `${s.code || ''} ${s.name || ''}${s.nickname ? ' (' + s.nickname + ')' : ''}`, sub: `นักศึกษา${sangha ? ' · สังฆมิตตา' : ''}${g ? ' · กลุ่ม ' + g : ''}${s.groupName ? ' · ' + s.groupName : ''}` };
    }).concat(((rc.summary && rc.summary.staff) || []).filter(x => x.id !== currentSession.userId).map(x => ({ id: x.id, role: x.role, label: x.name + (x.code ? ' · ' + x.code : ''), sub: RL[x.role] + (x.subjects && x.subjects.length ? ' · ' + x.subjects.join(', ') : '') })));
    const shown = rows.filter(x => (!r || (r === 'sangha' ? x.sangha : x.role === r)) && (!q || (x.label + ' ' + x.sub + ' ' + RL[x.role]).toLowerCase().includes(q))).slice(0, 120);
    el.innerHTML = (!rc.summary ? `<div class="p-2 text-xs text-gray-500">${rc.sumErr ? '⚠️ โหลดรายชื่อบุคลากรไม่สำเร็จ' : 'กำลังโหลดรายชื่อบุคลากร…'}</div>` : '')
        + (shown.length ? shown.map(x => `<button type="button" class="w-full text-left px-3 py-2 border-b border-cream-100 hover:bg-cream-50" onclick="rcSwGo('${rcJs(x.id)}','${x.role}')">
            <div class="font-bold text-gray-800">${escapeHTML(x.label)}</div><div class="text-xs text-gray-600">${escapeHTML(x.sub)}</div></button>`).join('') : '<div class="p-4 text-center text-gray-500">ไม่พบผู้ใช้งาน</div>');
};
window.rcSwGo = function (id, role) { closeModal(); vasStart(id, role); };
