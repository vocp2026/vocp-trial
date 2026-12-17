/* ═════════════════════════════════════════════════════════════════════
 * 🟢 ผู้ใช้งานออนไลน์ (17.12.69)
 *  - ทุกบทบาท: ป้ายจำนวนผู้ออนไลน์ + เวลาอัปเดตล่าสุด (ไม่มีรายชื่อ)
 *  - Admin: การ์ดรายชื่อในหน้า "การจัดการระบบ" — เวลาเข้าสู่ระบบ ใช้งานล่าสุด บทบาท กลุ่ม สังฆมิตตา ค้นหา/กรอง
 *  - อัปเดตอัตโนมัติทุก 60 วินาที (เฉพาะตอนเปิดหน้าอยู่) · การดึงจำนวนไม่นับเป็นการใช้งาน
 *  - เซิร์ฟเวอร์จำกัดสิทธิ์รายชื่อเฉพาะ Admin · ไม่เกี่ยวกับการลงเวลาเรียนหรือชั่วโมงภาวนา
 * ═════════════════════════════════════════════════════════════════════ */
const OL_REFRESH_MS = 60000;
let olData = null, olAt = 0, olBusy = false, olErr = '';
let olCount = null, olCountAt = 0, olCountErr = false, olCountBusy = false;
let olQuery = '', olRole = '', olOnlySangha = false;
const OL_ROLES = [['student', 'นักศึกษา'], ['teacher', 'อาจารย์'], ['ta', 'ผู้ช่วยสอน (TA)'], ['admin', 'ผู้ดูแลระบบ']];

function olClock(ms) {
    if (!ms) return '-';
    const t = new Date(Number(ms) + 7 * 3600000);
    return String(t.getUTCHours()).padStart(2, '0') + ':' + String(t.getUTCMinutes()).padStart(2, '0') + ' น.';
}
function olAgo(at, now) {
    const m = Math.max(0, Math.round((now - at) / 60000));
    if (m < 1) return 'เมื่อสักครู่';
    if (m < 60) return m + ' นาทีที่แล้ว';
    return Math.floor(m / 60) + ' ชม. ' + (m % 60) + ' นาทีที่แล้ว';
}
function olViewAs() { return !!(currentSession && currentSession.viewAs) || (typeof vasState !== 'undefined' && !!vasState); }

/* ───── ป้ายจำนวน (ทุกบทบาท) ───── */
function olBadgePaint() {
    let el = document.getElementById('ol-count');
    if (!currentSession || olViewAs()) { if (el) el.style.display = 'none'; return; }
    if (!el) {
        el = document.createElement('button');
        el.id = 'ol-count'; el.type = 'button';
        el.className = 'fixed bottom-14 sm:bottom-4 right-4 z-40 px-3 py-1.5 rounded-full text-xs font-bold shadow border bg-white/95 border-emerald-200 text-emerald-900';
        el.onclick = () => olCountLoad(true);
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
    }
    el.style.display = '';
    el.title = 'จำนวนผู้ใช้งานที่ใช้งานภายใน 5 นาทีล่าสุด (กดเพื่ออัปเดต)';
    el.innerHTML = olCount == null
        ? (olCountErr ? '⚠️ อัปเดตจำนวนผู้ออนไลน์ไม่ได้' : '🟢 ออนไลน์ …')
        : `🟢 ออนไลน์ ${olCount} คน <span class="font-normal text-gray-500">· ${olCountErr ? 'อัปเดตไม่ได้ (ข้อมูล ' + olClock(olCountAt) + ')' : 'อัปเดต ' + olClock(olCountAt)}</span>`;
}
async function olCountLoad(force) {
    if (olCountBusy || !currentSession || olViewAs() || (typeof serverToken !== 'undefined' && !serverToken)) return olBadgePaint();
    if (!force && Date.now() - olCountAt < OL_REFRESH_MS - 2000) return olBadgePaint();
    olCountBusy = true;
    try {
        const r = await lmsCall('lmsOnlineCount');
        if (r && r.ok && typeof r.count === 'number') { olCount = r.count; olCountAt = r.at || Date.now(); olCountErr = false; }
    } catch (e) { olCountErr = true; if (e.auth) { olCountBusy = false; return; } }
    olCountBusy = false;
    olBadgePaint();
}

/* ───── การ์ดรายชื่อ (Admin) ───── */
function olMatch(p) {
    if (olRole && p.role !== olRole) return false;
    if (olOnlySangha && !p.sangha) return false;
    const q = olQuery.trim().toLowerCase();
    return !q || [p.code, p.name, p.group].some(x => String(x || '').toLowerCase().includes(q));
}
function olPerson(p, now) {
    const dot = { online: 'bg-emerald-500', idle: 'bg-amber-400', offline: 'bg-gray-300' }[p.state] || 'bg-gray-300';
    const roleLabel = (OL_ROLES.find(r => r[0] === p.role) || [0, p.role])[1];
    return `<tr class="border-b border-cream-100 last:border-0 align-top">
        <td class="py-1.5 pr-2"><span class="inline-block w-2.5 h-2.5 rounded-full ${dot}" title="${{ online: 'ออนไลน์', idle: 'ไม่ได้ใช้งานชั่วคราว', offline: 'ออฟไลน์' }[p.state] || ''}"></span></td>
        <td class="py-1.5 pr-2 font-bold text-earth-800 whitespace-nowrap">${escapeHTML(p.code || '')}</td>
        <td class="py-1.5 pr-2 text-earth-700">${escapeHTML(p.name || '')}${p.sangha ? ' <span class="text-[11px] px-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 whitespace-nowrap">🌟 สังฆมิตตา</span>' : ''}</td>
        <td class="py-1.5 pr-2 whitespace-nowrap">${escapeHTML(roleLabel)}${p.group ? ` · กลุ่ม ${escapeHTML(p.group)}` : ''}</td>
        <td class="py-1.5 pr-2 whitespace-nowrap">${olClock(p.login)}</td>
        <td class="py-1.5 whitespace-nowrap">${olClock(p.at)} <span class="text-gray-500">(${olAgo(p.at, now)})</span>${p.devices > 1 ? ` <span class="text-[11px] text-gray-500">· ${p.devices} อุปกรณ์</span>` : ''}</td>
    </tr>`;
}
function olTable(list, now) {
    const rows = list.filter(olMatch);
    if (!rows.length) return '<p class="text-gray-500 py-1">ไม่มีรายชื่อตามเงื่อนไขที่เลือก</p>';
    return `<div class="overflow-x-auto"><table class="w-full text-left text-xs min-w-[560px]">
        <thead><tr class="text-gray-600 border-b border-cream-200"><th class="py-1"></th><th class="py-1 pr-2">รหัส</th><th class="py-1 pr-2">ชื่อ</th><th class="py-1 pr-2">บทบาท / กลุ่ม</th><th class="py-1 pr-2">เข้าสู่ระบบ</th><th class="py-1">ใช้งานล่าสุด</th></tr></thead>
        <tbody>${rows.map(p => olPerson(p, now)).join('')}</tbody></table></div>`;
}
function olCardHtml() {
    if (!currentSession || currentSession.role !== 'admin' || olViewAs()) return '';
    if (!olBusy && Date.now() - olAt > OL_REFRESH_MS) setTimeout(olLoad, 0);
    const d = olData;
    let body;
    if (!d) body = `<p class="text-gray-500">${olErr ? '⚠️ อัปเดตไม่ได้: ' + escapeHTML(olErr) : 'กำลังโหลด…'}</p>`;
    else {
        const now = d.now || Date.now(), idle = d.idle || [];
        body = `
            <p class="text-base">🟢 ออนไลน์ตอนนี้ <b class="text-emerald-700 text-xl">${d.online.length}</b> คน
                <span class="text-xs text-gray-500">· ไม่ได้ใช้งานชั่วคราว ${idle.length} คน · จากทั้งหมด ${d.total} บัญชี · อัปเดต ${olClock(olAt)}</span></p>
            <div class="flex flex-wrap gap-2 items-center my-2">
                <input type="search" value="${escapeHTML(olQuery)}" oninput="olQuery = this.value; olPaintSoon()" placeholder="ค้นหารหัส ชื่อ หรือกลุ่ม" class="flex-1 min-w-[10rem] px-3 py-1.5 rounded-xl border border-cream-200 bg-cream-50">
                <select onchange="olRole = this.value; olPaint()" class="px-3 py-1.5 rounded-xl border border-cream-200 bg-cream-50"><option value="">ทุกบทบาท</option>${OL_ROLES.map(([k, l]) => `<option value="${k}" ${olRole === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
                <label class="inline-flex items-center gap-1.5 text-xs font-semibold"><input type="checkbox" ${olOnlySangha ? 'checked' : ''} onchange="olOnlySangha = this.checked; olPaint()" class="w-4 h-4 accent-emerald-700"> เฉพาะสังฆมิตตา</label>
            </div>
            ${d.online.length ? olTable(d.online, now) : '<p class="text-gray-500 mt-1">ยังไม่มีผู้ใช้งานในขณะนี้</p>'}
            ${idle.length ? `<details class="mt-3" open><summary class="cursor-pointer font-semibold text-amber-900">🟡 ไม่ได้ใช้งานชั่วคราว ${d.windowMinutes}–${d.idleMinutes} นาที (${idle.length} คน)</summary>${olTable(idle, now)}</details>` : ''}
            ${d.recent.length ? `<details class="mt-3"><summary class="cursor-pointer font-semibold text-earth-700">ใช้งานล่าสุดภายใน ${d.keepHours} ชั่วโมง (${d.recent.length} คน)</summary>${olTable(d.recent, now)}</details>` : ''}
            ${olErr ? `<p class="text-xs text-red-700 mt-2">⚠️ อัปเดตไม่ได้: ${escapeHTML(olErr)} (แสดงข้อมูลล่าสุด ${olClock(olAt)})</p>` : ''}
            <p class="text-xs text-gray-500 mt-3">ออนไลน์ = ใช้งานภายใน ${d.windowMinutes} นาทีล่าสุด · 1 บัญชีนับ 1 คน แม้เปิดหลายแท็บหรือหลายอุปกรณ์ · อัปเดตอัตโนมัติทุก 60 วินาที · ไม่นับการดูในมุมมองนักศึกษา · ไม่ใช้เป็นหลักฐานการเข้าเรียนหรือชั่วโมงภาวนา</p>`;
    }
    return `<div id="ol-card" class="bg-white p-5 rounded-2xl border-2 border-emerald-200 text-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 class="text-lg font-bold text-earth-800">ผู้ใช้งานออนไลน์ <span class="text-sm font-normal text-gray-500">Online Users</span></h2>
            <button type="button" onclick="olLoad()" class="px-3 py-1.5 rounded-full bg-sage-100 text-sage-900 text-xs font-bold hover:bg-sage-200">${olBusy ? 'กำลังโหลด…' : '↻ อัปเดต'}</button>
        </div>${body}</div>`;
}
async function olLoad() {
    if (olBusy || !currentSession || currentSession.role !== 'admin' || olViewAs()) return;
    olBusy = true; olPaint();
    try {
        olData = await lmsCall('lmsOnline'); olErr = ''; olAt = Date.now();
        olCount = olData.online.length; olCountAt = olData.now || Date.now(); olCountErr = false; olBadgePaint();
    } catch (e) { olErr = e.message; if (e.auth) { olBusy = false; return handleAuthExpired(e.message); } if (!olAt) olAt = Date.now(); }
    olBusy = false;
    olPaint();
}
function olPaint() {
    const el = document.getElementById('ol-card');
    if (!el) return;
    const focus = document.activeElement && el.contains(document.activeElement) && document.activeElement.type === 'search';
    el.outerHTML = olCardHtml();
    if (focus) { const s = document.querySelector('#ol-card input[type=search]'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }
}
let olPaintTimer = 0;
function olPaintSoon() { clearTimeout(olPaintTimer); olPaintTimer = setTimeout(olPaint, 250); }

setInterval(() => {
    if (document.hidden || !currentSession || olViewAs()) return;
    if (currentSession.role === 'admin' && document.getElementById('ol-card')) olLoad();
    else olCountLoad(true);
}, OL_REFRESH_MS);
document.addEventListener('visibilitychange', () => { if (!document.hidden) olCountLoad(false); });
window.addEventListener('DOMContentLoaded', () => setTimeout(() => olCountLoad(true), 1500));
// วาดป้ายใหม่ทุกครั้งที่หน้าเปลี่ยน (เข้าสู่ระบบ/ออกจากระบบ/ดูในมุมมองนักศึกษา) · ดึงจำนวนใหม่เมื่อเกิน 60 วินาทีเท่านั้น
window.addEventListener('DOMContentLoaded', () => {
    if (typeof window.renderApp !== 'function' || window.renderApp.__ol) return;
    const orig = window.renderApp;
    window.renderApp = function () { const r = orig.apply(this, arguments); try { olCountLoad(false); } catch (e) { } return r; };
    window.renderApp.__ol = true;
});
