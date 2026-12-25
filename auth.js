// =========================================================================
// บัญชีผู้ใช้และความปลอดภัย (เอกสาร 16.12.69 ครั้งที่ 1)
// ตั้งรหัสผ่านครั้งแรก · ลืมรหัสผ่าน (ลิงก์ทางอีเมล) · ตั้งรหัสใหม่จากลิงก์ · เปลี่ยนรหัสใน Profile · Admin จัดการบัญชี
// ตรวจสิทธิ์และเงื่อนไขรหัสผ่านซ้ำที่เซิร์ฟเวอร์ทุกครั้ง (apps-script/Auth.gs) — หน้าเว็บไม่เก็บรหัสผ่านของใคร
// =========================================================================
const VA_ROLES = { student: 'นักศึกษา', teacher: 'อาจารย์ผู้สอน', ta: 'ผู้ช่วยสอน (TA)', admin: 'ผู้ดูแลระบบ' };
const VA_CODE_LABEL = { student: 'รหัสนักศึกษา', teacher: 'รหัสอาจารย์ (รหัสตอน)', ta: 'ชื่อผู้ใช้ TA', admin: 'ชื่อผู้ใช้' };
const VA_CODE_PH = { student: 'เช่น 01-043', teacher: 'เช่น 003-01', ta: 'ชื่อผู้ใช้ TA', admin: 'ชื่อผู้ใช้' };
const VA_PW_MIN = 8;
let vaFirst = null;      // { info } ระหว่างตั้งรหัสผ่านครั้งแรก
let vaResetToken = '';   // Token จากลิงก์ในอีเมล (เก็บในหน่วยความจำเท่านั้น)
let vaBusy = false;
let vaLastCode = '';

/* ---------------- ส่วนประกอบร่วม ---------------- */
const VA_EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const VA_EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
const VA_LEAF = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 43c-9-7-13-15-11-24 9 0 15 6 11 24Z"/><path d="M24 43c9-7 13-15 11-24-9 0-15 6-11 24Z"/><path d="M24 43V20"/></svg>';

function vaEsc(s) { return escapeHTML(String(s == null ? '' : s)); }
function vaPwField(id, label, ph, auto, extra) {
    return `<div class="va-field">
        <label for="${id}">${label}</label>
        <div class="va-pw">
            <input id="${id}" type="password" placeholder="${vaEsc(ph)}" autocomplete="${auto}" maxlength="64" ${extra || ''}>
            <button type="button" class="va-eye" onclick="vaToggleEye('${id}', this)" aria-label="แสดงรหัสผ่าน" title="แสดง/ซ่อนรหัสผ่าน">${VA_EYE}</button>
        </div>
    </div>`;
}
window.vaToggleEye = function(id, btn) {
    const el = document.getElementById(id);
    if (!el) return;
    const show = el.type === 'password';
    el.type = show ? 'text' : 'password';
    btn.innerHTML = show ? VA_EYE_OFF : VA_EYE;
    btn.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
};

/** ความแข็งแรงของรหัสผ่าน (ตรงกับเงื่อนไขที่เซิร์ฟเวอร์ตรวจ: ≥ 8 ตัว มีตัวอักษรและตัวเลข) */
function vaStrength(pw) {
    pw = String(pw || '');
    const hasLetter = /[A-Za-zก-๏]/.test(pw), hasDigit = /[0-9]/.test(pw);
    const okLen = pw.length >= VA_PW_MIN, okMix = hasLetter && hasDigit;
    let score = 0;
    if (pw.length >= VA_PW_MIN) score++;
    if (pw.length >= 12) score++;
    if (okMix) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw) || /[^A-Za-z0-9ก-๏]/.test(pw)) score++;
    if (!okLen || !okMix || /^(.)\1+$/.test(pw)) score = Math.min(score, 1);
    const lv = [['', ''], ['อ่อน', 'weak'], ['พอใช้', 'fair'], ['ดี', 'good'], ['แข็งแรงมาก', 'strong']][pw ? Math.max(score, 1) : 0];
    return { score: pw ? Math.max(score, 1) : 0, label: lv[0], cls: lv[1], okLen, okMix, valid: okLen && okMix && !/^(.)\1+$/.test(pw) };
}
function vaMeterHTML(prefix) {
    return `<div class="va-meter" aria-live="polite">
        <div class="va-bars"><i></i><i></i><i></i><i></i></div>
        <div class="va-meter-text"><span id="${prefix}-label">ความแข็งแรงของรหัสผ่าน</span></div>
        <ul class="va-rules">
            <li id="${prefix}-r1">อย่างน้อย ${VA_PW_MIN} ตัวอักษร</li>
            <li id="${prefix}-r2">มีทั้งตัวอักษรและตัวเลข</li>
            <li id="${prefix}-r3">พิมพ์ยืนยันตรงกัน</li>
        </ul>
    </div>`;
}
/** อัปเดตแถบความแข็งแรง + เปิดปุ่มบันทึกเมื่อครบเงื่อนไข */
window.vaCheck = function(prefix, newId, confirmId, btnId) {
    const p1 = document.getElementById(newId)?.value || '', p2 = document.getElementById(confirmId)?.value || '';
    const s = vaStrength(p1), match = !!p1 && p1 === p2;
    const box = document.getElementById(prefix + '-label')?.closest('.va-meter');
    if (box) { box.dataset.score = String(s.score); box.className = 'va-meter ' + (s.cls ? 'is-' + s.cls : ''); }
    const lab = document.getElementById(prefix + '-label');
    if (lab) lab.textContent = p1 ? 'ความแข็งแรง: ' + s.label : 'ความแข็งแรงของรหัสผ่าน';
    [['r1', s.okLen], ['r2', s.okMix], ['r3', match]].forEach(([k, v]) => document.getElementById(prefix + '-' + k)?.classList.toggle('is-ok', v));
    const btn = document.getElementById(btnId);
    if (btn && !vaBusy) btn.disabled = !(s.valid && match);
    return s.valid && match;
};

/* ---------------- หน้าต่างเต็มจอ (ไม่ถูก renderApp ล้าง) ---------------- */
function vaOverlay(html) {
    let el = document.getElementById('va-overlay');
    if (!el) {
        el = document.createElement('div');
        el.id = 'va-overlay';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        document.body.appendChild(el);
    }
    el.innerHTML = `<div class="va-card">${html}</div>`;
    el.classList.add('is-open');
    document.body.classList.add('va-lock');
    const f = el.querySelector('input:not([readonly]), button.va-primary');
    if (f) setTimeout(() => f.focus(), 60);
}
function vaCloseOverlay() {
    const el = document.getElementById('va-overlay');
    if (el) { el.classList.remove('is-open'); el.innerHTML = ''; }
    document.body.classList.remove('va-lock');
}
function vaBrand(title, sub) {
    return `<div class="va-brand"><span class="va-leaf">${VA_LEAF}</span><div><div class="va-brand-name">VOCP Learning Space</div><div class="va-brand-tag">พื้นที่แห่งการเรียนรู้และเกื้อกูล</div></div></div>
        <h2 class="va-title">${title}</h2>${sub ? `<p class="va-sub">${sub}</p>` : ''}`;
}
function vaMsg(id) { return `<div id="${id}" class="va-msg" role="alert" hidden></div>`; }
function vaShowMsg(id, text, kind) {
    const el = document.getElementById(id);
    if (!el) return showToast(text, kind === 'ok' ? 'success' : 'error');
    el.hidden = !text; el.textContent = text || ''; el.className = 'va-msg ' + (kind === 'ok' ? 'is-ok' : kind === 'info' ? 'is-info' : 'is-err');
}
function vaMailNote(mail) {
    if (!mail) return '';
    if (mail.sent) return 'ระบบได้ส่งอีเมลแจ้งการเปลี่ยนรหัสผ่านไปที่ ' + (mail.to || 'อีเมลที่ลงทะเบียนไว้') + (mail.mode === 'test' ? ' (โหมดทดสอบ: ฉบับจริงส่งไปที่อีเมลผู้ทดสอบแทน)' : '');
    return mail.error === 'ยังไม่ได้ลงทะเบียนอีเมล' ? 'ยังไม่ได้ลงทะเบียนอีเมล จึงไม่มีอีเมลแจ้งเตือน (ลงทะเบียนได้ที่เมนู เปลี่ยนรหัสผ่าน / อีเมล)' : 'ส่งอีเมลแจ้งเตือนไม่สำเร็จ ระบบแจ้งผู้ดูแลระบบแล้ว';
}

/* =========================================================================
   1–2. เข้าสู่ระบบครั้งแรก: บังคับตั้งรหัสผ่านส่วนตัวก่อนเข้า Dashboard
   ========================================================================= */
window.vaStartFirstLogin = function(d) {
    serverToken = d.token || serverToken;
    try { sessionStorage.setItem(TOKEN_KEY, serverToken); sessionStorage.removeItem(SESSION_AUTH_KEY); } catch (_) {}
    currentSession = null;
    vaFirst = { info: d.firstLogin || {} };
    vaRenderFirstLogin();
};
function vaRenderFirstLogin() {
    const i = vaFirst.info;
    vaOverlay(`
        ${vaBrand('&#127807; ยินดีต้อนรับสู่ VOCP Learning Space', 'เพื่อความเป็นส่วนตัวและความปลอดภัยของข้อมูล กรุณากำหนดรหัสผ่านส่วนตัวก่อนเริ่มใช้งาน')}
        <form class="va-form" onsubmit="vaSubmitFirstLogin(event)" autocomplete="on">
            <div class="va-grid2">
                <div class="va-field"><label for="va-fl-code">${vaEsc(i.roleLabel ? (i.roleLabel === 'นักศึกษา' ? 'รหัสนักศึกษา' : 'รหัสผู้ใช้งาน') : 'รหัสผู้ใช้งาน')}</label><input id="va-fl-code" type="text" value="${vaEsc(i.code)}" readonly autocomplete="username"></div>
                <div class="va-field"><label for="va-fl-name">ชื่อ-นามสกุล</label><input id="va-fl-name" type="text" value="${vaEsc(i.name)}" readonly></div>
            </div>
            ${vaPwField('va-fl-new', 'รหัสผ่านใหม่', 'ตั้งรหัสผ่านใหม่', 'new-password', `oninput="vaCheck('va-fl','va-fl-new','va-fl-confirm','va-fl-btn')"`)}
            ${vaPwField('va-fl-confirm', 'ยืนยันรหัสผ่านใหม่', 'พิมพ์รหัสผ่านใหม่อีกครั้ง', 'new-password', `oninput="vaCheck('va-fl','va-fl-new','va-fl-confirm','va-fl-btn')"`)}
            ${vaMeterHTML('va-fl')}
            ${vaMsg('va-fl-msg')}
            <button id="va-fl-btn" type="submit" class="va-primary" disabled>บันทึกและเริ่มต้นใช้งาน</button>
            <button type="button" class="va-link" onclick="vaCancelFirstLogin()">ออกจากระบบ</button>
        </form>`);
}
window.vaSubmitFirstLogin = async function(e) {
    e.preventDefault();
    if (!vaCheck('va-fl', 'va-fl-new', 'va-fl-confirm', 'va-fl-btn') || vaBusy) return;
    const btn = document.getElementById('va-fl-btn');
    vaBusy = true; btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    try {
        const d = await lmsCall('lmsFirstLoginSet', { newPassword: document.getElementById('va-fl-new').value, confirmPassword: document.getElementById('va-fl-confirm').value });
        serverToken = d.token;
        vaFirst = null;
        vaOverlay(`
            <div class="va-seed"><span class="va-seed-icon">&#127793;</span></div>
            <h2 class="va-title va-center">เมล็ดพันธุ์แห่งการเรียนรู้ได้เริ่มต้นแล้ว</h2>
            <p class="va-sub va-center">ขอให้พื้นที่แห่งนี้เป็นส่วนหนึ่งของการเติบโตภายใน และการเกื้อกูลใจผู้อื่น</p>
            ${d.mail ? `<p class="va-note va-center">${vaEsc(vaMailNote(d.mail))}</p>` : ''}
            <button type="button" class="va-primary" onclick="vaEnterDashboard()">เข้าสู่หน้าหลัก</button>`);
        window.__vaPending = d;
        clearTimeout(window.__vaTimer);
        window.__vaTimer = setTimeout(() => { if (window.__vaPending) vaEnterDashboard(); }, 4500);
    } catch (err) {
        if (err.auth) { vaCloseOverlay(); vaFirst = null; handleAuthExpired(err.message); return; }
        vaShowMsg('va-fl-msg', err.message, 'err');
        btn.textContent = 'บันทึกและเริ่มต้นใช้งาน';
    } finally {
        vaBusy = false;
        if (document.getElementById('va-fl-btn')) vaCheck('va-fl', 'va-fl-new', 'va-fl-confirm', 'va-fl-btn');
    }
};
window.vaEnterDashboard = function() {
    const d = window.__vaPending;
    window.__vaPending = null;
    clearTimeout(window.__vaTimer);
    if (!d) return;
    currentSession = d.session;
    saveSession(currentSession);
    applyServerData(d);
    currentTab = currentSession.role === 'teacher' ? 'teaching' : 'overview';
    vaCloseOverlay();
    renderApp();
    window.scrollTo({ top: 0 });
    showToast(`ยินดีต้อนรับ ${currentSession.displayName}`);
};
window.vaCancelFirstLogin = function() {
    if (serverToken) lmsCall('lmsLogout').catch(() => {});
    vaFirst = null;
    currentSession = null;
    saveSession(null);
    vaCloseOverlay();
    renderApp();
};

/* =========================================================================
   3. ลืมรหัสผ่าน (ใช้ปุ่มเดิมในหน้าเข้าสู่ระบบ)
   ========================================================================= */
window.openForgotPasswordModal = function() {
    const role = VA_ROLES[loginRoleTab] ? loginRoleTab : 'student';
    const pre = role === 'ta' ? (document.getElementById('login-staff-select')?.value || '') : (document.getElementById('login-code')?.value || '');
    vaOverlay(`
        ${vaBrand('ลืมรหัสผ่าน', 'กรอกข้อมูลให้ตรงกับที่ลงทะเบียนไว้ ระบบจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปยังอีเมลของท่าน')}
        <form id="va-fp-form" class="va-form" onsubmit="vaSubmitForgot(event)">
            <div class="va-field"><label for="va-fp-role">ประเภทผู้ใช้งาน</label>
                <select id="va-fp-role" onchange="vaForgotRole(this.value)">${Object.keys(VA_ROLES).map(k => `<option value="${k}" ${k === role ? 'selected' : ''}>${VA_ROLES[k]}</option>`).join('')}</select></div>
            <div class="va-field"><label id="va-fp-code-label" for="va-fp-code">${VA_CODE_LABEL[role]}</label>
                <input id="va-fp-code" type="text" required value="${vaEsc(pre)}" placeholder="${VA_CODE_PH[role]}" autocomplete="username"></div>
            <div class="va-field"><label for="va-fp-email">อีเมลที่ลงทะเบียนไว้</label>
                <input id="va-fp-email" type="email" required placeholder="name@example.com" autocomplete="email" inputmode="email"></div>
            ${vaMsg('va-fp-msg')}
            <button id="va-fp-btn" type="submit" class="va-primary">ส่งลิงก์ตั้งรหัสผ่านใหม่</button>
            <button type="button" class="va-secondary" onclick="vaCloseOverlay()">กลับไปหน้าเข้าสู่ระบบ</button>
            <p class="va-note">หากไม่สามารถเข้าถึงอีเมลที่ลงทะเบียนไว้ กรุณาติดต่อผู้ดูแลระบบ</p>
        </form>`);
};
window.vaForgotRole = function(r) {
    const l = document.getElementById('va-fp-code-label'), c = document.getElementById('va-fp-code');
    if (l) l.textContent = VA_CODE_LABEL[r]; if (c) c.placeholder = VA_CODE_PH[r];
};
window.vaSubmitForgot = async function(e) {
    e.preventDefault();
    if (vaBusy) return;
    const role = document.getElementById('va-fp-role').value, code = document.getElementById('va-fp-code').value.trim(), email = document.getElementById('va-fp-email').value.trim();
    if (!code || !email) return vaShowMsg('va-fp-msg', 'กรุณากรอกรหัสผู้ใช้งานและอีเมล', 'err');
    const btn = document.getElementById('va-fp-btn');
    vaBusy = true; btn.disabled = true; btn.textContent = 'กำลังส่ง…';
    try {
        const d = await lmsCall('lmsForgotPassword', { role, code, email });
        const form = document.getElementById('va-fp-form');
        form.innerHTML = `<div class="va-msg is-ok">${vaEsc(d.message)}</div>
            <button type="button" class="va-primary" onclick="vaCloseOverlay()">กลับไปหน้าเข้าสู่ระบบ</button>
            <p class="va-note">หากไม่สามารถเข้าถึงอีเมลที่ลงทะเบียนไว้ กรุณาติดต่อผู้ดูแลระบบ</p>`;
    } catch (err) {
        vaShowMsg('va-fp-msg', err.message, 'err');
        btn.disabled = false; btn.textContent = 'ส่งลิงก์ตั้งรหัสผ่านใหม่';
    } finally { vaBusy = false; }
};

/* =========================================================================
   4. เปิดลิงก์จากอีเมล (#reset=…) → ตั้งรหัสผ่านใหม่
   ========================================================================= */
/** เรียกตอนเปิดหน้าเว็บ: คืน true ถ้าเป็นลิงก์ตั้งรหัสผ่าน */
let vaResetKind = 'reset';
window.vaHandleResetLink = function() {
    const m = String(location.hash || '').match(/^#reset=([0-9a-f]{64})$/);
    if (!m) return false;
    vaResetToken = m[1];
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { location.hash = ''; } // ไม่ให้ Token ค้างในแถบที่อยู่/ประวัติ
    vaOverlay(`${vaBrand('ตั้งรหัสผ่านใหม่', 'กำลังตรวจสอบลิงก์…')}`);
    lmsCall('lmsResetCheck', { token: vaResetToken }).then(d => {
        if (!d.valid) return vaResetInvalid();
        vaResetKind = d.kind || 'reset';
        vaOverlay(`
            ${d.kind === 'invite' ? vaBrand('เปิดใช้งานบัญชี', 'ยินดีต้อนรับสู่ VOCP Learning Space · ตั้งรหัสผ่านส่วนตัวเพื่อเปิดใช้งานบัญชี ลิงก์นี้ใช้ได้ครั้งเดียว ถึง ' + vaEsc(vaDate(d.expiresAt))) : vaBrand('ตั้งรหัสผ่านใหม่', 'กำหนดรหัสผ่านส่วนตัวใหม่สำหรับบัญชีของท่าน ลิงก์นี้ใช้ได้ครั้งเดียว')}
            <form class="va-form" onsubmit="vaSubmitReset(event)">
                <div class="va-grid2">
                    <div class="va-field"><label for="va-rs-code">รหัสผู้ใช้งาน</label><input id="va-rs-code" type="text" value="${vaEsc(d.code)}" readonly autocomplete="username"></div>
                    <div class="va-field"><label for="va-rs-name">ชื่อ-นามสกุล</label><input id="va-rs-name" type="text" value="${vaEsc(d.name)}" readonly></div>
                </div>
                ${vaPwField('va-rs-new', 'รหัสผ่านใหม่', 'ตั้งรหัสผ่านใหม่', 'new-password', `oninput="vaCheck('va-rs','va-rs-new','va-rs-confirm','va-rs-btn')"`)}
                ${vaPwField('va-rs-confirm', 'ยืนยันรหัสผ่านใหม่', 'พิมพ์รหัสผ่านใหม่อีกครั้ง', 'new-password', `oninput="vaCheck('va-rs','va-rs-new','va-rs-confirm','va-rs-btn')"`)}
                ${vaMeterHTML('va-rs')}
                ${vaMsg('va-rs-msg')}
                <button id="va-rs-btn" type="submit" class="va-primary" disabled>${d.kind === 'invite' ? 'เปิดใช้งานบัญชี' : 'บันทึกรหัสผ่านใหม่'}</button>
                <button type="button" class="va-link" onclick="vaResetToken=''; vaCloseOverlay()">ยกเลิก</button>
                <p class="va-note">เมื่อบันทึกแล้ว ระบบจะออกจากระบบในทุกอุปกรณ์ และส่งอีเมลแจ้งการเปลี่ยนรหัสผ่าน</p>
            </form>`);
    }).catch(err => { vaOverlay(`${vaBrand('ตั้งรหัสผ่านใหม่', '')}<div class="va-msg is-err">${vaEsc(err.message)}</div><button type="button" class="va-secondary" onclick="vaCloseOverlay()">กลับไปหน้าเข้าสู่ระบบ</button>`); });
    return true;
};
window.vaGoLogin = function() {
    vaCloseOverlay();
    const c = document.getElementById('login-code');
    if (c && vaLastCode) { c.value = vaLastCode; document.getElementById('login-pin')?.focus(); }
};
function vaResetInvalid(msg) {
    vaResetToken = '';
    vaOverlay(`${vaBrand('ลิงก์ใช้ไม่ได้', '')}
        <div class="va-msg is-err">${vaEsc(msg || 'ลิงก์นี้หมดอายุ ถูกใช้ไปแล้ว หรือมีการขอลิงก์ใหม่แทน')}</div>
        <button type="button" class="va-primary" onclick="openForgotPasswordModal()">ขอลิงก์ใหม่</button>
        <button type="button" class="va-secondary" onclick="vaCloseOverlay()">กลับไปหน้าเข้าสู่ระบบ</button>`);
}
window.vaSubmitReset = async function(e) {
    e.preventDefault();
    if (!vaCheck('va-rs', 'va-rs-new', 'va-rs-confirm', 'va-rs-btn') || vaBusy) return;
    const btn = document.getElementById('va-rs-btn');
    vaBusy = true; btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    try {
        const d = await lmsCall('lmsResetPassword', { token: vaResetToken, newPassword: document.getElementById('va-rs-new').value, confirmPassword: document.getElementById('va-rs-confirm').value });
        vaResetToken = '';
        if (currentSession) { currentSession = null; saveSession(null); sfReset(); }
        if (VA_ROLES[d.role]) loginRoleTab = d.role;
        renderApp();
        vaOverlay(`
            <div class="va-seed"><span class="va-seed-icon">&#127793;</span></div>
            <h2 class="va-title va-center">${vaResetKind === 'invite' ? 'เปิดใช้งานบัญชีเรียบร้อยแล้ว' : 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว'}</h2>
            <p class="va-sub va-center">กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่ · ระบบได้ออกจากระบบในอุปกรณ์อื่นทั้งหมดแล้ว</p>
            ${d.mail ? `<p class="va-note va-center">${vaEsc(vaMailNote(d.mail))}</p>` : ''}
            <button type="button" class="va-primary" onclick="vaGoLogin()">ไปหน้าเข้าสู่ระบบ</button>`);
        vaLastCode = String(d.code || '');
    } catch (err) {
        if (/หมดอายุ|ถูกใช้ไปแล้ว/.test(err.message)) return vaResetInvalid(err.message);
        vaShowMsg('va-rs-msg', err.message, 'err');
        btn.textContent = 'บันทึกรหัสผ่านใหม่';
    } finally {
        vaBusy = false;
        if (document.getElementById('va-rs-btn')) vaCheck('va-rs', 'va-rs-new', 'va-rs-confirm', 'va-rs-btn');
    }
};

/* =========================================================================
   6. เปลี่ยนรหัสผ่านใน Profile (ทุกบทบาท) + อีเมลสำหรับกู้รหัสผ่าน
   ========================================================================= */
window.openChangePasswordModal = function() {
    if (!currentSession) return;
    const backdrop = document.getElementById('modal-backdrop'), titleEl = document.getElementById('modal-title'), bodyEl = document.getElementById('modal-body');
    if (!backdrop || !titleEl || !bodyEl) return;
    titleEl.textContent = 'เปลี่ยนรหัสผ่าน / อีเมลของฉัน';
    bodyEl.innerHTML = `
        <form class="va-form va-in-modal" onsubmit="vaSubmitChange(event)">
            <div class="va-who"><b>${vaEsc(currentSession.displayName)}</b><span>${vaEsc(currentSession.subtitle || '')}</span></div>
            <input type="text" value="${vaEsc(currentSession.username || '')}" autocomplete="username" hidden readonly>
            ${vaPwField('va-cp-old', 'รหัสผ่านปัจจุบัน', 'กรอกรหัสผ่านปัจจุบัน', 'current-password', 'required')}
            ${vaPwField('va-cp-new', 'รหัสผ่านใหม่', 'ตั้งรหัสผ่านใหม่', 'new-password', `oninput="vaCheck('va-cp','va-cp-new','va-cp-confirm','va-cp-btn')"`)}
            ${vaPwField('va-cp-confirm', 'ยืนยันรหัสผ่านใหม่', 'พิมพ์รหัสผ่านใหม่อีกครั้ง', 'new-password', `oninput="vaCheck('va-cp','va-cp-new','va-cp-confirm','va-cp-btn')"`)}
            ${vaMeterHTML('va-cp')}
            ${vaMsg('va-cp-msg')}
            <div class="va-actions">
                <button type="button" class="va-secondary" onclick="closeModal()">ยกเลิก</button>
                <button id="va-cp-btn" type="submit" class="va-primary" disabled>บันทึกรหัสผ่านใหม่</button>
            </div>
            <p class="va-note">เมื่อเปลี่ยนรหัสผ่าน ระบบจะออกจากระบบในอุปกรณ์อื่นทั้งหมด และส่งอีเมลแจ้งเตือนไปที่อีเมลที่ลงทะเบียนไว้</p>
        </form>
        <div class="va-email-box">
            <label for="cp-email">อีเมลสำหรับกู้รหัสผ่าน</label>
            <p>หากลืมรหัสผ่าน กด "ลืมรหัสผ่าน?" ที่หน้าเข้าสู่ระบบ ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลนี้</p>
            <div class="va-row">
                <input id="cp-email" type="email" value="${vaEsc(appData.myEmail || '')}" placeholder="name@example.com" autocomplete="email" inputmode="email">
                <button type="button" class="va-primary va-sm" onclick="saveMyEmail()">บันทึกอีเมล</button>
            </div>
        </div>`;
    backdrop.classList.remove('hidden');
    backdrop.classList.add('flex');
};
window.vaSubmitChange = async function(e) {
    e.preventDefault();
    if (!vaCheck('va-cp', 'va-cp-new', 'va-cp-confirm', 'va-cp-btn') || vaBusy) return;
    const oldPassword = document.getElementById('va-cp-old').value;
    if (!oldPassword) return vaShowMsg('va-cp-msg', 'กรุณากรอกรหัสผ่านปัจจุบัน', 'err');
    const btn = document.getElementById('va-cp-btn');
    vaBusy = true; btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    try {
        const d = await lmsCall('lmsChangePassword', { oldPassword, newPassword: document.getElementById('va-cp-new').value, confirmPassword: document.getElementById('va-cp-confirm').value });
        serverToken = d.token;
        currentSession = d.session;
        saveSession(currentSession);
        applyServerData(d);
        closeModal();
        renderApp();
        showToast('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว · ออกจากระบบในอุปกรณ์อื่นแล้ว');
        if (d.mail) setTimeout(() => showToast(vaMailNote(d.mail), d.mail.sent ? 'info' : 'error'), 900);
    } catch (err) {
        if (err.auth) { closeModal(); handleAuthExpired(err.message); return; }
        vaShowMsg('va-cp-msg', err.message, 'err');
        btn.textContent = 'บันทึกรหัสผ่านใหม่';
    } finally {
        vaBusy = false;
        if (document.getElementById('va-cp-btn')) vaCheck('va-cp', 'va-cp-new', 'va-cp-confirm', 'va-cp-btn');
    }
};

/* =========================================================================
   5. Admin: จัดการบัญชีผู้ใช้งาน
   ========================================================================= */
const vaAcct = { loaded: false, loading: false, rows: [], summary: null, invite: null, mail: null, q: '', role: '', batch: '', status: '', inv: '', err: '' };
/** 18b3: สถานะ Welcome Email / การเปิดใช้งานบัญชี */
const VA_INVITE = {
    notSent: ['📭', 'ยังไม่ส่ง', 'va-b-gray'], sent: ['📨', 'ส่งแล้ว รอเปิดบัญชี', 'va-b-amber'], expired: ['⌛', 'ลิงก์หมดอายุ/ถูกยกเลิก', 'va-b-gray'],
    failed: ['⚠️', 'ส่งไม่สำเร็จ', 'va-b-red'], activated: ['✅', 'เปิดใช้งานแล้ว', 'va-b-green']
};
const VA_STATUS = {
    all: ['👥', 'ผู้ใช้งานทั้งหมด', ''],
    changed: ['🟢', 'เข้าสู่ระบบและเปลี่ยนรหัสผ่านแล้ว', 'changed'],
    pending: ['🟡', 'ยืนยันรหัสชั่วคราวแล้ว แต่ยังไม่เปลี่ยนรหัสผ่าน', 'pending'],
    never: ['⚪', 'ยังไม่เคยเข้าสู่ระบบ (ยังไม่มีรหัสผ่านส่วนตัว)', 'never'],
    suspended: ['🔴', 'ถูกระงับการใช้งาน', 'suspended']
};
function vaDate(v) {
    if (!v) return '–';
    const d = new Date(v);
    return isNaN(d) ? '–' : d.toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function vaRowState(r) { return r.status === 'suspended' ? 'suspended' : r.pwState; }
function vaFiltered() {
    const q = vaAcct.q.trim().toLowerCase();
    return vaAcct.rows.filter(r => (!vaAcct.role || r.role === vaAcct.role) && (!vaAcct.batch || r.batch === vaAcct.batch)
        && (!vaAcct.status || vaRowState(r) === vaAcct.status) && (!vaAcct.inv || r.inviteState === vaAcct.inv)
        && (!q || String(r.code).toLowerCase().includes(q) || String(r.name).toLowerCase().includes(q) || String(r.email || '').toLowerCase().includes(q)));
}
async function vaLoadAccounts(silent) {
    if (vaAcct.loading) return;
    vaAcct.loading = true;
    if (!silent) vaRenderAccounts();
    try {
        const d = await lmsCall('lmsAccounts');
        Object.assign(vaAcct, { loaded: true, rows: d.rows, summary: d.summary, invite: d.invite || null, mail: d.mail, err: '' });
    } catch (e) {
        if (e.auth) { vaAcct.loading = false; handleAuthExpired(e.message); return; }
        vaAcct.err = e.message;
    }
    vaAcct.loading = false;
    vaRenderAccounts();
}
function vaApply(d) { if (d && d.rows) Object.assign(vaAcct, { rows: d.rows, summary: d.summary, invite: d.invite || vaAcct.invite, mail: d.mail || vaAcct.mail }); vaRenderAccounts(); }
function vaRenderAccounts() { const el = document.getElementById('va-acct'); if (el) el.innerHTML = vaAccountsHTML(); }

/** แทนที่ส่วนรหัสผ่านเดิม — Admin เห็นสถานะเท่านั้น ไม่เห็นและเรียกคืนรหัสผ่านของใครได้ */
function renderPasswordManagementSection(role) {
    if (role !== 'admin') return '';
    if (!vaAcct.loaded && !vaAcct.loading && !vaAcct.err) setTimeout(() => vaLoadAccounts(true), 0);
    return `<div id="va-acct">${vaAccountsHTML()}</div>`;
}
function vaMailBar() {
    const m = vaAcct.mail;
    if (!m) return '';
    const mode = { test: 'โหมดทดสอบ (ส่งไปที่ผู้ทดสอบ ' + (m.testRecipient || 'ยังไม่ได้ตั้ง') + ' แทนผู้รับจริง)', live: 'ใช้งานจริง (ส่งถึงผู้รับจริง)', off: 'ปิดการส่งอีเมล' }[m.mode] || m.mode;
    return `<div class="va-mailbar ${m.ready ? 'is-ok' : 'is-err'}">
        <div><b>${m.ready ? '✅ ระบบอีเมลพร้อมส่ง' : '⛔ ระบบอีเมลยังส่งไม่ได้'}</b> · ผู้ส่ง ${vaEsc(m.sender)} (${vaEsc(m.name || '')}) · โควตาวันนี้เหลือ ${Number(m.quota) || 0} ฉบับ</div>
        <div>สถานะ: ${vaEsc(mode)}</div>
        ${m.ready ? '' : `<div class="va-mailerr">สาเหตุ: ${vaEsc(m.reason)}</div>`}
        ${m.lastError ? `<div class="va-mailerr">ข้อผิดพลาดล่าสุด (${vaEsc(vaDate(m.lastErrorAt))}): ${vaEsc(m.lastError)}</div>` : ''}
        <button type="button" class="va-chip" onclick="vaMailTest(this)">✉️ ทดสอบส่งอีเมล</button>
    </div>`;
}
function vaAccountsHTML() {
    const sum = vaAcct.summary;
    const head = `<div class="va-acct-head">
        <div><h3>จัดการบัญชีผู้ใช้งาน</h3><p>สถานะการเข้าสู่ระบบและรหัสผ่านของทุกบทบาท · ผู้ดูแลระบบไม่สามารถดูหรือเรียกคืนรหัสผ่านส่วนตัวของผู้ใช้งานได้</p></div>
        <div class="va-head-actions">
            <button type="button" class="va-chip" onclick="vaLoadAccounts()">↻ โหลดใหม่</button>
            <button type="button" class="va-chip" onclick="vaExport(this)">⬇️ ส่งออก Excel</button>
            <button type="button" class="va-chip" onclick="vaShowAudit()">📜 Audit Log</button>
        </div></div>`;
    if (vaAcct.err) return head + `<div class="va-msg is-err">${vaEsc(vaAcct.err)}</div><button type="button" class="va-chip" onclick="vaAcct.err='';vaLoadAccounts()">ลองอีกครั้ง</button>`;
    if (!vaAcct.loaded) return head + `<div class="va-loading">กำลังโหลดรายชื่อบัญชีผู้ใช้…</div>`;
    const rows = vaFiltered();
    const cards = Object.keys(VA_STATUS).map(k => {
        const [ic, label, val] = VA_STATUS[k];
        return `<button type="button" class="va-card-stat ${vaAcct.status === val ? 'is-active' : ''} va-st-${k}" onclick="vaSetFilter('status', '${val}')" aria-pressed="${vaAcct.status === val}">
            <span class="va-stat-ic">${ic}</span><span class="va-stat-n">${sum[k] || 0}</span><span class="va-stat-l">${label}</span></button>`;
    }).join('');
    const batches = [...new Set(vaAcct.rows.map(r => r.batch).filter(b => b && b !== '-'))];
    const stLabel = r => r.status === 'suspended' ? '<span class="va-badge va-b-red">🔴 ระงับ</span>' : '<span class="va-badge va-b-green">ใช้งาน</span>';
    const pwLabel = r => ({ changed: '<span class="va-badge va-b-green">🟢 เปลี่ยนแล้ว</span>', pending: '<span class="va-badge va-b-amber">🟡 รอเปลี่ยน</span>', never: '<span class="va-badge va-b-gray">⚪ ยังไม่เข้าสู่ระบบ</span>' }[r.pwState] || '')
        + (r.tempExp ? `<span class="va-sub-badge">มีรหัสชั่วคราวถึง ${vaEsc(vaDate(r.tempExp))}</span>` : '') + (r.resetPending ? '<span class="va-sub-badge">ส่งลิงก์แล้ว (ยังไม่ใช้)</span>' : '');
    const idq = r => vaEsc(String(r.id).replace(/'/g, ''));
    const self = r => currentSession && r.id === currentSession.userId;
    return head + vaMailBar() + `
        <div class="va-stats">${cards}</div>
        ${vaInviteBar()}
        <div class="va-filters">
            <input id="va-q" type="search" value="${vaEsc(vaAcct.q)}" placeholder="ค้นหาชื่อ รหัส หรืออีเมล…" oninput="vaSetFilter('q', this.value, true)" aria-label="ค้นหา">
            <select onchange="vaSetFilter('role', this.value)" aria-label="บทบาท"><option value="">ทุกบทบาท</option>${Object.keys(VA_ROLES).map(k => `<option value="${k}" ${vaAcct.role === k ? 'selected' : ''}>${VA_ROLES[k]}</option>`).join('')}</select>
            <select onchange="vaSetFilter('batch', this.value)" aria-label="รุ่น"><option value="">ทุกรุ่น</option>${batches.map(b => `<option ${vaAcct.batch === b ? 'selected' : ''}>${vaEsc(b)}</option>`).join('')}</select>
            <select onchange="vaSetFilter('status', this.value)" aria-label="สถานะ"><option value="">ทุกสถานะ</option>${['changed', 'pending', 'never', 'suspended'].map(k => `<option value="${k}" ${vaAcct.status === k ? 'selected' : ''}>${VA_STATUS[k][0]} ${VA_STATUS[k][1]}</option>`).join('')}</select>
        </div>
        <div class="va-count">แสดง ${rows.length} จาก ${vaAcct.rows.length} บัญชี
            ${vaBulkTargets().length ? `<button type="button" class="va-chip va-bulk" onclick="vaBulkAsk()">✉️ ส่งลิงก์ตั้งรหัสผ่านให้ผู้ที่ยังไม่มีรหัสส่วนตัวในรายการนี้ (${vaBulkTargets().length} คนที่มีอีเมล)</button>` : ''}</div>
        <div class="va-table-wrap"><table class="va-table">
            <thead><tr><th>รหัส</th><th>ชื่อ-นามสกุล</th><th>บทบาท</th><th>อีเมล</th><th>สถานะบัญชี</th><th>สถานะการเปลี่ยนรหัสผ่าน</th><th>Welcome Email</th><th>เข้าสู่ระบบครั้งแรก</th><th>เข้าสู่ระบบล่าสุด</th><th>เปลี่ยนรหัสผ่านล่าสุด</th><th>จัดการ</th></tr></thead>
            <tbody>${rows.length ? rows.map(r => `<tr>
                <td data-label="รหัส"><code>${vaEsc(r.code)}</code></td>
                <td data-label="ชื่อ"><b>${vaEsc(r.name)}</b></td>
                <td data-label="บทบาท">${vaEsc(r.roleLabel)}${r.director ? ' <span class="va-badge va-b-green">ผู้อำนวยการหลักสูตร</span>' : ''}</td>
                <td data-label="อีเมล" class="va-email">${r.email ? vaEsc(r.email) : '<span class="va-muted">ยังไม่ลงทะเบียน</span>'}${r.role !== 'admin' ? ` <button type="button" class="va-mini" onclick="vaEditEmail('${idq(r)}')" title="แก้ไขอีเมล">✏️</button>` : ''}</td>
                <td data-label="สถานะบัญชี">${stLabel(r)}</td>
                <td data-label="รหัสผ่าน">${pwLabel(r)}</td>
                <td data-label="Welcome Email">${vaInviteCell(r)}</td>
                <td data-label="เข้าครั้งแรก">${vaDate(r.firstLoginAt)}</td>
                <td data-label="เข้าล่าสุด">${vaDate(r.lastLoginAt)}</td>
                <td data-label="เปลี่ยนรหัสล่าสุด">${vaDate(r.pwChangedAt)}</td>
                <td data-label="จัดการ" class="va-acts">${r.status === 'suspended'
                    ? `<button type="button" class="va-mini va-ok" onclick="vaAction('enable','${idq(r)}')">✅ เปิดใช้งาน</button>`
                    : `<button type="button" class="va-mini" onclick="vaAction('sendReset','${idq(r)}')" ${r.email ? '' : 'disabled title="ยังไม่ได้ลงทะเบียนอีเมล"'}>✉️ ส่งลิงก์ตั้งรหัสผ่าน</button>
                       ${r.inviteState !== 'activated' ? `<button type="button" class="va-mini va-ok" onclick="vaAction('sendInvite','${idq(r)}')" ${r.email ? '' : 'disabled title="ยังไม่ได้ลงทะเบียนอีเมล"'}>💌 ${r.inviteSentAt ? 'ส่ง Welcome ใหม่' : 'ส่ง Welcome Email'}</button>` : ''}
                       ${r.linkKind ? `<button type="button" class="va-mini" onclick="vaAction('revokeLink','${idq(r)}')">🚫 ยกเลิกลิงก์</button>` : ''}
                       <button type="button" class="va-mini" onclick="vaAction('issueTemp','${idq(r)}')">🔑 รหัสชั่วคราว</button>
                       ${r.role === 'teacher' ? `<button type="button" class="va-mini" onclick="vaAction('${r.director ? 'directorOff' : 'directorOn'}','${idq(r)}')">${r.director ? 'ยกเลิกสิทธิ์ผู้อำนวยการ' : 'แต่งตั้งผู้อำนวยการ'}</button>` : ''}
                       ${self(r) ? '' : `<button type="button" class="va-mini va-danger" onclick="vaAction('suspend','${idq(r)}')">⛔ ระงับ</button>`}`}</td>
            </tr>`).join('') : '<tr><td colspan="11" class="va-empty">ไม่พบบัญชีที่ตรงกับเงื่อนไข</td></tr>'}</tbody>
        </table></div>
        ${vaStaffForms()}`;
}
function vaInviteCell(r) {
    const [ic, label, cls] = VA_INVITE[r.inviteState] || VA_INVITE.notSent;
    let sub = '';
    if (r.inviteState === 'sent' && r.linkExp) sub = `ลิงก์ใช้ได้ถึง ${vaEsc(vaDate(r.linkExp))}`;
    else if (r.inviteState === 'failed') sub = vaEsc(r.inviteError || '');
    else if (r.inviteState === 'activated' && r.activatedAt) sub = `เปิดเมื่อ ${vaEsc(vaDate(r.activatedAt))}`;
    if (r.inviteSentAt && r.inviteState !== 'activated') sub += `${sub ? '<br>' : ''}ส่งล่าสุด ${vaEsc(vaDate(r.inviteSentAt))}${r.inviteCount > 1 ? ` (ครั้งที่ ${r.inviteCount})` : ''}`;
    return `<span class="va-badge ${cls}">${ic} ${label}</span>${sub ? `<span class="va-sub-badge">${sub}</span>` : ''}`;
}
function vaInviteBar() {
    const inv = vaAcct.invite;
    if (!inv) return '';
    const chips = Object.keys(VA_INVITE).map(k => `<button type="button" class="va-chip ${vaAcct.inv === k ? 'is-active' : ''}" onclick="vaSetFilter('inv', vaAcct.inv === '${k}' ? '' : '${k}')" aria-pressed="${vaAcct.inv === k}">${VA_INVITE[k][0]} ${VA_INVITE[k][1]} <b>${inv[k] || 0}</b></button>`).join(' ');
    const n = vaInviteTargets().length;
    return `<div class="va-mailbar is-ok va-invitebar"><div><b>💌 Welcome Email / การเปิดใช้งานบัญชี</b> · ลิงก์เปิดบัญชีใช้ได้ 24 ชม. ครั้งเดียว · ไม่ส่งรหัสผ่านทางอีเมล · ส่งใหม่ = ลิงก์เดิมใช้ไม่ได้</div>
        <div class="va-inv-chips">${chips}</div>
        ${n ? `<div><button type="button" class="va-chip va-bulk" onclick="vaInviteAsk()">💌 ส่ง Welcome Email ให้ผู้ที่ยังไม่ได้รับ (${n} คนในรายการที่กรอง)</button></div>` : ''}</div>`;
}
/** ส่ง Welcome ได้: ใช้งานอยู่ มีอีเมล ยังไม่เปิดบัญชี และยังไม่มีลิงก์เปิดบัญชีที่ใช้ได้ */
function vaInviteTargets() { return vaFiltered().filter(r => r.status !== 'suspended' && r.email && r.role !== 'admin' && ['notSent', 'failed', 'expired'].includes(r.inviteState)); }
window.vaInviteAsk = function() {
    const t = vaInviteTargets(), m = vaAcct.mail || {};
    vaModal('ส่ง Welcome Email หลายคน', `<div class="va-form va-in-modal">
        <p>ส่งอีเมลต้อนรับพร้อมลิงก์เปิดใช้งานบัญชี (24 ชั่วโมง ครั้งเดียว) ให้ <b>${t.length} คน</b> (ครั้งละไม่เกิน 25 คน) · ข้ามผู้ที่เปิดบัญชีแล้วและผู้ที่มีลิงก์ที่ยังใช้ได้</p>
        <p class="va-note">${m.mode === 'test' ? '🧪 โหมดทดสอบ: ทุกฉบับจะไปที่อีเมลผู้ทดสอบแทนผู้รับจริง' : m.mode === 'off' ? 'โหมดปิดส่งอีเมล: สร้างลิงก์แต่ไม่ได้ส่งจริง' : '📨 ส่งจริงถึงผู้ใช้แต่ละคน'} · โควตาวันนี้เหลือ ${vaEsc(m.quota)}</p>
        ${vaMsg('va-act-msg')}
        <div class="va-actions"><button type="button" class="va-secondary" onclick="closeModal()">ยกเลิก</button>
        <button id="va-act-btn" type="button" class="va-primary" onclick="vaInviteSend()">ส่ง ${Math.min(t.length, 25)} คน</button></div></div>`);
};
window.vaInviteSend = async function() {
    const btn = document.getElementById('va-act-btn');
    if (btn && btn.disabled) return;
    const ids = vaInviteTargets().slice(0, 25).map(r => r.id);
    if (btn) { btn.disabled = true; btn.textContent = 'กำลังส่ง…'; }
    try {
        const d = await lmsCall('lmsAccountBulk', { userIds: ids, kind: 'invite' });
        vaApply(d);
        const okN = d.results.filter(x => x.ok).length, bad = d.results.filter(x => !x.ok);
        vaModal('ผลการส่ง Welcome Email', `<div class="va-form va-in-modal"><p>ส่งสำเร็จ <b>${okN}</b> คน${bad.length ? ` · ไม่ได้ส่ง ${bad.length} คน` : ''}</p>
            ${bad.length ? `<ul class="va-note">${bad.map(x => `<li>${vaEsc(x.code)} — ${vaEsc(x.why)}</li>`).join('')}</ul>` : ''}
            <div class="va-actions"><button type="button" class="va-primary" onclick="closeModal()">ปิด</button></div></div>`);
    } catch (e) {
        if (e.auth) { closeModal(); handleAuthExpired(e.message); return; }
        vaShowMsg('va-act-msg', e.message, 'err');
        if (btn) { btn.disabled = false; btn.textContent = 'ลองอีกครั้ง'; }
    }
};
/** ผู้ที่ส่งลิงก์ได้: อยู่ในรายการที่กรอง ใช้งานอยู่ มีอีเมล ยังไม่มีรหัสส่วนตัว */
function vaBulkTargets() { return vaFiltered().filter(r => r.status !== 'suspended' && r.email && r.pwState !== 'changed'); }
window.vaBulkAsk = function() {
    const t = vaBulkTargets(), m = vaAcct.mail || {};
    const noEmail = vaFiltered().filter(r => r.status !== 'suspended' && !r.email && r.pwState !== 'changed').length;
    vaModal('ส่งลิงก์ตั้งรหัสผ่านหลายคน', `<div class="va-form va-in-modal">
        <p>ระบบจะส่งลิงก์ตั้งรหัสผ่าน (ใช้ได้ 30 นาที ครั้งเดียว) ไปที่อีเมลที่ลงทะเบียนไว้ของ <b>${t.length} คน</b> ในรายการที่กรองอยู่ ซึ่งยังไม่มีรหัสผ่านส่วนตัว (ส่งครั้งละไม่เกิน 25 คน)</p>
        <p class="va-note">${m.mode === 'test' ? '🧪 โหมดทดสอบ: ทุกฉบับจะไปที่อีเมลผู้ทดสอบแทนผู้รับจริง' : m.mode === 'off' ? 'โหมดปิดส่งอีเมล: จะไม่ส่งจริง' : '⚠️ โหมดใช้งานจริง: ส่งถึงผู้ใช้จริง'} · โควตาวันนี้เหลือ ${Number(m.quota) || 0} ฉบับ</p>
        ${noEmail ? `<p class="va-warn">มีอีก ${noEmail} คนที่ยังไม่มีอีเมล — ใช้ "🔑 รหัสชั่วคราว" รายบุคคลแทน</p>` : ''}
        ${vaMsg('va-act-msg')}
        <div class="va-actions"><button type="button" class="va-secondary" onclick="closeModal()">ยกเลิก</button>
        <button id="va-act-btn" type="button" class="va-primary" onclick="vaBulkSend()">ส่งลิงก์ ${Math.min(t.length, 25)} คน</button></div></div>`);
};
window.vaBulkSend = async function() {
    const btn = document.getElementById('va-act-btn');
    const ids = vaBulkTargets().slice(0, 25).map(r => r.id);
    if (btn) { btn.disabled = true; btn.textContent = 'กำลังส่ง…'; }
    try {
        const d = await lmsCall('lmsAccountBulk', { userIds: ids });
        vaApply(d);
        const okN = d.results.filter(x => x.ok).length, bad = d.results.filter(x => !x.ok);
        vaModal('ผลการส่งลิงก์', `<div class="va-form va-in-modal"><p>ส่งสำเร็จ <b>${okN}</b> คน${bad.length ? ` · ไม่ได้ส่ง ${bad.length} คน` : ''}</p>
            ${bad.length ? `<ul class="va-note">${bad.map(x => `<li>${vaEsc(x.code)} — ${vaEsc(x.why)}</li>`).join('')}</ul>` : ''}
            <div class="va-actions"><button type="button" class="va-primary" onclick="closeModal()">ปิด</button></div></div>`);
    } catch (e) {
        if (e.auth) { closeModal(); handleAuthExpired(e.message); return; }
        vaShowMsg('va-act-msg', e.message, 'err');
        if (btn) { btn.disabled = false; btn.textContent = 'ลองอีกครั้ง'; }
    }
};
function vaStaffForms() {
    return `<div class="va-add">
        <div class="va-add-title">เพิ่มบัญชีอาจารย์ผู้สอน / ผู้ช่วยสอน (TA)</div>
        <p class="va-note">บัญชีใหม่ยังไม่มีรหัสผ่าน — หลังเพิ่มแล้ว กด "🔑 รหัสชั่วคราว" หรือ "✉️ ส่งลิงก์ตั้งรหัสผ่าน" ในตารางด้านบน</p>
        <form onsubmit="addStaffAccountEntry(event, 'teacher')" class="va-add-row">
            <input id="new-teacher-name" type="text" placeholder="ชื่อ-ตำแหน่งอาจารย์" required>
            <input id="new-teacher-user" type="text" placeholder="รหัสตอน เช่น 001-01, 004-02" required>
            <button type="submit" class="va-primary va-sm">+ เพิ่มอาจารย์</button>
        </form>
        <form onsubmit="addStaffAccountEntry(event, 'ta')" class="va-add-row">
            <input id="new-ta-name" type="text" placeholder="ชื่อผู้ช่วยสอน (TA)" required>
            <input id="new-ta-user" type="text" placeholder="ชื่อผู้ใช้ (Username)" required>
            <button type="submit" class="va-primary va-sm">+ เพิ่ม TA</button>
        </form>
    </div>`;
}
window.vaSetFilter = function(k, v, keepFocus) {
    vaAcct[k] = v;
    vaRenderAccounts();
    if (keepFocus) { const el = document.getElementById('va-q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
};

function vaModal(title, html) {
    const backdrop = document.getElementById('modal-backdrop'), titleEl = document.getElementById('modal-title'), bodyEl = document.getElementById('modal-body');
    titleEl.textContent = title; bodyEl.innerHTML = html;
    backdrop.classList.remove('hidden'); backdrop.classList.add('flex');
}
const VA_ACTION_TEXT = {
    sendInvite: ['ส่ง Welcome Email', 'ระบบจะส่งอีเมลต้อนรับพร้อมลิงก์เปิดใช้งานบัญชี (ใช้ได้ 24 ชั่วโมง ครั้งเดียว · ไม่มีรหัสผ่านในอีเมล · ถ้าเคยส่งแล้ว ลิงก์เดิมจะใช้ไม่ได้ทันที) ไปที่อีเมลที่ลงทะเบียนของ', 'ส่ง Welcome Email'],
    revokeLink: ['ยกเลิกลิงก์', 'ลิงก์เปิดบัญชีหรือตั้งรหัสผ่านที่ยังไม่ได้ใช้ของผู้ใช้นี้จะใช้ไม่ได้ทันที:', 'ยกเลิกลิงก์'],
    sendReset: ['ส่งลิงก์ตั้งรหัสผ่านใหม่', 'ระบบจะส่งลิงก์ (ใช้ได้ 30 นาที ครั้งเดียว) ไปที่อีเมลที่ลงทะเบียนไว้ของ', 'ส่งลิงก์'],
    issueTemp: ['ออกรหัสผ่านชั่วคราว', 'ระบบจะสร้างรหัสผ่านชั่วคราว (ใช้ได้ 72 ชั่วโมง ครั้งเดียว) ให้ผู้ใช้ตั้งรหัสผ่านส่วนตัวเมื่อเข้าสู่ระบบ สำหรับ', 'สร้างรหัสชั่วคราว'],
    suspend: ['ระงับการใช้งานบัญชี', 'ผู้ใช้จะเข้าสู่ระบบไม่ได้ และถูกออกจากระบบในทุกอุปกรณ์ทันที:', 'ระงับบัญชี'],
    directorOn: ['แต่งตั้งผู้อำนวยการหลักสูตร', 'เห็นภาพรวมและให้ความเห็นได้ทุกวิชา แต่แก้คะแนนวิชาอื่นหรือจัดการบัญชีไม่ได้ · มีได้ครั้งละ 1 ท่าน หากมีผู้อำนวยการอยู่แล้ว สิทธิ์ของท่านเดิมจะสิ้นสุด · แต่งตั้ง', 'แต่งตั้ง'],
    directorOff: ['ยกเลิกสิทธิ์ผู้อำนวยการหลักสูตร', 'ยังใช้งานเป็นอาจารย์ผู้สอนได้ตามเดิม ความเห็นที่เคยให้ไว้ยังอยู่ · ยกเลิกสิทธิ์ของ', 'ยกเลิกสิทธิ์'],
    enable: ['เปิดใช้งานบัญชี', 'ผู้ใช้จะกลับมาเข้าสู่ระบบได้ด้วยรหัสผ่านเดิม:', 'เปิดใช้งาน']
};
window.vaAction = function(op, id) {
    const r = vaAcct.rows.find(x => String(x.id).replace(/'/g, '') === id);
    if (!r) return;
    const [title, text, btn] = VA_ACTION_TEXT[op];
    vaModal(title, `<div class="va-form va-in-modal">
        <p>${text} <b>${vaEsc(r.name)}</b> (${vaEsc(r.code)})${op === 'sendReset' || op === 'sendInvite' ? ` — <b>${vaEsc(r.email)}</b>` : ''}</p>
        ${op === 'sendInvite' && vaAcct.mail ? `<p class="va-note">${vaAcct.mail.mode === 'test' ? '🧪 โหมดทดสอบ: อีเมลจะไปที่ผู้ทดสอบแทนผู้รับจริง' : vaAcct.mail.mode === 'off' ? 'โหมดปิดส่งอีเมล: บันทึกลิงก์แต่ไม่ได้ส่งจริง' : '📨 ส่งจริงถึงผู้ใช้'} · โควตาวันนี้เหลือ ${vaEsc(vaAcct.mail.quota)}</p>` : ''}
        ${op === 'issueTemp' ? '<p class="va-note">รหัสผ่านส่วนตัวที่ผู้ใช้ตั้งไว้แล้วยังใช้ได้ตามเดิม · รหัสชั่วคราวสุ่มเฉพาะคนนี้ แสดงให้เห็นเพียงครั้งเดียว ไม่ส่งทางอีเมล</p>' : ''}
        ${vaMsg('va-act-msg')}
        <div class="va-actions"><button type="button" class="va-secondary" onclick="closeModal()">ยกเลิก</button>
        <button id="va-act-btn" type="button" class="va-primary ${op === 'suspend' ? 'va-danger-bg' : ''}" onclick="vaDoAction('${op}','${id}')">${btn}</button></div></div>`);
};
window.vaDoAction = async function(op, id) {
    const r = vaAcct.rows.find(x => String(x.id).replace(/'/g, '') === id);
    const btn = document.getElementById('va-act-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'กำลังดำเนินการ…'; }
    try {
        const d = /^director/.test(op) ? await lmsCall('lmsDirectorSet', { userId: r.id, on: op === 'directorOn' }) : await lmsCall('lmsAccountAction', { op, userId: r.id });
        vaApply(d);
        if (op === 'issueTemp') {
            vaModal('รหัสผ่านชั่วคราว', `<div class="va-form va-in-modal">
                <p>แจ้งข้อมูลนี้ให้ <b>${vaEsc(d.name)}</b> ทางช่องทางที่ปลอดภัย (ไม่ส่งทางอีเมลกลุ่ม)</p>
                <div class="va-temp"><div><span>รหัสผู้ใช้งาน</span><b>${vaEsc(d.code)}</b></div><div><span>รหัสผ่านชั่วคราว</span><b id="va-temp-val" class="va-temp-pw">${vaEsc(d.temp)}</b></div>
                <div><span>ใช้ได้ถึง</span><b>${vaEsc(vaDate(d.tempExp))} · ใช้ได้ครั้งเดียว</b></div></div>
                <p class="va-warn">⚠️ รหัสนี้จะแสดงเพียงครั้งเดียว เมื่อปิดหน้าต่างแล้วจะดูอีกไม่ได้ (ระบบเก็บเฉพาะค่าแฮช) · ผู้ใช้ต้องตั้งรหัสผ่านส่วนตัวทันทีที่เข้าสู่ระบบ</p>
                <div class="va-actions"><button type="button" class="va-secondary" onclick="vaCopyTemp(this)">คัดลอก</button><button type="button" class="va-primary" onclick="closeModal()">ปิด</button></div></div>`);
        } else {
            closeModal();
            const msg = op === 'directorOn' ? 'แต่งตั้งผู้อำนวยการหลักสูตรแล้ว' : op === 'directorOff' ? 'ยกเลิกสิทธิ์ผู้อำนวยการแล้ว' : op === 'sendInvite' ? (d.mail && d.mail.skipped ? 'โหมดปิดส่งอีเมล: สร้างลิงก์แล้วแต่ไม่ได้ส่ง' : 'ส่ง Welcome Email แล้ว' + (d.mail && d.mail.mode === 'test' ? ' (โหมดทดสอบ → ' + d.mail.to + ')' : ''))
                : op === 'revokeLink' ? 'ยกเลิกลิงก์แล้ว'
                : op === 'sendReset' ? (d.mail && d.mail.skipped ? 'โหมดปิดส่งอีเมล: บันทึกคำขอแล้วแต่ไม่ได้ส่ง' : `ส่งลิงก์ตั้งรหัสผ่านใหม่แล้ว → ${d.mail?.to || ''}${d.mail?.mode === 'test' ? ' (โหมดทดสอบ: ส่งไปที่ผู้ทดสอบ)' : ''}`)
                : op === 'suspend' ? 'ระงับบัญชีแล้ว' : 'เปิดใช้งานบัญชีแล้ว';
            showToast(msg, 'success');
        }
    } catch (e) {
        if (e.auth) { closeModal(); handleAuthExpired(e.message); return; }
        vaShowMsg('va-act-msg', e.message, 'err');
        if (btn) { btn.disabled = false; btn.textContent = VA_ACTION_TEXT[op][2]; }
        if (/อีเมล/.test(e.message)) vaLoadAccounts(true);
    }
};
window.vaCopyTemp = function(btn) {
    const t = document.getElementById('va-temp-val')?.textContent || '';
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { btn.textContent = 'คัดลอกแล้ว ✓'; }).catch(() => showToast('คัดลอกไม่ได้ กรุณาจดรหัสด้วยตนเอง', 'error'));
};
window.vaEditEmail = function(id) {
    const r = vaAcct.rows.find(x => String(x.id).replace(/'/g, '') === id);
    if (!r) return;
    vaModal('อีเมลสำหรับกู้รหัสผ่าน', `<form class="va-form va-in-modal" onsubmit="vaSaveEmail(event, '${id}')">
        <p><b>${vaEsc(r.name)}</b> (${vaEsc(r.code)}) · ${vaEsc(r.roleLabel)}</p>
        <div class="va-field"><label for="va-em">อีเมล</label><input id="va-em" type="email" value="${vaEsc(r.email)}" placeholder="name@example.com" inputmode="email"></div>
        <p class="va-note">ระบบส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลนี้เท่านั้น · เว้นว่าง = ลบอีเมล</p>
        <div class="va-actions"><button type="button" class="va-secondary" onclick="closeModal()">ยกเลิก</button><button type="submit" class="va-primary">บันทึกอีเมล</button></div></form>`);
};
window.vaSaveEmail = function(e, id) {
    e.preventDefault();
    const r = vaAcct.rows.find(x => String(x.id).replace(/'/g, '') === id);
    const v = (document.getElementById('va-em')?.value || '').trim().toLowerCase();
    if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return showToast('รูปแบบอีเมลไม่ถูกต้อง', 'error');
    adminSetAccountEmail(r.role, r.id, v); // บันทึกลง Google Sheet ผ่านการซิงก์ปกติ (ตรวจสิทธิ์ Admin ที่เซิร์ฟเวอร์)
    r.email = v;
    closeModal();
    vaRenderAccounts();
};
window.vaMailTest = async function(btn) {
    btn.disabled = true; btn.textContent = 'กำลังส่ง…';
    try {
        const d = await lmsCall('lmsMailTest');
        vaAcct.mail = d.mail;
        vaRenderAccounts();
        const r = d.result || {};
        showToast(r.ok ? (r.skipped ? 'โหมดปิดส่งอีเมล: ไม่ได้ส่งจริง' : `ส่งอีเมลทดสอบแล้ว → ${r.to}${r.mode === 'test' ? ' (โหมดทดสอบ)' : ''}`) : 'ส่งอีเมลทดสอบไม่สำเร็จ: ' + r.error, r.ok ? 'success' : 'error');
    } catch (e) { showToast(e.message, 'error'); btn.disabled = false; btn.textContent = '✉️ ทดสอบส่งอีเมล'; }
};
window.vaExport = async function(btn) {
    btn.disabled = true;
    try {
        const d = await lmsCall('lmsAccountsExport');
        Object.assign(vaAcct, { rows: d.rows, summary: d.summary });
        const rows = vaFiltered();
        const st = { changed: 'เปลี่ยนรหัสผ่านแล้ว', pending: 'ยืนยันรหัสชั่วคราวแล้ว ยังไม่เปลี่ยน', never: 'ยังไม่เคยเข้าสู่ระบบ' };
        const fmt = v => v ? new Date(v).toLocaleString('th-TH') : '';
        const head = ['รหัส', 'ชื่อ-นามสกุล', 'บทบาท', 'รุ่น', 'อีเมล', 'สถานะบัญชี', 'สถานะการเปลี่ยนรหัสผ่าน', 'เข้าสู่ระบบครั้งแรก', 'เข้าสู่ระบบล่าสุด', 'เปลี่ยนรหัสผ่านล่าสุด'];
        const csvCell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
        const lines = [head].concat(rows.map(r => [r.code, r.name, r.roleLabel, r.batch, r.email, r.status === 'suspended' ? 'ระงับ' : 'ใช้งาน', st[r.pwState] || '', fmt(r.firstLoginAt), fmt(r.lastLoginAt), fmt(r.pwChangedAt)]));
        const blob = new Blob(['﻿' + lines.map(l => l.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'VOCP-บัญชีผู้ใช้-' + new Date().toISOString().slice(0, 10) + '.csv';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        showToast(`ส่งออก ${rows.length} บัญชี (เปิดด้วย Excel ได้)`);
        vaRenderAccounts();
    } catch (e) { showToast(e.message, 'error'); }
    btn.disabled = false;
};
window.vaShowAudit = async function() {
    vaModal('Audit Log — ประวัติการใช้งานด้านบัญชีและความปลอดภัย', '<div class="va-loading">กำลังโหลด…</div>');
    try {
        const d = await lmsCall('lmsAuditLog', { limit: 300 });
        const body = document.getElementById('modal-body');
        if (!body) return;
        body.innerHTML = d.entries.length ? `<div class="va-table-wrap va-audit"><table class="va-table">
            <thead><tr><th>เวลา</th><th>ผู้ดำเนินการ</th><th>รายการ</th><th>เป้าหมาย</th><th>ผล</th><th>รายละเอียด</th></tr></thead>
            <tbody>${d.entries.map(x => `<tr><td data-label="เวลา">${vaEsc(vaDate(x.at))}</td><td data-label="ผู้ดำเนินการ">${vaEsc(x.actor)}</td><td data-label="รายการ">${vaEsc(x.action)}</td>
                <td data-label="เป้าหมาย">${vaEsc(x.target)}</td><td data-label="ผล"><span class="va-badge ${/สำเร็จ/.test(x.result) ? 'va-b-green' : /ล้มเหลว|ปฏิเสธ/.test(x.result) ? 'va-b-red' : 'va-b-amber'}">${vaEsc(x.result)}</span></td><td data-label="รายละเอียด">${vaEsc(x.detail)}</td></tr>`).join('')}</tbody></table></div>
            <p class="va-note">แสดง ${d.entries.length} รายการล่าสุด · ข้อมูลทั้งหมดอยู่ในแท็บ "LMS Audit Log" ของ Google Sheet</p>` : '<p class="va-note">ยังไม่มีรายการ</p>';
    } catch (e) { const b = document.getElementById('modal-body'); if (b) b.innerHTML = `<div class="va-msg is-err">${vaEsc(e.message)}</div>`; }
};
function vaResetAdminState() { Object.assign(vaAcct, { loaded: false, loading: false, rows: [], summary: null, invite: null, mail: null, err: '' }); }
