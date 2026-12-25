/* 18b13.1: ผลสะท้อนการเรียนรู้ (Admin ทุกวิชา · ผู้อำนวยการหลักสูตรแบบไม่ระบุตัวตน)
 * - โหลดเมื่อเปิดหน้านี้เท่านั้น · ใช้รูปแบบเดียวกับภาพรวมหลักสูตร (director.css)
 * - ตัวเลขสรุปมาจาก lmsReflectionSummary · เนื้อหาเปิดทีละรายการได้เฉพาะผู้ตรวจที่ได้รับมอบหมาย (lmsReviewRead เงื่อนไขเดิม)
 */
(function () {
    const esc = v => escapeHTML(String(v == null ? '' : v));
    const js = v => String(v == null ? '' : v).replace(/[^A-Za-z0-9 _:.\-]/g, c => '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4));
    const F = [['gained', 'สาระสำคัญที่ได้เรียนรู้'], ['struck', 'ประเด็นที่ประทับใจหรือตระหนักรู้'], ['applied', 'แนวทางการนำไปใช้'], ['message', 'คำถามหรือข้อเสนอแนะ']];
    const LEARN = ['ได้ความรู้ใหม่', 'เกิดความคิดใหม่', 'เข้าใจสิ่งที่เรียนมากขึ้น', 'เกิดการตระหนักรู้ในตนเอง', 'เชื่อมโยงกับประสบการณ์เดิมได้', 'ยังมีข้อสงสัย', 'ยังไม่แน่ใจ'];
    const DOUBT = LEARN.slice(5);
    const rf = window.rfState = { subj: '', teacher: '', from: '', to: '', ses: '', data: null, uid: '', loading: false, err: '', busy: false, open: {} };
    const pct = (a, b) => b ? Math.round(a * 100 / b) : null, pt = v => v == null ? '–' : v + '%';
    const isAdm = () => currentSession.role === 'admin';
    const sesOf = id => (appData.sessions || []).find(s => s.id === id);

    async function load(force) {
        if (rf.loading || (rf.data && !force)) return;
        const uid = currentSession.userId; rf.loading = true; rf.err = '';
        try { const d = await lmsCall('lmsReflectionSummary'); if (currentSession && currentSession.userId === uid) { rf.data = d; rf.uid = uid; } }
        catch (e) { if (e.auth) { rf.loading = false; return handleAuthExpired(e.message); } rf.err = e.message || 'โหลดไม่สำเร็จ'; }
        rf.loading = false; if (currentTab === 'reflect') renderApp();
    }
    const all = () => (rf.data ? rf.data.rows : []).map(r => Object.assign({ ses: sesOf(r.sessionId) }, r)).filter(r => r.ses && classTimeOverdue(r.ses)).sort((a, b) => String(a.ses.date).localeCompare(String(b.ses.date)));
    const pass = (r, skip) => (skip === 'subj' || !rf.subj || r.subject === rf.subj) && (skip === 'teacher' || !rf.teacher || r.teachers.includes(rf.teacher)) && (!rf.from || r.ses.date >= rf.from) && (!rf.to || r.ses.date <= rf.to) && (skip === 'ses' || !rf.ses || r.sessionId === rf.ses);
    function sum(rows) {
        const o = { present: 0, sent: 0, commented: 0, f: { gained: 0, struck: 0, applied: 0, message: 0 }, learnedN: 0, learned: {}, sess: rows.length, few: 0, lfew: 0, withRf: 0 };
        rows.forEach(r => {
            if (r.learnedFew) o.lfew++;
            o.learnedN += r.learnedN; LEARN.forEach(x => o.learned[x] = (o.learned[x] || 0) + (r.learned[x] || 0));
            if (r.few) { o.few++; return; }
            o.present += r.present; o.sent += r.sent; o.commented += r.commented; if (r.sent) o.withRf++;
            F.forEach(([k]) => o.f[k] += r.f[k]);
        });
        o.rate = pct(o.sent, o.present); o.fb = pct(o.commented, o.sent); return o;
    }
    const doubt = r => r.learnedN ? Math.max(...DOUBT.map(x => pct(r.learned[x] || 0, r.learnedN))) : null;
    const name = r => sessionDisplayTitle(r.ses);
    const day = d => formatThaiDate(d);
    /** ข้อสังเกตจากตัวเลข (เกณฑ์แสดงไว้บนหน้า ไม่ใช่การประเมินผู้สอน) */
    function hints(rows) {
        const out = [];
        rows.forEach(r => {
            const d = doubt(r); if (d != null && d >= 30) out.push([r, `ผู้เรียน ${d}% ยังมีข้อสงสัยหรือยังไม่แน่ใจ`, 'ทบทวนประเด็นสำคัญต้นคาบถัดไป']);
            if (r.few) return;
            const p = pct(r.sent, r.present); if (r.present >= 3 && p < 50) out.push([r, `ตอบสะท้อน ${p}% ของผู้เข้าเรียน`, 'เผื่อเวลาท้ายคาบให้เขียนสะท้อน']);
            if (r.sent >= 3 && pct(r.commented, r.sent) < 50) out.push([r, `ได้รับข้อคิดเห็นแล้ว ${pct(r.commented, r.sent)}%`, 'ตอบกลับผู้เรียนเพิ่ม']);
        });
        return out.reverse();
    }
    const tone = v => v == null ? '' : v >= 80 ? 'ok' : v >= 60 ? 'mid' : 'low';
    const bar = (v, t) => `<span class="pd-bar ${t == null ? tone(v) : t}" role="img" aria-label="${pt(v)}"><i style="width:${Math.min(100, v || 0)}%"></i></span>`;
    const meter = v => `<div class="pd-meter"><b>${pt(v)}</b>${bar(v)}</div>`;
    const card = (t, b, r) => `<section class="pd-card"><header><h3>${t}</h3>${r || ''}</header>${b}</section>`;
    const empty = t => `<p class="pd-empty">${t}</p>`;
    const table = (h, rows) => rows.length ? `<div class="pd-tw"><table class="pd-t"><thead><tr>${h.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${esc(h[i])}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : empty('ไม่มีข้อมูลตามที่เลือก');
    const tile = (icon, label, val, sub) => `<div class="pd-tile"><i>${vpIcon(icon)}</i><span>${label}</span><b>${val}</b><small>${sub}</small></div>`;
    const FEW = '<span class="pd-chip">น้อยกว่า 3 คน</span>';

    function filters(rows) {
        const sel = (k, label, opts) => `<label class="pd-f"><span>${label}</span><select onchange="rfSet('${k}',this.value)">${opts.map(([v, t]) => `<option value="${esc(v)}" ${rf[k] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
        const date = (k, label) => `<label class="pd-f"><span>${label}</span><input type="date" value="${esc(rf[k])}" onchange="rfSet('${k}',this.value)"></label>`;
        const teachers = [...new Set(rows.filter(r => pass(Object.assign({}, r), 'teacher')).flatMap(r => r.teachers))].sort((a, b) => a.localeCompare(b, 'th'));
        if (rf.teacher && !teachers.includes(rf.teacher)) teachers.push(rf.teacher);
        const ses = rows.filter(r => pass(r, 'ses'));
        return `<div class="pd-filters rf-filters">${sel('subj', 'รายวิชา', [['', 'ทุกวิชา']].concat(SUBJECTS.map(s => [s.code, s.code])))}${sel('teacher', 'ผู้สอน', [['', 'ทุกท่าน']].concat(teachers.map(t => [t, t])))}${date('from', 'ตั้งแต่วันที่')}${date('to', 'ถึงวันที่')}${sel('ses', 'คาบเรียน', [['', 'ทุกคาบ']].concat(ses.slice().reverse().map(r => [r.sessionId, day(r.ses.date) + ' · ' + name(r)])))}
            ${rf.subj || rf.teacher || rf.from || rf.to || rf.ses ? '<button type="button" class="pd-clear" onclick="rfClear()">ล้างตัวกรอง</button>' : ''}</div>`;
    }
    const learnHtml = o => o.learnedN ? `<ul class="pd-dist rf-dist">${LEARN.map(x => { const v = pct(o.learned[x], o.learnedN); return `<li><span>${x}</span>${bar(v, DOUBT.includes(x) ? 'mid' : '')}<b>${v}%</b></li>`; }).join('')}</ul><p class="pd-note">คิดจากคำตอบหลังเรียน ${o.learnedN} ครั้ง เลือกได้มากกว่า 1 ข้อ${o.lfew ? ` · ไม่รวม ${o.lfew} คาบที่ตอบน้อยกว่า 3 คน` : ''}</p>` : empty(o.lfew ? 'คาบที่เลือกตอบน้อยกว่า 3 คน จึงไม่แสดงรายละเอียด' : 'ยังไม่มีคำตอบหลังเรียน');
    const fieldHtml = o => o.sent ? `<ul class="pd-dist rf-dist">${F.map(([k, t]) => `<li><span>${t}</span>${bar(pct(o.f[k], o.sent), '')}<b>${pct(o.f[k], o.sent)}%</b></li>`).join('')}</ul><p class="pd-note">สัดส่วนของ Reflection ที่เขียนตอบแต่ละหัวข้อ</p>` : empty('ยังไม่มี Reflection ที่แสดงได้');
    function people(r) { // Admin เท่านั้น
        const L = (appData.students || []).map(st => ({ st, rec: attRecord(st.id, r.sessionId) })).filter(x => reflectionHasContent(x.rec.reflection));
        return card('Reflection รายบุคคล', `<p class="pd-note">${currentSession.contentReviewer ? 'เปิดอ่านทีละรายการ ระบบบันทึกการเปิดอ่านทุกครั้ง' : 'ข้อความเปิดอ่านได้เฉพาะอาจารย์ประจำวิชาและผู้ตรวจที่ได้รับมอบหมาย'}</p>` + (L.length ? `<ul class="rf-people">${L.map(({ st, rec }) => {
            const k = st.id + '_' + r.sessionId, c = rf.open[k];
            return `<li><div class="rf-p"><span><b>${esc(st.name)}</b><small>${esc(st.code)}</small></span>${currentSession.contentReviewer ? `<button type="button" class="pd-link" onclick="rfRead('${js(k)}')" ${c === 'load' ? 'disabled' : ''}>${c === 'load' ? 'กำลังเปิด…' : c ? 'ปิด' : 'เปิดอ่าน'}</button>` : `<span class="pd-chip ${reflectionCommented(rec) ? 'ok' : ''}">${reflectionCommented(rec) ? 'มีข้อคิดเห็นแล้ว' : 'ส่งแล้ว'}</span>`}</div>${c && c !== 'load' ? `<div class="pd-ans">${F.map(([f, t]) => c.reflection[f] ? `<b>${t}</b><p class="pd-text">${esc(c.reflection[f])}</p>` : '').join('')}${c.reflectionComment ? `<b>ข้อคิดเห็นของอาจารย์</b><p class="pd-text">${esc(c.reflectionComment)}</p>` : ''}</div>` : ''}</li>`;
        }).join('')}</ul>` : empty('ยังไม่มีผู้ส่งในคาบนี้')));
    }
    const lastCell = r => { const d = doubt(r); return d == null ? '–' : `<span class="pd-chip ${d >= 30 ? 'mid' : 'ok'}">${d}%</span>`; };
    const scopeText = () => [rf.subj || 'ทุกวิชา', rf.teacher || 'ผู้สอนทุกท่าน', rf.from || rf.to ? `${rf.from ? day(rf.from) : 'เริ่มหลักสูตร'} – ${rf.to ? day(rf.to) : 'ปัจจุบัน'}` : 'ทุกช่วงวันที่', rf.ses && sesOf(rf.ses) ? sessionDisplayTitle(sesOf(rf.ses)) : 'ทุกคาบ'].join(' · ');

    window.rfRender = function () {
        if (rf.uid && rf.uid !== currentSession.userId) Object.assign(rf, { data: null, uid: '', open: {}, subj: '', teacher: '', from: '', to: '', ses: '', err: '' });
        const ro = !!currentSession.viewAs;
        const head = `<div class="pd-head"><div><h1>ผลสะท้อนการเรียนรู้</h1><p>${isAdm() ? 'ภาพรวมทุกรายวิชา' : 'ภาพรวมแบบไม่ระบุตัวตน'}</p></div>${rf.data ? `<div class="rf-acts"><button type="button" class="pd-link" onclick="rfReload()">โหลดข้อมูลล่าสุด</button>${ro ? '' : `<button type="button" class="pd-main" onclick="rfExport('xlsx')" ${rf.busy ? 'disabled' : ''}>${vpIcon('doc')}Excel</button><button type="button" class="pd-main" onclick="rfExport('pdf')" ${rf.busy ? 'disabled' : ''}>${vpIcon('doc')}PDF</button>`}</div>` : ''}</div>`;
        if (!rf.data) {
            if (!rf.err) setTimeout(load, 0);
            return `<div class="pd rf">${head}${rf.err ? `<p class="pd-empty">${esc(rf.err)}<br><button type="button" class="pd-link" onclick="rfReload()">ลองอีกครั้ง</button></p>` : '<p class="pd-empty" role="status">กำลังโหลดผลสะท้อนการเรียนรู้…</p>'}</div>`;
        }
        const base = all(), rows = base.filter(r => pass(r)), o = sum(rows), H = hints(rows);
        const cell = (r, f) => r.few ? FEW : f(r);
        return `<div class="pd rf">${head}${filters(base)}
            <div class="pd-tiles rf-tiles">${tile('teach', 'คาบที่เรียนแล้ว', o.sess, `มีผลสะท้อน ${o.withRf} คาบ`)}${tile('pen', 'ตอบสะท้อน', pt(o.rate), `${o.sent} จาก ${o.present} ครั้งที่เข้าเรียน`)}${tile('chat', 'ได้รับข้อคิดเห็น', pt(o.fb), `${o.commented} จาก ${o.sent} รายการ`)}${tile('bubble', 'คำถามและข้อเสนอแนะ', o.f.message, 'จำนวนรายการ')}</div>
            ${o.few ? `<p class="pd-note">ไม่รวม ${o.few} คาบที่มีผู้ตอบน้อยกว่า 3 คน เพื่อไม่ให้ระบุตัวผู้ตอบได้</p>` : ''}
            <div class="pd-2">${card('สิ่งที่ผู้เรียนได้รับหลังเรียน', learnHtml(o))}${card('หัวข้อที่ผู้เรียนเขียนสะท้อน', fieldHtml(o))}</div>
            ${card('ข้อสังเกตเพื่อพัฒนาหลักสูตร', H.length ? `<ul class="rf-hints">${H.slice(0, rf.more ? 99 : 6).map(([r, a, b]) => `<li><b>${esc(name(r))}</b><small>${day(r.ses.date)}</small><p>${a} · ${b}</p></li>`).join('')}</ul>${H.length > 6 ? `<button type="button" class="pd-link" onclick="rfState.more=!rfState.more;renderApp()">${rf.more ? 'แสดงน้อยลง' : `ดูทั้งหมด ${H.length} ข้อ`}</button>` : ''}<p class="pd-note">เกณฑ์แสดงผล: ยังสงสัยหรือไม่แน่ใจตั้งแต่ 30% · ตอบสะท้อนต่ำกว่า 50% · ได้รับข้อคิดเห็นต่ำกว่า 50%</p>` : empty('ไม่พบประเด็นตามเกณฑ์ในช่วงที่เลือก'))}
            ${rf.ses ? '' : card('แยกตามรายวิชา', table(['รายวิชา', 'คาบ', 'ตอบสะท้อน', 'ได้รับข้อคิดเห็น', 'ยังสงสัยหรือไม่แน่ใจ'], SUBJECTS.filter(s => !rf.subj || s.code === rf.subj).map(s => { const R = rows.filter(r => r.subject === s.code), x = sum(R); return [`<b>${esc(s.code)}</b>`, x.sess, meter(x.rate), meter(x.fb), lastCell(x)]; })))}
            ${rf.ses && isAdm() && rows[0] ? people(rows[0]) : card('แยกตามคาบเรียน', table(['คาบเรียน', 'ผู้สอน', 'ตอบสะท้อน', 'ได้รับข้อคิดเห็น', 'ยังสงสัยหรือไม่แน่ใจ'], rows.slice().reverse().map(r => [`<button type="button" class="pd-who" onclick="rfSet('ses','${js(r.sessionId)}',1)"><b>${esc(name(r))}</b><small>${day(r.ses.date)}</small></button>`, esc(r.teachers.join(', ') || '–'), cell(r, x => meter(pct(x.sent, x.present))), cell(r, x => meter(pct(x.commented, x.sent))), lastCell(r)])))}
            <p class="pd-note">ไม่รวมบันทึกภาวนาส่วนตัว อารมณ์และพลังชีวิต และข้อมูลการปรึกษา · อัปเดต ${new Date(rf.data.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</p></div>`;
    };

    window.rfSet = (k, v, up) => { rf[k] = v; if (k !== 'ses') { const r = rf.ses && all().find(x => x.sessionId === rf.ses); if (r && !pass(r)) rf.ses = ''; } rf.open = {}; renderApp(); if (up) window.scrollTo({ top: 0 }); };
    window.rfClear = () => { Object.assign(rf, { subj: '', teacher: '', from: '', to: '', ses: '', open: {} }); renderApp(); };
    window.rfReload = () => { rf.data = null; rf.err = ''; rf.open = {}; renderApp(); };
    window.rfRead = async k => {
        if (rf.open[k]) { delete rf.open[k]; renderApp(); return; }
        rf.open[k] = 'load'; renderApp();
        try { rf.open[k] = (await lmsCall('lmsReviewRead', { kind: 'reflection', key: k })).content; }
        catch (e) { delete rf.open[k]; if (e.auth) return handleAuthExpired(e.message); showToast(e.message || 'เปิดไม่สำเร็จ', 'error'); }
        renderApp();
    };
    const nz = v => v == null ? '' : v;
    window.rfSheets = function () {
        const rows = all().filter(r => pass(r)), o = sum(rows), few = 'น้อยกว่า 3 คน';
        const line = r => [nz(r.present), nz(r.sent), nz(pct(r.sent, r.present)), nz(r.commented), nz(pct(r.commented, r.sent))];
        return [
            { name: 'สรุป', rows: [['ผลสะท้อนการเรียนรู้', ''], ['ขอบเขต', scopeText()], ['ออกรายงานเมื่อ', new Date().toLocaleString('th-TH')], ['คาบที่เรียนแล้ว', o.sess], ['ครั้งที่เข้าเรียน', o.present], ['ตอบสะท้อน (รายการ)', o.sent], ['ตอบสะท้อน (%)', nz(o.rate)], ['ได้รับข้อคิดเห็น (%)', nz(o.fb)]].concat(F.map(([k, t]) => [t + ' (รายการ)', o.f[k]]), [['คาบที่ไม่แสดงเพราะตอบน้อยกว่า 3 คน', o.few]]) },
            { name: 'สิ่งที่ได้รับหลังเรียน', rows: [['คำตอบ', 'จำนวน', 'ร้อยละ']].concat(LEARN.map(x => [x, o.learned[x] || 0, nz(pct(o.learned[x], o.learnedN))]), [['ผู้ตอบทั้งหมด (ครั้ง)', o.learnedN, '']]) },
            { name: 'รายวิชา', rows: [['รายวิชา', 'คาบ', 'เข้าเรียน (ครั้ง)', 'ตอบสะท้อน', 'ตอบ (%)', 'ได้รับข้อคิดเห็น', 'ข้อคิดเห็น (%)', 'ยังสงสัยหรือไม่แน่ใจ (%)']].concat(SUBJECTS.filter(s => !rf.subj || s.code === rf.subj).map(s => { const x = sum(rows.filter(r => r.subject === s.code)); return [s.code + ' ' + s.name, x.sess].concat(line(x), [nz(doubt(x))]); })) },
            { name: 'รายคาบ', rows: [['วันที่', 'รายวิชา', 'คาบเรียน', 'ผู้สอน', 'เข้าเรียน', 'ตอบสะท้อน', 'ตอบ (%)', 'ได้รับข้อคิดเห็น', 'ข้อคิดเห็น (%)', 'ยังสงสัยหรือไม่แน่ใจ (%)']].concat(rows.map(r => [r.ses.date, r.subject, sessionDisplayTitle(r.ses), r.teachers.join(', ')].concat(r.few ? [few, few, few, few, few] : line(r), [nz(doubt(r))]))) },
            { name: 'ข้อสังเกต', rows: [['วันที่', 'คาบเรียน', 'ข้อสังเกต', 'ข้อเสนอ']].concat(hints(rows).map(([r, a, b]) => [r.ses.date, name(r), a, b])) }
        ];
    };
    function print(sheets) { // PDF: ใช้หน้าต่างพิมพ์ของเบราว์เซอร์ (ตัวอักษรไทยคมชัด ไม่ต้องใช้บริการภายนอก)
        const el = document.createElement('div'), t0 = document.title; el.id = 'rf-print';
        el.innerHTML = `<h1>ผลสะท้อนการเรียนรู้ · ${esc((appData.courseInfo || {}).name || 'หลักสูตร ป.จว.')}</h1><p>${esc(scopeText())}<br>ออกรายงาน ${new Date().toLocaleString('th-TH')} · ข้อมูลสรุปไม่ระบุตัวตน</p>` + sheets.map((s, i) => { const R = i ? s.rows : s.rows.slice(3); return `<h2>${esc(s.name)}</h2><table>${i ? `<thead><tr>${R[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>` : ''}<tbody>${(i ? R.slice(1) : R).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('') || '<tr><td>ไม่มีข้อมูล</td></tr>'}</tbody></table>`; }).join('');
        document.getElementById('rf-print')?.remove(); document.body.appendChild(el);
        document.title = `ผลสะท้อนการเรียนรู้_${getTodayISO()}`;
        const done = () => { el.remove(); document.title = t0; window.removeEventListener('afterprint', done); };
        window.addEventListener('afterprint', done); window.print();
    }
    window.rfExport = async function (format) {
        if (rf.busy) return; rf.busy = true; renderApp();
        try {
            await lmsCall('lmsReflectionExport', { scope: scopeText(), format });
            const sh = rfSheets();
            if (format === 'pdf') { showToast('เลือก "บันทึกเป็น PDF" ในหน้าต่างพิมพ์'); setTimeout(() => print(sh), 50); }
            else { csDownload(csXlsx(sh), `ผลสะท้อนการเรียนรู้_${getTodayISO()}.xlsx`); showToast('ส่งออก Excel แล้ว'); }
        } catch (e) { if (e.auth) { rf.busy = false; return handleAuthExpired(e.message); } showToast(e.message || 'ส่งออกไม่สำเร็จ', 'error'); }
        rf.busy = false; renderApp();
    };
})();
