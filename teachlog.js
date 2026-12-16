// =========================================================================
// ลงชื่อเข้าสอนของอาจารย์ และอาจารย์พิเศษรายคาบ (15/12/2569)
// อาจารย์: ลงเวลาของตนเอง + จัดการอาจารย์พิเศษ เฉพาะคาบของรายวิชาที่รับผิดชอบ · Admin: ทุกคาบทุกคน
// เซิร์ฟเวอร์ (lmsTeachingSave / lmsTeachingDelete) ตรวจสิทธิ์และเขียนแท็บ "LMS ลงชื่อเข้าสอน"
// =========================================================================
const TL_SERVER_VERSION = '2026-12-15';
let tlBusy = false;
function tlReady() { return serverVersion === null || serverVersion >= TL_SERVER_VERSION; }
function tlList(sesId) {
    return (appData.teachingLog || []).filter(x => !sesId || x.sessionId === sesId)
        .sort((a, b) => (a.kind === 'guest') - (b.kind === 'guest') || String(a.checkInTime || '99').localeCompare(String(b.checkInTime || '99')) || String(a.name).localeCompare(String(b.name), 'th'));
}
function tlSession(id) { return (appData.sessions || []).find(s => s.id === id); }
function tlMine(sesId) { return tlList(sesId).find(x => x.kind === 'main' && x.staffId === currentSession.userId); }
function tlCanEdit(x) { return currentSession?.role === 'admin' || (canEditSessionId(x.sessionId) && (x.kind === 'guest' || x.staffId === currentSession.userId)); }
function tlMinutes(x) { const a = parseClockMinutes(x.checkInTime), b = parseClockMinutes(x.checkOutTime); return a != null && b != null && b > a ? b - a : 0; }
// คาบที่แสดงชื่อ: "จว 003 ครั้งที่ 2" หรือชื่อคาบเต็มถ้าไม่ใช่รายวิชา
function tlTitle(ses) { return sessionDisplayTitle(ses); }

function tlStore(items, removed) {
    const ids = [removed].concat(items.map(x => x.id)), snap = syncSnapshot && (syncSnapshot.teachingLog = syncSnapshot.teachingLog || {});
    appData.teachingLog = (appData.teachingLog || []).filter(x => !ids.includes(x.id)).concat(items);
    if (snap) { if (removed) delete snap[removed]; items.forEach(x => { snap[x.id] = JSON.stringify(x); }); }
}
async function tlSend(action, params) {
    if (tlBusy) return null;
    if (!tlReady()) { showToast('ส่วนนี้ใช้ได้เมื่อผู้ดูแลระบบอัปเดต Apps Script เป็นเวอร์ชัน ' + TL_SERVER_VERSION, 'error'); return null; }
    tlBusy = true;
    try {
        const r = await lmsCall(action, params);
        tlStore(r.item ? [r.item] : [], r.removed);
        return r;
    } catch (e) {
        if (e.auth) handleAuthExpired(e.message); else showToast(e.message || 'บันทึกไม่สำเร็จ', 'error');
        return null;
    } finally { tlBusy = false; }
}
async function tlSign(sesId, which) {
    const btn = document.getElementById('tl-sign'); if (btn) { btn.disabled = true; btn.textContent = 'กำลังบันทึก…'; }
    const r = await tlSend('lmsTeachingSave', { sessionId: sesId, kind: 'main', now: which });
    if (r) showToast(which === 'in' ? `ลงชื่อเข้าสอนแล้ว ${r.item.checkInTime} น.` : `ลงชื่อออกแล้ว ${r.item.checkOutTime} น.`);
    renderApp();
}
async function tlDelete(id) {
    const x = (appData.teachingLog || []).find(v => v.id === id);
    if (!x || !tlCanEdit(x) || !confirm(`ลบบันทึกการสอนของ ${x.name} ในคาบนี้?`)) return;
    if (await tlSend('lmsTeachingDelete', { id })) showToast('ลบบันทึกการสอนแล้ว');
    renderApp();
}

// ---------- ฟอร์มเพิ่ม/แก้ไข ----------
function tlOpenForm(sesId, kind, id) {
    const ses = tlSession(sesId), x = id ? (appData.teachingLog || []).find(v => v.id === id) : null;
    if (!ses || (x && !tlCanEdit(x))) return;
    const admin = currentSession.role === 'admin', guest = kind === 'guest', future = ses.date > getTodayISO(), [w0, w1] = sessionWindow(ses);
    const cls = 'w-full px-3.5 py-2.5 rounded-xl border border-cream-200 bg-white';
    const field = (fid, label, html) => `<div><label for="${fid}" class="block font-bold text-earth-800 mb-1">${label}</label>${html}</div>`;
    const text = (fid, label, v, ph, req, max) => field(fid, label, `<input id="${fid}" type="text" ${req ? 'required' : ''} maxlength="${max || 200}" value="${escapeHTML(v || '')}" placeholder="${ph}" class="${cls}">`);
    const guests = [...new Map((appData.teachingLog || []).filter(v => v.kind === 'guest').map(v => [v.name, v])).values()];
    const who = guest
        ? `${field('tl-name', 'ชื่ออาจารย์พิเศษ', `<input id="tl-name" type="text" required maxlength="200" list="tl-guests" onchange="tlFillGuest(this.value)" value="${escapeHTML(x?.name || '')}" placeholder="คำนำหน้า ชื่อ-นามสกุล" class="${cls}"><datalist id="tl-guests">${guests.map(v => `<option value="${escapeHTML(v.name)}"></option>`).join('')}</datalist>`)}
           ${text('tl-org', 'ตำแหน่ง / หน่วยงาน (ถ้ามี)', x?.org, 'เช่น นักจิตวิทยาคลินิก โรงพยาบาล…')}`
        : x || !admin ? `<div class="p-3 rounded-xl bg-sage-50 border border-sage-200 font-bold">${escapeHTML(x ? x.name : currentSession.displayName)}</div>`
            : field('tl-staff', 'อาจารย์ผู้สอน', `<select id="tl-staff" required class="${cls}"><option value="">เลือกอาจารย์</option>${tlTeachersOf(ses).map(t => `<option value="${escapeHTML(t.id)}">${escapeHTML(t.displayName)} (${escapeHTML(t.username)})</option>`).join('')}</select>`);
    openModal(`${x ? 'แก้ไข' : 'เพิ่ม'}${guest ? 'อาจารย์พิเศษ' : 'เวลาเข้าสอน'}`, `<form onsubmit="tlSubmit(event, '${escapeHTML(sesId)}', '${guest ? 'guest' : 'main'}', '${escapeHTML(x?.id || '')}')" class="space-y-4 text-xs">
        <div class="text-gray-700"><b>${formatThaiDate(ses.date)}</b> • ${escapeHTML(tlTitle(ses))}</div>
        ${who}
        ${text('tl-topic', 'หัวข้อที่สอน (ถ้ามี)', x?.topic, 'เช่น ฝึกทักษะการฟัง', false, 300)}
        ${future ? '<p class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">คาบนี้ยังไม่ถึงวันสอน ใส่ชื่อไว้ล่วงหน้าได้ แล้วกลับมาบันทึกเวลาในวันสอน</p>' : `
        <div class="grid grid-cols-2 gap-3">${field('tl-in', 'เวลาเข้าสอน', `<input id="tl-in" type="time" value="${x ? escapeHTML(x.checkInTime || '') : minutesToClock(w0)}" class="${cls}">`)}${field('tl-out', 'เวลาออก', `<input id="tl-out" type="time" value="${x ? escapeHTML(x.checkOutTime || '') : ses.date < getTodayISO() ? minutesToClock(w1) : ''}" class="${cls}">`)}</div>
        <p class="text-gray-600">กรุณาแก้เวลาให้ตรงกับเวลาสอนจริง</p>`}
        ${text('tl-note', 'หมายเหตุ (ถ้ามี)', x?.note, '', false, 500)}
        <button type="submit" id="tl-save" class="w-full px-5 py-3 rounded-xl bg-sage-700 hover:bg-sage-800 text-white font-bold disabled:opacity-60">บันทึก</button></form>`);
}
function tlFillGuest(name) {
    const g = (appData.teachingLog || []).find(v => v.kind === 'guest' && v.name === name), org = document.getElementById('tl-org');
    if (g && org && !org.value) org.value = g.org || '';
}
function tlTeachersOf(ses) {
    const subj = subjectOfSession(ses).replace('จว ', ''), all = appData.teacherAccounts || [];
    const own = subj ? all.filter(t => toArabicDigits(t.username || '').split(/[,\s]+/).some(c => c.indexOf(subj + '-') === 0)) : [];
    return own.concat(all.filter(t => !own.includes(t)));
}
async function tlSubmit(ev, sesId, kind, id) {
    ev.preventDefault();
    const v = k => { const e = document.getElementById('tl-' + k); return e ? e.value.trim() : undefined; };
    const a = v('in'), b = v('out');
    if (b && !a) return showToast('กรุณาใส่เวลาเข้าสอนด้วย', 'error');
    if (a && b && b <= a) return showToast('เวลาออกต้องหลังเวลาเข้าสอน', 'error');
    const btn = document.getElementById('tl-save'); btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    const r = await tlSend('lmsTeachingSave', { sessionId: sesId, kind, id, staffId: v('staff'), name: v('name'), org: v('org'), topic: v('topic'), note: v('note'), checkInTime: a, checkOutTime: b });
    if (!r) { btn.disabled = false; btn.textContent = 'บันทึก'; return; }
    closeModal(); showToast('บันทึกการเข้าสอนแล้ว'); renderApp();
}

// ---------- หน้าลงชื่อเข้าสอน ----------
function tlEntry(x) {
    const id = escapeHTML(x.id), m = tlMinutes(x), can = tlCanEdit(x);
    return `<div class="p-4 rounded-2xl border ${x.kind === 'guest' ? 'bg-amber-50 border-amber-200' : 'bg-sage-50 border-sage-200'} flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0 space-y-0.5"><div class="font-bold text-sm text-earth-800">${escapeHTML(x.name)} <span class="inline-block px-2 py-0.5 rounded-full text-[11px] ${x.kind === 'guest' ? 'bg-amber-100 text-amber-900' : 'bg-sage-100 text-sage-900'}">${x.kind === 'guest' ? 'อาจารย์พิเศษ' : 'อาจารย์ผู้สอน'}</span></div>
            ${x.org ? `<div class="text-gray-700">${escapeHTML(x.org)}</div>` : ''}
            <div class="text-gray-800">${x.checkInTime ? `เข้า <b>${escapeHTML(x.checkInTime)}</b> • ออก <b>${escapeHTML(x.checkOutTime || 'ยังไม่ลงเวลา')}</b>${m ? ` • รวม ${fmtHM(m)}` : ''}` : 'ยังไม่ลงเวลาเข้าสอน'}</div>
            ${x.topic ? `<div class="text-gray-700">หัวข้อ: ${escapeHTML(x.topic)}</div>` : ''}${x.note ? `<div class="text-gray-600">หมายเหตุ: ${escapeHTML(x.note)}</div>` : ''}
            <div class="text-[11px] text-gray-500">บันทึกโดย ${escapeHTML(x.recordedBy || '-')}${x.backdated ? ' • ใส่เวลาย้อนหลัง' : ''}</div></div>
        ${can ? `<div class="flex gap-2"><button type="button" onclick="tlOpenForm('${escapeHTML(x.sessionId)}', '${x.kind}', '${id}')" class="px-3 py-2 rounded-lg bg-white border border-cream-200 font-bold">แก้ไข</button><button type="button" onclick="tlDelete('${id}')" class="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-800 font-bold">ลบ</button></div>` : ''}</div>`;
}
function renderTeachLog() {
    if (!tlReady()) return '<div class="p-6 text-center rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold">หน้านี้ใช้ได้เมื่อผู้ดูแลระบบอัปเดต Apps Script เป็นเวอร์ชัน 2026-12-15</div>';
    const sessions = visibleTeachSessions().slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (!teachSessionId || !sessions.some(s => s.id === teachSessionId)) teachSessionId = pickTeachSession(sessions);
    const ses = tlSession(teachSessionId);
    if (!ses) return '<div class="p-8 text-center text-gray-500">ไม่พบคาบเรียนของรายวิชาที่ท่านรับผิดชอบ</div>';
    const admin = currentSession.role === 'admin', today = getTodayISO(), list = tlList(ses.id), sid = escapeHTML(ses.id), mine = admin ? null : tlMine(ses.id);
    const big = 'w-full sm:w-auto px-6 py-3.5 rounded-xl text-white font-bold text-sm disabled:opacity-60';
    const sign = admin ? `<button type="button" onclick="tlOpenForm('${sid}', 'main')" class="${big} bg-sage-700 hover:bg-sage-800">+ บันทึกเวลาอาจารย์ผู้สอน</button>`
        : ses.date > today ? '<div class="font-semibold text-gray-700">ยังไม่ถึงวันสอน ลงชื่อได้ในวันสอน</div>'
        : mine && mine.checkInTime && mine.checkOutTime ? '<div class="font-bold text-emerald-800">✓ ลงชื่อเข้าสอนและออกครบแล้ว</div>'
        : ses.date < today ? `<button type="button" onclick="tlOpenForm('${sid}', 'main', '${escapeHTML(mine?.id || '')}')" class="${big} bg-sage-700 hover:bg-sage-800">${mine ? 'ใส่เวลาที่ยังขาด' : 'บันทึกเวลาสอนย้อนหลัง'}</button>`
        : !mine?.checkInTime ? `<button type="button" id="tl-sign" onclick="tlSign('${sid}', 'in')" class="${big} bg-sage-700 hover:bg-sage-800">ลงชื่อเข้าสอน</button>`
        : `<button type="button" id="tl-sign" onclick="tlSign('${sid}', 'out')" class="${big} bg-earth-800 hover:bg-earth-700">ลงชื่อออก</button>`;
    const rows = sessions.filter(s => s.date <= today || tlList(s.id).length);
    const people = new Map();
    sessions.forEach(s => tlList(s.id).filter(x => x.checkInTime).forEach(x => { const k = x.kind + (x.staffId || x.name), p = people.get(k) || { name: x.name, kind: x.kind, n: 0, m: 0 }; p.n++; p.m += tlMinutes(x); people.set(k, p); }));
    return `<div class="space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center gap-3"><label for="tl-ses" class="font-bold text-earth-800 shrink-0">เลือกครั้งที่สอน:</label>
            <select id="tl-ses" onchange="teachSessionId = this.value; renderApp();" class="flex-1 min-w-0 px-4 py-3 rounded-xl border border-cream-200 bg-cream-50 font-semibold">${sessions.map(s => `<option value="${escapeHTML(s.id)}" ${s.id === ses.id ? 'selected' : ''}>${formatThaiDate(s.date)} — ${escapeHTML(tlTitle(s))}</option>`).join('')}</select></div>
        <div class="p-4 sm:p-5 rounded-2xl border-2 border-sage-200 space-y-4">
            <div><h3 class="text-base font-bold text-earth-800">${escapeHTML(tlTitle(ses))}</h3><div class="text-gray-700">${formatThaiDate(ses.date)}${ses.date === today ? ' (วันนี้)' : ''} • ${escapeHTML(ses.time || '')} • ตามตาราง: ${escapeHTML(ses.instructor || '-')}</div></div>
            <div class="flex flex-wrap items-center gap-3">${sign}<button type="button" onclick="tlOpenForm('${sid}', 'guest')" class="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-900 font-bold text-sm">+ เพิ่มอาจารย์พิเศษ</button></div>
            <div class="space-y-2"><div class="font-bold text-earth-800">ผู้สอนในคาบนี้ (${list.length})</div>${list.length ? list.map(tlEntry).join('') : '<div class="p-4 text-center text-gray-500 rounded-xl border border-dashed border-cream-200">ยังไม่มีผู้ลงชื่อเข้าสอน</div>'}</div>
        </div>
        <div class="space-y-3"><div class="flex flex-wrap items-center justify-between gap-2"><h3 class="text-base font-bold text-earth-800">สรุปการเข้าสอน${admin ? 'ทุกรายวิชา' : 'ในรายวิชาของท่าน'}</h3><button type="button" onclick="tlCsv()" class="px-4 py-2 rounded-xl bg-white border border-sage-300 text-sage-900 font-bold">ดาวน์โหลดเปิดใน Excel</button></div>
            ${people.size ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${[...people.values()].sort((a, b) => b.m - a.m).map(p => `<div class="p-3 rounded-xl border border-cream-200 flex justify-between gap-3"><span>${escapeHTML(p.name)}${p.kind === 'guest' ? ' <span class="text-amber-800">(พิเศษ)</span>' : ''}</span><b class="whitespace-nowrap">${p.n} ครั้ง • ${fmtHM(p.m)}</b></div>`).join('')}</div>` : ''}
            <div class="overflow-x-auto rounded-xl border border-cream-200"><table class="w-full text-left border-collapse min-w-[560px]"><thead><tr class="bg-sage-100 text-earth-800"><th class="p-3 w-28">วันที่</th><th class="p-3">คาบ</th><th class="p-3">ผู้สอนและเวลา</th></tr></thead><tbody class="divide-y divide-cream-200">
                ${rows.map(s => { const l = tlList(s.id); return `<tr class="align-top"><td class="p-3 font-semibold whitespace-nowrap">${formatThaiDate(s.date)}</td><td class="p-3"><button type="button" onclick="teachSessionId = '${escapeHTML(s.id)}'; renderApp(); document.getElementById('tl-ses').scrollIntoView({ block: 'center' });" class="text-left text-sage-800 underline">${escapeHTML(tlTitle(s))}</button></td><td class="p-3 space-y-1">${l.length ? l.map(x => `<div>${escapeHTML(x.name)}${x.kind === 'guest' ? ' <span class="text-amber-800">(พิเศษ)</span>' : ''} <b class="whitespace-nowrap">${x.checkInTime ? `${escapeHTML(x.checkInTime)}–${escapeHTML(x.checkOutTime || '…')}` : 'ยังไม่ลงเวลา'}</b></div>`).join('') : '<span class="text-amber-800">ยังไม่มีผู้ลงชื่อ</span>'}</td></tr>`; }).join('') || '<tr><td colspan="3" class="p-4 text-center text-gray-500">ยังไม่มีคาบที่สอนแล้ว</td></tr>'}
            </tbody></table></div></div>
    </div>`;
}
function tlCsv() {
    const q = v => { const t = String(v == null ? '' : v); return `"${(/^[=+\-@\t\r]/.test(t) ? "'" : '') + t.replace(/"/g, '""')}"`; };
    const out = [['วันที่', 'คาบเรียน', 'ชื่อผู้สอน', 'ประเภท', 'ตำแหน่ง/หน่วยงาน', 'หัวข้อ', 'เวลาเข้า', 'เวลาออก', 'รวม (นาที)', 'หมายเหตุ', 'บันทึกโดย']];
    visibleTeachSessions().slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach(s => tlList(s.id).forEach(x =>
        out.push([formatThaiDate(s.date), tlTitle(s), x.name, x.kind === 'guest' ? 'อาจารย์พิเศษ' : 'อาจารย์ผู้สอน', x.org, x.topic, x.checkInTime, x.checkOutTime, tlMinutes(x) || '', x.note, x.recordedBy])));
    if (out.length === 1) return showToast('ยังไม่มีบันทึกการเข้าสอน', 'info');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + out.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `บันทึกการเข้าสอน_${getTodayISO()}.csv`; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
