/* ═════════════════════════════════════════════════════════════════════
 * 👁 ดูในมุมมองนักศึกษา (View as Student) — เฉพาะ Admin · ดูอย่างเดียว
 * - ขอ token แยกจากเซิร์ฟเวอร์ (lmsViewAsStart) อายุ 30 นาที · ไม่ใช้รหัสผ่านของนักศึกษา
 * - หน้าเว็บกันการบันทึกทุกทาง (lmsCall / saveAppData) และเซิร์ฟเวอร์ปฏิเสธซ้ำอีกชั้น
 * - ไม่เก็บ token โหมดนี้ใน sessionStorage: รีเฟรชหน้า = กลับเป็น Admin
 * - เนื้อหาบันทึกการปรึกษาและข้อความส่วนตัวถูกซ่อนจากฝั่งเซิร์ฟเวอร์
 * ═════════════════════════════════════════════════════════════════════ */
let vasState = null; // { adminToken, adminSession, student:{id,code,name}, until, respJson }
const VAS_OK_ACTIONS = ['lmsLoad', 'lmsPhotos', 'lmsViewAsEnd', 'lmsPublic'];
const VAS_RO_MSG = '👁 โหมดดูอย่างเดียว — ผู้ดูแลระบบไม่สามารถบันทึกหรือทำรายการแทนนักศึกษาได้';

(function () {
    const css = document.createElement('style');
    css.textContent = `
#vas-banner{position:sticky;top:0;z-index:45;display:flex;flex-wrap:wrap;align-items:center;gap:.45rem .75rem;padding:.55rem 1rem;
  background:#7a3e00;color:#fff;font-size:.9rem;line-height:1.4;box-shadow:0 2px 8px rgba(0,0,0,.22)}
#vas-banner .vas-txt{flex:1 1 14rem;min-width:0;overflow-wrap:anywhere}
#vas-banner b{font-weight:800}
#vas-banner .vas-ro{display:inline-block;background:rgba(255,255,255,.2);border-radius:999px;padding:.05rem .55rem;font-size:.75rem;margin-left:.3rem;white-space:nowrap}
#vas-banner button{flex:none;background:#fff;color:#7a3e00;font-weight:800;border-radius:999px;padding:.4rem .95rem;font-size:.85rem;white-space:nowrap;cursor:pointer}
#vas-banner button:hover{background:#fdf1e2}
body.vas-on .vp-top{top:var(--vas-h,0px)}
@media (min-width:1024px){body.vas-on #vp-side{top:calc(var(--vp-top) + var(--vas-h,0px));height:calc(100vh - var(--vp-top) - var(--vas-h,0px))}}
body.vas-on #sync-badge{display:none!important}`;
    document.head.appendChild(css);

    // สคริปต์หลักของหน้าเว็บโหลดหลังไฟล์นี้ จึงต่อเข้าระบบเมื่อหน้าโหลดเสร็จ
    let call0, save0, persist0, logout0, expired0;
    function vasInstall() {
    call0 = lmsCall; save0 = saveAppData; persist0 = saveSession; logout0 = window.handleLogout; expired0 = handleAuthExpired;

    lmsCall = async function (action, params) {
        if (vasState && VAS_OK_ACTIONS.indexOf(action) < 0) {
            setTimeout(vasRevert, 0);
            const e = new Error(VAS_RO_MSG); e.readOnly = true; throw e;
        }
        const d = await call0(action, params);
        if (vasState && action === 'lmsLoad' && d && d.data) vasState.respJson = JSON.stringify(d);
        return d;
    };
    saveAppData = function (data) {
        if (vasState) {
            if (syncSnapshot && syncDiff(syncSnapshot, syncCollections(appData))) { showToast(VAS_RO_MSG, 'error'); vasRevert(); }
            return;
        }
        return save0(data);
    };
    saveSession = function (sess) { if (vasState) return; return persist0(sess); };
    handleAuthExpired = function (msg) {
        if (vasState) { vasEnd(msg || 'โหมดดูในมุมมองนักศึกษาสิ้นสุดแล้ว'); return; }
        return expired0(msg);
    };
    window.handleLogout = async function () {
        if (vasState) { const st = vasState; await vasLeave(); serverToken = st.adminToken; currentSession = st.adminSession; }
        return logout0();
    };
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vasInstall); else vasInstall();

    /** แสดงข้อมูลชุดล่าสุดจากเซิร์ฟเวอร์อีกครั้ง (ยกเลิกสิ่งที่พิมพ์/กดไว้ในหน้าจอ) */
    window.vasRevert = function () {
        if (!vasState || !vasState.respJson) return;
        applyServerData(JSON.parse(vasState.respJson));
        renderApp();
    };

    function vasBanner() {
        let el = document.getElementById('vas-banner');
        if (!vasState) {
            if (el) el.remove();
            document.body.classList.remove('vas-on');
            document.documentElement.style.removeProperty('--vas-h');
            return;
        }
        if (!el) {
            el = document.createElement('div');
            el.id = 'vas-banner';
            el.setAttribute('role', 'status');
            document.body.insertBefore(el, document.body.firstChild);
        }
        const s = vasState.student;
        el.innerHTML = `<span class="vas-txt">👁 กำลังดูในมุมมองของนักศึกษา <b>${escapeHTML(s.name)} – ${escapeHTML(s.code)}</b><span class="vas-ro">ดูอย่างเดียว</span></span>
            <button type="button" onclick="vasEnd()">← กลับสู่หน้าผู้ดูแลระบบ</button>`;
        document.body.classList.add('vas-on');
        vasMeasure();
    }
    function vasMeasure() {
        const el = document.getElementById('vas-banner');
        if (el) document.documentElement.style.setProperty('--vas-h', el.offsetHeight + 'px');
    }
    window.addEventListener('resize', vasMeasure);

    function resetUiState() {
        try { csReset(); sfReset(); vaResetAdminState(); } catch (e) { /* ไม่มีโมดูลก็ข้าม */ }
        try { profileMenuOpen = vpSideOpen = vpBellOpen = false; vpWeek = null; } catch (e) {}
        try { closeModal(); } catch (e) {}
    }

    /** เริ่มดูในมุมมองนักศึกษา (ปุ่มในทะเบียนนักศึกษา) */
    window.vasStart = async function (studentId) {
        if (vasState || !currentSession || currentSession.role !== 'admin') return;
        if (syncInFlight || (syncSnapshot && syncDiff(syncSnapshot, syncCollections(appData)))) {
            showToast('กรุณารอให้บันทึกข้อมูลล่าสุดเสร็จก่อน แล้วกดอีกครั้ง', 'error'); saveAppData(appData); return;
        }
        showToast('กำลังเปิดมุมมองนักศึกษา…', 'info');
        let d;
        try { d = await lmsCall('lmsViewAsStart', { studentId: studentId }); }
        catch (e) { if (e.auth) return handleAuthExpired(e.message); showToast(e.message, 'error'); return; }
        vasState = { adminToken: serverToken, adminSession: currentSession, until: d.session.viewAsUntil,
            student: { id: studentId, code: d.session.studentCode || d.session.username, name: d.session.displayName }, respJson: JSON.stringify(d) };
        resetUiState();
        serverToken = d.token;
        currentSession = d.session;
        applyServerData(d);
        currentTab = 'overview';
        vasBanner();
        renderApp();
        window.scrollTo(0, 0);
    };

    /** ปิด token โหมดดูแทนที่เซิร์ฟเวอร์ (บันทึก Audit) แล้วล้างสถานะหน้าเว็บ */
    async function vasLeave() {
        const st = vasState;
        if (!st) return null;
        try { await call0('lmsViewAsEnd'); } catch (e) { /* หมดเวลาแล้วก็ไม่เป็นไร */ }
        vasState = null;
        resetUiState();
        vasBanner();
        return st;
    }

    /** กลับสู่หน้าผู้ดูแลระบบ */
    window.vasEnd = async function (msg) {
        const st = await vasLeave();
        if (!st) return;
        serverToken = st.adminToken;
        currentSession = st.adminSession;
        try {
            const d = await lmsCall('lmsLoad');
            currentSession = d.session;
            saveSession(currentSession);
            applyServerData(d);
            currentTab = 'students';
            renderApp();
            window.scrollTo(0, 0);
            showToast(typeof msg === 'string' ? msg : 'กลับสู่หน้าผู้ดูแลระบบแล้ว', 'info');
        } catch (e) {
            expired0(e.message);
        }
    };

    // ครบ 30 นาที: กลับสู่หน้าผู้ดูแลระบบอัตโนมัติ
    setInterval(() => { if (vasState && Date.now() > Number(vasState.until || 0)) vasEnd('ครบ 30 นาที — ออกจากมุมมองนักศึกษาอัตโนมัติ'); }, 20000);
})();
