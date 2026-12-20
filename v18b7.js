/* ═══ VOCP 18b7 · ปรับปรุงจากผลการใช้งานจริง (20.12.2569) ═══
 * 2. Quick Access เช็กอิน/เช็กใจ บน Dashboard นักศึกษา
 * 3. Live Classroom (Admin + อาจารย์ประจำวิชา) และจอนำเสนอแยก (ข้อมูลภาพรวมเท่านั้น)
 * 4. สถานะการอ่านการสะท้อนการเรียนรู้ (แยกตามบัญชี เก็บส่วนกลาง)
 * 6. Switch View 5 บทบาท (อ่านอย่างเดียว)
 * 8. ฝากเรื่อง...ฝากใจ
 * ไฟล์นี้ไม่เปลี่ยนเกณฑ์เวลาเรียน ชั่วโมงปฏิบัติธรรม หรือคะแนนเดิม
 */
(function () {
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const isStudent = () => currentSession && currentSession.role === 'student';
    const hms = iso => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); };
    window.v7hms = hms;

    /* ───────────── 2. Quick Access ───────────── */
    function todaySession() {
        const t = getTodayISO();
        const list = (appData.sessions || []).filter(s => s.date === t);
        if (!list.length) return null;
        const uid = currentSession.userId;
        return list.find(s => !((appData.attendance || {})[uid + '_' + s.id] || {}).checkOutTime) || list[list.length - 1];
    }
    window.v7QuickAccess = function () {
        if (!isStudent()) return '';
        const ses = todaySession(), uid = currentSession.userId, ro = !!currentSession.viewAs;
        const att = ses ? (appData.attendance || {})[uid + '_' + ses.id] || {} : {};
        const ans = (ph) => ses && typeof mfAnswered === 'function' && mfAnswered(ses.id, ph);
        const sid = ses ? esc(ses.id) : '';
        const inDone = !!att.checkInTime && ans('in'), outDone = !!att.checkOutTime && ans('out');
        const refl = ses && typeof reflectionHasContent === 'function' && reflectionHasContent(att.reflection);
        const sub = (time, ok, wait) => time ? `<small>${ok ? '✓ ' : ''}${esc(time)}${ok ? '' : ' • ' + wait}</small>` : '';
        const btn = (cls, ic, label, small, on, done) => `<button type="button" class="qa-btn ${done ? 'is-done' : ''}" style="--qa:${cls}" ${on && !ro ? `onclick="${on}"` : 'disabled'}><span class="qa-ic" aria-hidden="true">${ic}</span><span>${label}</span>${small || ''}</button>`;
        return `${typeof v8StudentCard === 'function' ? v8StudentCard() : ''}<div class="qa-head"><b>เข้าเรียนวันนี้</b><span>${ses ? esc(formatThaiDate(ses.date)) + ' • ' + esc(sessionDisplayTitle(ses)) : 'วันนี้ไม่มีคาบเรียนในตาราง'}</span></div>
        <div class="qa-row" role="group" aria-label="ทางลัดเข้าเรียน">
            ${btn('#E7F5EA', '🌿', 'เช็กอิน • เช็กใจ', att.checkInTime ? sub(att.checkInTime + ' เข้าเรียน', ans('in'), 'ยังไม่เช็กใจ') : '', ses ? `v7QaIn('${sid}')` : '', inDone)}
            ${btn('#FDF3D2', '🌙', 'เช็กเอาต์ • เช็กใจ', att.checkOutTime ? sub(att.checkOutTime + ' ออกเรียน', ans('out'), 'ยังไม่เช็กใจ') : '', ses && att.checkInTime ? `v7QaOut('${sid}')` : '', outDone)}
            ${btn('#EEE6F8', '💭', 'สะท้อนการเรียนรู้', refl ? '<small>✓ บันทึกแล้ว</small>' : '', ses ? `v7QaReflect('${sid}')` : '', refl)}
            <a class="qa-btn" style="--qa:#E3EEF8" href="${esc(ONLINE_CLASS_URL)}" target="_blank" rel="noopener noreferrer"><span class="qa-ic" aria-hidden="true">🎥</span><span>เข้าห้อง Zoom</span><small>เปิดในแท็บใหม่</small></a>
        </div>`;
    };
    window.v7QaIn = function (sesId) {
        const att = (appData.attendance || {})[currentSession.userId + '_' + sesId] || {};
        if (!att.checkInTime) return studentCheckIn(sesId);
        if (typeof mfOpen === 'function') mfOpen(sesId, 'in');
    };
    window.v7QaOut = function (sesId) {
        const att = (appData.attendance || {})[currentSession.userId + '_' + sesId] || {};
        if (!att.checkOutTime) return studentCheckOut(sesId);
        if (typeof mfOpen === 'function') mfOpen(sesId, 'out');
    };
    window.v7QaReflect = function (sesId) {
        selectedAttendanceSessionId = sesId;
        vpNav('attendance');
        setTimeout(() => { const el = document.getElementById('att-refl-gained-' + sesId); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus({ preventScroll: true }); } }, 150);
    };

    /* ───────────── เมนูและหน้าใหม่ (บุคลากร) ───────────── */
    const isAdminRole = () => currentSession && currentSession.role === 'admin' && !currentSession.viewAs;
    window.v7NavItems = function (role, navItems) {
        if (!currentSession) return;
        const va = !!currentSession.viewAs; // 18b10: โหมดดูแทน (อาจารย์/TA/Admin) เห็นห้องเรียนสดแบบดูอย่างเดียว
        if (va && role === 'student') return;
        if (role === 'admin' || role === 'teacher' || role === 'ta') { // 18b8: เพิ่ม TA
            const i = navItems.findIndex(x => x.id === (role === 'teacher' ? 'teaching' : 'overview'));
            navItems.splice(i >= 0 ? i + 1 : 1, 0, { id: 'live_class', label: 'Live Classroom' });
        }
        if (va) return;
        if (role === 'admin') navItems.push({ id: 'view_switch', label: 'สลับมุมมองผู้ใช้งาน' });
        const fb = appData && appData.fjBadge;
        if (fb && fb.isCoordinator) navItems.push({ id: 'fj_admin', label: 'ฝากเรื่อง...ฝากใจ', n: (fb.fresh || 0) + (fb.due || 0) });
    };
    window.v7TabRender = function (tab) {
        if (!currentSession) return null;
        if (tab === 'live_class' && ['admin', 'teacher', 'ta'].includes(currentSession.role)) return v7LiveRender;
        if (currentSession.viewAs) return null;
        if (tab === 'view_switch' && currentSession.role === 'admin') return v7SwitchRender;
        if (tab === 'fj_admin' && appData.fjBadge && appData.fjBadge.isCoordinator) return v7FjAdminRender;
        return null;
    };

    /* ───────────── 3. ห้องเรียนสด ───────────── */
    const MOOD_EMOJI = { 'สดชื่น': '😊', 'สงบ': '😌', 'กระตือรือร้น': '🤩', 'เหนื่อยล้า': '😪', 'กังวล': '😟', 'เฉย ๆ': '😐', 'เบิกบาน': '😄', 'อิ่มใจ': '🥰' };
    const MOODS_IN = ['สดชื่น', 'สงบ', 'กระตือรือร้น', 'เหนื่อยล้า', 'กังวล', 'เฉย ๆ'], MOODS_OUT = ['เบิกบาน', 'สงบ', 'อิ่มใจ', 'เหนื่อยล้า', 'กังวล', 'เฉย ๆ'];
    const MOOD_BG = ['#E7F5EA', '#E3F1EE', '#FBE6E6', '#FDF1DC', '#EEE6F8', '#E3EEF8'];
    const MIN_GROUP = 3; // ภาพรวมแสดงเมื่อมีผู้ตอบอย่างน้อย 3 คน (กันระบุตัวบุคคล)
    const lc = { subj: null, sesId: '', data: null, err: '', busy: false, timer: null, q: '', group: '', filter: 'all', phase: '', win: null,
        show: { checkin: true, mind: true, checkout: true, mood: true, energy: true, tree: true, compare: true }, lastKeys: {} };
    window.v7lc = lc;
    function lcSessions() {
        const all = (appData.sessions || []).slice().sort((a, b) => String(a.date + (a.startTime || '')).localeCompare(String(b.date + (b.startTime || ''))));
        return all; // 18b8: Admin อาจารย์ และ TA เลือกได้ทุกคาบ
    }
    /* 18b10: ห้องเรียนสดแยกตามรายวิชา — เลือกวิชาก่อน แล้วเลือกคาบของวิชานั้น (ไม่รวมคาบต่างวิชา) */
    const lcVA = () => !!(currentSession && currentSession.viewAs);
    const lcSubjOf = s => (typeof subjectOfSession === 'function' ? subjectOfSession(s) : '') || '_other';
    const lcMine = () => (currentSession && currentSession.role === 'teacher') ? (currentSession.subjects || []) : [];
    function lcSubjects(list) {
        const codes = [...new Set(list.map(lcSubjOf))], mine = lcMine();
        const order = (typeof SUBJECTS !== 'undefined' ? SUBJECTS.map(x => x.code) : []);
        const rank = c => (mine.includes(c) ? 0 : 1000) + (c === '_other' ? 999 : (order.indexOf(c) >= 0 ? order.indexOf(c) : 500));
        return codes.sort((a, b) => rank(a) - rank(b) || String(a).localeCompare(String(b)));
    }
    function lcSubjName(c) { return c === '_other' ? 'คาบอื่น ๆ (ไม่ระบุรายวิชา)' : (typeof subjectName === 'function' ? subjectName(c) : c); }
    function lcPickSubject(list, subs) {
        const t = getTodayISO(), mine = lcMine();
        const pool = mine.length ? list.filter(s => mine.includes(lcSubjOf(s))) : list;
        const src = pool.length ? pool : list;
        const pick = src.find(s => s.date === t) || src.filter(s => s.date >= t)[0] || src.filter(s => s.date < t).pop() || src[0];
        return pick ? lcSubjOf(pick) : subs[0];
    }
    window.v7LcSubject = function (c) { lc.subj = c; lc.sesId = ''; lc.data = null; lc.lastKeys = {}; lc.filter = 'all'; renderApp(); };
    function lcPickDefault(list) {
        const t = getTodayISO();
        return (list.find(s => s.date === t) || list.filter(s => s.date < t).pop() || list[0] || {}).id || '';
    }
    const tOf = (iso, txt) => hms(iso) || String(txt || '').replace(/\s*น\.?$/, '');
    const lvl = e => e ? Math.round(e / 10) : 0;
    function lcStats(rows) {
        const n = rows.length, cnt = f => rows.filter(f).length;
        const avg = k => { const xs = rows.map(r => r[k]).filter(Boolean); return xs.length >= MIN_GROUP ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) / 10 : null; };
        const moods = (k, list) => { const xs = rows.map(r => r[k]).filter(Boolean); if (xs.length < MIN_GROUP) return null; const o = {}; list.forEach(m => { o[m] = 0; }); xs.forEach(m => { o[m] = (o[m] || 0) + 1; }); return o; };
        return { n, checkin: cnt(r => r.inTime), mindIn: cnt(r => r.inMood || r.inEnergy), checkout: cnt(r => r.outTime), mindOut: cnt(r => r.outMood || r.outEnergy),
            energyIn: avg('inEnergy'), energyOut: avg('outEnergy'), moodIn: moods('inMood', MOODS_IN), moodOut: moods('outMood', MOODS_OUT) };
    }
    function lcRowsFiltered() {
        const d = lc.data; if (!d) return [];
        const q = lc.q.trim().toLowerCase();
        return d.rows.filter(r => (!lc.group || String(r.group) === lc.group)
            && (!q || `${r.code} ${r.name} ${r.nickname}`.toLowerCase().includes(q))
            && (lc.filter === 'all' || (lc.filter === 'notin' && !r.inTime) || (lc.filter === 'nomindin' && r.inTime && !r.inMood && !r.inEnergy)
                || (lc.filter === 'notout' && r.inTime && !r.outTime) || (lc.filter === 'nomindout' && r.outTime && !r.outMood && !r.outEnergy)))
            .sort((a, b) => {
                const last = r => [r.outSavedAt, r.outAt, r.inSavedAt, r.inAt].filter(Boolean).sort().pop() || '';
                return last(b).localeCompare(last(a)) || String(a.code).localeCompare(String(b.code), 'th', { numeric: true });
            });
    }
    function lcMood(m, e) {
        if (!m && !e) return '<span class="lc-dash">—</span>';
        return `${m ? `<span class="lc-mood">${MOOD_EMOJI[m] || '🙂'} ${esc(m)}</span>` : ''}${e ? ` <span class="lc-en">${lvl(e)}/10</span>` : ''}`;
    }
    function lcBodyHtml() {
        const d = lc.data;
        if (!d) return `<div class="lc-empty">${lc.err ? '⚠️ ' + esc(lc.err) : 'กำลังโหลด…'}</div>`;
        const st = lcStats(d.rows), rows = lcRowsFiltered();
        const stat = (k, label, v, of, warn) => `<button type="button" class="lc-stat ${lc.filter === k ? 'on' : ''}" onclick="v7LcFilter('${k}')"><b>${v}</b><small>/${of}</small><span>${label}</span>${warn ? `<em>${warn}</em>` : ''}</button>`;
        const fresh = {};
        rows.forEach(r => { const k = [r.inAt, r.inSavedAt, r.outAt, r.outSavedAt].join('|'); if (lc.lastKeys[r.id] !== undefined && lc.lastKeys[r.id] !== k) fresh[r.id] = 1; });
        d.rows.forEach(r => { lc.lastKeys[r.id] = [r.inAt, r.inSavedAt, r.outAt, r.outSavedAt].join('|'); });
        return `<div class="lc-stats">
            ${stat('all', 'นักศึกษาทั้งหมด', d.rows.length, d.rows.length)}
            ${stat('notin', 'เช็กอินแล้ว', st.checkin, st.n, st.n - st.checkin ? `ยังไม่เช็กอิน ${st.n - st.checkin}` : '')}
            ${stat('nomindin', 'เช็กใจก่อนเรียน', st.mindIn, st.n, st.checkin - st.mindIn > 0 ? `ยังไม่เช็กใจ ${st.checkin - st.mindIn}` : '')}
            ${stat('notout', 'เช็กเอาต์แล้ว', st.checkout, st.n, st.checkin - st.checkout > 0 ? `ยังไม่เช็กเอาต์ ${st.checkin - st.checkout}` : '')}
            ${stat('nomindout', 'เช็กใจหลังเรียน', st.mindOut, st.n, st.checkout - st.mindOut > 0 ? `ยังไม่เช็กใจ ${st.checkout - st.mindOut}` : '')}
        </div>
        <div class="lc-scroll"><table class="lc-table"><thead><tr><th>รหัส</th><th>ชื่อ-สกุล (ชื่อเล่น)</th><th>กลุ่ม</th><th>เช็กอิน</th><th>เช็กใจก่อน</th><th>อารมณ์ • พลังก่อน</th><th>เช็กเอาต์</th><th>เช็กใจหลัง</th><th>อารมณ์ • พลังหลัง</th></tr></thead>
        <tbody>${rows.length ? rows.map(r => `<tr class="${fresh[r.id] ? 'lc-new' : ''}"><td>${esc(r.code)}</td><td><b>${esc(r.name)}</b>${r.nickname ? ` <small>(${esc(r.nickname)})</small>` : ''}</td><td>${r.group || '—'}</td>
            <td>${r.inTime ? esc(tOf(r.inAt, r.inTime)) : '<span class="lc-dash">—</span>'}</td><td>${r.inSavedAt ? esc(hms(r.inSavedAt)) : '<span class="lc-dash">—</span>'}</td><td>${lcMood(r.inMood, r.inEnergy)}</td>
            <td>${r.outTime ? esc(tOf(r.outAt, r.outTime)) : '<span class="lc-dash">—</span>'}</td><td>${r.outSavedAt ? esc(hms(r.outSavedAt)) : '<span class="lc-dash">—</span>'}</td><td>${lcMood(r.outMood, r.outEnergy)}</td></tr>`).join('')
            : '<tr><td colspan="9" class="lc-empty">ไม่มีรายชื่อตามเงื่อนไขนี้</td></tr>'}</tbody></table></div>
        <p class="lc-foot">อัปเดตล่าสุด ${esc(hms(d.serverAt))} • อัปเดตอัตโนมัติทุก 5 วินาทีขณะเปิดหน้านี้หรือจอนำเสนอ • เวลาเช็กอิน/เอาต์ที่มีวินาทีคือเวลาที่เซิร์ฟเวอร์รับบันทึก (ข้อมูลก่อน 18b7 แสดงเป็นชั่วโมง:นาที) • ข้อมูลรายบุคคลนี้ไม่แสดงบนจอนำเสนอ</p>`;
    }
    // 18b11: ตัวเลขสรุปย่อในแผงเครื่องมือ (เครื่องมืออยู่ด้านบน ตารางรายชื่ออยู่ด้านล่าง)
    function lcCountsHtml() {
        const d = lc.data; if (!d) return 'กำลังโหลดจำนวนผู้เช็กอิน…';
        const st = lcStats(d.rows);
        return `👥 เช็กอิน <b>${st.checkin}</b>/${st.n} · 🤍 เช็กใจก่อน <b>${st.mindIn}</b> · 🌙 เช็กเอาต์ <b>${st.checkout}</b> · เช็กใจหลัง <b>${st.mindOut}</b> <small>· อัปเดต ${esc(hms(d.serverAt))}</small>`;
    }
    window.v7lcCountsHtml = lcCountsHtml;
    function lcPaint() {
        const el = document.getElementById('lc-body'); if (el) el.innerHTML = lcBodyHtml();
        const tm = document.getElementById('lc-live'); if (tm) tm.textContent = lc.busy ? 'กำลังอัปเดต…' : 'อัปเดตสด';
        const ck = document.getElementById('v8-ckn'); if (ck) ck.innerHTML = lcCountsHtml();
        lcPresentUpdate();
    }
    // 18b11: อัปเดตเร็วขึ้น (ทุก 5 วินาที) · กันเรียกซ้ำถี่ · คำขอค้างเกิน 20 วินาทีให้ลองใหม่ (เดิมค้างแล้วหยุดอัปเดตทั้งคาบ)
    async function lcFetch(force) {
        const now = Date.now();
        if (lc.busy && now - (lc.busyAt || 0) > 20000) lc.busy = false;
        if (!lc.sesId || lc.busy || (!force && now - (lc.lastAt || 0) < 4000)) return;
        lc.busy = true; lc.busyAt = now; lc.lastAt = now;
        try { const d = await lmsCall('lmsLiveClass', { sessionId: lc.sesId }); if (d.sessionId === lc.sesId) { lc.data = d; lc.err = ''; } }
        catch (e) { lc.err = e.message || 'โหลดไม่สำเร็จ'; if (e.auth) { lcStop(); return handleAuthExpired(e.message); } }
        finally { lc.busy = false; }
        lcPaint();
    }
    function lcStop() { if (lc.timer) clearInterval(lc.timer); lc.timer = null; }
    function lcEnsureTimer() {
        if (lc.timer) return;
        lc.timer = setInterval(() => {
            if (currentTab !== 'live_class' || !currentSession) { if (!(lc.win && !lc.win.closed)) { lcStop(); } else if (document.visibilityState !== 'hidden' || (lc.win && !lc.win.closed)) lcFetch(); return; }
            if (document.visibilityState === 'hidden' && !(lc.win && !lc.win.closed)) return;
            lcFetch();
        }, 5000);
    }
    window.v7LcFilter = function (k) { lc.filter = lc.filter === k ? 'all' : k; lcPaint(); };
    window.v7LcSession = function (id) { lc.sesId = id; lc.data = null; lc.lastKeys = {}; lc.filter = 'all'; renderApp(); lcFetch(true); };
    window.v7LcSearch = function (v) { lc.q = v; lcPaint(); };
    window.v7LcGroup = function (v) { lc.group = v; lcPaint(); };
    window.v7LcExport = function () {
        const d = lc.data; if (!d || lcVA()) return;
        const head = ['รหัส', 'ชื่อ-สกุล', 'ชื่อเล่น', 'กลุ่ม', 'เช็กอิน', 'เช็กใจก่อน', 'อารมณ์ก่อน', 'พลังก่อน (1-10)', 'เช็กเอาต์', 'เช็กใจหลัง', 'อารมณ์หลัง', 'พลังหลัง (1-10)'];
        const lines = [head].concat(lcRowsFiltered().map(r => [r.code, r.name, r.nickname, r.group || '', r.inTime ? tOf(r.inAt, r.inTime) : '', hms(r.inSavedAt), r.inMood, lvl(r.inEnergy) || '',
            r.outTime ? tOf(r.outAt, r.outTime) : '', hms(r.outSavedAt), r.outMood, lvl(r.outEnergy) || '']));
        const csv = '\ufeff' + lines.map(l => l.map(v => { const t = String(v == null ? '' : v); return /[",\n]|^[=+\-@]/.test(t) ? '"' + t.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"' : t; }).join(',')).join('\r\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        a.download = `LiveClassroom-${d.date}-${d.sessionId}.csv`; document.body.appendChild(a); a.click(); a.remove();
        showToast('ส่งออกไฟล์สำหรับ Excel แล้ว');
    };
    window.v7LcToggle = function (k, on) { lc.show[k] = !!on; lcPresentUpdate(true); };
    window.v7LcPhase = function (p) { lc.phase = p; renderApp(); lcPresentUpdate(true); };
    function lcPhase() {
        if (window.v8 && (v8.screen === 'checkin' || v8.screen === 'checkout')) return v8.screen === 'checkout' ? 'out' : 'in';
        if (lc.phase) return lc.phase;
        const st = lc.data ? lcStats(lc.data.rows) : null;
        return st && st.checkout > 0 ? 'out' : 'in';
    }
    function v7LiveRender() {
        const all = lcSessions();
        if (!all.length) return '<div class="lc-empty">ยังไม่มีคาบเรียน</div>';
        const subs = lcSubjects(all);
        if (!lc.subj || !subs.includes(lc.subj)) lc.subj = lcPickSubject(all, subs);
        const list = all.filter(s => lcSubjOf(s) === lc.subj), va = lcVA(), mine = lcMine();
        if (!lc.sesId || !list.some(s => s.id === lc.sesId)) { lc.sesId = lcPickDefault(list); lc.data = null; lc.lastKeys = {}; }
        if (!lc.data && !lc.busy) setTimeout(lcFetch, 0);
        lcEnsureTimer();
        const groups = [...new Set((appData.students || []).map(s => typeof classGroupOf === 'function' ? classGroupOf(s) : 0).filter(Boolean))].sort((a, b) => a - b);
        const ph = lcPhase(), T = (k, label) => `<label class="lc-tg"><input type="checkbox" ${lc.show[k] ? 'checked' : ''} onchange="v7LcToggle('${k}', this.checked)"> ${label}</label>`;
        return `<div class="lc-wrap">
            <div class="lc-head"><h2>Live Classroom <span class="lc-badge">อาจารย์ / TA / Admin</span></h2><span class="lc-live" aria-live="polite"><i></i><span id="lc-live">อัปเดตสด</span></span></div>
            ${va ? '<div class="lc-ro" role="note">👁 <b>โหมดดูอย่างเดียว</b> — เห็นหน้า Live Classroom แบบที่ผู้ใช้งานนี้เห็น แต่เปิดกิจกรรม จอนำเสนอ หรือส่งออกข้อมูลไม่ได้</div>' : ''}
            <div class="lc-subjs" role="tablist" aria-label="เลือกรายวิชา">${subs.map(c => `<button type="button" role="tab" aria-selected="${c === lc.subj}" class="lc-subj ${c === lc.subj ? 'on' : ''}" onclick="v7LcSubject('${esc(c)}')"><b>${c === '_other' ? 'อื่น ๆ' : esc(c)}</b><span>${esc(c === '_other' ? 'ไม่ระบุรายวิชา' : lcSubjName(c))}</span>${mine.includes(c) ? '<em>วิชาของฉัน</em>' : ''}</button>`).join('')}</div>
            <h3 class="lc-subjh">${lc.subj === '_other' ? esc(lcSubjName(lc.subj)) : `${esc(lc.subj)} ${esc(lcSubjName(lc.subj))}`} <small>· ${list.length} คาบ</small></h3>
            <div class="lc-bar lc-bar-top">
                <select onchange="v7LcSession(this.value)" aria-label="เลือกคาบเรียนของวิชานี้">${list.map(s => `<option value="${esc(s.id)}" ${s.id === lc.sesId ? 'selected' : ''}>${esc(formatThaiDate(s.date))} — ${esc(sessionDisplayTitle(s))}</option>`).join('')}</select>
                <button type="button" class="lc-btn" onclick="v7LcRefresh()">🔄 อัปเดตรายชื่อ</button>
                ${!va && currentSession.role === 'admin' && typeof zmOpen === 'function' ? `<button type="button" class="lc-btn" onclick="zmOpen('${esc(lc.sesId)}')" title="นำเข้า Participants Report ของคาบนี้">🎥 นำเข้าเวลา Zoom</button>` : ''}
            </div>
            ${va ? '<div class="lc-ro lc-ro-tools">🧰 เครื่องมือ Live Classroom (เช็กอิน/เช็กเอาต์บนจอ, Live Poll, Word Cloud, สุ่มกลุ่ม, จับเวลา, Q&A, Live Reflection, นำภาวนา, สรุปผล) — ใช้ได้เมื่อ Login ด้วยบัญชีตนเอง</div>' : (typeof v8Panel === 'function' ? v8Panel() : '')}
            <section class="lc-roster" aria-label="ข้อมูลนักศึกษารายบุคคล">
            <h3 class="lc-rosterh">📋 ข้อมูลนักศึกษารายคาบ</h3>
            <div class="lc-bar">
                <input type="search" placeholder="ค้นหา รหัส ชื่อ ชื่อเล่น" value="${esc(lc.q)}" oninput="v7LcSearch(this.value)" aria-label="ค้นหานักศึกษา">
                <select onchange="v7LcGroup(this.value)" aria-label="กรองตามกลุ่ม"><option value="">ทุกกลุ่ม</option>${groups.map(g => `<option value="${g}" ${String(g) === lc.group ? 'selected' : ''}>กลุ่ม ${g}</option>`).join('')}</select>
                ${va ? '' : '<button type="button" class="lc-btn" onclick="v7LcExport()">📥 ส่งออก Excel</button>'}
            </div>
            <div class="lc-private">🔒 <b>ข้อมูลส่วนตัวผู้สอน</b> — ไม่แสดงบนจอ Zoom</div>
            <div id="lc-body">${lcBodyHtml()}</div>
            </section>
            <section class="lc-present" ${va || typeof v8Panel === 'function' ? 'hidden' : ''}>
                <h3>เลือกสิ่งที่จะแสดงบน Zoom</h3>
                <div class="lc-phase" role="group" aria-label="ช่วงเวลา"><button type="button" class="${ph === 'in' ? 'on' : ''}" onclick="v7LcPhase('in')">เช็กอิน • เช็กใจ (ก่อนเรียน)</button><button type="button" class="${ph === 'out' ? 'on' : ''}" onclick="v7LcPhase('out')">เช็กเอาต์ • เช็กใจ (หลังเรียน)</button></div>
                <div class="lc-tgs">${T('checkin', 'จำนวนผู้เช็กอิน')}${T('mind', 'จำนวนผู้เช็กใจ')}${T('checkout', 'จำนวนผู้เช็กเอาต์')}${T('mood', 'อารมณ์ภาพรวม')}${T('energy', 'พลังชีวิตเฉลี่ย')}${T('tree', 'ต้นไม้แห่งความรู้สึก')}${T('compare', 'เปรียบเทียบก่อน/หลังเรียน')}</div>
                <button type="button" class="lc-open" onclick="v7LcPresent()">▶ เปิดจอนำเสนอแยก</button>
                <p class="lc-foot">จอนำเสนอแสดงเฉพาะภาพรวม ไม่มีชื่อหรือข้อมูลรายบุคคล • อารมณ์และพลังชีวิตแสดงเมื่อมีผู้ตอบอย่างน้อย ${MIN_GROUP} คน • แชร์หน้าต่างนี้ใน Zoom ได้ทันที</p>
            </section></div>`;
    }
    window.v7LcRefresh = function () { lcFetch(true); };

    /* จอนำเสนอแยก: หน้าต่างใหม่ ได้รับเฉพาะค่าภาพรวมจากหน้านี้ (ไม่มี token · ไม่เรียกเซิร์ฟเวอร์เอง) */
    const PRES_CSS = `*{box-sizing:border-box}body{margin:0;font-family:"Sarabun","Noto Sans Thai",system-ui,sans-serif;background:#FBF7EC;color:#1E3B2C;min-height:100vh}
    .top{display:flex;align-items:center;justify-content:space-between;background:#1F5A3A;color:#fff;padding:10px 26px;font-weight:700;font-size:20px}
    .top .st{display:flex;align-items:center;gap:10px}.dot{width:14px;height:14px;border-radius:50%;background:#7CE38B;box-shadow:0 0 10px #7CE38B}.out .dot{background:#F6D34A;box-shadow:0 0 10px #F6D34A}
    h1{text-align:center;font-size:clamp(28px,4.4vw,58px);margin:18px 0 6px}h1:after{content:"";display:block;width:240px;height:4px;margin:8px auto 0;border-radius:4px;background:#E8C766}
    .stats{display:flex;gap:18px;padding:10px 26px;flex-wrap:wrap}.card{flex:1;min-width:220px;background:#fff;border:2px solid #E6D9A8;border-radius:22px;padding:14px 22px;display:flex;align-items:center;gap:18px}
    .card .ic{font-size:44px}.card small{display:block;font-size:18px;font-weight:700;color:#3C5A48}.card b{font-size:clamp(34px,4.6vw,64px);line-height:1}.card i{font-style:normal;font-size:24px;color:#3C5A48}
    .cmp{display:flex;align-items:center;gap:10px}.cmp span{background:#F3F6E6;border-radius:14px;padding:4px 12px;text-align:center;font-size:15px;font-weight:700}.cmp span b{display:block;font-size:30px}.cmp .now b{font-size:42px}
    .main{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:18px;padding:10px 26px 24px}
    .moods{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.mood{border-radius:22px;padding:14px;text-align:center;font-weight:700}.mood .e{font-size:clamp(44px,5vw,72px)}.mood div{font-size:22px}.mood b{font-size:34px}
    .note{background:#fff;border-radius:22px;padding:30px;text-align:center;font-size:22px;color:#5B6B60;border:2px dashed #DCCFA0}
    .tree{position:relative;border-radius:26px;overflow:hidden;background:#fff}.tree img{width:100%;display:block}.tree p{position:absolute;left:0;right:0;bottom:10px;text-align:center;margin:0;font-size:28px;font-weight:700;color:#1F5A3A;text-shadow:0 0 12px #fff,0 0 4px #fff}
    .grow img{animation:grow 9s ease-out both;transform-origin:50% 90%}@keyframes grow{0%{clip-path:circle(6% at 50% 92%);filter:saturate(.4) brightness(1.1)}60%{filter:saturate(.9)}100%{clip-path:circle(120% at 50% 92%);filter:none}}
    .bloom img{animation:bloom 7s ease-out both}@keyframes bloom{0%{filter:brightness(.55) saturate(.4)}100%{filter:none}}
    .bloom:after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 20% 30%,#fff8 0 2px,transparent 3px),radial-gradient(circle at 70% 20%,#fff9 0 2px,transparent 3px),radial-gradient(circle at 85% 55%,#fff8 0 2px,transparent 3px),radial-gradient(circle at 35% 60%,#fff7 0 2px,transparent 3px);animation:tw 3s ease-in-out infinite alternate;pointer-events:none}@keyframes tw{from{opacity:.2}to{opacity:1}}
    .foot{text-align:right;padding:0 26px 10px;color:#7A8A7E;font-size:13px}
    @media (max-width:900px){.main{grid-template-columns:1fr}}@media (prefers-reduced-motion:reduce){.grow img,.bloom img,.bloom:after{animation:none}}`;
    window.v7LcPresent = function () {
        if (typeof v8Present === 'function') return v8Present();
        if (!lc.data) return showToast('รอโหลดข้อมูลคาบเรียนก่อน', 'error');
        let w = lc.win && !lc.win.closed ? lc.win : window.open('', 'vocp-live-present', 'width=1280,height=760');
        if (!w) return showToast('เบราว์เซอร์บล็อกหน้าต่างใหม่ — กรุณาอนุญาตป๊อปอัปสำหรับเว็บไซต์นี้', 'error');
        lc.win = w;
        w.document.open();
        w.document.write(`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>จอนำเสนอ • VOCP Learning Space</title><style>${PRES_CSS}</style></head><body><div id="root"></div></body></html>`);
        w.document.close();
        lc.presKey = '';
        lcPresentUpdate(true);
        lcEnsureTimer();
        try { w.focus(); } catch (e) { /* ignore */ }
    };
    function lcPresentUpdate(force) {
        const w = lc.win;
        if (!w || w.closed || !lc.data) return;
        if (window.v8 && v8.screen && v8.screen !== 'checkin' && v8.screen !== 'checkout') return; // 18b8: จอกำลังแสดงกิจกรรมอื่น
        const doc = w.document, root = doc.getElementById('root'); if (!root) return;
        const st = lcStats(lc.data.rows), ph = lcPhase(), S = lc.show, out = ph === 'out';
        const base = new URL('live/', location.href).href;
        const now = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });
        const key = ph + '|' + S.tree;
        if (force || lc.presKey !== key) {
            lc.presKey = key;
            root.innerHTML = `<div class="top ${out ? 'out' : ''}"><span>🪷 | VOCP Learning Space</span><span class="st"><i class="dot"></i><span id="p-st"></span> | <span id="p-clock"></span> น.</span></div>
            <h1>${out ? 'หลังเรียนวันนี้...ใจเราเป็นอย่างไร' : 'วันนี้...ใจของเราเป็นอย่างไร'}</h1><div class="stats" id="p-stats"></div>
            <div class="main" ${S.tree ? '' : 'style="grid-template-columns:1fr"'}><div id="p-moods"></div>${S.tree ? `<div class="tree ${out ? 'bloom' : 'grow'}"><img alt="ต้นไม้แห่งความรู้สึก" src="${base}${out ? 'tree-night.jpg' : 'tree-day.jpg'}"><p>ต้นไม้แห่งความรู้สึก</p></div>` : ''}</div>
            <div class="foot">ข้อมูลภาพรวม ไม่ระบุตัวบุคคล</div>`;
        }
        doc.getElementById('p-st').textContent = out ? 'กำลังเช็กเอาต์' : 'กำลังเช็กอิน';
        doc.getElementById('p-clock').textContent = now;
        const card = (ic, label, v, of) => `<div class="card"><span class="ic">${ic}</span><div><small>${label}</small><b>${v}</b><i>/${of}</i></div></div>`;
        const eIn = st.energyIn, eOut = st.energyOut, f1 = v => v == null ? '–' : v.toFixed(1);
        let cards = '';
        if (S.checkin && !out) cards += card('👥', 'เช็กอินแล้ว', st.checkin, st.n);
        if (S.checkout && out) cards += card('👥', 'เช็กเอาต์แล้ว', st.checkout, st.n);
        if (S.mind) cards += card('🤍', 'เช็กใจแล้ว', out ? st.mindOut : st.mindIn, st.n);
        if (S.energy) cards += out && S.compare
            ? `<div class="card"><span class="ic">🌱</span><div><small>พลังชีวิตเฉลี่ย</small><div class="cmp"><span>ก่อนเรียน<b>${f1(eIn)}</b></span>➜<span class="now">หลังเรียน<b>${f1(eOut)}</b></span></div></div></div>`
            : `<div class="card"><span class="ic">🌱</span><div><small>พลังชีวิตเฉลี่ย</small><b>${f1(out ? eOut : eIn)}</b><i>/10</i></div></div>`;
        doc.getElementById('p-stats').innerHTML = cards;
        const moods = out ? st.moodOut : st.moodIn, list = out ? MOODS_OUT : MOODS_IN;
        doc.getElementById('p-moods').innerHTML = !S.mood ? '' : moods
            ? `<div class="moods">${list.map((m, i) => `<div class="mood" style="background:${MOOD_BG[i]}"><div class="e">${MOOD_EMOJI[m]}</div><div>${esc(m)}</div><b>${moods[m] || 0}</b> คน</div>`).join('')}</div>`
            : `<div class="note">🌿 รอเพื่อน ๆ เช็กใจให้ครบอย่างน้อย ${MIN_GROUP} คน<br>แล้วภาพรวมความรู้สึกจะปรากฏที่นี่</div>`;
    }

    /* ───────────── 4. สถานะการอ่าน Reflection ───────────── */
    const rf = { mode: 'latest', open: {} };
    const RF_MODES = [['latest', 'ล่าสุดก่อน'], ['oldest', 'เก่าสุดก่อน'], ['unread', 'ยังไม่ได้อ่าน'], ['read', 'อ่านแล้ว'], ['edited', 'มีการแก้ไขใหม่'], ['noreply', 'ยังไม่ได้ตอบกลับ'], ['replied', 'ตอบกลับแล้ว'], ['pinned', 'ปักหมุด']];
    const rsOf = () => (appData.readState && appData.readState.items) || {};
    const pinOf = () => (appData.readState && appData.readState.pins) || {};
    function rfState(sesId, st, rec) {
        const k = st.id + '_' + sesId, v = rsOf()[k], upd = String((rec.reflection || {}).updatedAt || '');
        const ver = v ? String(v).split('|')[0] : null;
        return { k, read: !!v, edited: !!v && upd > ver, pinned: !!pinOf()[k], replied: !!rec.reflectionComment, upd };
    }
    window.v7ReflFilters = function (sesId, withRefl, missingN) {
        const S = withRefl.map(x => rfState(sesId, x.st, x.rec));
        const n = { unread: S.filter(x => !x.read).length, edited: S.filter(x => x.edited).length, noreply: S.filter(x => !x.replied).length, pinned: S.filter(x => x.pinned).length };
        const ro = currentSession.viewAs ? ' <small>(โหมดดูแทน: ไม่บันทึกสถานะการอ่าน)</small>' : '';
        return `<div class="rf-filters" role="group" aria-label="จัดเรียงและกรอง">${RF_MODES.map(([k, l]) => `<button type="button" class="${rf.mode === k ? 'on' : ''}" onclick="v7RfMode('${k}')">${l}${n[k] ? ` <span class="rf-badge">${n[k]}</span>` : ''}</button>`).join('')}
            <button type="button" class="rf-next" onclick="v7RfNext('${esc(sesId)}')">⏭ ถัดไปที่ยังไม่ได้อ่าน</button><span class="rf-meta">ส่งแล้ว ${withRefl.length} • ยังไม่ส่ง ${missingN} คน${ro}</span></div>`;
    };
    window.v7RfMode = function (m) { rf.mode = m; renderApp(); };
    window.v7ReflShown = function (sesId, withRefl) {
        const xs = withRefl.map(x => Object.assign({ s: rfState(sesId, x.st, x.rec) }, x));
        const f = { unread: x => !x.s.read, read: x => x.s.read && !x.s.edited, edited: x => x.s.edited, noreply: x => !x.s.replied, replied: x => x.s.replied, pinned: x => x.s.pinned }[rf.mode];
        const out = f ? xs.filter(f) : xs;
        out.sort((a, b) => rf.mode === 'oldest' ? a.s.upd.localeCompare(b.s.upd) : b.s.upd.localeCompare(a.s.upd));
        return out;
    };
    window.v7ReflWrap = function (sesId, st, rec, body) {
        const s = rfState(sesId, st, rec), id = 'rf-' + s.k.replace(/[^A-Za-z0-9_-]/g, '');
        const tags = `${!s.read ? '<span class="rf-tag new">ยังไม่ได้อ่าน</span>' : s.edited ? '<span class="rf-tag edit">แก้ไขใหม่</span>' : ''}${s.replied ? '<span class="rf-tag done">ตอบกลับแล้ว</span>' : ''}${s.pinned ? '<span class="rf-tag pin">📌 ปักหมุด</span>' : ''}`;
        return `<details class="rf-item ${!s.read || s.edited ? 'unread' : ''}" id="${id}" data-k="${esc(s.k)}" ${rf.open[s.k] ? 'open' : ''} ontoggle="v7RfToggle(this)">
            <summary class="rf-row"><b>${esc(st.code)} • ${esc(st.name)}</b><span class="rf-time">${s.upd ? esc(new Date(s.upd).toLocaleString('th-TH')) : ''}</span><span class="rf-tags">${tags}</span>
            <button type="button" class="rf-pin" onclick="event.preventDefault(); v7RfPin('${esc(s.k)}')" aria-label="${s.pinned ? 'เลิกปักหมุด' : 'ปักหมุด'}" title="${s.pinned ? 'เลิกปักหมุด' : 'ปักหมุด'}">${s.pinned ? '📌' : '📍'}</button></summary>
            <div class="rf-body">${body}${s.read && !currentSession.viewAs ? `<button type="button" class="rf-unread" onclick="v7RfUnread('${esc(s.k)}')">ทำเครื่องหมายว่ายังไม่ได้อ่าน</button>` : ''}</div></details>`;
    };
    function rfLocal(k, val) { appData.readState = appData.readState || { items: {}, pins: {} }; appData.readState.items = appData.readState.items || {}; if (val === null) delete appData.readState.items[k]; else appData.readState.items[k] = val; }
    window.v7RfToggle = function (el) {
        const k = el.dataset.k; rf.open[k] = el.open;
        if (!el.open || currentSession.viewAs) return;
        const [sid, ...rest] = k.split('_'), sesId = rest.join('_'), rec = attRecord(sid, sesId) || {};
        const upd = String((rec.reflection || {}).updatedAt || ''), cur = rsOf()[k];
        if (cur && String(cur).split('|')[0] >= upd) return;
        rfLocal(k, upd + '|' + new Date().toISOString());
        el.classList.remove('unread'); const t = el.querySelector('.rf-tag.new, .rf-tag.edit'); if (t) t.remove();
        lmsCall('lmsReadMark', { key: k }).then(r => { if (r.readState) appData.readState = r.readState; }).catch(e => { rfLocal(k, cur || null); showToast('บันทึกสถานะการอ่านไม่สำเร็จ: ' + e.message, 'error'); });
    };
    window.v7RfUnread = async function (k) {
        if (currentSession.viewAs) return;
        try { const r = await lmsCall('lmsReadMark', { key: k, unread: true }); appData.readState = r.readState; rf.open[k] = false; renderApp(); }
        catch (e) { showToast(e.message, 'error'); }
    };
    window.v7RfPin = async function (k) {
        if (currentSession.viewAs) return showToast('โหมดดูแทน: ปักหมุดไม่ได้', 'error');
        try { const r = await lmsCall('lmsReadPin', { key: k, pin: !pinOf()[k] }); appData.readState = r.readState; renderApp(); }
        catch (e) { showToast(e.message, 'error'); }
    };
    window.v7RfNext = function () {
        const el = [...document.querySelectorAll('details.rf-item')].find(d => d.classList.contains('unread') && !d.open);
        if (!el) return showToast('อ่านครบทุกรายการในหน้านี้แล้ว');
        el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    /* ───────────── 5. กำลังตรวจ (กันตรวจซ้อน) ───────────── */
    window.v7Claim = async function (key, slotId) {
        const el = document.getElementById(slotId);
        if (currentSession.viewAs) { if (el) el.innerHTML = ''; return; }
        try {
            const r = await lmsCall('lmsReviewClaim', { key });
            if (!el || !document.body.contains(el)) return;
            el.innerHTML = r.mine ? '<div class="rv-claim me">🟢 สถานะ: <b>กำลังตรวจ</b> โดยท่าน (ผู้อื่นจะเห็นว่ารายการนี้มีผู้ตรวจอยู่)</div>'
                : `<div class="rv-claim other">⚠️ <b>กำลังตรวจ</b> โดย ${esc(r.claim.by)} (${esc(r.claim.role)}) ตั้งแต่ ${esc(hms(r.claim.at))} — หากบันทึกพร้อมกัน ระบบจะรับเฉพาะผลที่บันทึกก่อน</div>`;
        } catch (e) { if (el) el.innerHTML = `<div class="rv-claim other">🔒 ${esc(e.message)}</div>`; }
    };
    window.v7Release = function (key) { lmsCall('lmsReviewClaim', { key, release: true }).catch(() => { }); };

    /* ───────────── 6. สลับมุมมองผู้ใช้งาน (Admin) ───────────── */
    const sw = { role: '', q: '' };
    const SW_ROLES = [['', 'ทั้งหมด'], ['admin', 'Admin'], ['teacher', 'อาจารย์'], ['ta', 'TA'], ['sangha', 'สังฆมิตตา'], ['student', 'นักศึกษา']];
    function swRows() {
        const RL = { student: 'นักศึกษา', teacher: 'อาจารย์', ta: 'TA', admin: 'Admin' };
        const subj = a => { const out = []; String(a.username || '').split(/[,\s]+/).forEach(c => { const m = c.match(/^(\d{3})-\d{2}$/); if (m && !out.includes('จว ' + m[1])) out.push('จว ' + m[1]); }); return out; };
        const stu = (appData.students || []).map(s => {
            const sg = typeof isSanghamitta === 'function' && isSanghamitta(s), g = typeof classGroupOf === 'function' ? classGroupOf(s) : 0;
            return { id: s.id, role: 'student', sangha: sg, name: s.name || '', code: s.code || '', nick: s.nickname || '', sub: `นักศึกษา${sg ? ' • สังฆมิตตา' : ''}${g ? ' • กลุ่ม ' + g : ''}` };
        });
        const sup = (typeof rc !== 'undefined' && rc && rc.summary && rc.summary.staff) || null;
        const staff = sup ? sup.map(x => ({ id: x.id, role: x.role, name: x.name, code: x.code || '', nick: '', sub: RL[x.role] + (x.subjects && x.subjects.length ? ' • ' + x.subjects.join(', ') : '') }))
            : [].concat((appData.teacherAccounts || []).map(a => ({ id: a.id, role: 'teacher', name: a.displayName || a.username, code: a.username || '', nick: '', sub: 'อาจารย์ • ' + subj(a).join(', ') })),
                (appData.taAccounts || []).map(a => ({ id: a.id, role: 'ta', name: a.displayName || a.username, code: '', nick: '', sub: 'TA' })));
        return stu.concat(staff.filter(x => x.id !== currentSession.userId));
    }
    function swListHtml() {
        const q = sw.q.trim().toLowerCase();
        const rows = swRows().filter(x => (!sw.role || (sw.role === 'sangha' ? x.sangha : x.role === sw.role)) && (!q || `${x.code} ${x.name} ${x.nick} ${x.sub}`.toLowerCase().includes(q))).slice(0, 150);
        const adminNote = sw.role === 'admin' && !rows.length ? '<div class="va-note">มุมมอง Admin คนอื่นเปิดได้เฉพาะ Super Admin (รายชื่อจากศูนย์ตรวจงาน)</div>' : '';
        return adminNote + (rows.length ? rows.map(x => `<div class="va-row"><div><b>${esc(x.code ? x.code + ' ' : '')}${esc(x.name)}${x.nick ? ` (${esc(x.nick)})` : ''}</b><small>${esc(x.sub)}</small></div>
            <button type="button" class="vp-btn" onclick="vasStart('${esc(x.id)}','${x.role}')">👁 ดูในมุมมองนี้</button></div>`).join('') : '<div class="va-note">ไม่พบผู้ใช้งาน</div>');
    }
    function v7SwitchRender() {
        if (typeof rcInit === 'function' && typeof rcIsSuper === 'function' && rcIsSuper() && typeof rcLoadSummary === 'function') { try { rcInit(); rcLoadSummary(); } catch (e) { /* ไม่ใช่ Super */ } }
        return `<div class="va-pick"><h2>สลับมุมมองผู้ใช้งาน</h2>
            <p>ดูหน้าจอแบบที่ผู้ใช้งานเห็น • <b>อ่านอย่างเดียว</b> 30 นาที • ไม่เปลี่ยนสถานะออนไลน์ เวลาเข้าระบบ สถานะการอ่าน การส่งงาน หรือการเช็กอินของผู้ถูกดู • ข้อมูลฝึกให้การปรึกษาส่วนตัวและฝากเรื่องฝากใจไม่เปิดในโหมดนี้ • มีบันทึกการใช้งาน (Audit Log)</p>
            <div class="va-roles" role="group" aria-label="บทบาท">${SW_ROLES.map(([k, l]) => `<button type="button" class="${sw.role === k ? 'on' : ''}" onclick="v7SwRole('${k}')">${l}</button>`).join('')}</div>
            <input type="search" placeholder="ค้นหา ชื่อ รหัส กลุ่ม รายวิชา" value="${esc(sw.q)}" oninput="v7SwQ(this.value)" aria-label="ค้นหาผู้ใช้งาน">
            <div class="va-list" id="va-list">${swListHtml()}</div></div>`;
    }
    window.v7SwRole = function (r) { sw.role = r; renderApp(); };
    window.v7SwQ = function (v) { sw.q = v; const el = document.getElementById('va-list'); if (el) el.innerHTML = swListHtml(); };

    /* ───────────── 8. ฝากเรื่อง...ฝากใจ ───────────── */
    const fj = { items: null, err: '', busy: false, coord: null, open: {}, fStatus: '' };
    const FJ_ST = { new: ['คำขอใหม่', 's-new'], read: ['อ่านแล้ว รอดำเนินการ', 's-read'], appt: ['นัดหมายแล้ว', 's-appt'], follow: ['อยู่ระหว่างติดตาม', 's-follow'], done: ['ดำเนินการเรียบร้อย', 's-done'] };
    const fjSt = k => `<span class="fj-st ${(FJ_ST[k] || FJ_ST.new)[1]}">${(FJ_ST[k] || FJ_ST.new)[0]}</span>`;
    const fjWhen = iso => iso ? esc(new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })) : '';
    async function fjLoad(coord) {
        if (fj.busy) return; fj.busy = true;
        try { const r = await lmsCall('lmsFjList', coord ? { coord: true } : {}); fj.items = r.items; fj.meta = r; fj.err = ''; }
        catch (e) { fj.err = e.message; }
        finally { fj.busy = false; }
        renderApp();
    }
    window.v7FjCard = function () {
        if (currentSession.viewAs) return '<div class="fj-card"><h3>ฝากเรื่อง...ฝากใจ</h3><p class="fj-note">🔒 ข้อมูลส่วนนี้เป็นความลับ ไม่แสดงในโหมดดูแทน</p></div>';
        if (fj.items === null && !fj.busy && !fj.err) setTimeout(() => fjLoad(false), 0);
        const m = fj.meta || {}, topics = m.topics || ['ปรึกษาเรื่องการเรียน'], ch = m.channels || ['ข้อความในระบบ'];
        const items = fj.items || [];
        return `<section class="fj-card" aria-labelledby="fj-h"><h3 id="fj-h">💌 ฝากเรื่อง...ฝากใจ</h3>
            <p>ช่องทางพูดคุยส่วนตัวกับ <b>ดร.มนัสนันท์ ประภัสสรพิทยา</b> อาจารย์ผู้ประสานงานหลักสูตร — ปรึกษา ขอคำแนะนำ ขอความช่วยเหลือ หรือขอนัดหมายพูดคุย</p>
            <div class="fj-note">🔒 <b>ความลับ:</b> เรื่องที่ฝากไว้เห็นได้เฉพาะท่านและอาจารย์ผู้ประสานงานเท่านั้น ไม่แสดงต่ออาจารย์ท่านอื่น TA เพื่อนนักศึกษา หรือผู้ดูแลระบบคนอื่น และไม่ส่งเนื้อหาทางอีเมล<br>⏱ <b>ระยะเวลาตอบกลับ:</b> โดยทั่วไปภายใน 3 วันทำการ</div>
            <div class="fj-warn">⚠️ ช่องทางนี้<b>ไม่ใช่ช่องทางฉุกเฉิน</b> — หากมีเหตุฉุกเฉินหรือรู้สึกไม่ปลอดภัย โปรดโทร 1669 (เจ็บป่วยฉุกเฉิน) หรือสายด่วนสุขภาพจิต 1323 ได้ตลอด 24 ชั่วโมง</div>
            <form class="fj-form" onsubmit="event.preventDefault(); v7FjSend(this)">
                <label>เรื่องที่ต้องการฝาก<select name="topic">${topics.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
                <label>ช่องทางที่สะดวกให้ติดต่อกลับ<select name="channel">${ch.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
                <label>ข้อมูลติดต่อ (ถ้าต้องการ)<input name="contact" maxlength="120" placeholder="เช่น LINE ID หรือเบอร์โทร"></label>
                <label>วันเวลาที่สะดวก<input name="times" maxlength="300" placeholder="เช่น เย็นวันอังคาร–พฤหัส หลัง 19:00 น."></label>
                <label class="fj-chk"><input type="checkbox" name="wantAppt"> ต้องการนัดหมายพูดคุย</label>
                <label class="fj-full">เล่าเรื่องที่อยากฝากไว้<textarea name="text" rows="4" maxlength="3000" required placeholder="เขียนได้ตามสบายใจ"></textarea></label>
                <button type="submit" class="vp-btn">ส่งถึงผู้ประสานงาน</button></form>
            ${fj.err ? `<p class="fj-warn">${esc(fj.err)}</p>` : ''}
            ${items.length ? `<h4>เรื่องที่ฝากไว้ (${items.length})</h4><div class="fj-list">${items.map(it => `<details class="fj-item" ${fj.open[it.id] ? 'open' : ''} ontoggle="v7FjOpen('${esc(it.id)}', this.open)"><summary><b>${esc(it.topic)}</b> ${fjSt(it.status)}<small>ส่งเมื่อ ${fjWhen(it.createdAt)}</small></summary>
                ${it.appt ? `<div class="fj-appt">📅 นัดหมาย ${esc(formatThaiDate(it.appt.date))} ${esc(it.appt.time || '')} • ${esc(it.appt.channel || '')} ${esc(it.appt.place || '')}</div>` : ''}
                ${it.messages.map(mm => `<div class="fj-msg ${mm.from === 'student' ? 'me' : 'them'}"><small>${mm.from === 'student' ? 'ท่าน' : 'ผู้ประสานงาน'} • ${fjWhen(mm.at)}</small>${esc(mm.text)}</div>`).join('')}
                <form onsubmit="event.preventDefault(); v7FjReply(this, '${esc(it.id)}')"><textarea name="text" rows="2" maxlength="3000" placeholder="ส่งข้อความเพิ่มเติม"></textarea><button type="submit" class="vp-btn">ส่งข้อความ</button></form></details>`).join('')}</div>` : (fj.items ? '<p class="fj-empty">ยังไม่มีเรื่องที่ฝากไว้</p>' : '<p class="fj-empty">กำลังโหลด…</p>')}
        </section>`;
    };
    window.v7FjOpen = function (id, open) { fj.open[id] = open; if (open && currentSession.role === 'student') lmsCall('lmsFjSeen', { id }).catch(() => { }); };
    window.v7FjSend = async function (f) {
        const b = f.querySelector('button[type=submit]'); b.disabled = true;
        try {
            await lmsCall('lmsFjSend', { topic: f.topic.value, channel: f.channel.value, contact: f.contact.value, times: f.times.value, wantAppt: f.wantAppt.checked, text: f.text.value });
            showToast('ส่งเรื่องถึงผู้ประสานงานแล้ว'); fj.items = null; fjLoad(false);
        } catch (e) { b.disabled = false; showToast(e.message, 'error'); }
    };
    window.v7FjReply = async function (f, id) {
        const text = f.text.value.trim(); if (!text) return;
        try { await lmsCall('lmsFjSend', { id, text }); fj.open[id] = true; showToast('ส่งข้อความแล้ว'); fjLoad(currentSession.role !== 'student'); }
        catch (e) { showToast(e.message, 'error'); }
    };
    function v7FjAdminRender() {
        if (fj.items === null && !fj.busy && !fj.err) setTimeout(() => fjLoad(true), 0);
        const items = (fj.items || []).filter(it => !fj.fStatus || it.status === fj.fStatus), today = getTodayISO();
        return `<div class="fj-card"><h2>💌 ฝากเรื่อง...ฝากใจ <small>(ผู้ประสานงานหลักสูตร)</small></h2>
            <div class="fj-note">🔒 เปิดได้เฉพาะผู้ประสานงานที่ได้รับมอบหมาย • ไม่อยู่ในการส่งออกข้อมูล โหมดดูแทน ห้องเรียนสด หรืออีเมลแจ้งเตือน • การเปิดอ่านมีบันทึกการใช้งาน</div>
            <div class="rf-filters"><button type="button" class="${!fj.fStatus ? 'on' : ''}" onclick="v7FjFilter('')">ทั้งหมด (${(fj.items || []).length})</button>${Object.keys(FJ_ST).map(k => `<button type="button" class="${fj.fStatus === k ? 'on' : ''}" onclick="v7FjFilter('${k}')">${FJ_ST[k][0]} (${(fj.items || []).filter(x => x.status === k).length})</button>`).join('')}<button type="button" onclick="v7FjReload()">🔄</button></div>
            ${fj.err ? `<p class="fj-warn">${esc(fj.err)}</p>` : ''}
            <div class="fj-list">${items.length ? items.map(it => `<details class="fj-item ${it.unreadByCoord ? 'unread' : ''}" ${fj.open[it.id] ? 'open' : ''} ontoggle="v7FjOpen('${esc(it.id)}', this.open)">
                <summary><b>${esc(it.studentCode)} ${esc(it.studentName)}</b> • ${esc(it.topic)} ${fjSt(it.status)}${it.followUp && it.status !== 'done' && it.followUp <= today ? '<span class="fj-st s-new">ถึงกำหนดติดตาม</span>' : ''}<small>${fjWhen(it.updatedAt)}</small></summary>
                <div class="fj-meta">ช่องทาง: ${esc(it.channel)}${it.contact ? ' • ' + esc(it.contact) : ''}${it.times ? ' • สะดวก: ' + esc(it.times) : ''}${it.wantAppt ? ' • <b>ขอนัดหมาย</b>' : ''}${it.seenByOwner ? ' • นักศึกษาเปิดอ่านล่าสุด ' + fjWhen(it.seenByOwner) : ''}</div>
                ${it.messages.map(mm => `<div class="fj-msg ${mm.from === 'coord' ? 'me' : 'them'}"><small>${mm.from === 'coord' ? esc(mm.by || 'ผู้ประสานงาน') : 'นักศึกษา'} • ${fjWhen(mm.at)}</small>${esc(mm.text)}</div>`).join('')}
                ${(it.notes || []).length ? `<div class="fj-notes"><b>🔐 บันทึกส่วนตัวของผู้ประสานงาน</b>${it.notes.map(n => `<div><small>${fjWhen(n.at)}</small> ${esc(n.text)}</div>`).join('')}</div>` : ''}
                <form class="fj-form" onsubmit="event.preventDefault(); v7FjCoordSave(this, '${esc(it.id)}')">
                    <label class="fj-full">ตอบกลับนักศึกษา<textarea name="text" rows="2" maxlength="3000"></textarea></label>
                    <label>สถานะ<select name="status">${Object.keys(FJ_ST).map(k => `<option value="${k}" ${it.status === k ? 'selected' : ''}>${FJ_ST[k][0]}</option>`).join('')}</select></label>
                    <label>วันนัดหมาย<input type="date" name="adate" value="${esc((it.appt || {}).date || '')}"></label>
                    <label>เวลา<input name="atime" maxlength="20" value="${esc((it.appt || {}).time || '')}" placeholder="19:00"></label>
                    <label>ช่องทางนัดหมาย<input name="achannel" maxlength="60" value="${esc((it.appt || {}).channel || '')}" placeholder="Zoom / โทรศัพท์"></label>
                    <label>วันติดตามผล<input type="date" name="followUp" value="${esc(it.followUp || '')}"></label>
                    <label class="fj-full">บันทึกส่วนตัว (นักศึกษาไม่เห็น)<textarea name="note" rows="2" maxlength="3000"></textarea></label>
                    <button type="submit" class="vp-btn">บันทึก</button></form></details>`).join('') : `<p class="fj-empty">${fj.items ? 'ไม่มีรายการ' : 'กำลังโหลด…'}</p>`}</div></div>`;
    }
    window.v7FjFilter = function (k) { fj.fStatus = k; renderApp(); };
    window.v7FjReload = function () { fj.items = null; fjLoad(true); };
    window.v7FjCoordSave = async function (f, id) {
        const old = (fj.items || []).find(x => x.id === id) || {};
        const body = { id, text: f.text.value.trim(), note: f.note.value.trim(), status: f.status.value, followUp: f.followUp.value };
        const a = { date: f.adate.value, time: f.atime.value, channel: f.achannel.value };
        if (a.date !== ((old.appt || {}).date || '') || a.time !== ((old.appt || {}).time || '') || a.channel !== ((old.appt || {}).channel || '')) body.appt = a.date ? a : null;
        try { await lmsCall('lmsFjSend', body); fj.open[id] = true; showToast('บันทึกแล้ว'); fjLoad(true); }
        catch (e) { showToast(e.message, 'error'); }
    };
    // 18b8: ให้ Live Classroom Interactive ใช้ร่วม
    Object.assign(window, { v7lcStats: lcStats, v7lcFetch: lcFetch, v7lcPresentUpdate: lcPresentUpdate, v7PRES_CSS: PRES_CSS, v7MOOD: { MOOD_EMOJI, MOODS_IN, MOODS_OUT, MOOD_BG, MIN_GROUP }, v7lcSessions: lcSessions });
})();
