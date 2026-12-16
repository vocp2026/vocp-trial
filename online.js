/* ═════════════════════════════════════════════════════════════════════
 * 🟢 ผู้ใช้งานออนไลน์ — การ์ดในหน้า "การจัดการระบบ" (Admin เท่านั้น)
 * ออนไลน์ = ใช้งานภายใน 5 นาทีล่าสุด (เซิร์ฟเวอร์เก็บใน Cache เท่านั้น ไม่เขียน Sheet)
 * ═════════════════════════════════════════════════════════════════════ */
let olData = null, olAt = 0, olBusy = false, olErr = '';
const OL_ROLES = [['student', 'นักศึกษา'], ['teacher', 'อาจารย์'], ['ta', 'ผู้ช่วยสอน (TA)'], ['admin', 'ผู้ดูแลระบบ']];

function olAgo(at, now) {
    const m = Math.max(0, Math.round((now - at) / 60000));
    if (m < 1) return 'เมื่อสักครู่';
    if (m < 60) return m + ' นาทีที่แล้ว';
    return Math.floor(m / 60) + ' ชม. ' + (m % 60) + ' นาทีที่แล้ว';
}

function olPerson(p, now, on) {
    return `<li class="flex items-center gap-2 py-1.5 border-b border-cream-100 last:border-0 min-w-0">
        <span class="inline-block w-2.5 h-2.5 rounded-full flex-none ${on ? 'bg-emerald-500' : 'bg-gray-300'}"></span>
        <span class="font-bold text-earth-800 flex-none">${escapeHTML(p.code || '')}</span>
        <span class="text-earth-700 min-w-0 truncate">${escapeHTML(p.name || '')}${p.sangha ? ' 🌟' : ''}</span>
        <span class="ml-auto text-xs text-gray-500 flex-none">${olAgo(p.at, now)}</span></li>`;
}

function olGroups(list, now, on) {
    return OL_ROLES.map(([role, label]) => {
        const rows = list.filter(p => p.role === role);
        if (!rows.length) return '';
        return `<div class="min-w-0"><p class="font-bold text-sage-800 mt-2 mb-1">${label} (${rows.length})</p>
            <ul class="bg-cream-50 rounded-xl px-3">${rows.map(p => olPerson(p, now, on)).join('')}</ul></div>`;
    }).join('');
}

function olCardHtml() {
    if (!currentSession || currentSession.role !== 'admin' || (typeof vasState !== 'undefined' && vasState)) return '';
    if (!olBusy && Date.now() - olAt > 30000) setTimeout(olLoad, 0);
    const d = olData;
    let body;
    if (!d) body = `<p class="text-gray-500">${olErr ? '⚠️ ' + escapeHTML(olErr) : 'กำลังโหลด…'}</p>`;
    else {
        const now = d.now || Date.now();
        body = `
            <p class="text-base">🟢 ออนไลน์ตอนนี้ <b class="text-emerald-700 text-xl">${d.online.length}</b> คน
                <span class="text-xs text-gray-500">จากทั้งหมด ${d.total} บัญชี</span></p>
            ${d.online.length ? `<div class="grid gap-x-4 md:grid-cols-2">${olGroups(d.online, now, true)}</div>` : '<p class="text-gray-500 mt-1">ยังไม่มีผู้ใช้งานในขณะนี้</p>'}
            ${d.recent.length ? `<details class="mt-3"><summary class="cursor-pointer font-semibold text-earth-700">ใช้งานล่าสุดภายใน ${d.keepHours} ชั่วโมง (${d.recent.length} คน)</summary>
                <div class="grid gap-x-4 md:grid-cols-2">${olGroups(d.recent, now, false)}</div></details>` : ''}
            ${olErr ? `<p class="text-xs text-red-700 mt-2">⚠️ ${escapeHTML(olErr)}</p>` : ''}
            <p class="text-xs text-gray-500 mt-3">ออนไลน์ = ใช้งานภายใน ${d.windowMinutes} นาทีล่าสุด · อัปเดตอัตโนมัติทุก 30 วินาทีขณะเปิดหน้านี้ · ไม่นับการดูในมุมมองนักศึกษา</p>`;
    }
    return `<div id="ol-card" class="bg-white p-5 rounded-2xl border-2 border-emerald-200 text-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 class="text-lg font-bold text-earth-800">ผู้ใช้งานออนไลน์</h2>
            <button type="button" onclick="olLoad()" class="px-3 py-1.5 rounded-full bg-sage-100 text-sage-900 text-xs font-bold hover:bg-sage-200">${olBusy ? 'กำลังโหลด…' : '↻ อัปเดต'}</button>
        </div>${body}</div>`;
}

async function olLoad() {
    if (olBusy || !currentSession || currentSession.role !== 'admin') return;
    olBusy = true; olPaint();
    try { olData = await lmsCall('lmsOnline'); olErr = ''; }
    catch (e) { olErr = e.message; if (e.auth) { olBusy = false; olAt = Date.now(); return handleAuthExpired(e.message); } }
    olAt = Date.now(); olBusy = false;
    olPaint();
}

function olPaint() {
    const el = document.getElementById('ol-card');
    if (el) el.outerHTML = olCardHtml();
}

setInterval(() => {
    if (!document.hidden && currentSession && currentSession.role === 'admin' && document.getElementById('ol-card')) olLoad();
}, 30000);
