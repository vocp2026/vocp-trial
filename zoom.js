/* นำเข้าเวลาเข้าเรียนจาก Zoom (Participants Report CSV) — 18b3 · 18/12/2569
 * - อ่านไฟล์ในเบราว์เซอร์เท่านั้น ไม่อัปโหลดไฟล์ · ส่งไปเซิร์ฟเวอร์เฉพาะ รหัสนักศึกษา + ช่วงเวลา (นาทีของวัน)
 * - จับคู่: อีเมล → รหัสนักศึกษาในชื่อที่แสดง (เช่น "01-043 ชื่อ") → ชื่อ-นามสกุลตรงกัน → ชื่อที่ Admin เคยจับคู่ (เก็บเป็นค่าแฮช)
 * - จับคู่ไม่ได้/กำกวม: Admin เลือกเอง หรือข้าม · ไม่เดาเอง
 * - ZoomCore ไม่ใช้ DOM (ทดสอบด้วย tools/test/test-zoom-parse.js)
 */
(function (root) {
    const TH_DIGITS = '๐๑๒๓๔๕๖๗๘๙';
    const arabic = s => String(s == null ? '' : s).replace(/[๐-๙]/g, d => TH_DIGITS.indexOf(d));

    function parseCSV(text) {
        text = String(text || '').replace(/^\uFEFF/, '');
        const rows = []; let row = [], f = '', q = false;
        for (let i = 0; i < text.length; i++) {
            const c = text[i];
            if (q) {
                if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
                else f += c;
            } else if (c === '"') q = true;
            else if (c === ',') { row.push(f); f = ''; }
            else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
            else f += c;
        }
        if (f !== '' || row.length) { row.push(f); rows.push(row); }
        return rows.map(r => r.map(x => x.trim())).filter(r => r.some(x => x !== ''));
    }

    /** หาแถวหัวตาราง (รองรับหัวภาษาอังกฤษ/ไทย และรายงานที่มีข้อมูลการประชุมอยู่ด้านบน) */
    function findColumns(rows) {
        for (let i = 0; i < Math.min(rows.length, 40); i++) {
            const h = rows[i].map(x => x.toLowerCase());
            const idx = re => h.findIndex(x => re.test(x));
            // 18b5: รายงานแบบใหม่มีคอลัมน์ของห้องประชุม (Host name / Host email) อยู่ก่อน · เลือกคอลัมน์ของผู้เข้าร่วม ไม่ใช่ของโฮสต์
            const pidx = re => { const k = h.findIndex(x => re.test(x) && !/host|โฮสต์|ผู้จัด|topic|หัวข้อ/.test(x)); return k >= 0 ? k : idx(re); };
            const join = idx(/join time|เวลาเข้าร่วม|เข้าร่วม/), leave = idx(/leave time|เวลาออก|ออกจาก/);
            if (join >= 0 && leave >= 0 && join !== leave) {
                return { header: i, name: pidx(/name|ชื่อ/), email: pidx(/e-?mail|อีเมล/), join, leave };
            }
        }
        return null;
    }

    /** วันเวลา → { iso: 'YYYY-MM-DD', min: นาทีของวัน } · ลองทั้ง เดือน/วัน และ วัน/เดือน แล้วเลือกแบบที่ตรงวันเรียน */
    function parseDateTime(s, sesDate) {
        s = arabic(s).trim();
        let y, a, b, iso;
        let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm|AM|PM)?/);
        const cand = [];
        if (m) { y = +m[1]; cand.push([+m[2], +m[3]]); }
        else {
            m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm|AM|PM)?/);
            if (!m) return null;
            a = +m[1]; b = +m[2]; y = +m[3];
            if (y < 100) y += 2000;
            if (a <= 12) cand.push([a, b]); // เดือน/วัน (ค่าเริ่มต้นของ Zoom)
            if (b <= 12 && a !== b) cand.push([b, a]); // วัน/เดือน
        }
        if (y > 2400) y -= 543;
        const hh0 = +m[4], mm = +m[5], ap = (m[7] || '').toLowerCase();
        let hh = hh0;
        if (ap === 'pm' && hh < 12) hh += 12;
        if (ap === 'am' && hh === 12) hh = 0;
        const fmt = (mo, d) => `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const opts = cand.filter(([mo, d]) => mo >= 1 && mo <= 12 && d >= 1 && d <= 31).map(([mo, d]) => fmt(mo, d));
        if (!opts.length) return null;
        iso = opts.find(x => x === sesDate) || opts.find(x => sesDate && dayDiff(x, sesDate) === 1) || opts[0];
        return { iso, min: hh * 60 + mm };
    }
    function dayDiff(a, b) { return Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 86400000); }

    function normName(s) {
        return String(s || '').toLowerCase()
            .replace(/\(.*?\)/g, ' ')
            .replace(/^(นางสาว|นาง|นาย|น\.ส\.|ด\.ร\.|ดร\.|พระมหา|พระครู|พระ|แม่ชี|mr\.?|mrs\.?|ms\.?|miss|dr\.?)\s*/i, '')
            .replace(/[\s._\-·•,]+/g, '');
    }

    /**
     * rows → { entries:[{studentId, intervals:[[a,b]]}], unmatched:[{key,name,email,minutes,intervals}], stats }
     * students: [{id, code, name, nickname, email}] · aliasMap: { hashKey: studentId } · hashFn: (text)=>hex
     */
    function analyze(text, sesDate, students, aliasMap, hashFn) {
        const rows = parseCSV(text), col = findColumns(rows);
        if (!col) return { error: 'ไม่พบคอลัมน์ "Join Time" และ "Leave Time" — กรุณาใช้ไฟล์ Participants Report (CSV) จาก Zoom' };
        const byEmail = {}, byCode = {}, byName = {};
        students.forEach(st => {
            const e = String(st.email || '').trim().toLowerCase(); if (e) (byEmail[e] = byEmail[e] || []).push(st.id);
            String(st.code || '').split(',').map(x => arabic(x).trim()).filter(Boolean).forEach(c => (byCode[c] = byCode[c] || []).push(st.id));
            const n = normName(st.name); if (n) (byName[n] = byName[n] || []).push(st.id);
        });
        const one = list => list && list.length === 1 ? list[0] : '';
        const people = {}, unmatched = {}, badRows = [];
        let dataRows = 0;
        rows.slice(col.header + 1).forEach((r, i) => {
            const jRaw = r[col.join], lRaw = r[col.leave];
            if (!jRaw || !lRaw) return;
            const j = parseDateTime(jRaw, sesDate), l = parseDateTime(lRaw, sesDate);
            if (!j || !l) { badRows.push(col.header + i + 2); return; }
            dataRows++;
            const off = x => sesDate ? dayDiff(x.iso, sesDate) * 1440 : 0;
            const a = j.min + off(j), b = l.min + off(l);
            if (!(b > a)) return;
            const name = col.name >= 0 ? r[col.name] : '', email = col.email >= 0 ? String(r[col.email] || '').trim().toLowerCase() : '';
            const codeM = arabic(name).match(/(\d{2}-\d{3})/);
            const key = hashFn(normName(name) + '|' + email);
            let sid = '', how = '';
            if (email && one(byEmail[email])) { sid = one(byEmail[email]); how = 'อีเมล'; }
            else if (codeM && one(byCode[codeM[1]])) { sid = one(byCode[codeM[1]]); how = 'รหัสในชื่อ'; }
            else if (one(byName[normName(name)])) { sid = one(byName[normName(name)]); how = 'ชื่อ-นามสกุล'; }
            else if (aliasMap[key]) { sid = aliasMap[key]; how = 'เคยจับคู่'; }
            if (sid) {
                const p = people[sid] = people[sid] || { studentId: sid, intervals: [], how: {} };
                p.intervals.push([a, b]); p.how[how] = 1;
            } else {
                const u = unmatched[key] = unmatched[key] || { key, name, email, intervals: [] };
                u.intervals.push([a, b]);
            }
        });
        const len = ivs => merge(ivs).reduce((t, x) => t + x[1] - x[0], 0);
        const ul = Object.values(unmatched).map(u => Object.assign(u, { minutes: len(u.intervals) }));
        return { entries: Object.values(people), unmatched: ul, stats: { rows: dataRows, badRows, matched: Object.keys(people).length, unmatched: ul.length } };
    }
    function merge(list) {
        const L = list.filter(x => x[1] > x[0]).map(x => x.slice()).sort((p, q) => p[0] - q[0]), out = [];
        L.forEach(x => { const last = out[out.length - 1]; if (last && x[0] <= last[1]) last[1] = Math.max(last[1], x[1]); else out.push(x); });
        return out;
    }
    function clipLen(ivs, w0, w1) { return merge(ivs.map(x => [Math.max(x[0], w0), Math.min(x[1], w1)])).reduce((t, x) => t + x[1] - x[0], 0); }

    /** ธงเทียบเวลา (ค่าเริ่มต้นตามแผน: ต่างเกิน 10 นาที · สาย/ออกก่อน 15 นาที) */
    const ZOOM_TOL = 10, ZOOM_LATE = 15;
    function flags(o) {
        const f = [];
        if (o.zoom == null && o.inMin != null) f.push('ไม่พบใน Zoom');
        if (o.zoom != null && o.inMin == null) f.push('ไม่ได้เช็กชื่อ');
        if (o.zoom != null && o.inMin != null && o.outMin == null) f.push('ลืมเช็กออก');
        if (o.firstJoin != null && o.firstJoin > o.w0 + ZOOM_LATE) f.push('สาย (Zoom)');
        if (o.lastLeave != null && o.lastLeave < o.w1 - ZOOM_LATE) f.push('ออกก่อน (Zoom)');
        if (o.zoom != null && o.checkMin != null && Math.abs(o.zoom - o.checkMin) > ZOOM_TOL) f.push(`ต่างเกิน ${ZOOM_TOL} นาที`);
        return f;
    }

    root.ZoomCore = { parseCSV, findColumns, parseDateTime, normName, analyze, merge, clipLen, flags, ZOOM_TOL, ZOOM_LATE };
})(typeof window !== 'undefined' ? window : this);

/* ───────── หน้าจอ (Admin) ───────── */
(function () {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const Z = window.ZoomCore;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const clock = v => v == null || v === '' ? '–' : `${String(Math.floor(((v % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((v % 60) + 60) % 60).padStart(2, '0')}`;
    let zs = null; // { sesId, fileName, hash, res, pick:{key:sid} }

    async function sha(text) {
        const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    }
    function syncHash(text) { // ค่าแฮชสั้นสำหรับจำชื่อ (FNV-1a 2 รอบ → 32 hex) ไม่ต้อง async
        let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995;
        for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); }
        const p = n => (n >>> 0).toString(16).padStart(8, '0');
        return p(h1) + p(h2) + p(h1 ^ h2) + p(Math.imul(h1, 31) ^ h2);
    }
    const zoomData = () => appData.zoom || { zoomAttendance: {}, zoomImports: {}, zoomAliases: {} };
    const sessions = () => (appData.sessions || []).filter(s => s.date && s.date <= getTodayISO()).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
    const specialOf = sesId => ((zoomData().practiceSpecial || {})[sesId]) || null;
    const stName = id => { const s = (appData.students || []).find(x => x.id === id); return s ? `${s.code} ${s.name}` : id; };

    window.zmOpen = function (sesId) {
        if (!currentSession || currentSession.role !== 'admin' || currentSession.viewAs) return;
        const list = sessions();
        // 18b11: เปิดจากห้องเรียนสด/หน้าเช็กชื่อ → เลือกคาบนั้นไว้ให้ (ถ้าคาบนั้นถึงวันแล้ว)
        zs = { sesId: (sesId && list.some(s => s.id === sesId) ? sesId : (list[0] || {}).id) || '', res: null, pick: {} };
        zmRender();
    };
    function modal(html) { openModal('นำเข้าเวลาเรียนจาก Zoom', html, true); }
    function zmRender() {
        const imps = zoomData().zoomImports || {};
        const list = sessions();
        const ses = list.find(s => s.id === zs.sesId);
        const imp = imps[zs.sesId];
        modal(`<div class="zm">
            <p class="zm-note">ใช้ไฟล์ <b>Participants Report (CSV)</b> จาก Zoom · ระบบอ่านไฟล์ในเครื่องนี้เท่านั้น ไม่อัปโหลดไฟล์ · บันทึกเฉพาะรหัสนักศึกษาและช่วงเวลา</p>
            <label class="zm-l">คาบเรียน
                <select id="zm-ses" onchange="zmSetSes(this.value)">${list.map(s => `<option value="${esc(s.id)}" ${s.id === zs.sesId ? 'selected' : ''}>${esc(s.date)} · ${esc(s.time || '')} · ${esc(String(s.title || '').slice(0, 40))}${imps[s.id] ? ' ✓ มี Zoom' : ''}</option>`).join('')}</select></label>
            ${imp ? `<div class="zm-imp">นำเข้าแล้ว ${esc(new Date(imp.importedAt).toLocaleString('th-TH'))} · ${esc(imp.fileName)} · จับคู่ ${esc(imp.matched)} คน · ไม่พบ ${esc(imp.unmatched)} รายการ
                <button type="button" class="va-chip" onclick="zmCompare('${esc(zs.sesId)}')">📊 ดูผลเทียบ</button> <button type="button" class="va-chip" onclick="zmDelete('${esc(zs.sesId)}')">🗑 ลบข้อมูล Zoom ของคาบนี้</button>
                <div class="zm-sp">${specialOf(zs.sesId) ? `⭐ ชั่วโมงกรณีพิเศษ ${esc(specialOf(zs.sesId).minutes)} นาที · ${esc(specialOf(zs.sesId).reason)} · ไม่ให้ ${(specialOf(zs.sesId).exclude || []).length} คน` : 'ใช้เกณฑ์ปกติ (50% ไม่เกิน 90 นาที)'}
                <button type="button" class="va-chip" onclick="zmSpecial('${esc(zs.sesId)}')">⭐ ${specialOf(zs.sesId) ? 'แก้ไข' : 'ตั้ง'}ชั่วโมงกรณีพิเศษ</button></div></div>` : ''}
            <label class="zm-l">ไฟล์ CSV <input id="zm-file" type="file" accept=".csv,text/csv" onchange="zmRead(this)"></label>
            <div id="zm-out">${zs.res ? zmPreview(ses) : ''}</div></div>`);
    }
    window.zmSetSes = function (v) { zs.sesId = v; zs.res = null; zs.pick = {}; zmRender(); };
    window.zmRead = async function (inp) {
        const f = inp.files && inp.files[0];
        if (!f) return;
        if (f.size > 5 * 1024 * 1024) return showToast('ไฟล์ใหญ่เกิน 5 MB', 'error');
        if (!/\.csv$/i.test(f.name)) return showToast('กรุณาใช้ไฟล์ .csv (ถ้าเป็น Excel ให้บันทึกเป็น CSV ก่อน)', 'error');
        const text = await f.text();
        const ses = sessions().find(s => s.id === zs.sesId);
        const aliasMap = {}; const al = zoomData().zoomAliases || {}; Object.keys(al).forEach(k => aliasMap[k] = al[k].studentId);
        const res = Z.analyze(text, ses && ses.date, appData.students || [], aliasMap, syncHash);
        if (res.error) { document.getElementById('zm-out').innerHTML = `<div class="va-msg is-err">${esc(res.error)}</div>`; return; }
        zs.res = res; zs.fileName = f.name; zs.hash = await sha(text); zs.pick = {};
        document.getElementById('zm-out').innerHTML = zmPreview(ses);
    };
    function rowsFor(ses, entries) {
        const [w0, w1] = sessionWindow(ses);
        return (appData.students || []).filter(s => String(s.status || '') !== 'พ้นสภาพ').map(st => {
            const e = entries[st.id], rec = attRecord(st.id, ses.id);
            const a = parseClockMinutes(rec.checkInTime), b = parseClockMinutes(rec.checkOutTime);
            const zoom = e ? Z.clipLen(e.intervals, w0, w1) : null;
            const checkMin = a != null && b != null ? Math.max(0, Math.min(b, w1) - Math.max(a, w0)) : null;
            const all = e ? e.intervals : [];
            const o = { st, rec, zoom, checkMin, inMin: a, outMin: b, w0, w1,
                firstJoin: all.length ? Math.min(...all.map(x => x[0])) : null, lastLeave: all.length ? Math.max(...all.map(x => x[1])) : null };
            o.flags = Z.flags(o);
            const used = zoom != null ? zoom : checkMin;
            o.hours = used == null ? null : Math.min(CLASS_PRACTICE_MAX_MIN, Math.floor(used * CLASS_PRACTICE_RATE));
            o.source = zoom != null ? 'Zoom' : checkMin != null ? 'เช็กชื่อ' : '–';
            const sp = specialOf(ses.id); // 18b5: ชั่วโมงกรณีพิเศษ (แสดงผล ไม่แก้เวลา Zoom)
            if (sp && zoom > 0 && (sp.exclude || []).indexOf(st.id) < 0) { o.hours = Math.min(CLASS_PRACTICE_MAX_MIN, Math.floor(Number(sp.minutes) || 0)); o.source = 'Zoom · ⭐ กรณีพิเศษ'; }
            return o;
        });
    }
    function table(rows) {
        return `<div class="va-table-wrap zm-tw"><table class="va-table zm-t"><thead><tr><th>นักศึกษา</th><th>เช็กเข้า–ออก</th><th>Zoom เข้า–ออก</th><th>Zoom (นาที)</th><th>เช็กชื่อ (นาที)</th><th>ส่วนที่ 2</th><th>ข้อสังเกต</th></tr></thead><tbody>
            ${rows.map(o => `<tr class="${o.flags.length ? 'zm-flag' : ''}"><td data-label="นักศึกษา"><code>${esc(o.st.code)}</code> ${esc(o.st.name)}</td>
                <td data-label="เช็กชื่อ">${esc(o.rec.checkInTime || '–')} – ${esc(o.rec.checkOutTime || '–')}</td>
                <td data-label="Zoom">${clock(o.firstJoin)} – ${clock(o.lastLeave)}</td>
                <td data-label="Zoom นาที">${o.zoom == null ? '–' : o.zoom}</td><td data-label="เช็กชื่อ นาที">${o.checkMin == null ? '–' : o.checkMin}</td>
                <td data-label="ส่วนที่ 2">${o.hours == null ? '–' : fmtHM(o.hours)} <span class="zm-src">(${o.source})</span></td>
                <td data-label="ข้อสังเกต">${o.flags.map(f => `<span class="va-badge va-b-amber">${esc(f)}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>`;
    }
    function zmPreview(ses) {
        const r = zs.res, students = appData.students || [];
        const entries = {}; r.entries.forEach(e => entries[e.studentId] = { intervals: e.intervals.slice() });
        Object.keys(zs.pick).forEach(k => { const sid = zs.pick[k], u = r.unmatched.find(x => x.key === k); if (sid && u) (entries[sid] = entries[sid] || { intervals: [] }).intervals.push(...u.intervals); });
        const rows = rowsFor(ses, entries);
        const opts = sel => `<option value="">— ข้าม (ไม่ใช่นักศึกษา) —</option>` + students.map(s => `<option value="${esc(s.id)}" ${sel === s.id ? 'selected' : ''}>${esc(s.code)} ${esc(s.name)}</option>`).join('');
        const nMatched = Object.keys(entries).length;
        return `<div class="zm-sum">พบ ${r.stats.rows} แถว · จับคู่ได้ <b>${r.stats.matched}</b> คน${r.unmatched.length ? ` · จับคู่ไม่ได้ <b>${r.unmatched.length}</b> รายการ` : ''}${r.stats.badRows.length ? ` · อ่านวันเวลาไม่ได้ ${r.stats.badRows.length} แถว` : ''}</div>
            ${r.unmatched.length ? `<div class="zm-un"><b>จับคู่ไม่ได้ — เลือกนักศึกษาเอง (ระบบจะจำไว้ครั้งต่อไป)</b>${r.unmatched.map(u => `<div class="zm-ur"><span>${esc(u.name || '(ไม่มีชื่อ)')}${u.email ? ` · ${esc(u.email)}` : ''} · ${u.minutes} นาที</span>
                <select onchange="zmPick('${u.key}', this.value)">${opts(zs.pick[u.key])}</select></div>`).join('')}</div>` : ''}
            <p class="zm-note">ผลเทียบ (ก่อนบันทึก) · ชั่วโมงส่วนที่ 2 = 50% ของเวลาเรียนสุทธิ ไม่เกิน 90 นาที · ใช้ Zoom เมื่อพบในไฟล์ ไม่พบใช้เวลาเช็กชื่อ</p>
            ${table(rows)}
            <div class="va-msg" id="zm-msg"></div>
            <div class="va-actions"><button type="button" class="va-secondary" onclick="zmExport()">⬇️ ส่งออก CSV</button>
            <button type="button" id="zm-save" class="va-primary" onclick="zmSave(false)">บันทึก Zoom ${nMatched} คน</button></div>`;
    }
    window.zmPick = function (key, sid) { zs.pick[key] = sid; const ses = sessions().find(s => s.id === zs.sesId); document.getElementById('zm-out').innerHTML = zmPreview(ses); };
    function payload() {
        const r = zs.res, by = {};
        r.entries.forEach(e => by[e.studentId] = e.intervals.slice());
        const aliases = [];
        Object.keys(zs.pick).forEach(k => { const sid = zs.pick[k], u = r.unmatched.find(x => x.key === k); if (sid && u) { (by[sid] = by[sid] || []).push(...u.intervals); aliases.push({ key: k, studentId: sid }); } });
        return { entries: Object.keys(by).map(sid => ({ studentId: sid, intervals: by[sid] })), aliases, unmatched: r.unmatched.filter(u => !zs.pick[u.key]).length };
    }
    window.zmSave = async function (replace) {
        const btn = document.getElementById('zm-save'), msg = document.getElementById('zm-msg');
        if (btn) { if (btn.disabled) return; btn.disabled = true; btn.textContent = 'กำลังบันทึก…'; }
        try {
            const p = payload();
            const d = await lmsCall('lmsZoomImport', Object.assign({ sessionId: zs.sesId, fileHash: zs.hash, fileName: zs.fileName, rows: zs.res.stats.rows, replace }, p));
            if (d.duplicate) { if (msg) { msg.className = 'va-msg'; msg.textContent = 'ไฟล์นี้นำเข้าคาบนี้แล้ว — ไม่บันทึกซ้ำ ชั่วโมงไม่เพิ่ม'; } if (btn) { btn.disabled = false; btn.textContent = 'บันทึกแล้ว'; } return; }
            if (d.exists) {
                if (btn) { btn.disabled = false; btn.textContent = 'บันทึก'; }
                if (msg) msg.innerHTML = `<div class="va-warn">คาบนี้มีข้อมูล Zoom แล้ว (${esc(d.import.fileName)} · ${esc(d.import.matched)} คน) — แทนที่ทั้งคาบด้วยไฟล์นี้หรือไม่? (ไม่บวกเพิ่ม)</div>
                    <button type="button" class="va-primary" onclick="zmSave(true)">แทนที่ทั้งคาบ</button>`;
                return;
            }
            const z = appData.zoom = appData.zoom || { zoomAttendance: {}, zoomImports: {}, zoomAliases: {} };
            (d.removed || []).forEach(k => delete z.zoomAttendance[k]);
            Object.keys(z.zoomAttendance).forEach(k => { if (z.zoomAttendance[k].sessionId === zs.sesId && !d.records[k]) delete z.zoomAttendance[k]; });
            Object.assign(z.zoomAttendance, d.records); z.zoomImports[zs.sesId] = d.import;
            p.aliases.forEach(a => z.zoomAliases[a.key] = { studentId: a.studentId });
            showToast(`บันทึกเวลา Zoom ${d.import.matched} คนแล้ว`, 'success');
            zs.res = null; zmRender();
            if (typeof renderApp === 'function') setTimeout(renderApp, 0);
        } catch (e) {
            if (e.auth) { closeModal(); handleAuthExpired(e.message); return; }
            if (msg) { msg.className = 'va-msg is-err'; msg.textContent = e.message; }
            if (btn) { btn.disabled = false; btn.textContent = 'ลองอีกครั้ง'; }
        }
    };
    function savedEntries(sesId) {
        const out = {}, za = zoomData().zoomAttendance || {};
        Object.keys(za).forEach(k => { const r = za[k]; if (r.sessionId === sesId) out[r.studentId] = { intervals: (r.intervals || []).map(x => [Number(x[0]), Number(x[1])]), raw: r }; });
        return out;
    }
    window.zmCompare = function (sesId) {
        const ses = (appData.sessions || []).find(s => s.id === sesId); if (!ses) return;
        const ent = savedEntries(sesId);
        const rows = rowsFor(ses, ent).map(o => { const raw = ent[o.st.id] && ent[o.st.id].raw; if (raw) { o.firstJoin = raw.firstJoin === '' ? null : Number(raw.firstJoin); o.lastLeave = raw.lastLeave === '' ? null : Number(raw.lastLeave); o.flags = Z.flags(o); } return o; });
        zs = zs || {}; zs.lastRows = rows; zs.lastSes = ses;
        modal(`<div class="zm"><p><b>${esc(ses.date)} · ${esc(ses.title || '')}</b> · มีข้อสังเกต ${rows.filter(o => o.flags.length).length} คน</p>
            ${table(rows)}<div class="va-actions"><button type="button" class="va-secondary" onclick="zmOpen()">← กลับ</button><button type="button" class="va-primary" onclick="zmExport(true)">⬇️ ส่งออก CSV</button></div></div>`);
    };
    window.zmExport = function (saved) {
        let rows, ses;
        if (saved) { rows = zs.lastRows; ses = zs.lastSes; }
        else { ses = sessions().find(s => s.id === zs.sesId); const p = payload(), ent = {}; p.entries.forEach(e => ent[e.studentId] = { intervals: e.intervals }); rows = rowsFor(ses, ent); }
        if (!rows || !ses) return;
        const cell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
        const head = ['รหัส', 'ชื่อ', 'เช็กเข้า', 'เช็กออก', 'Zoom เข้าครั้งแรก', 'Zoom ออกครั้งสุดท้าย', 'Zoom (นาที)', 'เช็กชื่อ (นาที)', 'ส่วนที่ 2 (นาที)', 'ที่มา', 'ข้อสังเกต'];
        const lines = [head].concat(rows.map(o => [o.st.code, o.st.name, o.rec.checkInTime || '', o.rec.checkOutTime || '', clock(o.firstJoin), clock(o.lastLeave), o.zoom ?? '', o.checkMin ?? '', o.hours ?? '', o.source, o.flags.join(' / ')]));
        const blob = new Blob(['\uFEFF' + lines.map(l => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `VOCP-เทียบZoom-${ses.date}-${ses.id}.csv`;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    window.zmDelete = async function (sesId) {
        if (!confirm('ลบข้อมูล Zoom ทั้งหมดของคาบนี้? ชั่วโมงส่วนที่ 2 ของคาบนี้จะกลับไปใช้เวลาเช็กชื่อ')) return;
        try {
            const d = await lmsCall('lmsZoomDelete', { sessionId: sesId });
            const z = zoomData(); (d.removed || []).forEach(k => delete z.zoomAttendance[k]); delete z.zoomImports[sesId];
            showToast('ลบข้อมูล Zoom ของคาบนี้แล้ว'); zmRender(); if (typeof renderApp === 'function') setTimeout(renderApp, 0);
        } catch (e) { showToast(e.message, 'error'); }
    };
    /* 18b5: ชั่วโมงส่วนที่ 2 กรณีพิเศษรายคาบ — Admin เลือกผู้ได้รับจากผู้ที่มีเวลา Zoom ของคาบ · ไม่แก้/ไม่สร้างเวลา Zoom */
    const SPECIAL_SHORT_MIN = 60; // อยู่ในคาบน้อยกว่านี้ = ไม่ติ๊กให้ก่อน (ให้ Admin พิจารณาเอง)
    window.zmSpecial = function (sesId) {
        if (!currentSession || currentSession.role !== 'admin') return;
        const ses = (appData.sessions || []).find(s => s.id === sesId); if (!ses) return;
        const ent = savedEntries(sesId), sp = specialOf(sesId), ex = new Set((sp && sp.exclude) || []);
        const [w0, w1] = sessionWindow(ses);
        const rows = Object.keys(ent).map(sid => { const st = (appData.students || []).find(s => s.id === sid) || { id: sid, code: sid, name: '' }; return { st, min: Z.clipLen(ent[sid].intervals, w0, w1) }; })
            .filter(r => r.min > 0).sort((a, b) => String(a.st.code).localeCompare(String(b.st.code)));
        const on = r => sp ? !ex.has(r.st.id) : r.min >= SPECIAL_SHORT_MIN;
        modal(`<div class="zm"><p><b>⭐ ชั่วโมงส่วนที่ 2 กรณีพิเศษ</b> · ${esc(ses.date)} · ${esc(ses.title || '')}</p>
            <p class="zm-note">ผู้ที่ติ๊กได้ชั่วโมงตามที่กำหนดแทนสูตร 50% · ไม่ติ๊ก = ใช้เกณฑ์ปกติ · ผู้ไม่มีเวลา Zoom ของคาบนี้ไม่อยู่ในรายการ (คิดตามปกติ) · เวลา Zoom จริงยังเก็บไว้เป็นหลักฐาน · แทนค่า ไม่บวกเพิ่ม · บันทึกใน Audit Log</p>
            <label class="zm-l">จำนวนนาที (1–90) <input id="zsp-min" type="number" min="1" max="90" value="${esc(sp ? sp.minutes : 90)}"></label>
            <label class="zm-l">เหตุผล <input id="zsp-reason" type="text" maxlength="200" value="${esc(sp ? sp.reason : '')}" placeholder="เช่น วันเปิดระบบ อนุโลมมาสาย/ออกก่อน"></label>
            <p class="zm-note">มีเวลา Zoom ${rows.length} คน · น้อยกว่า ${SPECIAL_SHORT_MIN} นาทีไม่ติ๊กให้ก่อน (โปรดพิจารณา) <button type="button" class="va-chip" onclick="document.querySelectorAll('.zsp-c').forEach(c=>c.checked=true)">ติ๊กทั้งหมด</button></p>
            <div class="va-table-wrap zm-tw"><table class="va-table zm-t"><thead><tr><th>ได้รับ</th><th>นักศึกษา</th><th>Zoom ในคาบ (นาที)</th><th>เกณฑ์ปกติ</th></tr></thead><tbody>
            ${rows.map(r => `<tr class="${r.min < SPECIAL_SHORT_MIN ? 'zm-flag' : ''}"><td data-label="ได้รับ"><input type="checkbox" class="zsp-c" value="${esc(r.st.id)}" ${on(r) ? 'checked' : ''}></td>
                <td data-label="นักศึกษา"><code>${esc(r.st.code)}</code> ${esc(r.st.name)}</td><td data-label="Zoom">${r.min}${r.min < SPECIAL_SHORT_MIN ? ' <span class="va-badge va-b-amber">เข้าชั่วครู่</span>' : ''}</td>
                <td data-label="เกณฑ์ปกติ">${fmtHM(Math.min(CLASS_PRACTICE_MAX_MIN, Math.floor(r.min * CLASS_PRACTICE_RATE)))}</td></tr>`).join('')}</tbody></table></div>
            <div class="va-msg" id="zsp-msg"></div>
            <div class="va-actions"><button type="button" class="va-secondary" onclick="zmOpen()">← กลับ</button>
            ${sp ? `<button type="button" class="va-secondary" onclick="zmSpecialSave('${esc(sesId)}', true)">ยกเลิกกรณีพิเศษ</button>` : ''}
            <button type="button" id="zsp-save" class="va-primary" onclick="zmSpecialSave('${esc(sesId)}', false)">บันทึกกรณีพิเศษ</button></div></div>`);
    };
    window.zmSpecialSave = async function (sesId, remove) {
        const btn = document.getElementById('zsp-save'), msg = document.getElementById('zsp-msg');
        if (btn && btn.disabled) return;
        const body = { sessionId: sesId };
        if (remove) { if (!confirm('ยกเลิกชั่วโมงกรณีพิเศษของคาบนี้? ทุกคนจะกลับไปใช้เกณฑ์ปกติ')) return; body.remove = true; }
        else {
            body.minutes = Number((document.getElementById('zsp-min') || {}).value);
            body.reason = String((document.getElementById('zsp-reason') || {}).value || '').trim();
            if (!body.reason) { if (msg) { msg.className = 'va-msg is-err'; msg.textContent = 'กรุณาระบุเหตุผล'; } return; }
            body.exclude = [...document.querySelectorAll('.zsp-c')].filter(c => !c.checked).map(c => c.value);
        }
        if (btn) { btn.disabled = true; btn.textContent = 'กำลังบันทึก…'; }
        try {
            const d = await lmsCall('lmsPracticeSpecial', body);
            const z = appData.zoom = appData.zoom || { zoomAttendance: {}, zoomImports: {}, zoomAliases: {} };
            z.practiceSpecial = z.practiceSpecial || {};
            if (d.removed) delete z.practiceSpecial[sesId]; else z.practiceSpecial[sesId] = d.record;
            showToast(remove ? 'ยกเลิกกรณีพิเศษแล้ว' : 'บันทึกชั่วโมงกรณีพิเศษแล้ว', 'success');
            zs = zs || {}; zs.sesId = sesId; zs.res = null; zs.pick = {}; zmRender();
            if (typeof renderApp === 'function') setTimeout(renderApp, 0);
        } catch (e) {
            if (e.auth) { closeModal(); handleAuthExpired(e.message); return; }
            if (msg) { msg.className = 'va-msg is-err'; msg.textContent = e.message; }
            if (btn) { btn.disabled = false; btn.textContent = 'ลองอีกครั้ง'; }
        }
    };
})();
