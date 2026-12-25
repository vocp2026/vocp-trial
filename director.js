/* 18b13: ภาพรวมหลักสูตร สำหรับผู้อำนวยการหลักสูตร (Program Director)
 * - โหลดเฉพาะบัญชีที่ได้รับสิทธิ์ (pdLoad ใน index.html) บทบาทอื่นไม่ดาวน์โหลดไฟล์นี้
 * - อ่านจากข้อมูลและสูตรเดิมของระบบ (subjectSummary · isPresentRec · pmLedger) ไม่ตั้งเกณฑ์ใหม่ · ไม่แก้คะแนน
 * - ความเห็นส่งผ่าน lmsDirectorNote (เซิร์ฟเวอร์ตรวจสิทธิ์ทุกครั้ง) · ไม่แสดงเนื้อหาส่วนตัว
 */
(function () {
    const esc = v => escapeHTML(String(v == null ? '' : v));
    const js = v => String(v == null ? '' : v).replace(/[^A-Za-z0-9 _:.\-]/g, c => '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4));
    const TABS = [['home', 'ภาพรวม', 'home'], ['att', 'การเข้าเรียน', 'check'], ['hw', 'การบ้าน', 'clip'], ['score', 'คะแนน', 'pen'], ['prac', 'ปฏิบัติธรรม', 'lotus'], ['person', 'รายบุคคล', 'user']];
    const PARTS = [['p1', 'ส่วนที่ 1', 'ณ สถานปฏิบัติธรรม', '#2F8F6E'], ['p2', 'ส่วนที่ 2', 'ในชั้นเรียน', '#C9A24B'], ['p3', 'ส่วนที่ 3', 'ประจำวัน', '#6FA9C9'], ['p4', 'ส่วนที่ 4', 'วิปัสสนา 30 วัน', '#D98BA6']];
    const MARK = { read: ['อ่านแล้ว', 'read'], good: ['ดีเด่น', 'good'], improve: ['ควรพัฒนาเพิ่ม', 'improve'] };
    const pd = window.pdState = { tab: 'home', batch: '', term: '', subj: '', group: '', sid: '', ses: '', aid: '', show: 'sent', sort: 'code', drafts: {}, editing: {}, busy: '', exporting: false };
    const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
    const pct = (a, b) => b ? Math.round(a * 100 / b) : null;
    const pt = v => v == null ? '–' : v + '%';
    const hrs = m => (Math.round(num(m) / 6) / 10).toLocaleString('th-TH');
    const when = v => { const d = new Date(v); return v && !isNaN(d) ? d.toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' น.' : '-'; };
    const tone = v => v == null ? '' : v >= 80 ? 'ok' : v >= 60 ? 'mid' : 'low';
    const canWrite = () => !currentSession.viewAs;

    /* ── ขอบเขตที่เลือก (รุ่น/ภาคการศึกษาอ่านจากข้อมูล จึงรองรับหลายรุ่นในอนาคต) ── */
    function defBatch() { return String((appData.courseInfo || {}).batch || '').split('•').map(x => x.trim()); }
    const batchOf = st => String(st.batch || defBatch()[0] || 'รุ่นที่ 1');
    const termOf = x => String((x && x.term) || defBatch()[1] || 'ภาคเรียนที่ 1/2569');
    const uniq = a => [...new Set(a)].filter(Boolean);
    const byCode = (a, b) => String(a.code || '').localeCompare(String(b.code || ''), 'th', { numeric: true });
    function pool() { return (appData.students || []).filter(s => (!pd.batch || batchOf(s) === pd.batch) && (!pd.group || String(classGroupOf(s) || '-') === pd.group)).sort(byCode); }
    function studs() { const p = pool(); return pd.sid ? p.filter(s => s.id === pd.sid) : p; }
    function subjects() { return SUBJECTS.filter(s => !pd.subj || s.code === pd.subj); }
    function sessions(code) { return (appData.sessions || []).filter(s => { const c = subjectOfSession(s); return c && (code ? c === code : !pd.subj || c === pd.subj) && (!pd.term || termOf(s) === pd.term); }).sort((a, b) => String(a.date).localeCompare(String(b.date))); }
    const held = s => classTimeOverdue(s);
    function asgs(code) { return sortAssignments((appData.assignments || []).filter(a => (code ? a.subject === code : !pd.subj || a.subject === pd.subj) && (!pd.term || termOf(a) === pd.term))); }

    /* ── คำนวณ (เกณฑ์เดิม) ── */
    const zoomMin = (sid, ses) => { const z = ((appData.zoom || {}).zoomAttendance || {})[sid + '_' + ses]; return z ? Math.round(num(z.minutes)) : null; };
    function attKind(sid, ses) {
        const r = attRecord(sid, ses.id);
        if (r.teacherStatus === 'สาย') return 'late';
        if (r.teacherStatus === 'ลา') return 'leave';
        if (isPresentRec(r)) return 'in';
        return 'miss';
    }
    function attOf(list, sess) {
        const o = { in: 0, late: 0, leave: 0, miss: 0, n: 0, zoomOnly: 0 };
        sess.forEach(ses => list.forEach(st => { const k = attKind(st.id, ses); o[k]++; o.n++; if (k === 'miss' && zoomMin(st.id, ses.id)) o.zoomOnly++; }));
        o.pct = pct(o.in + o.late, o.n); return o;
    }
    const subOf = (a, sid) => (appData.submissions || {})[subKey(a.id, sid)] || {};
    const isSent = s => !!(s.text || s.link);
    function hwOf(list, as) {
        const o = { need: 0, sent: 0, late: 0, graded: 0, score: 0, max: 0 }, today = getTodayISO();
        as.forEach(a => list.forEach(st => {
            const s = subOf(a, st.id); o.need++;
            if (isSent(s)) o.sent++; else if (a.dueDate && a.dueDate < today) o.late++;
            if (hasScore(s.score)) { o.score += num(s.score); o.max += num(a.maxScore); if (isSent(s)) o.graded++; }
        }));
        o.miss = o.need - o.sent; o.wait = o.sent - o.graded; o.pct = pct(o.sent, o.need); o.avg = pct(o.score, o.max); return o;
    }
    // คะแนนรวมรายวิชา: สูตรเดียวกับหน้าอาจารย์ + ยอดคะแนนบันทึกการปรึกษา (เฉพาะตัวเลข) จากเซิร์ฟเวอร์
    function scoreOf(sid, code) {
        const s = subjectSummary(sid, code), L = ((appData.director || {}).logScores || {})[sid + '_' + code];
        const c = L || { score: s.cScore, max: s.cMax, n: s.cCount };
        const total = s.hwScore + s.pScore + c.score, max = s.hwMax + s.pMax + c.max;
        return { hw: s.hwScore, hwMax: s.hwMax, p: s.pScore, pMax: s.pMax, c: c.score, cMax: c.max, total, max, pct: pct(total, max), fin: finalEval(sid, code) };
    }
    let led = {};
    const ledger = sid => led[sid] || (led[sid] = pmLedger(sid));
    function pracOf(list) {
        const o = { total: 0, p1: 0, p2: 0, p3: 0, p4: 0, done: 0, pending: 0, bands: [0, 0, 0, 0, 0], target: PRACTICE_TARGET_DAYS * PRACTICE_DAY_MIN, countDaily: true };
        list.forEach(st => {
            const L = ledger(st.id), p = L.total / L.target * 100;
            ['p1', 'p2', 'p3', 'p4', 'total'].forEach(k => o[k] += L[k]); o.pending += L.pendingTotal; o.countDaily = L.countDaily;
            if (p >= 100) o.done++;
            o.bands[L.total <= 0 ? 0 : p < 25 ? 1 : p < 50 ? 2 : p < 100 ? 3 : 4]++;
        });
        o.avg = list.length ? o.total / list.length : 0; o.pct = list.length ? Math.round(o.avg / o.target * 100) : null; return o;
    }

    /* ── ส่วนประกอบหน้า ── */
    const bar = (v, t) => `<span class="pd-bar ${t || tone(v)}" role="img" aria-label="${pt(v)}"><i style="width:${Math.min(100, v || 0)}%"></i></span>`;
    const meter = (v, t) => `<div class="pd-meter"><b>${pt(v)}</b>${bar(v, t)}</div>`;
    const tile = (icon, label, val, sub, tab, t) => `<button type="button" class="pd-tile ${t || ''}" onclick="pdTab('${tab}')"><i>${vpIcon(icon)}</i><span>${label}</span><b>${val}</b><small>${sub}</small></button>`;
    const card = (title, body, right) => `<section class="pd-card"><header><h3>${title}</h3>${right || ''}</header>${body}</section>`;
    const empty = t => `<p class="pd-empty">${t}</p>`;
    function table(heads, rows, cls) {
        if (!rows.length) return empty('ไม่มีข้อมูลตามที่เลือก');
        return `<div class="pd-tw"><table class="pd-t ${cls || ''}"><thead><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${esc(String(heads[i]).replace(/<[^>]+>/g, ''))}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    const who = st => `<button type="button" class="pd-who" onclick="pdPerson('${js(st.id)}')"><b>${esc(st.name)}</b><small>${esc(st.code)}${classGroupOf(st) ? ' · กลุ่ม ' + classGroupOf(st) : ''}</small></button>`;
    const chip = (t, c) => `<span class="pd-chip ${c || ''}">${t}</span>`;
    const dot = c => `<i class="pd-dot" style="background:${({ 'จว 001': '#2563EB', 'จว 002': '#059669', 'จว 003': '#7C3AED', 'จว 004': '#F97316' })[c] || '#94A3B8'}"></i>`;

    function filters() {
        const all = appData.students || [], batches = uniq(all.map(batchOf)), terms = uniq((appData.sessions || []).concat(appData.assignments || []).map(termOf));
        const groups = uniq(all.filter(s => !pd.batch || batchOf(s) === pd.batch).map(s => String(classGroupOf(s) || '-'))).sort((a, b) => a.localeCompare(b, 'th', { numeric: true }));
        const sel = (id, label, cur, opts) => `<label class="pd-f pd-f-${id}${opts.length < 2 ? ' one' : ''}"><span>${label}</span><select id="pd-${id}" onchange="pdSet('${id}', this.value)">${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
        const one = (list, none) => list.length === 1 ? [['', list[0]]] : [['', none]].concat(list.map(x => [x, x]));
        const on = pd.batch || pd.term || pd.subj || pd.group || pd.sid;
        return `<div class="pd-filters">
            ${sel('batch', 'รุ่น', pd.batch, one(batches, 'ทุกรุ่น'))}${sel('term', 'ภาคการศึกษา', pd.term, one(terms, 'ทุกภาค'))}
            ${sel('subj', 'รายวิชา', pd.subj, [['', 'ทุกวิชา']].concat(SUBJECTS.map(s => [s.code, s.code + ' ' + s.name])))}
            ${sel('group', 'กลุ่ม', pd.group, [['', 'ทุกกลุ่ม']].concat(groups.map(g => [g, g === '-' ? 'ยังไม่จัดกลุ่ม' : 'กลุ่ม ' + g])))}
            ${sel('sid', 'นักศึกษา', pd.sid, [['', 'ทุกคน']].concat(pool().map(s => [s.id, s.code + ' ' + s.name])))}
            ${on ? '<button type="button" class="pd-clear" onclick="pdClear()">ล้างตัวเลือก</button>' : ''}</div>`;
    }

    /* ── 1. ภาพรวม ── */
    function follow(list) {
        const as = asgs(), ss = sessions().filter(held);
        return list.map(st => ({ st, late: hwOf([st], as).late, miss: attOf([st], ss).miss })).filter(x => x.late || x.miss).sort((a, b) => (b.late + b.miss) - (a.late + a.miss) || byCode(a.st, b.st));
    }
    function home() {
        const L = studs(), ss = sessions(), done = ss.filter(held), at = attOf(L, done), hw = hwOf(L, asgs()), pr = pracOf(L), f = follow(L);
        const rows = subjects().map(s => {
            const all = sessions(s.code), a = attOf(L, all.filter(held)), h = hwOf(L, asgs(s.code));
            return [`<button type="button" class="pd-who" onclick="pdSet('subj','${js(s.code)}')"><b>${dot(s.code)}${esc(s.code)}</b><small>${esc(s.name)}</small></button>`, `${all.filter(held).length}/${all.length}`, meter(a.pct), a.miss, meter(h.pct), h.late ? chip(h.late, 'low') : '0', h.wait, h.avg == null ? '–' : h.avg + '%'];
        });
        return `<div class="pd-tiles">
            ${tile('group', 'นักศึกษา', L.length, 'รูป/คน', 'person')}
            ${tile('check', 'การเข้าเรียน', pt(at.pct), `จาก ${done.length} คาบที่ผ่านมา`, 'att', tone(at.pct))}
            ${tile('clip', 'การส่งงาน', pt(hw.pct), `ส่งแล้ว ${hw.sent}/${hw.need} ชิ้น`, 'hw', tone(hw.pct))}
            ${tile('clock', 'งานค้างส่ง', hw.late, 'ชิ้นที่เลยกำหนด', 'hw', hw.late ? 'low' : 'ok')}
            ${tile('pen', 'คะแนนเฉลี่ย', pt(hw.avg), 'เฉพาะการบ้านที่ตรวจแล้ว', 'score', tone(hw.avg))}
            ${tile('lotus', 'ภาวนาเฉลี่ย', hrs(pr.avg), `ชั่วโมง/คน (${pt(pr.pct)} ของเป้าหมาย)`, 'prac')}
        </div>
        ${card('ภาพรวมรายวิชา', table(['รายวิชา', 'คาบที่เรียนแล้ว', 'เข้าเรียน', 'ขาด/ไม่พบเช็กชื่อ', 'ส่งงาน', 'ค้างส่ง', 'รอตรวจ', 'คะแนนเฉลี่ย'], rows))}
        <div class="pd-2">
            ${card('ความก้าวหน้าการปฏิบัติธรรม', partsHtml(pr, L.length), `<button type="button" class="pd-link" onclick="pdTab('prac')">ดูรายละเอียด</button>`)}
            ${card('นักศึกษาที่ควรติดตาม', f.length ? `<ul class="pd-list">${f.slice(0, 6).map(x => `<li>${who(x.st)}<span>${x.late ? chip('ค้างส่ง ' + x.late, 'low') : ''}${x.miss ? chip('ขาด ' + x.miss, 'mid') : ''}</span></li>`).join('')}</ul>${f.length > 6 ? `<p class="pd-note">และอีก ${f.length - 6} คน · เรียงตามจำนวนงานที่เลยกำหนดรวมกับคาบที่ขาด</p>` : ''}` : empty('ไม่มีงานเลยกำหนดหรือคาบที่ขาดตามที่เลือก'))}
        </div>
        ${card('การเรียนการสอน', `<div class="pd-go">
            <button type="button" onclick="vpNav('overview')">${vpIcon('cal')}ตารางเรียน</button><button type="button" onclick="vpNav('live_class')">${vpIcon('video')}ห้องเรียนสด</button>
            <button type="button" onclick="vpNav('replays')">${vpIcon('play')}คลิปย้อนหลัง</button><button type="button" onclick="vpNav('materials')">${vpIcon('doc')}เอกสารประกอบการสอน</button></div>`)}`;
    }
    function partsHtml(o, n) {
        const sum = o.p1 + o.p2 + o.p3 + o.p4;
        return `<div class="pd-stack" role="img" aria-label="สัดส่วนชั่วโมงแต่ละส่วน">${sum ? PARTS.map(p => o[p[0]] ? `<i style="width:${o[p[0]] / sum * 100}%;background:${p[3]}"></i>` : '').join('') : ''}</div>
            <ul class="pd-parts">${PARTS.map(p => `<li><i class="pd-dot" style="background:${p[3]}"></i><span><b>${p[1]}</b> ${p[2]}${p[0] === 'p3' && !o.countDaily ? ' (ไม่นับรวม)' : ''}</span><em>${hrs(o[p[0]])} ชม.</em></li>`).join('')}</ul>
            <p class="pd-note">รวม ${hrs(o.total)} ชม. · เฉลี่ย ${hrs(n ? o.total / n : 0)} ชม./คน · ครบเป้าหมาย ${hrs(o.target)} ชม. แล้ว ${o.done}/${n} คน${o.pending ? ` · รอยืนยัน ${hrs(o.pending)} ชม.` : ''}</p>`;
    }

    /* ── 2. การเข้าเรียน ── */
    const KIND = { in: ['มา', 'ok'], late: ['สาย', 'mid'], leave: ['ลา', ''], miss: ['ขาด/ไม่พบเช็กชื่อ', 'low'] };
    function att() {
        const L = studs(), ss = sessions(), done = ss.filter(held), cur = ss.find(s => s.id === pd.ses), a = attOf(L, done);
        const rows = done.slice().reverse().map(s => { const x = attOf(L, [s]); return [`<button type="button" class="pd-who" onclick="pdSes('${js(s.id)}')"><b>${dot(subjectOfSession(s))}${formatThaiDate(s.date)}</b><small>${esc(subjectOfSession(s))}${sessionNo(s) ? ' ครั้งที่ ' + sessionNo(s) : ''}</small></button>`, meter(x.pct), x.in, x.late, x.leave, x.miss]; });
        return `<div class="pd-mini">${[['มา', a.in], ['สาย', a.late], ['ลา', a.leave], ['ขาด/ไม่พบเช็กชื่อ', a.miss]].map(x => `<div><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>
        ${a.zoomOnly ? `<p class="pd-note">มี ${a.zoomOnly} รายการที่พบเวลาใน Zoom แต่ไม่พบการเช็กชื่อ ระบบยังนับตามการเช็กชื่อเดิม</p>` : ''}
        ${cur ? card(`${esc(subjectOfSession(cur))} · ${formatThaiDate(cur.date)}`, table(['นักศึกษา', 'สถานะ', 'เข้า', 'ออก', 'เวลา Zoom', 'หมายเหตุ'], L.map(st => { const r = attRecord(st.id, cur.id), k = KIND[attKind(st.id, cur)], z = zoomMin(st.id, cur.id); return [who(st), chip(k[0], k[1]), esc(r.checkInTime || '–'), esc(r.checkOutTime || '–'), z == null ? '–' : z + ' นาที', esc(r.teacherNote || '–')]; })), `<button type="button" class="pd-link" onclick="pdSes('')">ปิด</button>`) : ''}
        ${card('รายคาบ', table(['คาบเรียน', 'เข้าเรียน', 'มา', 'สาย', 'ลา', 'ขาด/ไม่พบ'], rows), '<span class="pd-note">เลือกคาบเพื่อดูเวลาเข้า–ออก</span>')}
        ${card('รายบุคคล', table(['นักศึกษา', 'เข้าเรียน', 'มา', 'สาย', 'ลา', 'ขาด/ไม่พบ'], L.map(st => { const x = attOf([st], done); return [who(st), meter(x.pct), x.in, x.late, x.leave, x.miss]; })))}`;
    }

    /* ── 3. การบ้าน + ความเห็น ── */
    function hw() {
        const L = studs(), as = asgs(), cur = as.find(a => a.id === pd.aid);
        if (cur) return hwDetail(cur, L);
        return card('การบ้านทุกชิ้น', as.length ? `<ul class="pd-hw">${as.map(a => { const h = hwOf(L, [a]); return `<li><button type="button" onclick="pdAsg('${js(a.id)}')"><span class="pd-hw-t"><small>${dot(a.subject)}${esc(a.subject)}${a.dueDate ? ' · กำหนดส่ง ' + formatThaiDate(a.dueDate) : ''}</small><b>${esc(a.title)}</b></span>
            <span class="pd-hw-n">${chip(`ส่ง ${h.sent}/${h.need}`, tone(h.pct))}${h.late ? chip('ค้าง ' + h.late, 'low') : ''}${h.wait ? chip('รอตรวจ ' + h.wait, 'mid') : ''}</span>${vpIcon('right', 'vp-sm')}</button></li>`; }).join('')}</ul>` : empty('ยังไม่มีการบ้านตามที่เลือก'));
    }
    function hwDetail(a, L) {
        const h = hwOf(L, [a]), list = L.filter(st => pd.show === 'all' || (pd.show === 'sent') === isSent(subOf(a, st.id)));
        const seg = [['sent', `ส่งแล้ว ${h.sent}`], ['miss', `ยังไม่ส่ง ${h.miss}`], ['all', `ทั้งหมด ${h.need}`]];
        return `<button type="button" class="pd-back" onclick="pdAsg('')">${vpIcon('left', 'vp-sm')}การบ้านทุกชิ้น</button>
        <section class="pd-card"><header><div><small class="pd-note">${dot(a.subject)}${esc(a.subject)} ${esc(subjectName(a.subject))}${a.dueDate ? ' · กำหนดส่ง ' + formatThaiDate(a.dueDate) : ''}</small><h3>${esc(a.title)}</h3></div></header>
            ${a.detail ? `<p class="pd-text">${esc(a.detail)}</p>` : ''}
            <div class="pd-seg" role="group" aria-label="แสดงรายการ">${seg.map(([k, t]) => `<button type="button" aria-pressed="${pd.show === k}" onclick="pdShow('${k}')">${t}</button>`).join('')}</div></section>
        ${list.length ? list.map(st => subCard(a, st)).join('') : empty('ไม่มีรายการตามที่เลือก')}`;
    }
    const noteKey = (a, sid) => `${sid}_dir_${a.id}_${currentSession.userId}`;
    function subCard(a, st) {
        const s = subOf(a, st.id), sent = isSent(s), link = s.link ? safeLink(s.link) : '', dk = a.id + '|' + st.id, d = pd.drafts[dk] || { text: '', mark: '' }, ed = pd.editing[dk];
        return `<article class="pd-card pd-sub" id="pd-s-${esc(st.id)}"><header>${who(st)}${sent ? `<span class="pd-note">ส่ง ${when(s.submittedAt)}</span>` : chip('ยังไม่ส่ง', a.dueDate && a.dueDate < getTodayISO() ? 'low' : '')}</header>
            ${sent ? `${s.text ? `<div class="pd-text pd-ans">${esc(s.text)}</div>` : ''}${s.link ? link ? `<a class="pd-file" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${vpIcon('doc')}เปิดไฟล์แนบ</a>` : `<div class="pd-text">${esc(s.link)}</div>` : ''}
            <div class="pd-teach"><b>อาจารย์ประจำวิชา</b>${hasScore(s.score) ? `<span>${scorePill(s.score, a.maxScore)}</span>` : '<span class="pd-note">ยังไม่ให้คะแนน</span>'}${s.feedback ? `<p class="pd-text">${esc(s.feedback)}</p>` : ''}${s.gradedBy ? `<small>${esc(s.gradedBy)} · ${when(s.gradedAt)}</small>` : ''}</div>
            ${pdNotesHtml(a.id, st.id, canWrite() ? n => `<button type="button" class="pd-link" onclick="pdEdit('${js(a.id)}','${js(st.id)}','${js(n.id)}')">แก้ไข</button>` : null)}
            ${canWrite() ? `<form class="pd-form" onsubmit="pdSend(event,'${js(a.id)}','${js(st.id)}')"><label for="pd-n-${esc(st.id)}">${ed ? 'แก้ไขความเห็นของท่าน' : 'ความเห็นของผู้อำนวยการหลักสูตร'}</label>
                <textarea id="pd-n-${esc(st.id)}" rows="2" maxlength="1500" placeholder="ข้อเสนอแนะถึงนักศึกษา" oninput="pdDraft('${js(dk)}','text',this.value)">${esc(d.text)}</textarea>
                <div class="pd-form-b"><div class="pd-marks" role="group" aria-label="ผลการอ่าน">${Object.keys(MARK).map(k => `<button type="button" aria-pressed="${d.mark === k}" onclick="pdMark('${js(dk)}','${k}')">${MARK[k][0]}</button>`).join('')}</div>
                ${ed ? `<button type="button" class="pd-link" onclick="pdCancel('${js(dk)}')">ยกเลิก</button>` : ''}<button type="submit" class="pd-main" ${pd.busy === dk ? 'disabled' : ''}>${pd.busy === dk ? 'กำลังบันทึก…' : ed ? 'บันทึกการแก้ไข' : 'บันทึกความเห็น'}</button></div></form>` : ''}` : ''}</article>`;
    }

    /* ── 4. คะแนน ── */
    function score() {
        const L = studs(), S = subjects();
        const cell = (sid, c) => { const x = scoreOf(sid, c); return `${x.max ? `<b>${x.total}</b><small>/${x.max}</small>` : '–'}${x.fin ? ' ' + chip('ระดับ ' + esc(x.fin.score), 'ok') : ''}`; };
        const lv = c => { const o = { 3: 0, 2: 0, 1: 0, n: 0 }; L.forEach(st => { const f = finalEval(st.id, c); if (f && o[f.score] !== undefined) { o[f.score]++; o.n++; } }); return o; };
        return `${card('ผลประเมินรายวิชา', table(['รายวิชา', 'คะแนนการบ้านเฉลี่ย', 'ประเมินแล้ว', 'ระดับ 3', 'ระดับ 2', 'ระดับ 1'], S.map(s => { const h = hwOf(L, asgs(s.code)), v = lv(s.code); return [`<b>${dot(s.code)}${esc(s.code)}</b> ${esc(s.name)}`, meter(h.avg), `${v.n}/${L.length}`, v[3], v[2], v[1]]; })))}
        ${card('คะแนนรายบุคคล', S.length === 1
            ? table(['นักศึกษา', 'การบ้าน', 'บันทึกปฏิบัติ', 'บันทึกการปรึกษา', 'รวม', 'ผลประเมิน'], L.map(st => { const x = scoreOf(st.id, S[0].code), f = (a, b) => b ? `${a}/${b}` : '–'; return [who(st), f(x.hw, x.hwMax), f(x.p, x.pMax), f(x.c, x.cMax), `<b>${f(x.total, x.max)}</b>`, x.fin ? chip('ระดับ ' + esc(x.fin.score), 'ok') : '–']; }))
            : table(['นักศึกษา'].concat(S.map(s => s.code)), L.map(st => [who(st)].concat(S.map(s => cell(st.id, s.code))))))}
        <p class="pd-note">ดูอย่างเดียว · คะแนนเต็มรวมงานที่ยังไม่ส่งหรือยังไม่ตรวจ ตามสูตรเดียวกับหน้าอาจารย์ประจำวิชา</p>`;
    }

    /* ── 5. ปฏิบัติธรรม ── */
    function prac() {
        const L = studs(), o = pracOf(L), B = ['ยังไม่มีชั่วโมง', 'ต่ำกว่า 25%', '25–49%', '50–99%', 'ครบเป้าหมาย'];
        const list = pd.sort === 'total' ? L.slice().sort((a, b) => ledger(b.id).total - ledger(a.id).total || byCode(a, b)) : L;
        return `<div class="pd-2">${card('ชั่วโมงสะสมแต่ละส่วน', partsHtml(o, L.length))}
            ${card('การกระจายความก้าวหน้า', `<ul class="pd-dist">${B.map((t, i) => `<li><span>${t}</span>${bar(pct(o.bands[i], L.length), 'ok')}<b>${o.bands[i]}</b></li>`).join('')}</ul>`)}</div>
        ${card('รายบุคคล', table(['นักศึกษา', 'ความก้าวหน้า', 'รวม (ชม.)'].concat(PARTS.map(p => p[1])).concat('รอยืนยัน'), list.map(st => { const x = ledger(st.id); return [who(st), meter(Math.floor(x.total / x.target * 100), 'ok'), `<b>${hrs(x.total)}</b>`].concat(PARTS.map(p => hrs(x[p[0]]))).concat(hrs(x.pendingTotal)); })),
            `<div class="pd-seg"><button type="button" aria-pressed="${pd.sort !== 'total'}" onclick="pdSort('code')">ตามรหัส</button><button type="button" aria-pressed="${pd.sort === 'total'}" onclick="pdSort('total')">ตามชั่วโมง</button></div>`)}
        <p class="pd-note">🔒 แสดงเฉพาะจำนวนชั่วโมงและความก้าวหน้า ไม่แสดงบันทึกภาวนา ข้อมูลเช็กใจ และบันทึกการปรึกษาของนักศึกษา</p>`;
    }

    /* ── 6. รายบุคคล ── */
    function person() {
        const st = (appData.students || []).find(s => s.id === pd.sid);
        if (!st) { const L = pool(), as = asgs(), ss = sessions().filter(held); return card('เลือกนักศึกษา', table(['นักศึกษา', 'เข้าเรียน', 'ส่งงาน', 'ค้างส่ง', 'ภาวนา (ชม.)'], L.map(s => { const h = hwOf([s], as); return [who(s), meter(attOf([s], ss).pct), meter(h.pct), h.late ? chip(h.late, 'low') : '0', hrs(ledger(s.id).total)]; }))); }
        const ss = sessions().filter(held), a = attOf([st], ss), h = hwOf([st], asgs()), L = ledger(st.id), o = pracOf([st]);
        return `<section class="pd-card pd-prof"><div><h3>${esc(st.name)}${st.nickname ? ` (${esc(st.nickname)})` : ''}</h3><p>รหัส ${esc(st.code)} · ${esc(st.type || '-')} · ${classGroupOf(st) ? 'กลุ่ม ' + classGroupOf(st) : 'ยังไม่จัดกลุ่ม'} · ${esc(st.status || '-')}</p></div><button type="button" class="pd-link" onclick="pdSet('sid','')">เลือกคนอื่น</button></section>
        <div class="pd-mini"><div><b>${pt(a.pct)}</b><span>เข้าเรียน</span></div><div><b>${h.sent}/${h.need}</b><span>ส่งงาน</span></div><div><b>${h.late}</b><span>ค้างส่ง</span></div><div><b>${hrs(L.total)}</b><span>ชั่วโมงภาวนา</span></div></div>
        ${card('รายวิชา', table(['รายวิชา', 'เข้าเรียน', 'ส่งงาน', 'คะแนนรวม', 'ผลประเมิน'], subjects().map(s => { const x = scoreOf(st.id, s.code), hh = hwOf([st], asgs(s.code)); return [`<b>${dot(s.code)}${esc(s.code)}</b> ${esc(s.name)}`, meter(attOf([st], sessions(s.code).filter(held)).pct), `${hh.sent}/${hh.need}`, x.max ? `${x.total}/${x.max}` : '–', x.fin ? chip('ระดับ ' + esc(x.fin.score), 'ok') : '–']; })))}
        <div class="pd-2">${card('การบ้าน', asgs().length ? `<ul class="pd-list">${asgs().map(x => { const s = subOf(x, st.id), late = !isSent(s) && x.dueDate && x.dueDate < getTodayISO(); return `<li><button type="button" class="pd-who" onclick="pdOpenWork('${js(x.id)}','${js(st.id)}')"><b>${esc(x.title)}</b><small>${dot(x.subject)}${esc(x.subject)}</small></button><span>${isSent(s) ? chip('ส่งแล้ว', 'ok') : chip(late ? 'เลยกำหนด' : 'ยังไม่ส่ง', late ? 'low' : '')}${hasScore(s.score) ? chip(`${esc(s.score)}/${esc(x.maxScore)}`) : ''}</span></li>`; }).join('')}</ul>` : empty('ยังไม่มีการบ้าน'))}
        ${card('ปฏิบัติธรรม', partsHtml(o, 1))}</div>
        ${card('เวลาเข้าเรียน', table(['คาบเรียน', 'สถานะ', 'เข้า', 'ออก', 'เวลา Zoom'], ss.slice().reverse().map(s => { const r = attRecord(st.id, s.id), k = KIND[attKind(st.id, s)], z = zoomMin(st.id, s.id); return [`${dot(subjectOfSession(s))}${formatThaiDate(s.date)} · ${esc(subjectOfSession(s))}`, chip(k[0], k[1]), esc(r.checkInTime || '–'), esc(r.checkOutTime || '–'), z == null ? '–' : z + ' นาที']; })))}`;
    }

    window.pdRender = function () {
        led = {};
        if (pd.sid && !pool().some(s => s.id === pd.sid)) pd.sid = '';
        const body = ({ home, att, hw, score, prac, person })[pd.tab]();
        return `<div class="pd">
            <div class="pd-head"><div><h1>ภาพรวมหลักสูตร</h1><p>ผู้อำนวยการหลักสูตร · ${esc((appData.courseInfo || {}).batch || '')}</p></div>
                ${canWrite() ? `<button type="button" class="pd-main" onclick="pdExport()" ${pd.exporting ? 'disabled' : ''}>${vpIcon('doc')}${pd.exporting ? 'กำลังสร้างไฟล์…' : 'ส่งออก Excel'}</button>` : ''}</div>
            ${filters()}
            <nav class="pd-tabs" aria-label="หัวข้อภาพรวมหลักสูตร">${TABS.map(([k, t, i]) => `<button type="button" onclick="pdTab('${k}')" ${pd.tab === k ? 'aria-current="page"' : ''}>${vpIcon(i)}<span>${t}</span></button>`).join('')}</nav>
            ${body}</div>`;
    };

    /* ── คำสั่ง ── */
    const top = () => window.scrollTo({ top: 0 });
    const dirty = () => Object.keys(pd.drafts).some(k => (pd.drafts[k].text || '').trim());
    const leave = () => !dirty() || confirm('มีความเห็นที่ยังไม่ได้บันทึก ต้องการออกจากหน้านี้หรือไม่?');
    const drop = () => { pd.drafts = {}; pd.editing = {}; };
    window.pdTab = k => { if (!leave()) return; drop(); pd.tab = k; if (k === 'hw') pd.aid = ''; renderApp(); top(); };
    window.pdSet = (k, v) => { if (!leave()) { renderApp(); return; } drop(); pd[k] = v; if (k === 'batch' || k === 'group') pd.sid = ''; if (k === 'subj' || k === 'term') { pd.aid = ''; pd.ses = ''; } renderApp(); };
    window.pdClear = () => { if (!leave()) return; drop(); Object.assign(pd, { batch: '', term: '', subj: '', group: '', sid: '', aid: '', ses: '' }); renderApp(); };
    window.pdPerson = id => { if (!leave()) return; drop(); pd.sid = id; pd.tab = 'person'; renderApp(); top(); };
    window.pdSes = id => { pd.ses = id; renderApp(); if (id) top(); };
    window.pdAsg = id => { if (!leave()) return; drop(); pd.aid = id; pd.show = 'sent'; renderApp(); top(); };
    window.pdOpenWork = (aid, sid) => { pd.sid = sid; pd.tab = 'hw'; pd.aid = aid; pd.show = 'all'; renderApp(); top(); };
    window.pdShow = k => { pd.show = k; renderApp(); };
    window.pdSort = k => { pd.sort = k; renderApp(); };
    window.pdDraft = (dk, f, v) => { (pd.drafts[dk] = pd.drafts[dk] || { text: '', mark: '' })[f] = v; };
    window.pdMark = (dk, k) => { const d = pd.drafts[dk] = pd.drafts[dk] || { text: '', mark: '' }; d.mark = d.mark === k ? '' : k; renderApp(); };
    window.pdEdit = (aid, sid, id) => { const r = (appData.reviews || {})[noteKey({ id: aid }, sid)], n = r && r.items.find(x => x.id === id), dk = aid + '|' + sid; if (!n) return; pd.editing[dk] = id; pd.drafts[dk] = { text: n.text, mark: n.mark }; renderApp(); document.getElementById('pd-n-' + sid)?.focus(); };
    window.pdCancel = dk => { delete pd.editing[dk]; delete pd.drafts[dk]; renderApp(); };
    window.pdSend = async function (ev, aid, sid) {
        ev.preventDefault();
        const dk = aid + '|' + sid, d = pd.drafts[dk] || {};
        if (pd.busy) return;
        if (!String(d.text || '').trim() && !d.mark) { showToast('กรุณาพิมพ์ความเห็น หรือเลือกผลการอ่าน', 'error'); return; }
        pd.busy = dk; renderApp();
        try {
            const r = await lmsCall('lmsDirectorNote', { assignmentId: aid, studentId: sid, text: d.text || '', mark: d.mark || '', id: pd.editing[dk] || '' });
            appData.reviews = Object.assign({}, appData.reviews, { [r.key]: r.value });
            if (syncSnapshot && syncSnapshot.reviews) syncSnapshot.reviews[r.key] = JSON.stringify(r.value);
            delete pd.drafts[dk]; delete pd.editing[dk];
            showToast('บันทึกความเห็นแล้ว');
        } catch (e) {
            if (e.auth) { pd.busy = ''; return handleAuthExpired(e.message); }
            showToast(e.message || 'บันทึกไม่สำเร็จ', 'error');
        }
        pd.busy = ''; renderApp();
    };
    window.pdExport = async function () {
        if (pd.exporting) return;
        pd.exporting = true; renderApp();
        try {
            const st = (appData.students || []).find(s => s.id === pd.sid);
            const scope = [pd.batch || uniq((appData.students || []).map(batchOf)).join(', '), pd.term || uniq((appData.sessions || []).map(termOf)).join(', '), pd.subj || 'ทุกวิชา', pd.group ? 'กลุ่ม ' + pd.group : 'ทุกกลุ่ม', st ? st.code : 'ทุกคน'].join(' · ');
            await lmsCall('lmsDirectorExport', { scope });
            csDownload(csXlsx(pdSheets(scope)), `ภาพรวมหลักสูตร_${getTodayISO()}.xlsx`);
            showToast('ส่งออก Excel แล้ว');
        } catch (e) {
            if (e.auth) { pd.exporting = false; return handleAuthExpired(e.message); }
            showToast(e.message || 'ส่งออกไม่สำเร็จ', 'error');
        }
        pd.exporting = false; renderApp();
    };
    const h1 = m => Math.round(num(m) / 6) / 10, nz = v => v == null ? '' : v;
    window.pdSheets = function (scope) {
        led = {};
        const L = studs(), S = subjects(), ss = sessions().filter(held), as = asgs(), a = attOf(L, ss), h = hwOf(L, as), o = pracOf(L);
        const id = st => [st.code, st.name, classGroupOf(st) || ''];
        return [
            { name: 'ภาพรวม', rows: [['รายงานภาพรวมหลักสูตร', ''], ['ขอบเขต', scope], ['ออกรายงานเมื่อ', new Date().toLocaleString('th-TH')], ['ผู้ออกรายงาน', currentSession.displayName], ['นักศึกษา (คน)', L.length], ['คาบที่ผ่านมาแล้ว', ss.length], ['เข้าเรียน (%)', nz(a.pct)], ['ขาด/ไม่พบเช็กชื่อ (ครั้ง)', a.miss],
                ['ส่งงาน (%)', nz(h.pct)], ['งานเลยกำหนดส่ง (ชิ้น)', h.late], ['รอตรวจ (ชิ้น)', h.wait], ['คะแนนการบ้านเฉลี่ยที่ตรวจแล้ว (%)', nz(h.avg)], ['ชั่วโมงภาวนารวม', h1(o.total)], ['ชั่วโมงภาวนาเฉลี่ย/คน', h1(o.avg)], ['ครบเป้าหมาย (คน)', o.done]] },
            { name: 'รายวิชา', rows: [['รหัสวิชา', 'ชื่อวิชา', 'คาบที่ผ่านแล้ว', 'คาบทั้งหมด', 'เข้าเรียน (%)', 'มา', 'สาย', 'ลา', 'ขาด/ไม่พบ', 'ส่งงาน (%)', 'ค้างส่งเลยกำหนด', 'รอตรวจ', 'คะแนนเฉลี่ย (%)']].concat(S.map(s => { const all = sessions(s.code), x = attOf(L, all.filter(held)), y = hwOf(L, asgs(s.code)); return [s.code, s.name, all.filter(held).length, all.length, nz(x.pct), x.in, x.late, x.leave, x.miss, nz(y.pct), y.late, y.wait, nz(y.avg)]; })) },
            { name: 'รายบุคคล', rows: [['รหัส', 'ชื่อ-นามสกุล', 'กลุ่ม', 'เข้าเรียน (%)', 'ขาด/ไม่พบ', 'ส่งงาน', 'งานทั้งหมด', 'ค้างส่งเลยกำหนด'].concat(S.flatMap(s => [s.code + ' คะแนน', s.code + ' เต็ม', s.code + ' ผลประเมิน']))].concat(L.map(st => { const x = attOf([st], ss), y = hwOf([st], as); return id(st).concat([nz(x.pct), x.miss, y.sent, y.need, y.late], S.flatMap(s => { const c = scoreOf(st.id, s.code); return [c.total, c.max, c.fin ? 'ระดับ ' + c.fin.score : '']; })); })) },
            { name: 'การเข้าเรียน', rows: [['รหัส', 'ชื่อ-นามสกุล', 'กลุ่ม'].concat(ss.map(s => s.date + ' ' + subjectOfSession(s)))].concat(L.map(st => id(st).concat(ss.map(s => { const r = attRecord(st.id, s.id); return KIND[attKind(st.id, s)][0] + (r.checkInTime ? ` ${r.checkInTime}–${r.checkOutTime || '?'}` : ''); })))) },
            { name: 'งานค้างส่ง', rows: [['รหัส', 'ชื่อ-นามสกุล', 'กลุ่ม', 'รายวิชา', 'การบ้าน', 'กำหนดส่ง', 'เลยกำหนด']].concat(L.flatMap(st => as.filter(x => !isSent(subOf(x, st.id))).map(x => id(st).concat([x.subject, x.title, x.dueDate || '', x.dueDate && x.dueDate < getTodayISO() ? 'ใช่' : ''])))) },
            { name: 'ปฏิบัติธรรม', rows: [['รหัส', 'ชื่อ-นามสกุล', 'กลุ่ม', 'รวม (ชม.)', 'ความก้าวหน้า (%)'].concat(PARTS.map(p => `${p[1]} ${p[2]} (ชม.)`), 'รอยืนยัน (ชม.)')].concat(L.map(st => { const x = ledger(st.id); return id(st).concat([h1(x.total), Math.floor(x.total / x.target * 100)], PARTS.map(p => h1(x[p[0]])), h1(x.pendingTotal)); })) }
        ];
    };
})();
