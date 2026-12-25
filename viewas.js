/* ═════════════════════════════════════════════════════════════════════
 * 👁 ดูในมุมมองนักศึกษา (View as Student) — เฉพาะ Admin · ดูอย่างเดียว
 * - ขอ token แยกจากเซิร์ฟเวอร์ (lmsViewAsStart) อายุ 30 นาที · ไม่ใช้รหัสผ่านของนักศึกษา
 * - หน้าเว็บกันการบันทึกทุกทาง (lmsCall / saveAppData) และเซิร์ฟเวอร์ปฏิเสธซ้ำอีกชั้น
 * - ไม่เก็บ token โหมดนี้ใน sessionStorage: รีเฟรชหน้า = กลับเป็น Admin
 * - เนื้อหาบันทึกการปรึกษาและข้อความส่วนตัวถูกซ่อนจากฝั่งเซิร์ฟเวอร์
 * ═════════════════════════════════════════════════════════════════════ */
let vasState = null; // { adminToken, adminSession, student:{id,code,name}, until, respJson }
const VAS_OK_ACTIONS = ['lmsLoad', 'lmsPhotos', 'lmsViewAsEnd', 'lmsPublic', 'lmsLiveClass', 'lmsReflectionSummary', 'lmsMediaList']; // ต้องตรงกับ LMS_VIEWAS_ACTIONS ในเซิร์ฟเวอร์ (18b11 ห้องเรียนสด · 18b13.1 · 18b15)
const VAS_RO_MSG = '👁 โหมดดูอย่างเดียว — ผู้ดูแลระบบไม่สามารถบันทึกหรือทำรายการแทนผู้ใช้งานได้';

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
            if (action !== 'lmsPrayerMedia') setTimeout(vasRevert, 0); // 18b15: ไฟล์เสียงโหลดเองตอนเปิดหน้า ไม่ใช่การบันทึก จึงไม่แสดงผลหน้าซ้ำ (กันวนซ้ำ)
            const e = new Error(VAS_RO_MSG); e.readOnly = true; throw e;
        }
        const st0 = vasState; // คำตอบที่มาถึงหลังสลับบัญชีแล้ว ห้ามปนกับมุมมองใหม่ (18a)
        const d = await call0(action, params);
        if (st0 && st0 === vasState && action === 'lmsLoad' && d && d.data) vasState.respJson = JSON.stringify(d);
        return d;
    };
    saveAppData = function (data) {
        if (vasState) {
            // ระหว่างแสดงผลซ้ำ หน้าเว็บอาจเติมค่าเริ่มต้นเอง (เช่น หน้าอาจารย์) — ถือเป็นค่าปัจจุบัน ไม่วนแสดงผลซ้ำ (18a)
            if (vasReverting) { syncSnapshot = syncCollections(appData); return; }
            if (syncSnapshot && syncDiff(syncSnapshot, syncCollections(appData))) { showToast(VAS_RO_MSG, 'error'); vasRevert(); }
            return;
        }
        return save0(data);
    };
    saveSession = function (sess) { if (vasState) return; return persist0(sess); };
    handleAuthExpired = function (msg) {
        if (vasState) { vasEnd(msg || 'โหมดดูในมุมมองผู้ใช้งานสิ้นสุดแล้ว'); return; }
        return expired0(msg);
    };
    window.handleLogout = async function () {
        if (vasState) { const st = vasState; await vasLeave(); serverToken = st.adminToken; currentSession = st.adminSession; }
        return logout0();
    };
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vasInstall); else vasInstall();

    /** แสดงข้อมูลชุดล่าสุดจากเซิร์ฟเวอร์อีกครั้ง (ยกเลิกสิ่งที่พิมพ์/กดไว้ในหน้าจอ) */
    let vasReverting = false;
    window.vasRevert = function () {
        if (!vasState || !vasState.respJson || vasReverting) return;
        vasReverting = true;
        try { applyServerData(JSON.parse(vasState.respJson)); renderApp(); }
        finally { vasReverting = false; }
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
        const s = vasState.student, isStu = (s.role || 'student') === 'student';
        const left = Math.max(0, Math.round((Number(vasState.until || 0) - Date.now()) / 60000));
        el.innerHTML = `<span class="vas-txt">👁 กำลังดูในมุมมองของ${isStu ? 'นักศึกษา' : VAS_ROLE[s.role] || ''} <b>${escapeHTML(s.name)}${s.code && isStu ? ' – ' + escapeHTML(s.code) : ''}</b>
            <span class="vas-ro">View Mode · ดูอย่างเดียว</span><span class="vas-ro">ผู้ดู: ${escapeHTML(vasState.adminSession.displayName || '')}${vasState.adminSession.superAdmin ? ' (Super Admin)' : ''}</span><span class="vas-ro">เหลือ ${left} นาที</span></span>
            <button type="button" onclick="vasEnd()">← กลับสู่บัญชีของฉัน</button>`;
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
        try { if (typeof rcReset === 'function') rcReset(); } catch (e) {}
        try { profileMenuOpen = vpSideOpen = vpBellOpen = false; vpWeek = null; } catch (e) {}
        try { closeModal(); } catch (e) {}
    }

    /* หน้าจอระหว่างสลับมุมมอง (กันกดซ้ำ · แสดงข้อผิดพลาดพร้อมปุ่มลองอีกครั้ง) — 18a */
    let vasBusy = false;
    function vasOverlay(state, msg, retry) {
        let el = document.getElementById('vas-overlay');
        if (!state) { if (el) el.remove(); return; }
        if (!el) { el = document.createElement('div'); el.id = 'vas-overlay'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-live', 'assertive');
            el.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(30,40,30,.45);display:flex;align-items:center;justify-content:center;padding:1rem';
            document.body.appendChild(el); }
        el.innerHTML = `<div style="background:#FFFDF6;border:2px solid #C9B27C;border-radius:1.25rem;max-width:26rem;width:100%;padding:1.25rem 1.4rem;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.25)">
            ${state === 'busy' ? '<div class="vas-spin" style="width:2.2rem;height:2.2rem;border:4px solid #D9E7DC;border-top-color:#2F6B4F;border-radius:50%;margin:0 auto .8rem;animation:vasSpin .8s linear infinite"></div>' : '<div style="font-size:2rem">⚠️</div>'}
            <div style="font-weight:800;color:#2F4A3A">${escapeHTML(msg)}</div>
            ${state === 'error' ? `<div style="display:flex;gap:.5rem;justify-content:center;margin-top:1rem;flex-wrap:wrap">
                <button type="button" id="vas-retry" style="background:#2F6B4F;color:#fff;font-weight:800;border-radius:999px;padding:.5rem 1.1rem">ลองอีกครั้ง</button>
                <button type="button" onclick="document.getElementById('vas-overlay').remove()" style="background:#fff;border:1px solid #9AA89E;font-weight:700;border-radius:999px;padding:.5rem 1.1rem">ปิด</button></div>` : ''}
        </div>`;
        if (retry) document.getElementById('vas-retry').onclick = retry;
    }
    const spinCss = document.createElement('style'); spinCss.textContent = '@keyframes vasSpin{to{transform:rotate(360deg)}}'; document.head.appendChild(spinCss);
    const VAS_ROLE = { student: 'นักศึกษา', teacher: 'อาจารย์ผู้สอน', ta: 'ผู้ช่วยสอน (TA)', admin: 'ผู้ดูแลระบบ' };

    /** เริ่มดูในมุมมองผู้ใช้งาน (นักศึกษา: Admin ทุกคน · อาจารย์/TA/Admin: Super Admin — เซิร์ฟเวอร์ตรวจสิทธิ์ซ้ำ) */
    window.vasStart = async function (targetId, role) {
        role = role || 'student';
        if (vasBusy || vasState || !currentSession || currentSession.role !== 'admin') return;
        if (syncInFlight || (syncSnapshot && syncDiff(syncSnapshot, syncCollections(appData)))) {
            showToast('กรุณารอให้บันทึกข้อมูลล่าสุดเสร็จก่อน แล้วกดอีกครั้ง', 'error'); saveAppData(appData); return;
        }
        if (typeof rcGuardLeave === 'function' && !rcGuardLeave()) return;
        vasBusy = true;
        vasOverlay('busy', 'กำลังเปิดมุมมอง' + (VAS_ROLE[role] || '') + '…');
        const t0 = Date.now();
        let d;
        try { d = await lmsCall('lmsViewAsStart', { studentId: targetId, role: role }); }
        catch (e) {
            vasBusy = false;
            if (e.auth) { vasOverlay(null); return handleAuthExpired(e.message); }
            vasOverlay('error', e.message || 'เปิดมุมมองไม่สำเร็จ', () => { vasOverlay(null); vasStart(targetId, role); });
            return;
        }
        vasState = { adminToken: serverToken, adminSession: currentSession, adminJson: lastServerJson, adminVer: lastDataVer, until: d.session.viewAsUntil, backTab: currentTab,
            student: { id: targetId, role: role, code: d.session.studentCode || d.session.username, name: d.session.displayName }, respJson: JSON.stringify(d) };
        resetUiState();
        serverToken = d.token;
        currentSession = d.session;
        currentTab = 'overview';
        vasReverting = true;
        try { applyServerData(d); vasBanner(); renderApp(); } finally { vasReverting = false; }
        window.scrollTo(0, 0);
        vasBusy = false;
        vasOverlay(null);
        window.vasLastMs = Date.now() - t0;
    };

    /** ปิด token โหมดดูแทนที่เซิร์ฟเวอร์ (บันทึก Audit) แล้วล้างสถานะหน้าเว็บ */
    async function vasLeave() {
        const st = vasState;
        if (!st) return null;
        call0('lmsViewAsEnd').catch(() => { /* หมดเวลาแล้วก็ไม่เป็นไร */ }); // ปิด token เบื้องหลัง ไม่ต้องรอ (18a)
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
            // 18a: แสดงข้อมูล Admin ชุดเดิมในเครื่องทันที แล้วตรวจของใหม่เบื้องหลัง (เลขรุ่นไม่ตรง = โหลดใหม่)
            const quick = !!st.adminJson && typeof msg !== 'string';
            const d = quick ? { data: JSON.parse(st.adminJson), dataVer: st.adminVer, session: st.adminSession } : await lmsCall('lmsLoad');
            currentSession = d.session;
            saveSession(currentSession);
            applyServerData(d);
            if (quick) refreshFromServer(true);
            currentTab = st.backTab || 'students';
            renderApp();
            window.scrollTo(0, 0);
            showToast(typeof msg === 'string' ? msg : 'กลับสู่หน้าผู้ดูแลระบบแล้ว', 'info');
        } catch (e) {
            expired0(e.message);
        }
    };

    // ครบ 30 นาที: กลับสู่หน้าผู้ดูแลระบบอัตโนมัติ
    setInterval(() => { if (vasState && Date.now() > Number(vasState.until || 0)) vasEnd('ครบ 30 นาที — ออกจากมุมมองผู้ใช้งานอัตโนมัติ'); else if (vasState) vasBanner(); }, 20000);
})();
