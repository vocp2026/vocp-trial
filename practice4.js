/* ═════════════════════════════════════════════════════════════════════════════
 * การปฏิบัติธรรมและการสะสมชั่วโมงภาวนา 4 ส่วน (17.12.69)
 *   1 การปฏิบัติธรรม ณ สถานปฏิบัติธรรม (Meditation Retreat)      — แบบเดิม + Reflection ท้ายรายการ
 *   2 การปฏิบัติธรรมในชั้นเรียน (In-Class Practice)              — เกณฑ์เดิม 50% ไม่เกิน 90 นาที/คาบ
 *   3 การปฏิบัติธรรมประจำวัน (Daily Meditation Practice)         — ใหม่: หลายช่วงต่อวัน สภาวะ 3 ช่วง สรุปรายวัน
 *   4 วิปัสสนาในชีวิตประจำวัน 30 วัน (30-Day Vipassana Practice)  — แบบเดิม + Final Reflection 6 หัวข้อ
 *
 * ชั่วโมงสะสม: คำนวณสดทุกครั้ง ไม่เก็บยอดสะสม จึงไม่นับซ้ำ
 *   - เวลาที่ทับกันนับครั้งเดียว ตามลำดับ: ชั้นเรียน → 30 วัน → ประจำวัน
 *   - ส่วนที่ 1 (ตัดสิน 17.12.69): 1 วัน = 8 ชั่วโมง · นับเป็นชั่วโมงสะสมอย่างเป็นทางการเมื่ออาจารย์ยืนยันแล้วเท่านั้น
 *     ก่อนยืนยันแสดงเป็น "รอการยืนยัน" · แก้วันที่/จำนวนวันหลังยืนยัน → กลับไปรอยืนยันใหม่
 *   - ส่วนที่ 3 ที่ตรงกับวันปฏิบัติธรรมส่วนที่ 1 → แจ้งเตือนและ "รอตรวจสอบ" ไม่นับจนกว่าอาจารย์ยืนยัน
 *   - ส่วนที่ 4 ที่ตรงกับวันปฏิบัติธรรม: รออาจารย์ยืนยันเหมือนส่วนที่ 3 (ตัดสิน 17.12.69)
 *   - อนุมัติชั่วโมงส่วนที่ 1 ต้องมีหลักฐานก่อน · บันทึกชื่อผู้อนุมัติ วันเวลา และประวัติไว้ที่เซิร์ฟเวอร์ (ยกเลิก = เก็บประวัติ ไม่ลบ)
 *   - รายการส่วนที่ 3/4 ที่ไม่มีเวลาเริ่ม–สิ้นสุด = ติดสถานะ "รอตรวจสอบ" แต่ยังนับตามเดิม
 *   - แสดงยอดที่ยืนยันแล้ว และยอดรอตรวจสอบ แยกกัน · ไม่ลบข้อมูลที่นักศึกษาบันทึก
 *   - ฉบับร่างไม่นับชั่วโมง · Admin เปิด–ปิดการนับส่วนที่ 3 ได้ (practiceRules.countDaily)
 * ความเป็นส่วนตัว: เซิร์ฟเวอร์ตัดเนื้อหาตามสิทธิ์ (PracticePrivacy.gs) — หน้านี้แสดงตามที่ได้รับเท่านั้น
 * ═════════════════════════════════════════════════════════════════════════════ */

const PM_SECTIONS = [
    { n: 1, th: 'การปฏิบัติธรรม ณ สถานปฏิบัติธรรม', en: 'Meditation Retreat', icon: '🛕' },
    { n: 2, th: 'การปฏิบัติธรรมในชั้นเรียน', en: 'In-Class Practice', icon: '🧘' },
    { n: 3, th: 'การปฏิบัติธรรมประจำวัน', en: 'Daily Meditation Practice', icon: '🌱' },
    { n: 4, th: 'วิปัสสนาในชีวิตประจำวัน 30 วัน', en: '30-Day Vipassana Practice', icon: '🪷' }
];
const PM_ACTS = [['chant', 'สวดมนต์'], ['walk', 'เดินจงกรม'], ['sit', 'นั่งสมาธิ'], ['life', 'เจริญสติในชีวิตประจำวัน'], ['other', 'อื่น ๆ']]; // 18b9: เพิ่มเจริญสติในชีวิตประจำวัน
const PM_STATES = [
    ['before', '① สภาวะก่อนการปฏิบัติ', 'ก่อนเริ่มปฏิบัติ ร่างกายและจิตใจเป็นอย่างไร มีความรู้สึก ความคิด หรืออารมณ์ใดปรากฏขึ้นบ้าง'],
    ['during', '② สภาวะขณะปฏิบัติ', 'ระหว่างการปฏิบัติ สังเกตเห็นสภาวะทางกายและใจอะไรบ้าง มีสิ่งใดเกิดขึ้น ตั้งอยู่ เปลี่ยนแปลง หรือดับไป'],
    ['after', '③ สภาวะหลังการปฏิบัติ', 'หลังจากปฏิบัติแล้ว สังเกตเห็นสภาวะทางกายและใจอย่างไร มีความเปลี่ยนแปลงหรือข้อสังเกตใดบ้าง']
];
const PM_DAY_PROMPT = 'วันนี้ได้เรียนรู้อะไรจากการสังเกตกายและใจของตนเอง และสามารถนำสิ่งที่เรียนรู้ไปใช้ในการดำเนินชีวิตหรือการอยู่ร่วมกับผู้อื่นได้อย่างไร';
const PM_RETREAT_PROMPTS = ['ได้เรียนรู้อะไรเกี่ยวกับตนเองจากการปฏิบัติครั้งนี้', 'พบอุปสรรคหรือข้อสังเกตอะไรระหว่างการปฏิบัติ', 'มีสิ่งใดที่สามารถนำไปประยุกต์ใช้ในชีวิตประจำวันได้'];
const PM_FINAL_Q = [
    ['q1', 'สิ่งที่ได้เรียนรู้เกี่ยวกับกายและใจของตนเองตลอด 30 วัน'],
    ['q2', 'ความเปลี่ยนแปลงที่สังเกตเห็นในตนเอง'],
    ['q3', 'อุปสรรคที่พบและวิธีรับมือระหว่างการปฏิบัติ'],
    ['q4', 'การนำสติและการรู้เท่าทันตนเองไปใช้ในชีวิตประจำวัน'],
    ['q5', 'การประยุกต์ใช้สิ่งที่เรียนรู้ในการรับฟังและให้การปรึกษาผู้อื่น'],
    ['q6', 'แนวทางที่ตั้งใจจะฝึกฝนและพัฒนาตนเองต่อไป']
];
const PM_FINAL_DAYS = 30;
const PM_DRAFT_DELAY_MS = 20000; // ส่งร่างขึ้นเซิร์ฟเวอร์เมื่อหยุดพิมพ์ 20 วินาที (ประหยัดโควตา Apps Script)

let pmSection = Number(sessionStorage.getItem('vocpPmSection')) || 1;
let pmFilter = { mode: 'all', month: '', from: '', to: '' };
let pmEditDailyId = '';

/* ───────── เครื่องมือเวลา ───────── */
function pmMin(t) { const m = String(t || '').match(/^(\d{1,2})[:.](\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
function pmClock(v) { v = ((v % 1440) + 1440) % 1440; return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); }
function pmSpan(s, e) { const a = pmMin(s), b = pmMin(e); if (a == null || b == null) return null; return [a, b > a ? b : b + 1440]; }
function pmMerge(list) {
    const L = list.filter(x => x && x[1] > x[0]).map(x => x.slice()).sort((p, q) => p[0] - q[0]), out = [];
    L.forEach(x => { const last = out[out.length - 1]; if (last && x[0] <= last[1]) last[1] = Math.max(last[1], x[1]); else out.push(x); });
    return out;
}
function pmLen(list) { return list.reduce((a, x) => a + Math.max(0, x[1] - x[0]), 0); }
function pmMinus(iv, cov) {
    let parts = [iv.slice()];
    (cov || []).forEach(c => { parts = parts.flatMap(p => (c[1] <= p[0] || c[0] >= p[1]) ? [p] : [[p[0], c[0]], [c[1], p[1]]].filter(x => x[1] > x[0])); });
    return parts;
}
function pmOverlapMin(a, b) { return Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])); }
function pmArr(v) { return Array.isArray(v) ? v : []; }
// รายการเดิมที่ไม่มีสถานะ: เซิร์ฟเวอร์ตัดสินจากหลักฐานการตรวจแล้วส่ง share มาให้ · ถ้าไม่มี ถือเป็นส่วนตัว
function pmShare(x) { return ['draft', 'private', 'submitted'].indexOf(x && x.share) >= 0 ? x.share : 'private'; }
/* ───────── การยืนยันชั่วโมงโดยอาจารย์ (เก็บในผลตรวจ <sid>_chk_<r|y>_<id> พร้อมลายเซ็นข้อมูลที่ยืนยัน) ───────── */
function pmItemSig(type, x) {
    if (!x) return '';
    if (type === 'r') return [x.startDate || '', x.endDate || '', Number(x.days) || 0, Number(x.hours) || 0].join('|');
    if (type === 'y') return [x.date || '', x.start || '', x.end || ''].join('|');
    if (type === 'd') return [x.date || '', x.startTime || '', x.endTime || ''].join('|');
    return '';
}
// 'ok' ยืนยันแล้ว · 'changed' แก้หลังยืนยัน · '' ยังไม่ยืนยัน
function pmConfirmState(sid, type, x) {
    const c = typeof getPracticeCheck === 'function' ? getPracticeCheck(sid, type, x && x.id) : null;
    if (!c || !c.by || c.revoked) return '';
    if (c.confirmSig && c.confirmSig !== pmItemSig(type, x)) return 'changed';
    return 'ok';
}
function pmCanReview() {
    if (!currentSession || currentSession.viewAs) return false;
    if (currentSession.role === 'admin') return true;
    if (currentSession.role !== 'teacher') return false;
    const mine = currentSession.subjects || [];
    return pmRules().reviewSubjects.some(x => mine.indexOf(x) >= 0);
}
function pmFindItem(sid, type, id) {
    const st = (appData.practiceByUser || {})[sid] || {};
    return pmArr(type === 'r' ? st.retreats : type === 'd' ? st.daily30 : st.daily).find(x => String(x.id) === String(id)) || null;
}
// เวลาที่นักศึกษาแก้รายการล่าสุด (รวมการแนบหลักฐานใหม่) — ใช้ดูว่าส่งแก้ไขแล้วหรือยัง
function pmEditedAt(x) { return [x && x.updatedAt, x && x.docAt, x && x.createdAt].map(v => String(v || '')).sort().pop(); }
function pmHasEvidence(r) { return /^https:\/\/\S+$/i.test(String((r && r.docLink) || '').trim()); }
window.pmConfirm = function (sid, type, id) {
    if (!pmCanReview()) return;
    const x = pmFindItem(sid, type, id);
    if (!x) return;
    const mins = type === 'r' ? retreatMinutes(x) : type === 'd' ? (Number(x.durationMinutes) || 0) : (Number(x.minutes) || 0);
    if (type === 'r' && !pmHasEvidence(x)) return showToast('ต้องมีหลักฐาน (ลิงก์หนังสือรับรอง/เกียรติบัตร) ก่อนจึงจะอนุมัติชั่วโมงได้', 'error');
    appData.reviews = appData.reviews || {};
    const k = practiceCheckKey(sid, type, id), old = appData.reviews[k] || {};
    appData.reviews[k] = Object.assign({}, old, {
        studentId: sid, subject: '', kind: type === 'r' ? 'ยืนยันชั่วโมงปฏิบัติธรรม (ส่วนที่ 1)' : type === 'd' ? 'ยืนยันชั่วโมงวิปัสสนา 30 วัน (ส่วนที่ 4)' : 'ยืนยันชั่วโมงปฏิบัติธรรมประจำวัน (ส่วนที่ 3)',
        itemType: type, itemId: String(id), comment: old.comment || '', confirmSig: pmItemSig(type, x), confirmedMinutes: mins,
        by: currentSession.displayName, at: new Date().toISOString()
    });
    saveAppData(appData);
    showToast('ยืนยันชั่วโมงแล้ว — นับเป็นชั่วโมงสะสม ' + fmtHM(mins));
    renderApp();
};
window.pmUnconfirm = function (sid, type, id) {
    if (!pmCanReview() || !confirm('ยกเลิกการยืนยันชั่วโมงรายการนี้? (ชั่วโมงจะกลับไปเป็น "รอตรวจสอบ" · ระบบเก็บประวัติการอนุมัติไว้ ข้อมูลของนักศึกษาไม่ถูกลบ)')) return;
    appData.reviews = appData.reviews || {};
    delete appData.reviews[practiceCheckKey(sid, type, id)];
    saveAppData(appData);
    renderApp();
};
// สถานะสี: เขียว = อนุมัติแล้ว · เหลือง = รออนุมัติ · ส้ม = แก้ไขหลังอนุมัติ · แดงอ่อน = ยังไม่มีหลักฐาน (ส่วนที่ 1)
function pmConfirmBadgeHtml(sid, type, x) {
    const s = pmConfirmState(sid, type, x), c = getPracticeCheck(sid, type, x.id) || {};
    const pill = (cls, t) => `<span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold border ${cls}">${t}</span>`;
    if (s === 'ok') return pill('bg-emerald-50 text-emerald-900 border-emerald-300', `🟢 อนุมัติชั่วโมงแล้ว${c.by ? ' · ' + pmEsc(c.by) : ''}${c.at ? ' · ' + pmThaiTime(c.at) : ''}`);
    if (s === 'changed') return pill('bg-orange-50 text-orange-900 border-orange-300', '🟠 แก้ไขหลังอนุมัติ — รออนุมัติใหม่');
    // 18a: ผลจากศูนย์ตรวจงาน (ส่งกลับแก้ไข / ไม่อนุมัติ / ส่งแก้ไขแล้ว)
    const rv = (appData.reviews || {})[`${sid}_rv_${type}_${x.id}`];
    if (rv && (rv.status === 'returned' || rv.status === 'rejected')) {
        const why = (rv.reason ? ' · เหตุผล: ' + pmEsc(rv.reason) : '') + (rv.feedback ? ' · ' + pmEsc(rv.feedback) : '');
        if (pmEditedAt(x) > String(rv.at || '') && (type !== 'r' || pmHasEvidence(x))) return pill('bg-blue-50 text-blue-900 border-blue-300', '🔵 ส่งแก้ไขแล้ว — รอตรวจอีกครั้ง');
        return rv.status === 'returned' ? pill('bg-orange-50 text-orange-900 border-orange-300', '🟠 ส่งกลับแก้ไข' + why) : pill('bg-rose-50 text-rose-900 border-rose-300', '🔴 ไม่อนุมัติ' + why);
    }
    if (type === 'r' && !pmHasEvidence(x)) return pill('bg-rose-50 text-rose-900 border-rose-300', '🔴 ยังไม่มีหลักฐาน — แนบหลักฐานเพื่อขออนุมัติ');
    return pill('bg-amber-50 text-amber-900 border-amber-300', '🟡 รอการอนุมัติจากอาจารย์');
}
function pmConfirmHistoryHtml(sid, type, x) {
    const raw = (appData.reviews || {})[practiceCheckKey(sid, type, x.id)];
    const h = raw && Array.isArray(raw.history) ? raw.history : [];
    if (!h.length) return '';
    const lab = { confirm: 'อนุมัติชั่วโมง', revoke: 'ยกเลิกการอนุมัติ', check: 'ตรวจแล้ว', emoji: 'ให้กำลังใจ' };
    return `<details class="text-[11px] text-gray-600"><summary class="cursor-pointer">ประวัติการอนุมัติ (${h.length})</summary>
        <ul class="pl-4 list-disc">${h.slice().reverse().map(e => `<li>${pmEsc(lab[e.act] || e.act)} · ${pmEsc(e.by || '')} · ${pmThaiTime(e.at)}</li>`).join('')}</ul></details>`;
}
function pmConfirmButtonsHtml(sid, type, x) {
    if (!pmCanReview()) return '';
    const sq = pmEsc(sid), iq = pmEsc(x.id), s = pmConfirmState(sid, type, x);
    const noDoc = type === 'r' && !pmHasEvidence(x);
    return `<div class="flex flex-wrap items-center gap-2 text-[12px]">${s === 'ok'
        ? `<button type="button" onclick="pmUnconfirm('${sq}', '${type}', '${iq}')" class="text-gray-600 underline">ยกเลิกการอนุมัติ</button>`
        : noDoc ? '<span class="text-rose-800 font-semibold">อนุมัติได้เมื่อนักศึกษาแนบหลักฐานแล้ว</span>'
        : `<button type="button" onclick="pmConfirm('${sq}', '${type}', '${iq}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold">✓ อนุมัติชั่วโมง</button>`}</div>
        ${pmConfirmHistoryHtml(sid, type, x)}`;
}
function pmIsOwner(sid) { return currentSession && currentSession.role === 'student' && currentSession.userId === sid && !currentSession.viewAs; }
function pmRules() { const r = appData.practiceRules || {}; return { countDaily: r.countDaily !== false, reviewSubjects: Array.isArray(r.reviewSubjects) ? r.reviewSubjects : ['จว 002'] }; }
function pmEsc(s) { return escapeHTML(s == null ? '' : String(s)); }
function pmThaiTime(iso) {
    if (!iso) return '';
    const d = new Date(iso); if (isNaN(d)) return '';
    const t = new Date(d.getTime() + 7 * 3600000);
    return formatThaiDate(t.toISOString().slice(0, 10)) + ' ' + pmClock(t.getUTCHours() * 60 + t.getUTCMinutes()) + ' น.';
}

/* ───────── ช่วงวันที่ย้อนหลัง (รองรับหลายภาคเรียนในอนาคต — Command 2) ───────── */
function pmTerms() {
    const fromInfo = pmArr((appData.courseInfo || {}).terms).filter(t => t && t.start && t.end);
    if (fromInfo.length) return fromInfo.map(t => ({ id: String(t.id || t.start), label: String(t.label || t.id), start: t.start, end: t.end }));
    const M = typeof TERM_CALENDAR_MONTHS !== 'undefined' ? TERM_CALENDAR_MONTHS : [];
    if (!M.length) return [];
    const a = M[0], b = M[M.length - 1], last = new Date(Date.UTC(b.yearCE, b.month, 0)).getUTCDate();
    return [{ id: '2569-1', label: 'ภาคเรียนที่ 1/2569', start: `${a.yearCE}-${String(a.month).padStart(2, '0')}-01`, end: `${b.yearCE}-${String(b.month).padStart(2, '0')}-${last}` }];
}
function pmInFilter(date) {
    const d = String(date || ''), f = pmFilter;
    if (f.mode === 'all' || !d) return true;
    if (f.mode === 'month') return !f.month || d.slice(0, 7) === f.month;
    if (f.mode === 'range') return (!f.from || d >= f.from) && (!f.to || d <= f.to);
    const t = pmTerms().find(x => x.id === f.mode);
    return t ? d >= t.start && d <= t.end : true;
}
window.pmSetFilter = function (k, v) { pmFilter[k] = v; if (k === 'month' && v) pmFilter.mode = 'month'; if ((k === 'from' || k === 'to') && v) pmFilter.mode = 'range'; renderApp(); };
function pmFilterBarHtml(count) {
    const f = pmFilter, terms = pmTerms();
    const sel = (v, l) => `<option value="${pmEsc(v)}" ${f.mode === v ? 'selected' : ''}>${pmEsc(l)}</option>`;
    return `<div class="flex flex-wrap items-end gap-2 p-3 rounded-xl bg-cream-50 border border-cream-200">
        <label class="font-semibold text-earth-800">ดูย้อนหลัง<br><select onchange="pmSetFilter('mode', this.value)" class="mt-1 px-3 py-2 rounded-xl border border-cream-200 bg-white font-semibold">
            ${sel('all', 'ทั้งหมด')}${terms.map(t => sel(t.id, t.label)).join('')}${sel('month', 'รายเดือน')}${sel('range', 'ช่วงวันที่')}</select></label>
        ${f.mode === 'month' ? `<label class="font-semibold text-earth-800">เดือน<br><input type="month" value="${pmEsc(f.month)}" onchange="pmSetFilter('month', this.value)" class="mt-1 px-3 py-2 rounded-xl border border-cream-200 bg-white"></label>` : ''}
        ${f.mode === 'range' ? `<label class="font-semibold text-earth-800">ตั้งแต่<br><input type="date" value="${pmEsc(f.from)}" onchange="pmSetFilter('from', this.value)" class="mt-1 px-3 py-2 rounded-xl border border-cream-200 bg-white"></label>
            <label class="font-semibold text-earth-800">ถึง<br><input type="date" value="${pmEsc(f.to)}" onchange="pmSetFilter('to', this.value)" class="mt-1 px-3 py-2 rounded-xl border border-cream-200 bg-white"></label>` : ''}
        ${count != null ? `<span class="text-gray-600 pb-2">พบ ${count} รายการ</span>` : ''}
    </div>`;
}

/* ───────── บัญชีชั่วโมง (ledger) ───────── */
// เวลาเรียนจริงในคาบ: เวลาเข้า–ออก (ระบบเดิม) หรือช่วงเวลาจาก Zoom ในอนาคต (rec.zoomIntervals = [[เริ่ม, จบ] นาที]) ตัดให้อยู่ในคาบ
function pmClassIntervals(ses, rec) {
    const w = sessionWindow(ses);
    if (Array.isArray(rec.zoomIntervals) && rec.zoomIntervals.length) return pmMerge(rec.zoomIntervals.map(x => [Math.max(Number(x[0]), w[0]), Math.min(Number(x[1]), w[1])]));
    const a = parseClockMinutes(rec.checkInTime), b = parseClockMinutes(rec.checkOutTime);
    if (a == null || b == null) return [];
    return pmMerge([[Math.max(a, w[0]), Math.min(b, w[1])]]);
}
function pmLedger(sid) {
    const st = (appData.practiceByUser || {})[sid] || {}, rules = pmRules();
    const notDraft = x => pmShare(x) !== 'draft';
    const retreats = pmArr(st.retreats).filter(notDraft), d30 = pmArr(st.daily30).filter(notDraft), daily = pmArr(st.daily).filter(notDraft);
    const rOk = r => pmConfirmState(sid, 'r', r) === 'ok';
    const p1 = retreats.filter(rOk).reduce((a, r) => a + retreatMinutes(r), 0);
    const p1Pending = retreats.filter(r => !rOk(r)).reduce((a, r) => a + retreatMinutes(r), 0);
    const classRows = classPracticeRows(sid), p2 = classRows.reduce((a, x) => a + x.mins, 0);
    const inRetreat = d => retreats.some(r => r.startDate && d >= r.startDate && d <= (r.endDate || r.startDate));
    const cov = {}, src = {};
    const note = (d, iv, label) => { (src[d] = src[d] || []).push({ iv, label }); cov[d] = pmMerge((cov[d] || []).concat([iv])); };
    classRows.forEach(x => { if (x.mins > 0) pmClassIntervals(x.ses, x.rec).forEach(iv => note(x.ses.date, iv, `ชั้นเรียน ${subjectOfSession(x.ses) || ''} ${pmClock(iv[0])}–${pmClock(iv[1])}`.replace(/\s+/g, ' '))); });
    const info = {}, overlaps = [], pending = [];
    const run = (list, sec, startKey, endKey, durKey, label) => {
        list.slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || (pmMin(a[startKey]) || 0) - (pmMin(b[startKey]) || 0) || String(a.createdAt || a.id).localeCompare(String(b.createdAt || b.id)))
            .forEach(x => {
                const iv = pmSpan(x[startKey], x[endKey]), d = String(x.date || '');
                const o = { sec, raw: 0, net: 0, overlapWith: [], pending: '', hold: false };
                if (!iv) { o.raw = o.net = Math.max(0, Number(x[durKey]) || 0); o.pending = 'ไม่มีเวลาเริ่ม–สิ้นสุด จึงตรวจเวลาซ้ำซ้อนไม่ได้'; }
                else {
                    o.raw = iv[1] - iv[0];
                    o.net = pmLen(pmMinus(iv, cov[d]));
                    (src[d] || []).forEach(s => { const m = pmOverlapMin(iv, s.iv); if (m > 0) o.overlapWith.push({ label: s.label, minutes: m }); });
                    note(d, iv, `${label} ${pmClock(iv[0])}–${pmClock(iv[1])}`);
                }
                if (inRetreat(d)) {
                    // ส่วนที่ 3 และ 4: ไม่นับจนกว่าอาจารย์ยืนยัน (กันนับซ้ำกับวันปฏิบัติธรรมที่นับเต็ม 8 ชม./วัน)
                    if (sec === 3 && pmConfirmState(sid, 'y', x) !== 'ok') { o.hold = true; o.pending = 'ตรงกับวันปฏิบัติธรรม ณ สถานปฏิบัติธรรม (ส่วนที่ 1) — รออาจารย์ตรวจสอบก่อนนับชั่วโมงเพิ่ม'; }
                    else if (sec === 4 && pmConfirmState(sid, 'd', x) !== 'ok') { o.hold = true; o.pending = 'ตรงกับวันปฏิบัติธรรม ณ สถานปฏิบัติธรรม (ส่วนที่ 1) — รออาจารย์ตรวจสอบก่อนนับชั่วโมงเพิ่ม'; }
                }
                if (o.overlapWith.length) overlaps.push({ id: x.id, sec, date: d, minutes: o.raw - o.net, with: o.overlapWith });
                if (o.pending) pending.push({ id: x.id, sec, date: d, reason: o.pending });
                info[x.id] = o;
            });
    };
    run(d30, 4, 'startTime', 'endTime', 'durationMinutes', 'วิปัสสนา 30 วัน');
    run(daily, 3, 'start', 'end', 'minutes', 'ปฏิบัติประจำวัน');
    const p4 = d30.reduce((a, x) => a + (info[x.id] && !info[x.id].hold ? info[x.id].net : 0), 0);
    const p4Pending = d30.reduce((a, x) => a + (info[x.id] && info[x.id].hold ? info[x.id].net : 0), 0);
    const p3 = daily.reduce((a, x) => a + (info[x.id] && !info[x.id].hold ? info[x.id].net : 0), 0);
    const p3Pending = daily.reduce((a, x) => a + (info[x.id] && info[x.id].hold ? info[x.id].net : 0), 0);
    const total = p1 + p2 + p4 + (rules.countDaily ? p3 : 0), target = PRACTICE_TARGET_DAYS * PRACTICE_DAY_MIN;
    const pendingTotal = p1Pending + p4Pending + (rules.countDaily ? p3Pending : 0);
    retreats.filter(r => !rOk(r)).forEach(r => pending.push({ id: r.id, sec: 1, date: r.startDate || '', reason: pmConfirmState(sid, 'r', r) === 'changed' ? 'แก้ไขหลังอนุมัติ' : pmHasEvidence(r) ? 'รอการอนุมัติจากอาจารย์' : 'ยังไม่มีหลักฐาน' }));
    return { retreats, d30, daily, p1, p2, p3, p4, p1Pending, p3Pending, p4Pending, pendingTotal, countDaily: rules.countDaily, total, target, remain: Math.max(0, target - total), info, overlaps, pending };
}

/* ───────── ส่วนหัว ข้อความเปิดหน้า แถบความก้าวหน้า และเมนู 4 ส่วน ───────── */
function pmIntroHtml() {
    return `<div class="p-5 rounded-3xl border-2 text-center" style="background:#F1FBF7;border-color:#BDE6D6">
        <p class="text-sm sm:text-base leading-8 font-semibold" style="color:#1B5544">ทุกการปฏิบัติ คือโอกาสแห่งการเรียนรู้<br>สังเกตสิ่งที่เกิดขึ้นตามความเป็นจริง<br>ด้วยใจที่เปิดกว้าง อ่อนโยน และไม่ตัดสินตนเอง</p>
    </div>`;
}
function pmProgressHtml(t) {
    const pct = t.target ? Math.min(100, t.total / t.target * 100) : 0;
    return `<div class="space-y-1.5">
        <div class="flex flex-wrap justify-between gap-2 text-sm font-bold text-earth-800"><span>ความก้าวหน้า ${Math.floor(pct)}%</span><span>ยืนยันแล้ว ${fmtHM(t.total)} · เหลือ ${fmtHM(t.remain)}</span></div>
        <div class="h-3.5 rounded-full overflow-hidden" style="background:#E6F3EE" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(pct)}" aria-label="ความก้าวหน้าชั่วโมงปฏิบัติธรรม">
            <div class="h-full rounded-full" style="width:${pct.toFixed(1)}%;background:${pct >= 100 ? '#E9B949' : '#2F8F6E'}"></div></div>
        ${t.pendingTotal ? `<div class="text-center text-[12px] font-semibold text-amber-900">⏳ รอตรวจสอบ/รอการยืนยัน ${fmtHM(t.pendingTotal)} (ยังไม่นับรวม)</div>` : ''}
        <div class="text-[11px] text-gray-600 text-center">เป้าหมาย ${PRACTICE_TARGET_DAYS * 8} ชั่วโมง (${PRACTICE_TARGET_DAYS} วัน × 8 ชั่วโมง)${t.countDaily ? '' : ' · ส่วนที่ 3 ไม่นับรวมตามหลักเกณฑ์ที่ Admin ตั้ง'}</div>
    </div>`;
}
function pmSectionMinutes(t, n) { return [t.p1, t.p2, t.p3, t.p4][n - 1] || 0; }
window.pmGo = function (n) { pmSection = n; sessionStorage.setItem('vocpPmSection', String(n)); pmEditDailyId = ''; renderApp(); };
function pmTabsHtml(t) {
    return `<div class="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3" role="tablist" aria-label="การปฏิบัติธรรม 4 ส่วน">
        ${PM_SECTIONS.map(s => {
            const on = pmSection === s.n, m = pmSectionMinutes(t, s.n), off = s.n === 3 && !t.countDaily, pend = s.n === 1 ? t.p1Pending : s.n === 3 ? t.p3Pending : s.n === 4 ? t.p4Pending : 0;
            return `<button type="button" role="tab" aria-selected="${on}" onclick="pmGo(${s.n})" class="p-3 rounded-2xl border-2 text-left h-full flex flex-col gap-0.5 transition ${on ? 'bg-sage-600 border-sage-700 text-white shadow' : 'bg-white border-sage-200 text-earth-800 hover:bg-sage-50'}">
                <span class="flex items-center gap-1.5"><span class="text-xl leading-none">${s.icon}</span><span class="font-bold text-[11px] px-2 py-0.5 rounded-full ${on ? 'bg-white/20' : 'bg-sage-100 text-sage-900'}">ส่วนที่ ${s.n}</span></span>
                <span class="font-bold leading-snug">${s.th}</span>
                <span class="text-[11px] ${on ? 'text-white/85' : 'text-gray-500'}">${s.en}</span>
                <span class="mt-auto pt-1 font-bold ${on ? 'text-white' : 'text-sage-800'}">${fmtHM(m)}${off ? ' <span class="font-normal text-[11px]">(ไม่นับรวม)</span>' : ''}</span>
                ${pend ? `<span class="text-[11px] ${on ? 'text-white/85' : 'text-amber-800'}">⏳ รอ ${fmtHM(pend)}</span>` : ''}
            </button>`;
        }).join('')}
    </div>`;
}
function pmSectionHeadHtml(n, total, color) {
    const s = PM_SECTIONS[n - 1];
    return `<div class="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div><span class="inline-block px-3 py-0.5 rounded-full font-bold mb-1 ${color || 'bg-sage-100 text-sage-900'}">ส่วนที่ ${n}</span>
            <h3 class="text-base font-bold text-earth-800">${s.icon} ${s.th}</h3><div class="text-gray-500">${s.en}</div></div>
        <div class="px-3 py-1.5 rounded-xl bg-sage-50 border border-sage-200 font-bold text-sage-900">รวม ${fmtHM(total)} (≈ ${fmtDays(total)} วัน)</div>
    </div>`;
}

/* ───────── ฉบับร่าง: เก็บในเครื่องทันที + ส่งขึ้นเซิร์ฟเวอร์เมื่อหยุดพิมพ์ (เจ้าของเท่านั้น) ───────── */
const pmDraftTimers = {};
function pmDraftLocalKey(form) { return 'vocpDraft:' + (currentSession ? currentSession.userId : '') + ':' + form; }
function pmDraftLocal(form) { try { return JSON.parse(localStorage.getItem(pmDraftLocalKey(form)) || 'null'); } catch (e) { return null; } }
function pmDraftCollect(form) {
    const f = {};
    document.querySelectorAll(`[data-draft="${form}"]`).forEach(el => { f[el.dataset.k] = el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value; });
    return f;
}
function pmDraftStatus(form, text) { document.querySelectorAll(`[data-draft-status="${form}"]`).forEach(el => { el.textContent = text; }); }
function pmDraftChanged(form) {
    if (!currentSession || currentSession.role !== 'student' || currentSession.viewAs) return;
    const fields = pmDraftCollect(form), now = new Date().toISOString();
    try { localStorage.setItem(pmDraftLocalKey(form), JSON.stringify({ fields, savedAt: now, synced: false })); } catch (e) { /* เครื่องเต็ม: ยังส่งเซิร์ฟเวอร์ได้ */ }
    pmDraftStatus(form, 'กำลังพิมพ์… เก็บร่างในเครื่องแล้ว');
    clearTimeout(pmDraftTimers[form]);
    pmDraftTimers[form] = setTimeout(() => pmDraftFlush(form), PM_DRAFT_DELAY_MS);
}
async function pmDraftFlush(form) {
    clearTimeout(pmDraftTimers[form]); delete pmDraftTimers[form];
    const loc = pmDraftLocal(form);
    if (!loc || loc.synced) return;
    try {
        const r = await lmsCall('lmsDraftSave', { form, fields: loc.fields });
        if (!r || !r.ok) throw new Error((r && r.error) || 'save failed');
        loc.synced = true; loc.savedAt = r.savedAt;
        try { localStorage.setItem(pmDraftLocalKey(form), JSON.stringify(loc)); } catch (e) { }
        appData.practiceDrafts = Object.assign({}, appData.practiceDrafts || {}, { [form]: { fields: loc.fields, savedAt: r.savedAt } });
        pmDraftStatus(form, 'บันทึกฉบับร่างบนเซิร์ฟเวอร์แล้ว ' + pmThaiTime(r.savedAt));
    } catch (e) {
        pmDraftStatus(form, 'ยังส่งร่างขึ้นเซิร์ฟเวอร์ไม่ได้ (เก็บไว้ในเครื่องนี้ก่อน จะลองใหม่อัตโนมัติ)');
        pmDraftTimers[form] = setTimeout(() => pmDraftFlush(form), PM_DRAFT_DELAY_MS * 3);
    }
}
function pmDraftFlushAll() { Object.keys(pmDraftTimers).forEach(pmDraftFlush); }
function pmDraftGet(form) {
    const loc = pmDraftLocal(form), srv = (appData.practiceDrafts || {})[form];
    if (loc && (!srv || String(loc.savedAt) > String(srv.savedAt))) return loc;
    return srv || null;
}
async function pmDraftClear(form) {
    clearTimeout(pmDraftTimers[form]); delete pmDraftTimers[form];
    try { localStorage.removeItem(pmDraftLocalKey(form)); } catch (e) { }
    if (appData.practiceDrafts && appData.practiceDrafts[form]) {
        delete appData.practiceDrafts[form];
        try { await lmsCall('lmsDraftSave', { form, clear: true }); } catch (e) { }
    }
}
// ปุ่ม "บันทึกฉบับร่าง": ส่งทันที
window.pmDraftSaveNow = async function (form) {
    pmDraftChanged(form);
    await pmDraftFlush(form);
    const loc = pmDraftLocal(form);
    showToast(loc && loc.synced ? 'บันทึกฉบับร่างแล้ว (ยังไม่นับชั่วโมง เปิดต่อจากเครื่องอื่นได้)' : 'เก็บฉบับร่างในเครื่องนี้แล้ว จะส่งขึ้นเซิร์ฟเวอร์เมื่อเชื่อมต่อได้', loc && loc.synced ? 'success' : 'info');
};
function pmDraftStatusHtml(form) {
    const d = pmDraftGet(form);
    return `<div class="text-[11px] text-gray-500" data-draft-status="${form}" aria-live="polite">${d ? 'ฉบับร่างล่าสุด ' + pmThaiTime(d.savedAt) + (d.synced === false ? ' (ในเครื่องนี้)' : '') : 'บันทึกร่างอัตโนมัติเมื่อหยุดพิมพ์'}</div>`;
}
function pmAutoGrow(el) { el.style.height = 'auto'; el.style.height = Math.min(1200, el.scrollHeight + 2) + 'px'; }
function pmAfterRender() {
    document.querySelectorAll('[data-draft]').forEach(el => {
        const d = pmDraftGet(el.dataset.draft);
        if (!d || !d.fields || !(el.dataset.k in d.fields)) return;
        const v = d.fields[el.dataset.k];
        if (el.type === 'checkbox') { if (!el.dataset.loaded) el.checked = v === '1'; }
        else if (!el.value) el.value = v;
    });
    document.querySelectorAll('textarea.pm-grow').forEach(pmAutoGrow);
    pmDailyPreview();
}
document.addEventListener('input', e => {
    const el = e.target;
    if (el && el.classList && el.classList.contains('pm-grow')) pmAutoGrow(el);
    if (el && el.dataset && el.dataset.draft) pmDraftChanged(el.dataset.draft);
    if (el && el.id && /^dy-(start|end|date)$/.test(el.id)) pmDailyPreview();
});
document.addEventListener('change', e => { const el = e.target; if (el && el.dataset && el.dataset.draft && el.type === 'checkbox') pmDraftChanged(el.dataset.draft); });
document.addEventListener('focusout', e => { const el = e.target; if (el && el.dataset && el.dataset.draft) pmDraftFlush(el.dataset.draft); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') pmDraftFlushAll(); });
window.addEventListener('online', pmDraftFlushAll);
window.addEventListener('DOMContentLoaded', () => {
    if (typeof window.renderApp !== 'function' || window.renderApp.__pm) return;
    const orig = window.renderApp;
    window.renderApp = function () { const r = orig.apply(this, arguments); try { pmAfterRender(); } catch (e) { console.warn('pmAfterRender', e); } return r; };
    window.renderApp.__pm = true;
});

/* ───────── ปุ่มสถานะ 3 ปุ่ม และป้ายสถานะ ───────── */
function pmShareBadge(x) {
    const s = pmShare(x);
    const cls = { draft: 'bg-gray-100 text-gray-700', private: 'bg-amber-50 text-amber-900 border border-amber-200', submitted: 'bg-emerald-50 text-emerald-900 border border-emerald-200' }[s];
    const label = { draft: '📝 ฉบับร่าง', private: '🔒 บันทึกส่วนตัว', submitted: '📤 ส่งให้อาจารย์ตรวจ' }[s];
    return `<span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${cls}">${label}</span>`;
}
function pmButtonsHtml(form, onSave) {
    return `<div class="flex flex-col sm:flex-row gap-2">
        <button type="button" onclick="pmDraftSaveNow('${form}')" class="flex-1 py-2.5 px-3 rounded-xl bg-white border border-cream-300 hover:bg-cream-50 text-earth-800 font-bold">📝 บันทึกฉบับร่าง</button>
        <button type="button" onclick="${onSave}('private')" class="flex-1 py-2.5 px-3 rounded-xl bg-sage-100 border border-sage-300 hover:bg-sage-200 text-sage-900 font-bold">🔒 บันทึกส่วนตัว</button>
        <button type="button" onclick="${onSave}('submitted')" class="flex-1 py-2.5 px-3 rounded-xl bg-sage-600 hover:bg-sage-700 text-white font-bold">📤 ส่งให้อาจารย์ตรวจ</button>
    </div>
    <p class="text-[11px] text-gray-500">ฉบับร่างไม่นับชั่วโมงและเห็นเฉพาะตนเอง · บันทึกส่วนตัว: Admin และ TA เห็นเฉพาะชั่วโมงและสถานะ · ส่งให้อาจารย์ตรวจ: อาจารย์ผู้รับผิดชอบอ่านเนื้อหาได้</p>`;
}
function pmTextOrLock(x, field) {
    if (x && x[field]) return `<div class="whitespace-pre-wrap text-gray-800">${pmEsc(x[field])}</div>`;
    return x && x.hidden ? practiceLockHtml(x) : '<span class="text-gray-400">—</span>';
}
function pmStore(uid) { return Object.assign({}, (appData.practiceByUser || {})[uid] || {}); }
function pmPut(uid, store, msg) {
    appData.practiceByUser = appData.practiceByUser || {};
    appData.practiceByUser[uid] = store;
    saveAppData(appData);
    if (msg) showToast(msg);
    renderApp();
}
function pmOverlapNoteHtml(o) {
    if (!o) return '';
    const parts = [];
    if (o.overlapWith.length) parts.push(`<div class="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">⚠️ เวลาทับซ้อน ${fmtHM(o.raw - o.net)} กับ ${o.overlapWith.map(w => pmEsc(w.label) + ' (' + w.minutes + ' นาที)').join(', ')} — นับเวลาที่ซ้ำเพียงครั้งเดียว</div>`);
    if (o.pending) parts.push(`<div class="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">⏳ รอตรวจสอบ: ${pmEsc(o.pending)}${o.hold ? ` (ยังไม่นับ ${fmtHM(o.net)})` : ''}</div>`);
    return parts.join('');
}

/* ───────── ส่วนที่ 1: Reflection ท้ายรายการ ───────── */
function pmRetreatReflectionHtml(sid, r) {
    const own = pmIsOwner(sid), form = 'rt:' + r.id, idq = pmEsc(r.id);
    if (!own) return `<div class="mt-1 space-y-1"><div class="font-semibold text-earth-800">สรุปและสะท้อนการเรียนรู้</div>${pmTextOrLock(r, 'reflection')}</div>`;
    return `<details class="mt-1 rounded-xl border border-sage-200 bg-white" ${r.reflection ? '' : 'open'}>
        <summary class="px-3 py-2 cursor-pointer font-bold text-sage-900 flex flex-wrap items-center gap-2">สรุปและสะท้อนการเรียนรู้ (Reflection) ${r.reflection ? pmShareBadge(r) : '<span class="text-[11px] font-normal text-gray-500">ยังไม่ได้เขียน</span>'}</summary>
        <div class="p-3 pt-0 space-y-2">
            <ul class="list-disc pl-5 text-gray-600">${PM_RETREAT_PROMPTS.map(p => `<li>${p}</li>`).join('')}</ul>
            <textarea id="rt-refl-${idq}" data-draft="${form}" data-k="text" rows="4" class="pm-grow w-full px-3 py-2 rounded-xl border border-cream-200 bg-cream-50/40" placeholder="เขียนตามที่สังเกตได้จริง ไม่ต้องสวยงาม">${pmEsc(r.reflection || '')}</textarea>
            ${pmDraftStatusHtml(form)}
            ${pmButtonsHtml(form, `pmSaveRetreatReflection.bind(null, '${idq}')`)}
        </div>
    </details>`;
}
window.pmSaveRetreatReflection = function (id, share) {
    if (!currentSession || currentSession.role !== 'student') return;
    const uid = currentSession.userId, text = (document.getElementById('rt-refl-' + id)?.value || '').trim();
    if (!text) return showToast('กรุณาเขียนสรุปและสะท้อนการเรียนรู้ก่อนบันทึก', 'error');
    const store = pmStore(uid);
    store.retreats = pmArr(store.retreats).map(r => r.id === id ? Object.assign({}, r, { reflection: text, share, reflectionAt: new Date().toISOString() }) : r);
    pmDraftClear('rt:' + id);
    pmPut(uid, store, share === 'submitted' ? 'ส่ง Reflection ให้อาจารย์ตรวจแล้ว' : 'บันทึก Reflection (ส่วนตัว) แล้ว');
};

/* ───────── ส่วนที่ 3: การปฏิบัติธรรมประจำวัน ───────── */
function pmDailyFormKey() { return pmEditDailyId ? 'daily:' + pmEditDailyId : 'daily:new'; }
function pmDailyPreview() {
    const be = document.getElementById('dy-date-be'), dv = document.getElementById('dy-date')?.value;
    if (be) be.textContent = dv ? 'วันที่ ' + formatThaiDate(dv) : '';
    const warn = document.getElementById('dy-retreat-warn');
    if (warn && currentSession) {
        const rts = pmArr(((appData.practiceByUser || {})[currentSession.userId] || {}).retreats).filter(r => pmShare(r) !== 'draft');
        const hit = dv && rts.find(r => r.startDate && dv >= r.startDate && dv <= (r.endDate || r.startDate));
        warn.classList.toggle('hidden', !hit);
        if (hit) warn.textContent = '⚠️ วันที่นี้ตรงกับการปฏิบัติธรรมในส่วนที่ 1 (' + formatThaiDate(hit.startDate) + (hit.endDate && hit.endDate !== hit.startDate ? ' – ' + formatThaiDate(hit.endDate) : '') + ') — บันทึกได้ แต่ชั่วโมงจะรออาจารย์ตรวจสอบก่อนนับเพิ่ม';
    }
    const el = document.getElementById('dy-dur'); if (!el) return;
    const iv = pmSpan(document.getElementById('dy-start')?.value, document.getElementById('dy-end')?.value);
    el.textContent = iv ? `${iv[1] - iv[0]} นาที (${fmtHM(iv[1] - iv[0])})` : '—';
}
function pmDailyFormHtml(sid) {
    const st = (appData.practiceByUser || {})[sid] || {};
    const ed = pmEditDailyId ? pmArr(st.daily).find(x => x.id === pmEditDailyId) : null;
    const form = pmDailyFormKey(), v = k => pmEsc(ed ? (ed[k] == null ? '' : ed[k]) : '');
    const acts = ed ? pmArr(ed.activities) : [];
    const field = 'w-full px-3 py-2 rounded-xl border border-cream-200 bg-white';
    return `<div class="p-4 rounded-2xl bg-sage-50/60 border border-sage-200 space-y-3" id="pm-daily-form">
        <div class="flex flex-wrap items-center justify-between gap-2"><div class="font-bold text-earth-800">${ed ? '✏️ แก้ไขรายการ' : '+ บันทึกการปฏิบัติ'}</div>
            ${ed ? `<button type="button" onclick="pmEditDailyId=''; renderApp();" class="text-gray-600 underline">ยกเลิกการแก้ไข</button>` : ''}</div>
        <div class="font-semibold text-sage-900">3.1 ข้อมูลการปฏิบัติ</div>
        <input type="hidden" id="dy-medref" value="${v('medRef')}" data-draft="${form}" data-k="medRef">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <label class="col-span-2 lg:col-span-1 font-semibold text-gray-700">วันที่ปฏิบัติ<input id="dy-date" type="date" max="${getTodayISO()}" value="${v('date') || getTodayISO()}" data-draft="${form}" data-k="date" class="mt-1 ${field}"><span id="dy-date-be" class="block text-[11px] font-normal text-sage-800 mt-0.5"></span></label>
            <label class="col-span-2 lg:col-span-1 font-semibold text-gray-700">สถานที่ปฏิบัติ<input id="dy-place" type="text" value="${v('place')}" data-draft="${form}" data-k="place" placeholder="เช่น ห้องพระที่บ้าน" class="mt-1 ${field}"></label>
            <label class="font-semibold text-gray-700">เวลาเริ่มต้น<input id="dy-start" type="time" step="60" value="${v('start')}" data-draft="${form}" data-k="start" class="mt-1 ${field}"></label>
            <label class="font-semibold text-gray-700">เวลาสิ้นสุด<input id="dy-end" type="time" step="60" value="${v('end')}" data-draft="${form}" data-k="end" class="mt-1 ${field}"></label>
        </div>
        <div id="dy-retreat-warn" class="hidden px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold"></div>
        <div class="text-gray-700">ระยะเวลารวม: <b id="dy-dur" class="text-sage-800">—</b> <span class="text-gray-500">(คำนวณอัตโนมัติ · เวลาแบบ 24 ชั่วโมง)</span></div>
        <div class="font-semibold text-sage-900">3.2 รูปแบบการปฏิบัติ</div>
        <div class="flex flex-wrap gap-x-5 gap-y-2">
            ${PM_ACTS.map(([k, l]) => `<label class="inline-flex items-center gap-2 font-semibold text-gray-800"><input type="checkbox" id="dy-act-${k}" data-draft="${form}" data-k="act_${k}" data-loaded="${ed ? '1' : ''}" ${acts.indexOf(k) >= 0 ? 'checked' : ''} class="w-4 h-4 accent-emerald-700"> ${l}</label>`).join('')}
            <input id="dy-other" type="text" value="${v('otherActivity')}" data-draft="${form}" data-k="otherActivity" placeholder="อื่น ๆ (โปรดระบุ)" class="flex-1 min-w-[12rem] px-3 py-1.5 rounded-xl border border-cream-200 bg-white">
        </div>
        <div class="font-semibold text-sage-900">3.3 การสังเกตสภาวะกายและใจ <span class="text-[11px] font-normal text-gray-500">🔒 ข้อมูลส่วนบุคคล</span></div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
            ${PM_STATES.map(([k, l, p]) => `<label class="font-semibold text-gray-700 flex flex-col">${l}<span class="font-normal text-[11px] text-gray-500 mb-1">${p}</span>
                <textarea id="dy-${k}" rows="3" data-draft="${form}" data-k="${k}" class="pm-grow ${field}">${v(k)}</textarea></label>`).join('')}
        </div>
        ${pmDraftStatusHtml(form)}
        ${pmButtonsHtml(form, 'pmSaveDaily')}
    </div>`;
}
window.pmSaveDaily = function (share) {
    if (!currentSession || currentSession.role !== 'student') return;
    const uid = currentSession.userId, g = id => (document.getElementById(id)?.value || '').trim();
    const date = g('dy-date'), start = g('dy-start'), end = g('dy-end'), iv = pmSpan(start, end);
    const acts = PM_ACTS.map(a => a[0]).filter(k => document.getElementById('dy-act-' + k)?.checked);
    const other = g('dy-other');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return showToast('กรุณาเลือกวันที่ปฏิบัติ', 'error');
    if (date > getTodayISO()) return showToast('บันทึกล่วงหน้าไม่ได้ กรุณาเลือกวันที่ปฏิบัติแล้ว', 'error');
    if (!iv) return showToast('กรุณาระบุเวลาเริ่มต้นและเวลาสิ้นสุด', 'error');
    if (iv[1] - iv[0] > 720) return showToast('ช่วงเวลาเดียวยาวเกิน 12 ชั่วโมง กรุณาตรวจเวลาอีกครั้ง', 'error');
    if (!acts.length) return showToast('กรุณาเลือกรูปแบบการปฏิบัติอย่างน้อย 1 รายการ', 'error');
    if (acts.indexOf('other') >= 0 && !other) return showToast('กรุณาระบุรูปแบบการปฏิบัติ "อื่น ๆ"', 'error');
    const store = pmStore(uid), list = pmArr(store.daily);
    const now = new Date().toISOString(), old = pmEditDailyId ? list.find(x => x.id === pmEditDailyId) : null;
    // 18b6: รายการจากห้องภาวนา (medRef) บันทึกได้ครั้งเดียว
    const medRef = g('dy-medref').replace(/[^A-Za-z0-9-]/g, '').slice(0, 40);
    if (medRef && list.some(x => x.medRef === medRef && (!old || x.id !== old.id))) return showToast('การภาวนาครั้งนี้บันทึกไว้แล้ว — ไม่บันทึกซ้ำ', 'error');
    const entry = Object.assign({}, old || {}, {
        id: old ? old.id : 'DY-' + Date.now(), date, place: g('dy-place'), start, end, minutes: iv[1] - iv[0],
        activities: acts, otherActivity: acts.indexOf('other') >= 0 ? other : '',
        before: g('dy-before'), during: g('dy-during'), after: g('dy-after'), share,
        medRef: medRef || (old && old.medRef) || '',
        createdAt: old ? old.createdAt : now, updatedAt: now
    });
    // ตรวจเวลาทับซ้อนก่อนบันทึก (แจ้งเตือน · นับเวลาที่ซ้ำครั้งเดียว · ไม่ลบรายการใดเอง)
    const tmp = Object.assign({}, store, { daily: list.filter(x => x.id !== entry.id).concat([entry]) });
    const before = appData.practiceByUser[uid];
    appData.practiceByUser[uid] = tmp;
    const o = pmLedger(uid).info[entry.id];
    appData.practiceByUser[uid] = before;
    if (o && o.hold && !confirm('วันที่นี้ตรงกับช่วงปฏิบัติธรรม ณ สถานปฏิบัติธรรม (ส่วนที่ 1) ซึ่งนับเต็มวันละ 8 ชั่วโมงแล้ว\n\nรายการนี้จะบันทึกไว้ครบถ้วน แต่ชั่วโมงจะ "รอตรวจสอบ" และนับเพิ่มเมื่ออาจารย์ยืนยันเท่านั้น\nกด "ตกลง" เพื่อบันทึก')) return;
    if (o && o.overlapWith.length && !confirm(`พบเวลาทับซ้อน ${o.raw - o.net} นาที กับ\n• ${o.overlapWith.map(w => w.label).join('\n• ')}\n\nระบบจะนับเวลาที่ซ้ำเพียงครั้งเดียว (รายการเดิมไม่ถูกลบ)\nกด "ตกลง" เพื่อบันทึก หรือ "ยกเลิก" เพื่อกลับไปแก้เวลา`)) return;
    store.daily = tmp.daily;
    const form = pmDailyFormKey();
    pmEditDailyId = '';
    pmDraftClear(form);
    pmPut(uid, store, share === 'submitted' ? `บันทึกและส่งให้อาจารย์ตรวจแล้ว (${fmtHM(entry.minutes)})` : `บันทึกส่วนตัวแล้ว (${fmtHM(entry.minutes)})`);
};
window.pmEditDaily = function (id) { pmEditDailyId = id; renderApp(); setTimeout(() => document.getElementById('pm-daily-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); };
window.pmDeleteDaily = function (id) {
    if (!currentSession || currentSession.role !== 'student') return;
    if (!confirm('ลบรายการปฏิบัตินี้? (ชั่วโมงของรายการนี้จะไม่ถูกนับ)')) return;
    const uid = currentSession.userId, store = pmStore(uid);
    store.daily = pmArr(store.daily).filter(x => x.id !== id);
    pmPut(uid, store, 'ลบรายการแล้ว');
};
window.pmSetDailyShare = function (id, share) {
    const uid = currentSession.userId, store = pmStore(uid);
    store.daily = pmArr(store.daily).map(x => x.id === id ? Object.assign({}, x, { share, updatedAt: new Date().toISOString() }) : x);
    pmPut(uid, store, share === 'submitted' ? 'ส่งให้อาจารย์ตรวจแล้ว' : 'เปลี่ยนเป็นบันทึกส่วนตัวแล้ว');
};
window.pmSaveDaySummary = function (date, share) {
    const uid = currentSession.userId, text = (document.getElementById('dy-sum-' + date)?.value || '').trim();
    if (!text) return showToast('กรุณาเขียนสรุปและสะท้อนการเรียนรู้ประจำวันก่อนบันทึก', 'error');
    const store = pmStore(uid);
    store.dailySummary = Object.assign({}, store.dailySummary || {}, { [date]: { text, share, updatedAt: new Date().toISOString() } });
    pmDraftClear('sum:' + date);
    pmPut(uid, store, 'บันทึกสรุปประจำวันแล้ว');
};
function pmActsText(x) { return pmArr(x.activities).map(k => k === 'other' ? (x.otherActivity || 'อื่น ๆ') : (PM_ACTS.find(a => a[0] === k) || [k, k])[1]).join(', '); }
function pmDailySectionHtml(sid) {
    const own = pmIsOwner(sid), L = pmLedger(sid), st = (appData.practiceByUser || {})[sid] || {};
    const all = pmArr(st.daily).filter(x => own || pmShare(x) !== 'draft');
    const days = {};
    all.filter(x => pmInFilter(x.date)).forEach(x => { (days[x.date] = days[x.date] || []).push(x); });
    const dates = Object.keys(days).sort().reverse();
    const sums = st.dailySummary || {};
    return `<div class="bg-white p-5 rounded-2xl border-2 border-sage-200 space-y-4">
        ${pmSectionHeadHtml(3, L.p3)}
        ${L.p3Pending ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">⏳ มีชั่วโมงที่ตรงกับวันปฏิบัติธรรม (ส่วนที่ 1) รออาจารย์ตรวจสอบ ${fmtHM(L.p3Pending)} — ยังไม่นับรวมจนกว่าอาจารย์ยืนยัน ข้อมูลที่บันทึกไว้ไม่ถูกลบ</div>` : ''}
        ${L.countDaily ? '' : '<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">ขณะนี้ Admin ตั้งหลักเกณฑ์ไม่นับชั่วโมงส่วนที่ 3 รวมในเป้าหมาย 240 ชั่วโมง (ยังบันทึกและดูประวัติได้ตามปกติ)</div>'}
        ${own ? pmDailyFormHtml(sid) : ''}
        ${pmFilterBarHtml(dates.reduce((a, d) => a + days[d].length, 0))}
        ${!dates.length ? '<div class="text-center text-gray-500 py-4">ยังไม่มีรายการในช่วงที่เลือก</div>' : dates.map(d => {
            const list = days[d].slice().sort((a, b) => (pmMin(a.start) || 0) - (pmMin(b.start) || 0));
            const net = list.reduce((a, x) => a + ((L.info[x.id] || {}).hold ? 0 : ((L.info[x.id] || {}).net || 0)), 0);
            const held = list.reduce((a, x) => a + ((L.info[x.id] || {}).hold ? (L.info[x.id].net || 0) : 0), 0);
            const sum = sums[d], sform = 'sum:' + d;
            return `<div class="rounded-2xl border border-sage-200 overflow-hidden">
                <div class="px-4 py-2.5 bg-sage-50 flex flex-wrap items-center justify-between gap-2"><b class="text-earth-800">${formatThaiDate(d)}</b><span class="font-bold text-sage-900">รวมวันนี้ ${fmtHM(net)} · ${list.length} ช่วง${held ? ` <span class="text-amber-800">· ⏳ รอตรวจ ${fmtHM(held)}</span>` : ''}</span></div>
                <div class="divide-y divide-cream-200">${list.map((x, i) => {
                    const o = L.info[x.id], idq = pmEsc(x.id);
                    return `<div class="p-3 space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2"><b>ช่วงที่ ${i + 1}</b><span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold">${pmEsc(x.start)}–${pmEsc(x.end)} น. (${fmtHM(x.minutes)})</span>
                            ${pmShareBadge(x)}${o && !o.hold && o.net !== x.minutes && pmShare(x) !== 'draft' ? `<span class="text-[11px] text-amber-900 font-bold">นับได้ ${fmtHM(o.net)}</span>` : ''}${pmShare(x) === 'draft' ? '<span class="text-[11px] text-gray-500">ไม่นับชั่วโมง</span>' : ''}
                            ${o && (o.hold || pmConfirmState(sid, 'y', x)) ? pmConfirmBadgeHtml(sid, 'y', x) : ''}</div>
                        <div class="text-gray-700">${pmEsc(pmActsText(x))}${x.place ? ` • ${pmEsc(x.place)}` : ''}</div>
                        ${pmOverlapNoteHtml(o)}
                        ${o && (o.hold || pmConfirmState(sid, 'y', x)) ? pmConfirmButtonsHtml(sid, 'y', x) : ''}
                        ${PM_STATES.some(([k]) => x[k]) || x.hidden ? `<details class="rounded-lg bg-cream-50/60 border border-cream-200"><summary class="px-3 py-1.5 cursor-pointer font-semibold text-earth-800">การสังเกตสภาวะกายและใจ</summary>
                            <div class="p-3 pt-0 grid grid-cols-1 lg:grid-cols-3 gap-2">${x.hidden ? `<div class="lg:col-span-3">${practiceLockHtml(x)}</div>` : PM_STATES.map(([k, l]) => `<div><div class="font-semibold text-gray-600">${l}</div>${pmTextOrLock(x, k)}</div>`).join('')}</div></details>` : ''}
                        ${own ? `<div class="flex flex-wrap gap-3 text-[12px]"><button type="button" onclick="pmEditDaily('${idq}')" class="text-sage-800 font-semibold underline">แก้ไข</button>
                            ${pmShare(x) !== 'submitted' ? `<button type="button" onclick="pmSetDailyShare('${idq}', 'submitted')" class="text-sage-800 font-semibold underline">ส่งให้อาจารย์ตรวจ</button>` : `<button type="button" onclick="pmSetDailyShare('${idq}', 'private')" class="text-gray-600 underline">เปลี่ยนเป็นส่วนตัว</button>`}
                            <button type="button" onclick="pmDeleteDaily('${idq}')" class="text-red-700 font-semibold underline">ลบ</button></div>` : ''}
                    </div>`;
                }).join('')}</div>
                <div class="p-3 bg-cream-50/50 border-t border-cream-200 space-y-2">
                    <div class="font-bold text-earth-800">3.4 สรุปและสะท้อนการเรียนรู้ประจำวัน (Daily Reflection) ${sum ? pmShareBadge(sum) : ''}</div>
                    ${own ? `<div class="text-[11px] text-gray-500">${PM_DAY_PROMPT}</div>
                        <textarea id="dy-sum-${d}" rows="3" data-draft="${sform}" data-k="text" class="pm-grow w-full px-3 py-2 rounded-xl border border-cream-200 bg-white">${pmEsc(sum && sum.text || '')}</textarea>
                        ${pmDraftStatusHtml(sform)}${pmButtonsHtml(sform, `pmSaveDaySummary.bind(null, '${d}')`)}`
                    : (sum ? pmTextOrLock(sum, 'text') : '<span class="text-gray-400">ยังไม่มีสรุปประจำวัน</span>')}
                </div>
            </div>`;
        }).join('')}
    </div>`;
}

/* ───────── ส่วนที่ 4: บันทึกเดิม (ผู้ตรวจ/Admin ดูอย่างเดียว) + Final Reflection ───────── */
function pmD30StaffListHtml(sid) {
    const L = pmLedger(sid), list = L.d30.filter(x => pmInFilter(x.date)).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return `<div class="bg-white p-5 rounded-2xl border border-cream-200 space-y-3">
        <div class="font-bold text-earth-800">บันทึกการฝึกรายวัน (${list.length} รายการ)</div>
        ${pmFilterBarHtml(list.length)}
        ${list.length ? list.map(e => `<div class="p-3 rounded-xl border border-cream-200 space-y-1">
            <div class="flex flex-wrap gap-2 items-center"><b>${formatThaiDate(e.date)}</b>${e.programDay ? `<span class="px-2 py-0.5 rounded-full bg-sage-100 text-sage-900 font-bold">วันที่ ${pmEsc(e.programDay)}</span>` : ''}
                <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold">${pmEsc(e.startTime || '')}–${pmEsc(e.endTime || '')} (${fmtHM(e.durationMinutes)})</span>${pmShareBadge(e)}</div>
            <div class="text-gray-700">${pmEsc(e.activity || '')}${e.place ? ` • ${pmEsc(e.place)}` : ''}</div>
            ${e.reflection ? `<div class="text-gray-700">สภาวธรรม: ${pmEsc(e.reflection)}</div>` : practiceLockHtml(e)}
            ${pmOverlapNoteHtml(L.info[e.id])}
            ${L.info[e.id] && (L.info[e.id].hold || pmConfirmState(sid, 'd', e)) && L.info[e.id].pending ? `<div class="flex flex-wrap gap-2">${pmConfirmBadgeHtml(sid, 'd', e)}</div>${pmConfirmButtonsHtml(sid, 'd', e)}` : ''}
        </div>`).join('') : '<div class="text-gray-500 text-center py-3">ยังไม่มีรายการ</div>'}
    </div>`;
}
function pmFinalStatus(f) {
    if (!f) return { label: 'ยังไม่ได้เขียน', cls: 'bg-gray-100 text-gray-700' };
    if (f.hidden) return { label: f.share === 'submitted' ? 'ส่งให้อาจารย์ตรวจแล้ว' : 'บันทึกแล้ว (ส่วนตัว)', cls: 'bg-emerald-50 text-emerald-900' };
    const n = PM_FINAL_Q.filter(([k]) => String(f[k] || '').trim()).length;
    return { label: `${pmShare(f) === 'submitted' ? 'ส่งให้อาจารย์ตรวจแล้ว' : 'บันทึกส่วนตัว'} (${n}/${PM_FINAL_Q.length} หัวข้อ)`, cls: 'bg-emerald-50 text-emerald-900' };
}
function pmFinal30Html(sid) {
    const own = pmIsOwner(sid), L = pmLedger(sid), st = (appData.practiceByUser || {})[sid] || {}, f = st.final30 || null;
    const daysDone = new Set(L.d30.map(x => x.date).filter(Boolean)).size;
    const open = daysDone >= PM_FINAL_DAYS || !!f, stt = pmFinalStatus(f), form = 'final30';
    const draft = own ? pmDraftGet(form) : null;
    return `<div class="bg-white p-5 rounded-2xl border-2 space-y-3" style="border-color:#E8D7A8">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><div class="font-bold text-earth-800 text-base">🌕 สรุปและสะท้อนการเรียนรู้ตลอด 30 วัน (Final Reflection)</div>
            <div class="text-gray-500">เปิดให้เขียนเมื่อปฏิบัติครบ ${PM_FINAL_DAYS} วัน</div></div></div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center">
            <div class="p-3 rounded-xl bg-sage-50 border border-sage-200"><div class="text-[11px] text-gray-600">จำนวนวันที่ปฏิบัติ</div><div class="text-lg font-bold text-earth-800">${daysDone} / ${PM_FINAL_DAYS} วัน</div></div>
            <div class="p-3 rounded-xl bg-sage-50 border border-sage-200"><div class="text-[11px] text-gray-600">ระยะเวลาสะสม (ส่วนที่ 4)</div><div class="text-lg font-bold text-earth-800">${fmtHM(L.p4)}</div></div>
            <div class="p-3 rounded-xl border" style="background:#FFF8E1;border-color:#F2CF74"><div class="text-[11px] text-gray-600">สถานะ Reflection</div><div class="font-bold" style="color:#7A5200">${draft && !f ? 'ฉบับร่าง' : stt.label}</div></div>
        </div>
        ${!open ? `<div class="p-3 rounded-xl bg-cream-50 border border-cream-200 text-gray-700">ปฏิบัติอีก ${PM_FINAL_DAYS - daysDone} วัน จึงจะเปิดแบบบันทึกนี้ ค่อย ๆ ฝึกไปทีละวัน 🌿</div>`
        : own ? `<div class="space-y-3">${PM_FINAL_Q.map(([k, l], i) => `<label class="block font-semibold text-gray-700">${i + 1}. ${l}
                <textarea id="f30-${k}" rows="3" data-draft="${form}" data-k="${k}" class="pm-grow mt-1 w-full px-3 py-2 rounded-xl border border-cream-200 bg-white">${pmEsc(f && f[k] || '')}</textarea></label>`).join('')}
            ${pmDraftStatusHtml(form)}${pmButtonsHtml(form, 'pmSaveFinal30')}</div>`
        : f ? (f.hidden ? practiceLockHtml(f) : `<div class="space-y-2">${PM_FINAL_Q.map(([k, l], i) => `<div><div class="font-semibold text-gray-600">${i + 1}. ${l}</div>${pmTextOrLock(f, k)}</div>`).join('')}</div>`)
        : '<div class="text-gray-500">นักศึกษายังไม่ได้บันทึก</div>'}
    </div>`;
}
window.pmSaveFinal30 = function (share) {
    if (!currentSession || currentSession.role !== 'student') return;
    const uid = currentSession.userId, vals = {};
    PM_FINAL_Q.forEach(([k]) => { vals[k] = (document.getElementById('f30-' + k)?.value || '').trim(); });
    const n = PM_FINAL_Q.filter(([k]) => vals[k]).length;
    if (!n) return showToast('กรุณาเขียนอย่างน้อย 1 หัวข้อ', 'error');
    if (share === 'submitted' && n < PM_FINAL_Q.length && !confirm(`ยังเขียนไม่ครบ (${n}/${PM_FINAL_Q.length} หัวข้อ) ต้องการส่งให้อาจารย์ตรวจเลยหรือไม่?`)) return;
    const store = pmStore(uid);
    store.final30 = Object.assign({}, vals, { share, updatedAt: new Date().toISOString() });
    pmDraftClear('final30');
    pmPut(uid, store, share === 'submitted' ? 'ส่ง Final Reflection ให้อาจารย์ตรวจแล้ว' : 'บันทึก Final Reflection (ส่วนตัว) แล้ว');
};

/* ───────── ส่วนที่ 4 (นักศึกษา): ปุ่มสถานะของบันทึกรายวันเดิม ───────── */
window.pmSetD30Share = function (id, share) {
    const uid = currentSession.userId, store = pmStore(uid);
    store.daily30 = pmArr(store.daily30).map(x => x.id === id ? Object.assign({}, x, { share }) : x);
    if (typeof daily30PracticeEntries !== 'undefined') daily30PracticeEntries = store.daily30;
    pmPut(uid, store, share === 'submitted' ? 'ส่งให้อาจารย์ตรวจแล้ว' : 'เปลี่ยนเป็นบันทึกส่วนตัวแล้ว');
};
function pmD30ShareControlsHtml(entry) {
    if (!currentSession || currentSession.role !== 'student' || currentSession.viewAs) return pmShareBadge(entry);
    const idq = pmEsc(entry.id);
    return `${pmShareBadge(entry)} ${pmShare(entry) === 'submitted'
        ? `<button type="button" onclick="pmSetD30Share('${idq}', 'private')" class="text-[11px] text-gray-600 underline">เปลี่ยนเป็นส่วนตัว</button>`
        : `<button type="button" onclick="pmSetD30Share('${idq}', 'submitted')" class="text-[11px] text-sage-800 font-semibold underline">ส่งให้อาจารย์ตรวจ</button>`}`;
}

/* ───────── อาจารย์ผู้รับผิดชอบ: เนื้อหาที่นักศึกษาส่งตรวจ (เซิร์ฟเวอร์ส่งมาเฉพาะที่มีสิทธิ์) ───────── */
function pmReviewExtrasHtml(sid) {
    const st = (appData.practiceByUser || {})[sid] || {};
    const daily = pmArr(st.daily).filter(x => !x.hidden && pmShare(x) === 'submitted');
    const sums = Object.keys(st.dailySummary || {}).filter(d => !st.dailySummary[d].hidden).sort().reverse();
    const rts = pmArr(st.retreats).filter(r => r.reflection);
    const f = st.final30 && !st.final30.hidden ? st.final30 : null;
    const hiddenN = pmArr(st.daily).filter(x => x.hidden).length + Object.keys(st.dailySummary || {}).filter(d => st.dailySummary[d].hidden).length + pmArr(st.retreats).filter(r => r.hidden && r.hasText).length;
    if (!daily.length && !sums.length && !rts.length && !f && !hiddenN) return '';
    return `<div class="p-4 rounded-2xl bg-white border border-sage-200 space-y-3">
        <div class="font-bold text-earth-800">บันทึกที่นักศึกษาส่งให้อาจารย์ตรวจ (ส่วนที่ 1 · 3 · 4)</div>
        ${hiddenN ? `<div class="text-[12px] text-gray-600">🔒 มีบันทึกส่วนตัว ${hiddenN} รายการที่นักศึกษายังไม่ได้ส่งตรวจ — ระบบแสดงเฉพาะชั่วโมงและสถานะ</div>` : ''}
        ${rts.map(r => `<div class="p-3 rounded-xl bg-sage-50/60 border border-sage-200"><b>ส่วนที่ 1 · ${pmEsc(r.templeName || 'สถาบันวิปัสสนาธุระ')} ${r.startDate ? formatThaiDate(r.startDate) : ''}</b><div class="whitespace-pre-wrap mt-1">${pmEsc(r.reflection)}</div></div>`).join('')}
        ${daily.map(x => `<div class="p-3 rounded-xl bg-sage-50/60 border border-sage-200 space-y-1"><b>ส่วนที่ 3 · ${formatThaiDate(x.date)} ${pmEsc(x.start)}–${pmEsc(x.end)} น.</b> <span class="text-gray-600">${pmEsc(pmActsText(x))}</span>
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-2">${PM_STATES.map(([k, l]) => `<div><div class="font-semibold text-gray-600">${l}</div>${pmTextOrLock(x, k)}</div>`).join('')}</div></div>`).join('')}
        ${sums.map(d => `<div class="p-3 rounded-xl bg-cream-50 border border-cream-200"><b>สรุปประจำวัน ${formatThaiDate(d)}</b><div class="whitespace-pre-wrap mt-1">${pmEsc(st.dailySummary[d].text)}</div></div>`).join('')}
        ${f ? `<div class="p-3 rounded-xl border" style="background:#FFF8E1;border-color:#F2CF74"><b>Final Reflection 30 วัน</b>${PM_FINAL_Q.map(([k, l], i) => f[k] ? `<div class="mt-1"><div class="font-semibold text-gray-600">${i + 1}. ${l}</div><div class="whitespace-pre-wrap">${pmEsc(f[k])}</div></div>` : '').join('')}</div>` : ''}
    </div>`;
}

/* ───────── Admin: หลักเกณฑ์การนับและผู้รับผิดชอบตรวจ ───────── */
function pmRulesAdminHtml() {
    if (!currentSession || currentSession.role !== 'admin' || currentSession.viewAs) return '';
    const r = pmRules(), subs = typeof SUBJECTS !== 'undefined' ? SUBJECTS : [];
    return `<details class="p-4 rounded-2xl bg-white border border-cream-200">
        <summary class="cursor-pointer font-bold text-earth-800">⚙️ หลักเกณฑ์การนับชั่วโมงและสิทธิ์อ่านบันทึก (Admin)</summary>
        <div class="mt-3 space-y-3">
            <label class="flex items-center gap-2 font-semibold"><input id="pm-rule-daily" type="checkbox" ${r.countDaily ? 'checked' : ''} class="w-4 h-4 accent-emerald-700"> นับชั่วโมงส่วนที่ 3 (การปฏิบัติธรรมประจำวัน) รวมในเป้าหมาย 240 ชั่วโมง</label>
            <div><div class="font-semibold text-gray-700 mb-1">อาจารย์ผู้รับผิดชอบตรวจบันทึกที่นักศึกษาส่ง (ตามรายวิชาที่สอน)</div>
                <div class="flex flex-wrap gap-x-4 gap-y-1">${subs.map(s => `<label class="inline-flex items-center gap-1.5"><input type="checkbox" class="pm-rule-subj w-4 h-4 accent-emerald-700" value="${pmEsc(s.code)}" ${r.reviewSubjects.indexOf(s.code) >= 0 ? 'checked' : ''}> ${pmEsc(s.code)}</label>`).join('')}</div></div>
            <p class="text-[11px] text-gray-500">Admin และ TA เห็นเฉพาะชั่วโมงและสถานะการบันทึกเสมอ · การเปลี่ยนหลักเกณฑ์บันทึกใน Audit ของ Google Sheet</p>
            <button type="button" onclick="pmSaveRules()" class="px-4 py-2 rounded-xl bg-earth-800 hover:bg-earth-700 text-white font-bold">บันทึกหลักเกณฑ์</button>
        </div>
    </details>`;
}
window.pmSaveRules = function () {
    if (!currentSession || currentSession.role !== 'admin') return;
    const subj = [...document.querySelectorAll('.pm-rule-subj')].filter(x => x.checked).map(x => x.value);
    if (!subj.length && !confirm('ไม่ได้เลือกรายวิชาผู้รับผิดชอบตรวจ — จะไม่มีอาจารย์คนใดอ่านบันทึกที่นักศึกษาส่งได้ ต้องการบันทึกหรือไม่?')) return;
    appData.practiceRules = { countDaily: !!document.getElementById('pm-rule-daily')?.checked, reviewSubjects: subj };
    saveAppData(appData);
    showToast('บันทึกหลักเกณฑ์แล้ว');
    renderApp();
};
