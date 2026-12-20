/* ═══ VOCP 18b10 · คำสั่งพัฒนาระบบชุดที่ 3 (20.12.2569) ═══
 * 1. หน้า Login: Version + วันที่อัปเดตในกรอบสีเขียว (ดึงจาก VOCP_BUILD) · กดดูประวัติที่เปิดเผยได้ · ไม่มี Footer/ป้ายลอย
 * 3. จัดการเวอร์ชัน (Admin) · 4–5. ประกาศ What's New + Popup + รับทราบรายบุคคล · 6. ข่าวสาร/เกี่ยวกับระบบใน Sidebar
 * 7. Dashboard การรับทราบ · 8. เสนอแนะการใช้งานระบบ (แยกจากฝากใจ)
 * ไม่แก้ไขการเข้าสู่ระบบ รหัสผ่าน หรือ Session
 */
(function () {
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const isTrial = () => !!(window.APP_CONFIG && window.APP_CONFIG.TRIAL);
    const ENV = () => isTrial() ? 'trial' : 'real';
    const B = () => window.VOCP_BUILD || {};
    const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const thShort = iso => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${Number(m[3])} ${MON[Number(m[2]) - 1]} ${Number(m[1]) + 543}` : ''; };
    const bkk = iso => { const d = new Date(iso); return isNaN(d) ? null : new Date(d.getTime() + 7 * 3600000); };
    const thDT = iso => { const t = bkk(iso); if (!t) return ''; const p = n => String(n).padStart(2, '0'); return `${t.getUTCDate()} ${MON[t.getUTCMonth()]} ${t.getUTCFullYear() + 543} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())} น.`; };
    const toLocal = iso => { const t = bkk(iso); return t ? t.toISOString().slice(0, 16) : ''; };
    const fromLocal = v => v ? new Date(v + ':00+07:00').toISOString() : '';
    const lines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
    const ul = a => a && a.length ? `<ul class="v10-ul">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const me = () => (typeof currentSession !== 'undefined' ? currentSession : null) || null;
    const tabNow = () => typeof currentTab !== 'undefined' ? currentTab : '';
    const isAdmin = () => me() && me().role === 'admin' && !me().viewAs;
    const news = () => (typeof appData !== 'undefined' && appData && appData.sysNews) || { notices: [], versions: [] };
    const toast = (m, t) => typeof showToast === 'function' ? showToast(m, t) : null;
    const modal = (t, h) => typeof vaModal === 'function' ? vaModal(t, h) : openModal(t, h);
    const closeModal = () => { const b = document.getElementById('modal-backdrop'); if (b) { b.classList.add('hidden'); b.classList.remove('flex'); } };
    const STATUS = { draft: 'Draft', development: 'Development', testing: 'Testing', ready: 'Ready for Production', production: 'Production', rolledback: 'Rolled Back' };
    const AUD = { all: 'ทุกคน', student: 'นักศึกษา', teacher: 'อาจารย์', ta: 'TA', sangha: 'สังฆมิตตา', admin: 'Admin' };
    const LEVEL = { 1: 'ระดับ 1 · บันทึกประวัติอย่างเดียว', 2: 'ระดับ 2 · แจ้งผ่านกระดิ่ง', 3: 'ระดับ 3 · Popup เมื่อเข้าสู่ระบบ', 4: 'ระดับ 4 · ประกาศสำคัญ ต้องกดรับทราบ' };
    const FB_TYPE = { bug: '🐞 พบข้อผิดพลาด', menu: '🧭 หาเมนูไม่พบ', slow: '🐢 ระบบโหลดช้า', feature: '💡 เสนอฟังก์ชันเพิ่มเติม', general: '💬 ข้อเสนอแนะทั่วไป' };
    const FB_STATUS = { new: 'ใหม่', received: 'รับเรื่องแล้ว', inprogress: 'กำลังดำเนินการ', answered: 'ตอบกลับแล้ว', closed: 'ปิดเรื่อง' };
    const NS = { draft: 'ฉบับร่าง', preview: 'ทดสอบ (Admin เห็นเท่านั้น)', published: 'เผยแพร่แล้ว', archived: 'เก็บถาวร' };

    /* ───────────── 1. หน้า Login ───────────── */
    window.v10VerLine = () => `Version ${esc(B().version || '')}<span class="vl-sep"> · </span><span class="vl-upd">อัปเดต ${esc(thShort(B().date))}</span>`;
    window.v10LoginMeta = function () {
        return `<div class="vl-meta">${isTrial() && !/ทดลอง/.test(typeof vocpBatch === 'function' ? vocpBatch() : '') ? '<span class="vl-env">🧪 ระบบทดลองใช้ · ข้อมูลจำลอง</span>' : ''}
            <button type="button" class="vl-ver" onclick="v10History()" aria-label="Version ${esc(B().version || '')} อัปเดต ${esc(thShort(B().date))} — ดูประวัติการอัปเดต">${v10VerLine()}</button></div>`;
    };
    /** ประวัติที่เปิดเผยได้ (ไม่มีข้อมูล Deploy/สำรองข้อมูล) — เฉพาะระบบที่กำลังใช้งาน */
    function publicHistory() {
        const env = ENV(), out = [];
        const fromSheet = (news().versions || []).filter(v => v.env === env);
        fromSheet.forEach(v => out.push({ v: v.version, date: String(v.releasedAt || '').slice(0, 10), added: v.added, improved: (v.improved || []).concat(v.flow || []), fixed: v.fixed }));
        (window.VOCP_HISTORY || []).filter(h => h.env === env && !out.some(o => o.v === h.v)).forEach(h => out.push({ v: h.v, date: String(h.at || '').slice(0, 10), added: h.added, improved: h.changed, fixed: [] }));
        return out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    }
    function historyHTML(list) {
        return `<div class="v10-hist">${list.map((h, i) => `<details class="v10-hi" ${i === 0 ? 'open' : ''}><summary><b>Version ${esc(h.v)}</b><span>${esc(thShort(h.date))}</span></summary>
            ${h.added && h.added.length ? `<h5>สิ่งที่เพิ่มใหม่</h5>${ul(h.added)}` : ''}${h.improved && h.improved.length ? `<h5>สิ่งที่ปรับปรุง</h5>${ul(h.improved)}` : ''}${h.fixed && h.fixed.length ? `<h5>แก้ไขข้อผิดพลาด</h5>${ul(h.fixed)}` : ''}</details>`).join('') || '<p class="v10-muted">ยังไม่มีประวัติที่เผยแพร่</p>'}</div>`;
    }
    window.v10History = function () {
        modal('ประวัติการอัปเดต VOCP Learning Space', `<p class="v10-muted">${isTrial() ? 'ระบบทดลองใช้' : 'ระบบใช้งานจริง'} · เวอร์ชันปัจจุบัน ${esc(B().version)}</p>${historyHTML(publicHistory())}`);
    };

    /* ───────────── 6. Sidebar: ข่าวสาร · เกี่ยวกับระบบ · Version ───────────── */
    const unseen = () => (news().notices || []).filter(n => n.level >= 2 && !n.seenAt && !n.ackAt).length;
    window.v10SideBottom = function () {
        const cur = tabNow(), n = unseen() + (appData.fbMine || 0);
        const b = (id, icon, label, badge) => `<button type="button" onclick="vpNav('${id}')" ${cur === id ? 'aria-current="page"' : ''}>${vpIcon(icon)}<span>${label}</span>${badge ? `<em>${badge}</em>` : ''}</button>`;
        return b('news', 'bell', 'ข่าวสารและการอัปเดตระบบ', n) + b('about', 'layers', 'เกี่ยวกับระบบ', 0);
    };
    window.v10SideVersion = () => `<div class="v10-sidever">Version ${esc(B().version)}${isTrial() ? ' · ระบบทดลอง' : ''}</div>`;
    window.v10NavItems = function (role, navItems) {
        if (!isAdmin()) return;
        navItems.push({ id: 'sys_admin', label: 'จัดการเวอร์ชันและประกาศระบบ' });
        navItems.push({ id: 'fb_admin', label: 'เสนอแนะการใช้งาน (รับเรื่อง)', n: (appData.fbBadge && appData.fbBadge.fresh) || 0 });
    };
    window.v10TabRender = function (tab) {
        if (!me()) return null;
        if (tab === 'news') return renderNews;
        if (tab === 'about') return renderAbout;
        if (tab === 'my_feedback' && !me().viewAs) return renderMyFb;
        if (tab === 'sys_admin' && isAdmin()) return renderSysAdmin;
        if (tab === 'fb_admin' && isAdmin()) return renderFbAdmin;
        return null;
    };
    window.v10BellItems = function () {
        if (!me()) return [];
        const out = (news().notices || []).filter(n => n.level >= 2 && !n.ackAt && !n.seenAt)
            .map(n => ({ icon: 'bell', label: '📢 ' + esc(n.title) + (n.status === 'preview' ? ' (ทดสอบ)' : ''), n: 'ใหม่', go: "vpSetOpen('bell', false); vpNav('news')" }));
        if (appData.fbMine) out.push({ icon: 'chat', label: 'ผู้ดูแลระบบตอบเรื่องที่ท่านเสนอแนะ', n: appData.fbMine, go: "vpSetOpen('bell', false); vpNav('my_feedback')" });
        return out;
    };

    /* ───────────── ข่าวสารและการอัปเดตระบบ ───────────── */
    let seenSent = '';
    function markSeen() {
        if (!me() || me().viewAs) return;
        const ids = (news().notices || []).filter(n => !n.seenAt).map(n => n.id);
        if (!ids.length || seenSent === ids.join()) return;
        seenSent = ids.join();
        lmsCall('lmsNoticeAck', { ids }).then(() => { const at = new Date().toISOString(); (news().notices || []).forEach(n => { if (ids.includes(n.id)) n.seenAt = n.seenAt || at; }); }).catch(() => {});
    }
    function noticeCard(n) {
        const ro = me().viewAs;
        return `<article class="v10-nc lv${n.level}"><div class="v10-nc-h"><b>${esc(n.title)}</b>${n.status === 'preview' ? '<span class="v10-chip warn">ทดสอบ · Admin เห็นเท่านั้น</span>' : ''}</div>
            <div class="v10-muted">${n.version ? 'Version ' + esc(n.version) + ' · ' : ''}${esc(thDT(n.publishAt))}</div>
            ${n.added && n.added.length ? `<h5>สิ่งที่เพิ่มใหม่</h5>${ul(n.added)}` : ''}${n.improved && n.improved.length ? `<h5>สิ่งที่ปรับปรุง</h5>${ul(n.improved)}` : ''}${n.notes && n.notes.length ? `<h5>สิ่งที่ผู้ใช้งานควรทราบ</h5>${ul(n.notes)}` : ''}
            <div class="v10-row">${n.detailUrl ? `<a class="v10-btn ghost" href="${esc(n.detailUrl)}" target="_blank" rel="noopener noreferrer">ดูรายละเอียดเพิ่มเติม ↗</a>` : ''}
            ${n.ackAt ? `<span class="v10-ok">✓ รับทราบแล้ว ${esc(thDT(n.ackAt))}</span>` : n.level >= 3 && !ro ? `<button type="button" class="v10-btn" onclick="v10Ack('${esc(n.id)}')">รับทราบ</button>` : ''}</div></article>`;
    }
    function renderNews() {
        setTimeout(markSeen, 400);
        const ns = news().notices || [];
        return `<div class="v10-page"><div class="v10-head"><h2>📢 ข่าวสารและการอัปเดตระบบ</h2><p>${v10VerLine()} · ${isTrial() ? '🧪 ระบบทดลองใช้' : '🟢 ระบบใช้งานจริง'}</p>
            <div class="v10-row">${me().viewAs ? '' : `<button type="button" class="v10-btn" onclick="v10Feedback()">💬 เสนอแนะการใช้งานระบบ</button><button type="button" class="v10-btn ghost" onclick="vpNav('my_feedback')">เรื่องที่ฉันเสนอแนะ${appData.fbMine ? ` (${appData.fbMine} ใหม่)` : ''}</button>`}</div></div>
            <section class="v10-card"><h3>ประกาศ</h3>${ns.length ? ns.map(noticeCard).join('') : '<p class="v10-muted">ยังไม่มีประกาศสำหรับท่าน</p>'}</section>
            <section class="v10-card"><h3>ประวัติการอัปเดต</h3>${historyHTML(publicHistory())}
            ${isAdmin() ? '<p class="v10-muted">Admin: ข้อมูลทางเทคนิค (Backend · Deploy · การสำรองข้อมูล) ดูได้ที่เมนู "จัดการเวอร์ชันและประกาศระบบ" และ "ข้อมูลระบบ"</p>' : ''}</section></div>`;
    }
    function renderAbout() {
        const sv = typeof serverVersion !== 'undefined' && serverVersion ? serverVersion : '';
        return `<div class="v10-page"><div class="v10-head"><h2>เกี่ยวกับระบบ</h2></div>
            <section class="v10-card v10-about"><div class="v10-about-top"><img src="logo.png?v=1211" alt="" width="64" height="64"><div><b>VOCP Learning Space</b><span>${esc((window.VOCP_BRAND_TXT || 'พื้นที่แห่งการเรียนรู้และเกื้อกูล'))}</span></div></div>
            <table class="v10-tbl"><tr><th>หลักสูตร</th><td>หลักสูตรประกาศนียบัตรการปรึกษาเชิงจิตวิทยา แนววิปัสสนาภาวนา (ป.จว.)</td></tr>
            <tr><th>หน่วยงาน</th><td>ภาควิชาจิตวิทยา คณะมนุษยศาสตร์ มหาวิทยาลัยมหาจุฬาลงกรณราชวิทยาลัย</td></tr>
            <tr><th>สถานะระบบ</th><td>${isTrial() ? '🧪 ระบบทดลองใช้ · ข้อมูลจำลอง' : '🟢 ระบบใช้งานจริง'}</td></tr>
            <tr><th>เวอร์ชัน</th><td>${esc(B().version)} · อัปเดต ${esc(thShort(B().date))}</td></tr>
            ${isAdmin() ? `<tr><th>Backend</th><td>${esc(sv || '—')} (ต้องการ ${esc(B().backend || '')})</td></tr>` : ''}</table>
            <div class="v10-row"><button type="button" class="v10-btn ghost" onclick="vpNav('news')">ข่าวสารและประวัติการอัปเดต</button>${me().viewAs ? '' : '<button type="button" class="v10-btn" onclick="v10Feedback()">💬 เสนอแนะการใช้งานระบบ</button>'}${isAdmin() && typeof vvOpenInfo === 'function' ? '<button type="button" class="v10-btn ghost" onclick="vvOpenInfo()">ข้อมูลระบบ (Admin)</button>' : ''}</div></section></div>`;
    }

    /* ───────────── 5. Popup "มีอะไรใหม่" ───────────── */
    const later = new Set(); // ดูรายละเอียดแล้ว (ระดับ 3) — ไม่ถามซ้ำในการเปิดหน้านี้
    function pendingPop() {
        if (!me() || me().viewAs) return null;
        return (news().notices || []).filter(n => n.level >= 3 && !n.ackAt && !(n.level === 3 && later.has(n.id)))
            .sort((a, b) => b.level - a.level || String(b.publishAt).localeCompare(String(a.publishAt)))[0] || null;
    }
    window.v10AfterRender = function () {
        const old = document.getElementById('v10-pop');
        const n = pendingPop();
        if (!n || tabNow() === 'news') { if (old) old.remove(); return; }
        if (old && old.dataset.id === n.id) return;
        const busy = document.getElementById('mf-root') || (document.getElementById('modal-backdrop') && !document.getElementById('modal-backdrop').classList.contains('hidden'));
        if (busy) { setTimeout(v10AfterRender, 1500); return; }
        if (old) old.remove();
        const el = document.createElement('div');
        el.id = 'v10-pop'; el.dataset.id = n.id; el.className = 'v10-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'v10-pop-h');
        el.innerHTML = `<div class="v10-pop-card ${n.level === 4 ? 'lv4' : ''}">
            <div class="v10-pop-top"><span aria-hidden="true">🪷</span><h2 id="v10-pop-h">VOCP Learning Space มีอะไรใหม่</h2>
            <p>${n.version ? 'Version ' + esc(n.version) + ' · ' : ''}อัปเดต ${esc(thShort(new Date(new Date(n.publishAt).getTime() + 7 * 3600000).toISOString()))}</p>
            ${n.level === 4 ? '<span class="v10-chip imp">ประกาศสำคัญ · กรุณากดรับทราบ</span>' : ''}${n.status === 'preview' ? '<span class="v10-chip warn">ทดสอบ · Admin เห็นเท่านั้น</span>' : ''}</div>
            <div class="v10-pop-body"><h3>${esc(n.title)}</h3>
            ${n.added && n.added.length ? `<h5>✨ สิ่งที่เพิ่มใหม่</h5>${ul(n.added)}` : ''}${n.improved && n.improved.length ? `<h5>🌿 สิ่งที่ปรับปรุง</h5>${ul(n.improved)}` : ''}${n.notes && n.notes.length ? `<h5>📌 สิ่งที่ผู้ใช้งานควรทราบ</h5>${ul(n.notes)}` : ''}
            <p class="v10-thanks">ขอบคุณทุกเสียงสะท้อน<br>ที่ช่วยให้พื้นที่แห่งนี้เติบโตไปด้วยกัน</p></div>
            <div class="v10-pop-act"><button type="button" class="v10-btn ghost" onclick="v10PopMore('${esc(n.id)}')">ดูรายละเอียดเพิ่มเติม</button>
            <button type="button" class="v10-btn" id="v10-pop-ok" onclick="v10Ack('${esc(n.id)}', true)">รับทราบและเข้าใช้งาน</button></div></div>`;
        document.body.appendChild(el);
        setTimeout(() => { const b = document.getElementById('v10-pop-ok'); if (b) b.focus(); }, 50);
    };
    window.v10PopMore = function (id) {
        const n = (news().notices || []).find(x => x.id === id); if (!n) return;
        if (n.detailUrl) { window.open(n.detailUrl, '_blank', 'noopener'); if (n.level === 3) later.add(id); }
        else { if (n.level === 3) later.add(id); const p = document.getElementById('v10-pop'); if (p) p.remove(); vpNav('news'); }
        if (n.level === 3) { const p = document.getElementById('v10-pop'); if (p) p.remove(); }
    };
    window.v10Ack = async function (id, fromPop) {
        const btn = fromPop ? document.getElementById('v10-pop-ok') : null;
        if (btn) { btn.disabled = true; btn.textContent = 'กำลังบันทึก…'; }
        try {
            await lmsCall('lmsNoticeAck', { id, ack: true });
            const n = (news().notices || []).find(x => x.id === id), at = new Date().toISOString();
            if (n) { n.ackAt = n.ackAt || at; n.seenAt = n.seenAt || at; }
            const p = document.getElementById('v10-pop'); if (p) p.remove();
            toast('บันทึกการรับทราบแล้ว');
            renderApp();
        } catch (e) { if (btn) { btn.disabled = false; btn.textContent = 'รับทราบและเข้าใช้งาน'; } toast(e.message || 'บันทึกไม่สำเร็จ', 'error'); }
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { const p = document.getElementById('v10-pop'); if (p) { const n = (news().notices || []).find(x => x.id === p.dataset.id); if (n && n.level === 3) { later.add(n.id); p.remove(); } } } });

    /* ───────────── 8. เสนอแนะการใช้งานระบบ ───────────── */
    let fbShot = null;
    window.v10Feedback = function () {
        if (!me() || me().viewAs) return;
        fbShot = null;
        modal('💬 เสนอแนะการใช้งานระบบ', `<form class="v10-fb" onsubmit="v10FbSend(event)">
            <p class="v10-muted">ช่วยบอกเราว่าตรงไหนใช้ยาก ช้า หรืออยากให้มีอะไรเพิ่ม · เรื่องนี้ส่งถึงผู้ดูแลระบบ (แยกจาก "ฝากเรื่อง...ฝากใจ")</p>
            <fieldset><legend>ประเภท</legend><div class="v10-chips">${Object.keys(FB_TYPE).map((k, i) => `<label><input type="radio" name="v10fbt" value="${k}" ${i === 0 ? 'checked' : ''}><span>${FB_TYPE[k]}</span></label>`).join('')}</div></fieldset>
            <label class="v10-lbl" for="v10-fbtext">รายละเอียด</label><textarea id="v10-fbtext" rows="5" maxlength="3000" required placeholder="เช่น อยู่ที่เมนูไหน ทำอะไรอยู่ แล้วเกิดอะไรขึ้น"></textarea>
            <label class="v10-lbl" for="v10-fbshot">แนบภาพหน้าจอ (ไม่บังคับ)</label><input id="v10-fbshot" type="file" accept="image/png,image/jpeg,image/webp" onchange="v10FbPick(this)">
            <p class="v10-warn">🔒 กรุณาปิดบังข้อมูลส่วนตัว (ชื่อ เลขประจำตัว เบอร์โทร รหัสผ่าน) ในภาพก่อนส่ง</p><div id="v10-fbprev"></div>
            <p class="v10-muted">ระบบบันทึกอัตโนมัติ: Version ${esc(B().version)} · หน้า ${esc(tabNow())} · ขนาดจอ ${window.innerWidth}×${window.innerHeight}</p>
            <div class="v10-row end"><button type="button" class="v10-btn ghost" onclick="v10CloseModal()">ยกเลิก</button><button type="submit" class="v10-btn" id="v10-fbsend">ส่งข้อเสนอแนะ</button></div></form>`);
    };
    window.v10CloseModal = closeModal;
    window.v10FbPick = function (inp) {
        const f = inp.files && inp.files[0], box = document.getElementById('v10-fbprev'); fbShot = null; if (box) box.innerHTML = '';
        if (!f) return;
        if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { toast('รองรับเฉพาะภาพ PNG JPG หรือ WebP', 'error'); inp.value = ''; return; }
        const img = new Image(), url = URL.createObjectURL(f);
        img.onload = () => {
            const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
            c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
            const data = c.toDataURL('image/jpeg', .82);
            fbShot = { mimeType: 'image/jpeg', data: data.split(',')[1] };
            if (box) box.innerHTML = `<img src="${data}" alt="ภาพหน้าจอที่จะส่ง" class="v10-shot"><button type="button" class="v10-btn ghost" onclick="document.getElementById('v10-fbshot').value='';v10FbPick(document.getElementById('v10-fbshot'))">นำภาพออก</button>`;
        };
        img.src = url;
    };
    window.v10FbSend = async function (ev) {
        ev.preventDefault();
        const text = document.getElementById('v10-fbtext').value.trim(); if (!text) return;
        const type = (document.querySelector('input[name="v10fbt"]:checked') || {}).value || 'general', btn = document.getElementById('v10-fbsend');
        btn.disabled = true; btn.textContent = 'กำลังส่ง…';
        try {
            await lmsCall('lmsFeedbackSend', { type, text, page: tabNow(), version: B().version, device: `${window.innerWidth}×${window.innerHeight} · ${navigator.userAgent.slice(0, 80)}`, shot: fbShot });
            closeModal(); myFb = null; toast('ส่งข้อเสนอแนะแล้ว ขอบคุณค่ะ 🙏');
        } catch (e) { btn.disabled = false; btn.textContent = 'ส่งข้อเสนอแนะ'; toast(e.message || 'ส่งไม่สำเร็จ', 'error'); }
    };
    window.v10Shot = async function (id) {
        modal('ภาพหน้าจอ', '<p class="v10-muted">กำลังโหลด…</p>');
        try { const r = await lmsCall('lmsFeedbackShot', { id }); modal('ภาพหน้าจอ', `<img class="v10-shot big" alt="ภาพหน้าจอที่แนบมา" src="data:${esc(r.mimeType)};base64,${r.data}">`); }
        catch (e) { modal('ภาพหน้าจอ', `<p class="v10-warn">${esc(e.message)}</p>`); }
    };
    const thread = r => (r.messages || []).map(m => `<div class="v10-msg ${m.from}"><b>${m.from === 'admin' ? 'ผู้ดูแลระบบ' + (m.by && isAdmin() ? ' (' + esc(m.by) + ')' : '') : esc(r.name || 'ผู้ส่ง')}</b><span>${esc(thDT(m.at))}</span><p>${esc(m.text)}</p></div>`).join('');
    let myFb = null, myBusy = false;
    function renderMyFb() {
        if (!myFb && !myBusy) { myBusy = true; lmsCall('lmsFeedbackList', {}).then(r => { myFb = r.items || []; myBusy = false; renderApp(); }).catch(e => { myFb = []; myBusy = false; toast(e.message, 'error'); renderApp(); }); }
        const list = myFb || [];
        list.filter(r => (r.messages || []).some(m => m.from === 'admin' && m.at > (r.seenByOwner || ''))).forEach(r => { r.seenByOwner = new Date().toISOString(); lmsCall('lmsFeedbackSeen', { id: r.id }).then(() => { appData.fbMine = Math.max(0, (appData.fbMine || 1) - 1); }).catch(() => {}); });
        return `<div class="v10-page"><div class="v10-head"><h2>เรื่องที่ฉันเสนอแนะ</h2><div class="v10-row"><button type="button" class="v10-btn" onclick="v10Feedback()">💬 เสนอแนะเรื่องใหม่</button><button type="button" class="v10-btn ghost" onclick="vpNav('news')">← ข่าวสาร</button></div></div>
            ${!myFb ? '<p class="v10-muted">กำลังโหลด…</p>' : list.length ? list.map(r => `<article class="v10-card v10-fbi"><div class="v10-nc-h"><b>${FB_TYPE[r.type] || ''}</b><span class="v10-chip s-${r.status}">${FB_STATUS[r.status] || r.status}</span></div>
                <div class="v10-muted">${esc(thDT(r.createdAt))} · Version ${esc(r.version || '-')}</div><p class="v10-text">${esc(r.text)}</p>${r.hasShot ? `<button type="button" class="v10-btn ghost" onclick="v10Shot('${esc(r.id)}')">ดูภาพหน้าจอ</button>` : ''}
                ${thread(r)}<div class="v10-reply"><textarea id="v10-my-${esc(r.id)}" rows="2" maxlength="3000" placeholder="ตอบเพิ่มเติม"></textarea><button type="button" class="v10-btn ghost" onclick="v10MyReply('${esc(r.id)}')">ส่ง</button></div></article>`).join('') : '<p class="v10-muted">ยังไม่มีเรื่องที่เสนอแนะ</p>'}</div>`;
    }
    window.v10MyReply = async function (id) {
        const el = document.getElementById('v10-my-' + id), text = el ? el.value.trim() : ''; if (!text) return;
        try { await lmsCall('lmsFeedbackSend', { id, text }); myFb = null; toast('ส่งแล้ว'); renderApp(); } catch (e) { toast(e.message, 'error'); }
    };

    /* ───────────── 8. Admin: รับเรื่องเสนอแนะ ───────────── */
    const fa = { items: null, busy: false, status: 'open', type: '' };
    function renderFbAdmin() {
        if (!fa.items && !fa.busy) { fa.busy = true; lmsCall('lmsFeedbackList', { admin: true }).then(r => { fa.items = r.items || []; fa.busy = false; renderApp(); }).catch(e => { fa.items = []; fa.busy = false; toast(e.message, 'error'); renderApp(); }); }
        const list = (fa.items || []).filter(r => (fa.status === 'all' || (fa.status === 'open' ? r.status !== 'closed' : r.status === fa.status)) && (!fa.type || r.type === fa.type));
        const cnt = s => (fa.items || []).filter(r => s === 'open' ? r.status !== 'closed' : r.status === s).length;
        return `<div class="v10-page"><div class="v10-head"><h2>เสนอแนะการใช้งาน (รับเรื่อง)</h2><p>แยกจาก "ฝากเรื่อง...ฝากใจ" · ภาพหน้าจอเก็บในโฟลเดอร์ส่วนตัว เปิดได้เฉพาะผู้ส่งและผู้ดูแลระบบ</p>
            <div class="v10-row"><select onchange="v10fa.status=this.value;renderApp()" aria-label="กรองสถานะ"><option value="open" ${fa.status === 'open' ? 'selected' : ''}>ยังไม่ปิด (${cnt('open')})</option>${Object.keys(FB_STATUS).map(k => `<option value="${k}" ${fa.status === k ? 'selected' : ''}>${FB_STATUS[k]} (${cnt(k)})</option>`).join('')}<option value="all" ${fa.status === 'all' ? 'selected' : ''}>ทั้งหมด</option></select>
            <select onchange="v10fa.type=this.value;renderApp()" aria-label="กรองประเภท"><option value="">ทุกประเภท</option>${Object.keys(FB_TYPE).map(k => `<option value="${k}" ${fa.type === k ? 'selected' : ''}>${FB_TYPE[k]}</option>`).join('')}</select>
            <button type="button" class="v10-btn ghost" onclick="v10fa.items=null;renderApp()">↻ โหลดใหม่</button></div></div>
            ${!fa.items ? '<p class="v10-muted">กำลังโหลด…</p>' : list.length ? list.map(r => `<article class="v10-card v10-fbi ${r.unreadByAdmin ? 'is-new' : ''}">
                <div class="v10-nc-h"><b>${FB_TYPE[r.type] || ''}</b><span class="v10-chip s-${r.status}">${FB_STATUS[r.status] || r.status}</span></div>
                <div class="v10-muted">${esc(r.name)} (${esc(r.code)} · ${esc(r.role)}) · ${esc(thDT(r.createdAt))} · Version ${esc(r.version || '-')} · หน้า ${esc(r.page || '-')}</div>
                <div class="v10-muted">อุปกรณ์: ${esc(r.device || '-')}</div><p class="v10-text">${esc(r.text)}</p>
                ${r.hasShot ? `<button type="button" class="v10-btn ghost" onclick="v10Shot('${esc(r.id)}')">ดูภาพหน้าจอ</button>` : ''}${thread(r)}
                ${(r.notes || []).length ? `<details><summary>บันทึกภายใน (${r.notes.length})</summary>${r.notes.map(x => `<p class="v10-note"><b>${esc(x.by)}</b> ${esc(thDT(x.at))}<br>${esc(x.text)}</p>`).join('')}</details>` : ''}
                <div class="v10-reply"><textarea id="v10-fa-t-${esc(r.id)}" rows="2" maxlength="3000" placeholder="ตอบกลับผู้ส่ง"></textarea>
                <textarea id="v10-fa-n-${esc(r.id)}" rows="1" maxlength="2000" placeholder="บันทึกภายใน (ผู้ส่งไม่เห็น)"></textarea>
                <select id="v10-fa-s-${esc(r.id)}" aria-label="สถานะ"><option value="">(คงสถานะ)</option>${Object.keys(FB_STATUS).map(k => `<option value="${k}">${FB_STATUS[k]}</option>`).join('')}</select>
                <button type="button" class="v10-btn" onclick="v10FaSave('${esc(r.id)}')">บันทึก</button></div></article>`).join('') : '<p class="v10-muted">ไม่มีรายการ</p>'}</div>`;
    }
    window.v10fa = fa;
    window.v10FaSave = async function (id) {
        const g = k => (document.getElementById(`v10-fa-${k}-${id}`) || {}).value || '';
        try {
            const r = await lmsCall('lmsFeedbackUpdate', { id, text: g('t').trim(), note: g('n').trim(), status: g('s') });
            fa.items = (fa.items || []).map(x => x.id === id ? r.item : x);
            if (appData.fbBadge) appData.fbBadge.fresh = (fa.items || []).filter(x => x.unreadByAdmin && x.status !== 'closed').length;
            toast('บันทึกแล้ว'); renderApp();
        } catch (e) { toast(e.message, 'error'); }
    };

    /* ───────────── 3–4–7. Admin: จัดการเวอร์ชันและประกาศระบบ ───────────── */
    const sa = { tab: 'versions', vers: null, notices: null, stats: [], cohorts: [], busy: false, editV: null, editN: null, detail: '', rows: null };
    window.v10sa = sa;
    function saLoad() {
        if (sa.busy) return; sa.busy = true;
        Promise.all([lmsCall('lmsSysVersions', {}), lmsCall('lmsNoticeAdmin', sa.detail ? { id: sa.detail } : {})]).then(([v, n]) => {
            sa.vers = v.items || []; sa.notices = n.items || []; sa.stats = n.stats || []; sa.cohorts = n.cohorts || [];
            const d = sa.detail && sa.stats.find(x => x.id === sa.detail); sa.rows = d && d.rows ? d.rows : null;
            sa.busy = false; renderApp();
        }).catch(e => { sa.busy = false; sa.vers = sa.vers || []; sa.notices = sa.notices || []; toast(e.message, 'error'); renderApp(); });
    }
    async function refreshMyNews() { try { const d = await lmsCall('lmsLoad', {}); if (d && d.data && d.data.sysNews) appData.sysNews = d.data.sysNews; } catch (e) { /* ใช้ค่าเดิม */ } }
    const fileStatus = h => h.env === 'real' ? (h.current ? 'production' : 'production') : 'testing';
    function renderSysAdmin() {
        if (!sa.vers && !sa.busy) saLoad();
        const tabs = [['versions', 'เวอร์ชัน'], ['notices', 'ประกาศและการรับทราบ']];
        return `<div class="v10-page"><div class="v10-head"><h2>จัดการเวอร์ชันและประกาศระบบ</h2>
            <p>${isTrial() ? '🧪 ระบบทดลอง — ข้อมูลในหน้านี้อยู่ใน Sheet ทดลอง ผู้รับประกาศเป็นบัญชีจำลองเท่านั้น' : '🟢 ระบบจริง — ประกาศที่เผยแพร่จะถึงผู้ใช้งานจริง'}</p>
            <div class="v10-tabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" aria-selected="${sa.tab === t[0]}" onclick="v10sa.tab='${t[0]}';renderApp()">${t[1]}</button>`).join('')}</div></div>
            ${!sa.vers ? '<p class="v10-muted">กำลังโหลด…</p>' : sa.tab === 'versions' ? saVersions() : saNotices()}</div>`;
    }
    function saVersions() {
        const e = sa.editV;
        const fh = window.VOCP_HISTORY || [];
        return `${e ? saVForm(e) : `<div class="v10-row"><button type="button" class="v10-btn" onclick="v10VEdit()">+ เพิ่มข้อมูลเวอร์ชัน</button></div>`}
            <section class="v10-card"><h3>รายการที่จัดการในระบบ (${sa.vers.length})</h3>
            ${sa.vers.length ? `<div class="v10-tw"><table class="v10-tbl"><thead><tr><th>Version</th><th>ระบบ</th><th>สถานะ</th><th>เผยแพร่</th><th>ผู้ดำเนินการ</th><th>หน้าข่าวสาร</th><th></th></tr></thead><tbody>
            ${sa.vers.map(v => `<tr><td><b>${esc(v.version)}</b></td><td>${v.env === 'real' ? '🟢 ระบบจริง' : '🧪 ระบบทดลอง'}</td><td><span class="v10-chip st-${v.status}">${STATUS[v.status]}</span></td><td>${esc(thDT(v.releasedAt) || '-')}</td><td>${esc(v.operator)}</td><td>${v.publicNews ? '✓ แสดง' : '—'}</td>
                <td class="v10-nowrap"><button type="button" class="v10-btn ghost sm" onclick="v10VEdit('${esc(v.id)}')">แก้ไข</button><button type="button" class="v10-btn ghost sm" onclick="v10NFromV('${esc(v.id)}')">สร้างประกาศ</button>${v.status === 'draft' ? `<button type="button" class="v10-btn ghost sm danger" onclick="v10VDel('${esc(v.id)}')">ลบ</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="v10-muted">ยังไม่มีรายการ · สร้างจากประวัติเดิมด้านล่างได้ (มีหลักฐาน)</p>'}</section>
            <section class="v10-card"><h3>ประวัติเวอร์ชันเดิมจากไฟล์ระบบ (มีหลักฐาน git/Deploy · อ่านอย่างเดียว)</h3>
            <p class="v10-muted">ตรวจสอบแล้วก่อนสร้างระบบใหม่ · ไม่สร้างประวัติย้อนหลังที่ไม่มีหลักฐาน · กด "นำเข้าเป็นรายการ" เพื่อคัดลอกข้อมูลที่มีอยู่ไปจัดการต่อ</p>
            <div class="v10-tw"><table class="v10-tbl"><thead><tr><th>Version</th><th>ระบบ</th><th>วันเวลา</th><th>ผู้ดำเนินการ</th><th>Backend / Deploy</th><th>สำรองข้อมูล / ย้อนกลับ</th><th></th></tr></thead><tbody>
            ${fh.map((h, i) => `<tr><td><b>${esc(h.v)}</b>${h.current ? ' <span class="v10-chip st-production">ใช้งานอยู่</span>' : ''}</td><td>${h.env === 'real' ? '🟢 จริง' : '🧪 ทดลอง'}</td><td>${esc(h.at)}</td><td>${esc(h.by)}</td><td>${esc(h.backend)}<br><small>${esc(h.deploy)}</small></td><td><small>${esc(h.backup)}<br>↩ ${esc(h.rollback)}</small></td>
                <td>${sa.vers.some(v => v.version === h.v && v.env === h.env) ? '<span class="v10-muted">นำเข้าแล้ว</span>' : `<button type="button" class="v10-btn ghost sm" onclick="v10VImport(${i})">นำเข้าเป็นรายการ</button>`}</td></tr>`).join('')}</tbody></table></div></section>`;
    }
    function saVForm(e) {
        const ta = (k, label, ph) => `<label class="v10-lbl">${label}<textarea id="v10v-${k}" rows="3" placeholder="${ph || 'หนึ่งรายการต่อบรรทัด'}">${esc((e[k] || []).join('\n'))}</textarea></label>`;
        return `<section class="v10-card v10-form"><h3>${e.id ? 'แก้ไข' : 'เพิ่ม'}ข้อมูลเวอร์ชัน</h3><div class="v10-grid">
            <label class="v10-lbl">หมายเลข Version<input id="v10v-version" value="${esc(e.version || '')}" maxlength="20" placeholder="เช่น 18b10"></label>
            <label class="v10-lbl">ระบบ<select id="v10v-env"><option value="trial" ${e.env !== 'real' ? 'selected' : ''}>🧪 ระบบทดลอง</option><option value="real" ${e.env === 'real' ? 'selected' : ''}>🟢 ระบบจริง</option></select></label>
            <label class="v10-lbl">สถานะ<select id="v10v-status">${Object.keys(STATUS).map(k => `<option value="${k}" ${e.status === k ? 'selected' : ''}>${STATUS[k]}</option>`).join('')}</select></label>
            <label class="v10-lbl">วันและเวลาที่เผยแพร่<input id="v10v-releasedAt" type="datetime-local" value="${esc(toLocal(e.releasedAt))}"></label>
            <label class="v10-lbl">ผู้ดำเนินการ<input id="v10v-operator" value="${esc(e.operator || me().displayName || '')}" maxlength="120"></label></div>
            <div class="v10-grid">${ta('added', 'ฟังก์ชันใหม่')}${ta('improved', 'รายการปรับปรุง')}${ta('fixed', 'แก้ไขข้อผิดพลาด')}${ta('flow', 'เปลี่ยนแปลงขั้นตอนการใช้งาน')}
            ${ta('images', 'ภาพประกอบ (ลิงก์ https)', 'https://… หนึ่งลิงก์ต่อบรรทัด')}${ta('manuals', 'คู่มือที่เกี่ยวข้อง (ลิงก์ https)', 'https://… หนึ่งลิงก์ต่อบรรทัด')}</div>
            <fieldset><legend>กลุ่มผู้ใช้งานเป้าหมาย</legend><div class="v10-chips">${Object.keys(AUD).map(k => `<label><input type="checkbox" class="v10v-aud" value="${k}" ${(e.audience || ['all']).includes(k) ? 'checked' : ''}><span>${AUD[k]}</span></label>`).join('')}</div></fieldset>
            <div class="v10-grid"><label class="v10-lbl">อ้างอิง Source Code (Admin เท่านั้น)<input id="v10v-sourceRef" value="${esc(e.sourceRef || '')}" maxlength="300" placeholder="branch / commit"></label>
            <label class="v10-lbl">การสำรองข้อมูล (Admin เท่านั้น)<input id="v10v-backupRef" value="${esc(e.backupRef || '')}" maxlength="300" placeholder="tag / สำเนา Sheet"></label></div>
            <label class="v10-lbl">บันทึกทางเทคนิค (Admin เท่านั้น)<textarea id="v10v-techNote" rows="2" maxlength="1000">${esc(e.techNote || '')}</textarea></label>
            <label class="v10-check"><input type="checkbox" id="v10v-publicNews" ${e.publicNews ? 'checked' : ''}> แสดงในหน้า "ข่าวสารและการอัปเดตระบบ" ของผู้ใช้ (เฉพาะสถานะ Testing / Ready / Production · ไม่แสดงข้อมูล Admin)</label>
            ${(e.history || []).length ? `<details><summary>ประวัติสถานะ (${e.history.length})</summary>${ul(e.history.map(h => `${STATUS[h.status]} · ${thDT(h.at)} · ${h.by}`))}</details>` : ''}
            <div class="v10-row end"><button type="button" class="v10-btn ghost" onclick="v10sa.editV=null;renderApp()">ยกเลิก</button><button type="button" class="v10-btn" id="v10v-save" onclick="v10VSave()">บันทึก</button></div></section>`;
    }
    window.v10VEdit = id => { sa.editV = id ? JSON.parse(JSON.stringify(sa.vers.find(v => v.id === id) || {})) : { env: ENV(), status: 'draft', audience: ['all'] }; renderApp(); window.scrollTo(0, 0); };
    window.v10VImport = function (i) {
        const h = (window.VOCP_HISTORY || [])[i]; if (!h) return;
        sa.editV = { version: h.v, env: h.env, status: h.env === 'real' ? 'production' : 'testing', releasedAt: h.at ? new Date(h.at.replace(' ', 'T') + ':00+07:00').toISOString() : '', operator: h.by,
            added: h.added || [], improved: h.changed || [], fixed: [], flow: [], audience: ['all'], sourceRef: '', backupRef: [h.backup, h.rollback ? 'ย้อนกลับได้ไปที่ ' + h.rollback : ''].filter(Boolean).join(' · '),
            techNote: [h.backend ? 'Backend ' + h.backend : '', h.deploy || '', h.note || ''].filter(Boolean).join(' · '), publicNews: false };
        renderApp(); window.scrollTo(0, 0);
    };
    window.v10VSave = async function () {
        const g = k => (document.getElementById('v10v-' + k) || {}).value || '', btn = document.getElementById('v10v-save');
        const body = { id: sa.editV.id || '', version: g('version').trim(), env: g('env'), status: g('status'), releasedAt: fromLocal(g('releasedAt')), operator: g('operator'),
            added: lines(g('added')), improved: lines(g('improved')), fixed: lines(g('fixed')), flow: lines(g('flow')), images: lines(g('images')), manuals: lines(g('manuals')),
            audience: [...document.querySelectorAll('.v10v-aud:checked')].map(x => x.value), sourceRef: g('sourceRef'), backupRef: g('backupRef'), techNote: g('techNote'),
            publicNews: !!(document.getElementById('v10v-publicNews') || {}).checked };
        if (body.env === 'real' && body.status === 'production' && !confirm('บันทึกว่าเวอร์ชันนี้ขึ้น "ระบบจริง" (Production) แล้ว?\nการบันทึกนี้ไม่ได้ Deploy ระบบ — เป็นเพียงข้อมูลประวัติ')) return;
        btn.disabled = true;
        try { await lmsCall('lmsSysVersionSave', body); sa.editV = null; sa.vers = null; toast('บันทึกแล้ว'); refreshMyNews(); renderApp(); }
        catch (e) { btn.disabled = false; toast(e.message, 'error'); }
    };
    window.v10VDel = async function (id) {
        if (!confirm('ลบรายการ Draft นี้?')) return;
        try { await lmsCall('lmsSysVersionDelete', { id }); sa.vers = null; renderApp(); } catch (e) { toast(e.message, 'error'); }
    };
    function saNotices() {
        const e = sa.editN, st = id => sa.stats.find(x => x.id === id) || {};
        return `${e ? saNForm(e) : `<div class="v10-row"><button type="button" class="v10-btn" onclick="v10NEdit()">+ สร้างประกาศ</button></div>`}
            <section class="v10-card"><h3>ประกาศทั้งหมดและการรับทราบ</h3>
            ${sa.notices.length ? `<div class="v10-tw"><table class="v10-tbl"><thead><tr><th>ประกาศ</th><th>ระดับ</th><th>กลุ่มผู้รับ</th><th>เผยแพร่</th><th>สถานะ</th><th>ผู้รับ</th><th>รับทราบ</th><th>ยังไม่รับทราบ</th><th>%</th><th></th></tr></thead><tbody>
            ${sa.notices.map(n => { const s = st(n.id); return `<tr><td><b>${esc(n.title)}</b>${n.version ? `<br><small>Version ${esc(n.version)}</small>` : ''}</td><td>${n.level}</td><td>${esc((n.audience || []).map(a => AUD[a] || a.replace('cohort:', 'รุ่น: ')).join(', '))}</td>
                <td>${esc(thDT(n.publishAt))}</td><td><span class="v10-chip ns-${n.status}">${NS[n.status]}</span></td><td>${s.recipients || 0}</td><td>${s.acked || 0}</td><td>${s.pending || 0}</td><td><div class="v10-bar"><i style="width:${s.pct || 0}%"></i></div>${s.pct || 0}%</td>
                <td class="v10-nowrap"><button type="button" class="v10-btn ghost sm" onclick="v10NDetail('${esc(n.id)}')">รายชื่อ</button><button type="button" class="v10-btn ghost sm" onclick="v10NEdit('${esc(n.id)}')">แก้ไข</button>${n.status !== 'published' ? `<button type="button" class="v10-btn ghost sm danger" onclick="v10NDel('${esc(n.id)}')">ลบ</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="v10-muted">ยังไม่มีประกาศ</p>'}</section>
            ${sa.detail ? saDetail() : ''}`;
    }
    function saDetail() {
        const n = sa.notices.find(x => x.id === sa.detail), s = sa.stats.find(x => x.id === sa.detail) || {}, rows = sa.rows || [];
        if (!n) return '';
        return `<section class="v10-card"><div class="v10-nc-h"><h3>รายชื่อผู้รับ: ${esc(n.title)}</h3><button type="button" class="v10-btn ghost sm" onclick="v10sa.detail='';v10sa.rows=null;renderApp()">ปิด</button></div>
            <div class="v10-stats"><div><b>${s.recipients || 0}</b><span>ผู้รับประกาศ</span></div><div><b>${s.acked || 0}</b><span>รับทราบแล้ว</span></div><div><b>${s.pending || 0}</b><span>ยังไม่รับทราบ</span></div><div><b>${s.pct || 0}%</b><span>การรับทราบ</span></div><div><b>${s.seen || 0}</b><span>เปิดอ่านแล้ว</span></div></div>
            ${sa.busy && !rows.length ? '<p class="v10-muted">กำลังโหลด…</p>' : `<div class="v10-tw"><table class="v10-tbl"><thead><tr><th>รหัส</th><th>ชื่อ</th><th>บทบาท</th><th>เปิดอ่าน</th><th>รับทราบ</th></tr></thead><tbody>
            ${rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(AUD[r.role] || r.role)}</td><td>${esc(thDT(r.seenAt) || '—')}</td><td>${r.ackAt ? '✓ ' + esc(thDT(r.ackAt)) : '<span class="v10-muted">ยังไม่รับทราบ</span>'}</td></tr>`).join('')}</tbody></table></div>`}</section>`;
    }
    function saNForm(e) {
        const ta = (k, label) => `<label class="v10-lbl">${label}<textarea id="v10n-${k}" rows="3" placeholder="หนึ่งรายการต่อบรรทัด">${esc((e[k] || []).join('\n'))}</textarea></label>`;
        const auds = Object.keys(AUD).map(k => [k, AUD[k]]).concat((sa.cohorts || []).map(c => ['cohort:' + c, 'เฉพาะ' + c]));
        const vopts = [...new Set([B().version].concat(sa.vers.map(v => v.version)))];
        return `<section class="v10-card v10-form"><h3>${e.id ? 'แก้ไข' : 'สร้าง'}ประกาศ</h3>
            <label class="v10-lbl">หัวข้อ<input id="v10n-title" value="${esc(e.title || '')}" maxlength="150" placeholder="เช่น VOCP Learning Space Version 18b10"></label>
            <div class="v10-grid"><label class="v10-lbl">Version<select id="v10n-version"><option value="">(ไม่ระบุ)</option>${vopts.map(v => `<option ${e.version === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
            <label class="v10-lbl">ตั้งเวลาเผยแพร่ (เว้นว่าง = ทันที)<input id="v10n-publishAt" type="datetime-local" value="${esc(toLocal(e.publishAt))}"></label>
            <label class="v10-lbl">สถานะ<select id="v10n-status">${Object.keys(NS).map(k => `<option value="${k}" ${(e.status || 'draft') === k ? 'selected' : ''}>${NS[k]}</option>`).join('')}</select></label></div>
            <fieldset><legend>ระดับการแจ้งเตือน</legend><div class="v10-levels">${[1, 2, 3, 4].map(l => `<label><input type="radio" name="v10n-level" value="${l}" ${(e.level || 2) === l ? 'checked' : ''}><span>${LEVEL[l]}</span></label>`).join('')}</div></fieldset>
            <fieldset><legend>กลุ่มผู้รับ</legend><div class="v10-chips">${auds.map(a => `<label><input type="checkbox" class="v10n-aud" value="${esc(a[0])}" ${(e.audience || ['all']).includes(a[0]) ? 'checked' : ''}><span>${esc(a[1])}</span></label>`).join('')}</div></fieldset>
            <div class="v10-grid">${ta('added', 'สิ่งที่เพิ่มใหม่')}${ta('improved', 'สิ่งที่ปรับปรุง')}${ta('notes', 'สิ่งที่ผู้ใช้งานควรทราบ')}</div>
            <label class="v10-lbl">ลิงก์รายละเอียดเพิ่มเติม (https · ไม่บังคับ)<input id="v10n-detailUrl" value="${esc(e.detailUrl || '')}" maxlength="500"></label>
            <p class="v10-muted">แนะนำ: ใช้สถานะ "ทดสอบ (Admin เห็นเท่านั้น)" ก่อน เพื่อดู Popup จริงด้วยบัญชี Admin แล้วจึงเปลี่ยนเป็น "เผยแพร่แล้ว"</p>
            <div class="v10-row end"><button type="button" class="v10-btn ghost" onclick="v10sa.editN=null;renderApp()">ยกเลิก</button><button type="button" class="v10-btn" id="v10n-save" onclick="v10NSave()">บันทึก</button></div></section>`;
    }
    window.v10NEdit = id => { sa.editN = id ? JSON.parse(JSON.stringify(sa.notices.find(n => n.id === id) || {})) : { level: 2, audience: ['all'], status: 'draft', version: B().version }; sa.tab = 'notices'; renderApp(); window.scrollTo(0, 0); };
    window.v10NFromV = function (id) {
        const v = sa.vers.find(x => x.id === id); if (!v) return;
        sa.editN = { title: 'VOCP Learning Space Version ' + v.version, version: v.version, level: 2, audience: v.audience || ['all'], status: 'draft', added: v.added || [], improved: (v.improved || []).concat(v.fixed || []), notes: v.flow || [] };
        sa.tab = 'notices'; renderApp(); window.scrollTo(0, 0);
    };
    window.v10NSave = async function () {
        const g = k => (document.getElementById('v10n-' + k) || {}).value || '', btn = document.getElementById('v10n-save');
        const body = { id: sa.editN.id || '', title: g('title').trim(), version: g('version'), publishAt: fromLocal(g('publishAt')), status: g('status'),
            level: Number((document.querySelector('input[name="v10n-level"]:checked') || {}).value || 2), audience: [...document.querySelectorAll('.v10n-aud:checked')].map(x => x.value),
            added: lines(g('added')), improved: lines(g('improved')), notes: lines(g('notes')), detailUrl: g('detailUrl').trim() };
        if (body.status === 'published' && !isTrial() && !confirm('เผยแพร่ประกาศนี้ถึงผู้ใช้งานจริงตามกลุ่มที่เลือก?')) return;
        btn.disabled = true;
        try { await lmsCall('lmsNoticeSave', body); sa.editN = null; sa.vers = null; toast('บันทึกประกาศแล้ว'); await refreshMyNews(); renderApp(); }
        catch (e) { btn.disabled = false; toast(e.message, 'error'); }
    };
    window.v10NDel = async function (id) {
        if (!confirm('ลบประกาศที่ยังไม่เผยแพร่นี้?')) return;
        try { await lmsCall('lmsNoticeDelete', { id }); sa.vers = null; await refreshMyNews(); renderApp(); } catch (e) { toast(e.message, 'error'); }
    };
    window.v10NDetail = function (id) { sa.detail = id; sa.rows = null; sa.vers = null; renderApp(); setTimeout(() => { const el = document.querySelector('.v10-stats'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 1800); };
})();
