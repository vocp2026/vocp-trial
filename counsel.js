// =========================================================================
// ต้นไม้แห่งการรับฟัง — ระบบฝึกให้การปรึกษา (เอกสาร 14/12/2569)
// โหลดก่อนสคริปต์หลักใน index.html · ใช้ตัวแปรและฟังก์ชันร่วมกัน (appData, currentSession, lmsCall, renderApp ฯลฯ)
// สิทธิ์ การคำนวณความสำเร็จ และการตรวจคำตอบบังคับ ทำซ้ำที่เซิร์ฟเวอร์ (Lms.gs) เสมอ
// =========================================================================
const CS_SERVER_VERSION = '2026-12-14';
const CS_MODES = [
    ['แบบสังเกต (Observation)', 'แบบสังเกต'],
    ['การปรึกษาในชีวิตประจำวัน (Everyday Counseling)', 'การปรึกษาในชีวิตประจำวัน'],
    ['การปรึกษาแบบมีรูปแบบ (Structured Counseling)', 'การปรึกษาแบบมีรูปแบบ']
];
const CS_COLORS = {
    green: { name: 'เขียว', bg: '#EAF8EF', soft: '#CFEEDB', line: '#A6DDBB', deep: '#2E7D55', mid: '#7CCB9B' },
    purple: { name: 'ม่วง', bg: '#F5F0FC', soft: '#E3D6F6', line: '#CDB7EC', deep: '#6B4AA0', mid: '#B497E0' },
    yellow: { name: 'เหลือง', bg: '#FFFAE5', soft: '#FFEFB5', line: '#F3DC86', deep: '#7A5B00', mid: '#F2CF57' },
    orange: { name: 'ส้ม', bg: '#FFF3E9', soft: '#FFDDC2', line: '#F8C39A', deep: '#9A4B12', mid: '#F5A66D' },
    blue: { name: 'ฟ้า', bg: '#EDF7FE', soft: '#CFE8FA', line: '#A5D3F1', deep: '#1F5F8B', mid: '#79BDE8' },
    pink: { name: 'ชมพู', bg: '#FFF0F5', soft: '#FCD6E3', line: '#F4B3CA', deep: '#A03A65', mid: '#EE8FB0' },
    mint: { name: 'มิ้นต์', bg: '#EBF9F5', soft: '#C9EFE3', line: '#9CDCC8', deep: '#1B6B55', mid: '#69C7AB' },
    gray: { name: 'เทา', bg: '#F5F6F6', soft: '#E6E9E8', line: '#D3D8D6', deep: '#5B6663', mid: '#B7BFBC' }
};
function csColor(k) { return CS_COLORS[k] || CS_COLORS.green; }
const CS_SECTIONS = [['before', 'ก่อนสนทนา'], ['during', 'ระหว่างสนทนา'], ['after', 'หลังสนทนา'], ['extra', 'เพิ่มเติม']];
const CS_QTYPES = [['long', 'ข้อความยาว'], ['short', 'ข้อความสั้น'], ['multi', 'เลือกได้หลายข้อ'], ['single', 'เลือกข้อเดียว'], ['select', 'รายการแบบเลื่อนลง'], ['scale', 'ระดับ 1–5'], ['datetime', 'วันและเวลา'], ['duration', 'ชั่วโมงและนาที']];
const CS_STATUS = {
    none: ['ยังไม่ส่ง', 'background:#F1F3F2;color:#5B6663'], doing: ['กำลังฝึก', 'background:#E3F1FB;color:#1F5F8B'],
    wait: ['ฝึกครบแล้ว รอตรวจ', 'background:#FFF0C7;color:#7A5200'], passed: ['ผ่านการตรวจ', 'background:#D3F2E0;color:#1B6B45'],
    revise: ['ส่งกลับแก้ไข', 'background:#FFE1D6;color:#99390F'], resent: ['ส่งแก้ไขแล้ว รอตรวจ', 'background:#EEE6F8;color:#4B2E7A'],
    reviewing: ['กำลังตรวจ', 'background:#E4EEF8;color:#23466B'] // 18b7
};
const CS_PUB = { draft: ['ฉบับร่าง', 'gray'], published: ['เผยแพร่', 'green'], closed: ['ปิดรับบันทึก', 'orange'], archived: ['ในคลัง', 'purple'] };
const CS_ETHICS = 'เลือกสนทนาเรื่องทั่วไปกับผู้ที่ยินยอมพูดคุย งดระบุชื่อจริงหรือรายละเอียดที่ทำให้ระบุตัวบุคคลได้ ไม่ซักลึก ไม่วินิจฉัย ไม่ให้การปรึกษาเกินบทบาท และรักษาความลับของคู่สนทนา บันทึกสิ่งที่สังเกตได้ตามจริง ไม่ต้องทำให้สมบูรณ์แบบ';
const CS_RELATIONS = ['คนในครอบครัว', 'เพื่อน', 'เพื่อนร่วมงาน', 'ผู้ร่วมปฏิบัติธรรม / เพื่อนร่วมหลักสูตร', 'คนรู้จัก', 'ผู้ที่เพิ่งพบ', 'อื่น ๆ'];
const CS_GENERAL_QUESTIONS = [
    { id: 'g1', sec: 'before', type: 'long', label: 'ก่อนเริ่มบทสนทนา (สำรวจความพร้อม)', required: false, options: [] },
    { id: 'g2', sec: 'during', type: 'long', label: 'ระหว่างการสนทนา (รู้ทันความคิดและร่างกาย)', required: false, options: [] },
    { id: 'g3', sec: 'after', type: 'long', label: 'หลังจบบทสนทนา (ทบทวนและเรียนรู้)', required: false, options: [] },
    { id: 'g4', sec: 'after', type: 'long', label: 'สิ่งที่ทำได้ดี', required: false, options: [] },
    { id: 'g5', sec: 'after', type: 'long', label: 'สิ่งที่ต้องพัฒนา', required: false, options: [] }
];

(function () {
    const st = document.createElement('style');
    st.textContent = `
    .cs-card{background:#fff;border:1px solid #D3E6DF;border-radius:1.25rem;box-shadow:0 2px 10px rgba(27,85,68,.06)}
    .cs-btn{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;padding:.6rem 1.1rem;border-radius:.9rem;font-weight:700;transition:filter .15s}
    .cs-btn:hover{filter:brightness(.95)} .cs-btn:disabled{opacity:.6}
    .cs-in{width:100%;padding:.6rem .8rem;border-radius:.8rem;border:1px solid #D3E6DF;background:#fff}
    .cs-in:focus{outline:2px solid #69C7AB;outline-offset:1px}
    .cs-pill{display:inline-block;padding:.1rem .65rem;border-radius:99px;font-weight:700;white-space:nowrap}
    @keyframes csSway{0%,100%{transform:rotate(0)}25%{transform:rotate(2.4deg)}75%{transform:rotate(-2.4deg)}}
    @keyframes csPop{0%{transform:scale(.2) rotate(-25deg);opacity:0}60%{transform:scale(1.15) rotate(6deg);opacity:1}100%{transform:scale(1) rotate(0)}}
    .cs-sway .cs-leaves{animation:csSway 1.1s ease-in-out 4;transform-origin:100px 175px;transform-box:view-box}
    .cs-pop{animation:csPop .9s cubic-bezier(.2,.9,.3,1.2) both}
    @media (prefers-reduced-motion:reduce){.cs-sway .cs-leaves,.cs-pop{animation:none}}`;
    document.head.appendChild(st);
})();

// ---------- ข้อมูลและการคำนวณ ----------
function csReady() { return serverVersion === null || serverVersion >= CS_SERVER_VERSION; }
function csCfg() { const c = appData.counselConfig || {}; return { stages: c.stages || [], hourGoal: Number(c.hourGoal) || 0, badges: c.badges || [] }; }
function csTopics() { return (appData.counselTopics || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0)); }
function csTopic(id) { return (appData.counselTopics || []).find(t => t.id === id) || null; }
function csStage(id) { return csCfg().stages.find(s => s.id === id) || null; }
// ผู้ตรวจการบ้านฝึกให้การปรึกษา: อาจารย์ TA และ Admin
function csIsStaff() { return canGrade() || currentSession?.role === 'ta'; }
function csLogs(sid) { return (appData.logs || []).filter(l => l.studentId === sid); }
function csProgress(sid) { return (appData.counselProgress || {})[sid] || { level: 0, records: 0, minutes: 0, completed: {}, stages: {}, badges: {} }; }
function csReviewKey(sid, tid) { return `${sid}_ct_${tid}`; }
function csReview(sid, tid) { return (appData.reviews || {})[csReviewKey(sid, tid)] || null; }
// หัวข้อที่ใช้อยู่ในหน้าจอ: เผยแพร่/ปิดรับ ในขั้นที่เปิด และถึงวันเปิดแล้ว
function csActiveTopics() {
    const today = getTodayISO();
    return csTopics().filter(t => (t.status === 'published' || t.status === 'closed') && (!t.openDate || t.openDate <= today) && (csStage(t.stageId) ? csStage(t.stageId).open : true));
}
function csCanRecord(t) { return !!t && t.status === 'published' && (!t.openDate || t.openDate <= getTodayISO()) && (csStage(t.stageId) ? csStage(t.stageId).open : true); }
function csTopicStat(sid, t) {
    const logs = csLogs(sid).filter(l => l.topicId === t.id);
    const n = logs.length, mins = logs.reduce((a, l) => a + logMinutes(l), 0);
    const done = !!csProgress(sid).completed[t.id];
    const r = csReview(sid, t.id);
    const last = logs.reduce((a, l) => String(l.updatedAt || l.createdAt || '') > a ? String(l.updatedAt || l.createdAt) : a, '');
    let status = 'none';
    if (n) {
        if (r && r.status === 'passed') status = 'passed';
        else if (r && r.status === 'revise' && !(done && last > String(r.at || ''))) status = 'revise';
        else if (r && r.status === 'revise') status = 'resent'; // 18b7: นักศึกษาส่งแก้ไขหลังถูกส่งกลับ
        else status = done ? 'wait' : 'doing';
    }
    const counted = done ? t.minCount : Math.min(n, t.minCount);
    return { logs, n, mins, done, r, status, counted, extra: n > t.minCount, needMins: Math.max(0, Math.round((t.minHours || 0) * 60) - mins) };
}
function csPhases(sid) {
    const m = new Map();
    csActiveTopics().forEach(t => { const k = t.phase || 'ช่วงที่ 1'; if (!m.has(k)) m.set(k, { name: k, got: 0, need: 0, topics: 0, done: 0 }); const p = m.get(k), x = csTopicStat(sid, t); p.got += x.counted; p.need += t.minCount; p.topics++; if (x.done) p.done++; });
    return [...m.values()].map(p => Object.assign(p, { pct: p.need ? Math.round(p.got * 10000 / p.need) / 100 : 0 }));
}
function csCheer(pct) {
    return pct >= 100 ? 'ฝึกครบแล้ว ขอบคุณที่ดูแลพื้นที่แห่งการรับฟังด้วยความเพียร' : pct >= 75 ? 'ใกล้ครบแล้ว ค่อย ๆ ฟัง ค่อย ๆ รู้ ด้วยใจที่อ่อนโยน'
        : pct >= 50 ? 'มาได้ครึ่งทางแล้ว ทุกบทสนทนาทำให้รากของการรับฟังหยั่งลึกขึ้น' : pct > 0 ? 'เริ่มต้นได้งดงาม ทุกครั้งที่สังเกตใจตนเองมีความหมาย' : 'เริ่มจากบทสนทนาธรรมดาสักหนึ่งครั้ง แล้วสังเกตใจของเรา';
}
function csPill(status, extra) {
    const [l, c] = CS_STATUS[status];
    return `<span class="cs-pill" style="${c}">${l}</span>${extra ? ' <span class="cs-pill" style="background:#EFE6FB;color:#6B4AA0">ฝึกเพิ่มเติมเกินเกณฑ์</span>' : ''}`;
}
function csIsNew(t, sid) { return t.notify !== false && csCanRecord(t) && t.publishedAt && (Date.now() - Date.parse(t.openDate && t.openDate > t.publishedAt.slice(0, 10) ? t.openDate : t.publishedAt)) < 14 * 86400000 && !csLogs(sid).some(l => l.topicId === t.id); }
// จำนวนแจ้งเตือนบนเมนู: นักศึกษา = งานใหม่/ขอให้ปรับปรุง · อาจารย์และ Admin = ชุดที่รอตรวจ
function csNavCount() {
    if (!appData.counselTopics) return 0;
    if (currentSession.role === 'student') { const u = currentSession.userId; return csActiveTopics().filter(t => csIsNew(t, u) || csTopicStat(u, t).status === 'revise').length; }
    return csIsStaff() ? csWaiting().length : 0;
}
function csWaiting() {
    const out = [], seen = {};
    (appData.logs || []).forEach(l => {
        const k = `${l.studentId}|${l.topicId}`;
        if (!l.topicId || seen[k]) return; seen[k] = 1;
        const t = csTopic(l.topicId), st = (appData.students || []).find(x => x.id === l.studentId);
        if (t && st) { const x = csTopicStat(st.id, t); if (x.status === 'wait' || x.status === 'resent') out.push({ st, t, x }); }
    });
    return out.sort((a, b) => String(a.st.code).localeCompare(String(b.st.code)) || (a.t.order || 0) - (b.t.order || 0));
}

// ---------- ภาพ SVG ดินปั้นพาสเทล ----------
let csUid = 0;
const CS_HEART = 'M0 6C-9-2-13-7-9-12-5-16 0-12 0-9 0-12 5-16 9-12 13-7 9-2 0 6Z';
function csHeart(x, y, k, rot, fill, stroke) { return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="${CS_HEART}" fill="${fill}" stroke="${stroke || 'rgba(255,255,255,.75)'}" stroke-width=".8"/><path d="M-6.5-9Q-8-6-5.5-3" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".7"/></g>`; }
function csButterfly(x, y, k) { return `<g transform="translate(${x} ${y}) scale(${k}) rotate(-12)"><ellipse cx="-7" cy="-5" rx="8" ry="6" fill="#CDB2F2" transform="rotate(25 -7 -5)"/><ellipse cx="7" cy="-5" rx="8" ry="6" fill="#BB9BEA" transform="rotate(-25 7 -5)"/><ellipse cx="-5" cy="5" rx="5" ry="4" fill="#E2D2FA"/><ellipse cx="5" cy="5" rx="5" ry="4" fill="#D5C0F6"/><rect x="-1.2" y="-8" width="2.4" height="16" rx="1.2" fill="#6B4AA0"/></g>`; }
const CS_ICONS = {
    seed: () => `<ellipse cx="32" cy="50" rx="20" ry="6" fill="#EAD9C6"/><ellipse cx="32" cy="36" rx="12" ry="15" fill="#D9A48F"/><ellipse cx="27" cy="30" rx="3" ry="6" fill="#fff" opacity=".5"/>`,
    sprout: () => `<ellipse cx="32" cy="54" rx="20" ry="6" fill="#EAD9C6"/><path d="M32 53V30" stroke="#6FC08F" stroke-width="4" stroke-linecap="round"/><path d="M32 34C20 34 13 26 13 16 25 16 32 23 32 34Z" fill="#9FDDB6"/><path d="M32 30C43 30 51 22 51 11 39 11 32 19 32 30Z" fill="#7CCB9B"/><path d="M18 20Q25 24 29 31M47 15Q39 20 35 27" stroke="#fff" stroke-width="1.5" fill="none" opacity=".7" stroke-linecap="round"/>`,
    butterfly: () => `<ellipse cx="26" cy="55" rx="17" ry="5" fill="#EAD9C6"/><path d="M26 54V36" stroke="#8FCBA6" stroke-width="3.6" stroke-linecap="round"/><path d="M26 40C17 40 11 34 11 26 20 26 26 31 26 40ZM26 37C33 37 38 32 38 24 30 24 26 29 26 37Z" fill="#A5DDBA"/>${csButterfly(45, 19, 1.05)}`,
    heartbranch: () => `<path d="M32 58C31 46 33 38 32 28M32 42L18 32M32 38L47 27" stroke="#B98F6C" stroke-width="4.4" fill="none" stroke-linecap="round"/>${csHeart(17, 30, .85, -15, '#F8D967')}${csHeart(48, 25, .9, 14, '#F2CF57')}${csHeart(32, 22, 1.1, 0, '#FBE389')}<circle cx="24" cy="44" r="3.5" fill="#9FDDB6"/><circle cx="41" cy="42" r="3.5" fill="#9FDDB6"/>`,
    blossom: () => `${[0, 72, 144, 216, 288].map(a => `<ellipse cx="32" cy="17" rx="9" ry="12" fill="#F9BE93" transform="rotate(${a} 32 32)"/><ellipse cx="30" cy="13" rx="2" ry="5" fill="#fff" opacity=".55" transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="7.5" fill="#FFE08A"/><circle cx="30" cy="30" r="2" fill="#fff" opacity=".7"/>`,
    fruit: () => `<path d="M32 22C31 14 35 10 40 8" stroke="#B98F6C" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M36 15C44 10 52 13 54 18 47 23 39 21 36 15Z" fill="#9FDDB6"/><circle cx="32" cy="38" r="17" fill="#8CC9EE"/><ellipse cx="25" cy="31" rx="4" ry="6.5" fill="#fff" opacity=".6" transform="rotate(25 25 31)"/>`,
    hearttree: () => `<path d="M28 60Q31 48 30 38H34Q33 48 36 60Z" fill="#B98F6C"/><g transform="translate(32 34) scale(2.1)"><path d="${CS_HEART}" fill="#F3A3BF"/></g>${csHeart(22, 21, .5, -12, '#FBD0DE')}${csHeart(41, 20, .5, 12, '#FBD0DE')}${csHeart(32, 33, .5, 0, '#FBD0DE')}`,
    ear: () => `<path d="M20 28C20 15 28 9 35 9 45 9 50 17 50 26 50 38 41 40 39 49 37 57 26 57 25 48" fill="#FBD9C6" stroke="#E7A987" stroke-width="3" stroke-linecap="round"/><path d="M28 27C28 20 32 17 36 17 41 17 43 22 42 27 41 33 34 33 35 40" fill="none" stroke="#E7A987" stroke-width="3" stroke-linecap="round"/>`,
    star: () => `<path d="M32 7L39 24 57 25 43 37 48 55 32 45 16 55 21 37 7 25 25 24Z" fill="#FBDD78" stroke="#F2CF57" stroke-width="2" stroke-linejoin="round"/><path d="M23 29Q26 27 28 22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`,
    drop: () => `<path d="M32 7C42 21 49 30 49 40A17 17 0 0 1 15 40C15 30 22 21 32 7Z" fill="#8CCBEF"/><path d="M22 40A10 10 0 0 0 29 50" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".8"/>`,
    leaf: () => `<path d="M12 52C8 26 26 10 54 10 56 38 40 56 12 52Z" fill="#8FD6BB"/><path d="M12 52Q30 36 44 22" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/>`,
    chat: () => `<path d="M8 14Q8 8 14 8H42Q48 8 48 14V30Q48 36 42 36H24L14 45V36Q8 36 8 30Z" fill="#BDE3F7"/><path d="M24 40H44L54 49V40Q58 39 58 34V24Q58 20 53 20" fill="#FCD6E3"/><circle cx="20" cy="22" r="2.6" fill="#fff"/><circle cx="28" cy="22" r="2.6" fill="#fff"/><circle cx="36" cy="22" r="2.6" fill="#fff"/>`
};
const CS_ICON_NAMES = { seed: 'เมล็ด', sprout: 'ต้นอ่อน', butterfly: 'ต้นอ่อนกับผีเสื้อ', heartbranch: 'กิ่งก้านหัวใจ', blossom: 'ดอกไม้', fruit: 'ผลไม้', hearttree: 'ต้นไม้หัวใจ', ear: 'การฟัง', star: 'ดาว', drop: 'หยดน้ำ', leaf: 'ใบไม้', chat: 'บทสนทนา' };
function csIcon(icon, size, label) {
    const k = String(icon || 'sprout'), a = label ? `role="img" aria-label="${escapeHTML(label)}"` : 'aria-hidden="true"';
    if (CS_ICONS[k]) return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="flex:none" ${a}>${CS_ICONS[k]()}</svg>`;
    const u = safeLink(k);
    if (u) return `<img src="${escapeHTML(csImageUrl(u))}" alt="${escapeHTML(label || '')}" width="${size}" height="${size}" style="width:${size}px;height:${size}px;object-fit:contain;border-radius:22%;flex:none" loading="lazy">`;
    return `<span ${a} style="font-size:${Math.round(size * .72)}px;line-height:${size}px;width:${size}px;text-align:center;display:inline-block;flex:none">${escapeHTML(k.slice(0, 8))}</span>`;
}
// ลิงก์รูปใน Google Drive → ลิงก์ภาพย่อที่แสดงในหน้าเว็บได้
function csImageUrl(u) { const m = String(u).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?[^#]*id=)([\w-]{15,})/); return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w400` : u; }
const CS_TREE_NAMES = ['เมล็ดพันธุ์', 'เมล็ดเริ่มงอก', 'ต้นอ่อนสีเขียว', 'ต้นอ่อนผลิใบกับผีเสื้อ', 'ต้นไม้แตกกิ่งกับหัวใจสีเหลือง', 'ต้นไม้ออกดอก', 'ต้นไม้ออกผล', 'ต้นไม้ใหญ่รูปหัวใจ'];
function csTree(level, size, sway) {
    const u = 'cst' + (++csUid), G = ['#A9E2BE', '#8FD6AB', '#7CCB9B', '#BDEACD'];
    const leaf = (x, y, k, r, i) => csHeart(x, y, k, r, G[i % 4]);
    const trunk = (top, w) => `<path d="M${100 - w} 176Q${100 - w * .45} 140 ${100 - w * .5} ${top}H${100 + w * .5}Q${100 + w * .45} 140 ${100 + w} 176Z" fill="url(#${u}t)"/>`;
    const br = (d, w) => `<path d="${d}" stroke="#BE9672" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    const crown = (cx, cy, rx, ry, n, k) => Array.from({ length: n }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + .5) / n); return leaf(+(cx + Math.cos(a) * rx * r).toFixed(1), +(cy + Math.sin(a) * ry * r).toFixed(1), k * (.85 + (i % 3) * .12), (i * 47) % 70 - 35, i); }).join('');
    const ground = `<ellipse cx="100" cy="180" rx="78" ry="14" fill="#DDF1E5"/><ellipse cx="100" cy="177" rx="46" ry="8" fill="#EAD9C6"/>`;
    const art = [
        () => `<ellipse cx="100" cy="158" rx="17" ry="21" fill="url(#${u}s)"/><ellipse cx="93" cy="150" rx="4" ry="8" fill="#fff" opacity=".5"/>`,
        () => `<ellipse cx="100" cy="168" rx="15" ry="11" fill="url(#${u}s)"/><path d="M100 162C98 148 103 140 100 128" stroke="#7CCB9B" stroke-width="6" fill="none" stroke-linecap="round"/><g class="cs-leaves">${leaf(90, 126, 1, -38, 0)}${leaf(110, 122, 1.1, 34, 2)}</g>`,
        () => `<path d="M100 176C97 150 103 130 100 98" stroke="#8DC7A0" stroke-width="8" fill="none" stroke-linecap="round"/><g class="cs-leaves">${leaf(82, 136, 1.4, -55, 0)}${leaf(119, 128, 1.4, 52, 1)}${leaf(84, 106, 1.5, -35, 2)}${leaf(117, 99, 1.5, 32, 3)}${leaf(100, 88, 1.7, 0, 2)}</g>`,
        () => `${trunk(112, 8)}${br('M100 134L78 112M100 126L124 104', 5)}<g class="cs-leaves">${crown(100, 88, 42, 34, 20, 1.35)}</g>${csButterfly(154, 62, 1.35)}`,
        () => `${trunk(106, 11)}${br('M100 136L66 104M100 124L136 94M100 112L92 76', 6)}<g class="cs-leaves">${crown(100, 78, 58, 42, 30, 1.35)}${csHeart(64, 84, 1.5, -14, '#F8D967')}${csHeart(136, 78, 1.5, 14, '#F2CF57')}${csHeart(100, 56, 1.7, 0, '#FBE389')}${csHeart(104, 96, 1.3, 6, '#F8D967')}</g>${csButterfly(168, 46, 1.1)}`,
        () => `${trunk(104, 13)}${br('M100 136L62 100M100 124L140 92M100 112L92 72', 7)}<g class="cs-leaves">${crown(100, 74, 66, 46, 36, 1.35)}${[[56, 80], [80, 48], [112, 40], [142, 66], [122, 94], [88, 88], [104, 66]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.36) translate(-32 -32)">${CS_ICONS.blossom()}</g>`).join('')}</g>${csButterfly(174, 38, 1.1)}`,
        () => `${trunk(102, 14)}${br('M100 136L60 98M100 124L142 90M100 112L92 70', 8)}<g class="cs-leaves">${crown(100, 72, 70, 48, 40, 1.35)}${[[52, 84], [78, 52], [114, 44], [146, 74], [120, 98], [86, 94], [102, 72]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.38) translate(-32 -32)">${CS_ICONS.fruit()}</g>`).join('')}${[[66, 60], [134, 52]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.28) translate(-32 -32)">${CS_ICONS.blossom()}</g>`).join('')}</g>${csButterfly(178, 34, 1.1)}`,
        () => { const pts = []; for (let i = 0; i < 46; i++) { const t = i / 46 * Math.PI * 2; const q = i % 3 === 0 ? .42 : i % 3 === 1 ? .74 : 1; pts.push([100 + 16 * Math.pow(Math.sin(t), 3) * 4.7 * q, 72 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 4.1 * q]); }
            const P = ['#F9BBD0', '#F3A3BF', '#FBD0DE', '#A9E2BE'];
            return `<circle cx="100" cy="78" r="96" fill="url(#${u}g)"/>${trunk(112, 15)}${br('M100 140L72 108M100 132L130 104', 8)}<g class="cs-leaves"><path transform="translate(100 98) scale(6.3)" d="${CS_HEART}" fill="#FBD5E1"/>${pts.map(([x, y], i) => csHeart(x.toFixed(1), y.toFixed(1), 1.2, (i * 41) % 60 - 30, P[i % 4])).join('')}${csHeart(100, 78, 2, 0, '#F8D967')}</g>${csButterfly(182, 34, 1.15)}${csButterfly(22, 48, .9)}`; }
    ][Math.max(0, Math.min(7, level))]();
    return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" class="${sway ? 'cs-sway' : ''}" style="max-width:100%;margin:0 auto" role="img" aria-label="${CS_TREE_NAMES[level]}"><defs>
        <linearGradient id="${u}t"><stop offset="0" stop-color="#D5B08C"/><stop offset="1" stop-color="#A97F5C"/></linearGradient>
        <radialGradient id="${u}s" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#F6D5C6"/><stop offset=".6" stop-color="#D9A48F"/><stop offset="1" stop-color="#B9826F"/></radialGradient>
        <radialGradient id="${u}g"><stop offset="0" stop-color="#FFF1C9"/><stop offset="1" stop-color="#FFF8E5" stop-opacity="0"/></radialGradient></defs>${ground}${art}</svg>`;
}
function csMedal(color, icon, got, size, pop) {
    const c = got ? csColor(color) : CS_COLORS.gray, u = 'csm' + (++csUid);
    return `<div class="${pop ? 'cs-pop' : ''}" style="position:relative;width:${size}px;height:${size}px;${got ? '' : 'opacity:.5;filter:grayscale(1)'}"><svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="${u}" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${c.soft}"/><stop offset="1" stop-color="${c.mid}"/></radialGradient></defs><ellipse cx="50" cy="90" rx="30" ry="5" fill="#000" opacity=".08"/><circle cx="50" cy="49" r="42" fill="${c.mid}"/><circle cx="50" cy="46" r="42" fill="url(#${u})"/><circle cx="50" cy="46" r="32" fill="${c.bg}" stroke="${c.line}" stroke-width="2"/><path d="M20 32Q28 14 46 10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/></svg><div style="position:absolute;inset:0 0 8% 0;display:flex;align-items:center;justify-content:center">${csIcon(icon, Math.round(size * .46))}</div></div>`;
}

// ---------- สถานะหน้าจอ ----------
let csView = 'overview';        // อาจารย์/Admin: overview | check | person | manage
let csPerson = '';
let csTopicFilter = 'all';
let csDate = '';
let csMonth = '';
let csClosed = {};              // ขั้นที่ย่อไว้
let csSwayUntil = 0;
let csNewBadges = [];
let csBusy = false;
let csDrafts = {};              // ร่างที่พิมพ์ค้าง (เก็บในหน่วยความจำของหน้านี้เท่านั้น)
let csQ = '', csGroup = '', csModeF = '', csStatusF = '';
let csEdit = null, csEditCfg = null, csForm = null;
// ออกจากระบบ: ล้างร่างและตัวกรอง ไม่ให้ผู้ใช้คนถัดไปบนเครื่องเดียวกันเห็น
function csReset() { csDrafts = {}; csForm = null; csEdit = null; csPerson = ''; csTopicFilter = 'all'; csDate = ''; csMonth = ''; csQ = csGroup = csModeF = csStatusF = ''; csNewBadges = []; csView = 'overview'; }

function csBar(pct, color) { const c = csColor(color); return `<div style="height:.7rem;border-radius:99px;background:${c.soft};overflow:hidden" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="height:100%;width:${Math.min(100, pct)}%;border-radius:99px;background:${c.mid}"></div></div>`; }
function csFmtDT(v) { const d = new Date(v); return isNaN(d) ? '-' : d.toLocaleString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

// ---------- หน้าหลักของแท็บ ----------
function renderCounselTab() {
    if (!csReady()) return '<div class="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 text-xs font-semibold">ส่วนนี้ใช้ได้เมื่อผู้ดูแลระบบอัปเดต Apps Script เป็นเวอร์ชัน 2026-12-14</div>';
    if (currentSession.role === 'student') return csRenderPerson(currentSession.userId, true);
    if (!csIsStaff()) return '<div class="cs-card p-6 text-xs">บันทึกการฝึกให้การปรึกษาเป็นข้อมูลลับของผู้เรียน เปิดดูได้เฉพาะเจ้าของบันทึก อาจารย์ผู้สอน และผู้ดูแลระบบ</div>';
    return csRenderStaff();
}
function csHero(p, sid, isSelf) {
    const cfg = csCfg(), logs = csLogs(sid), active = csActiveTopics();
    const last = logs.reduce((a, l) => String(l.updatedAt || l.createdAt || '') > a ? String(l.updatedAt || l.createdAt) : a, '');
    const lastDate = logs.reduce((a, l) => String(l.date || '') > a ? l.date : a, '');
    const stat = (big, label) => `<div class="p-3 rounded-2xl text-center" style="background:#F1FBF7;border:1px solid #C9EFE3"><div class="text-lg font-bold" style="color:#1B5544">${big}</div><div class="text-gray-600">${label}</div></div>`;
    const R = 50, C = 2 * Math.PI * R, gp = cfg.hourGoal ? Math.min(100, p.minutes / (cfg.hourGoal * 60) * 100) : 0;
    const st = (appData.students || []).find(x => x.id === sid);
    return `<div class="cs-card overflow-hidden">
        <div class="p-5 sm:p-6 vp-hero" style="border-radius:0">
            <h2 class="text-lg sm:text-xl font-bold">เส้นทางแห่งการเติบโตของผู้ให้การปรึกษา</h2>
            <p class="mt-1" style="color:#DCF0E8">ทุกบทสนทนา คือพื้นที่แห่งการเรียนรู้และเติบโต</p>
            ${isSelf ? '' : `<p class="mt-2 font-bold">${escapeHTML(st ? `${st.code} ${st.name}` : sid)}</p>`}
        </div>
        <div class="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
            <div class="text-center">${csTree(p.level, 250, Date.now() < csSwayUntil)}<div class="text-base font-bold" style="color:#2E7D55">${CS_TREE_NAMES[p.level]}</div></div>
            <div class="space-y-3">
                ${cfg.hourGoal ? `<div class="flex items-center justify-center gap-4"><div style="position:relative;width:8rem;height:8rem"><svg viewBox="0 0 120 120" width="100%" height="100%" role="img" aria-label="เวลาสะสม ${Math.floor(gp)}% ของเป้าหมาย"><circle cx="60" cy="60" r="${R}" fill="none" stroke="#DCF0E8" stroke-width="11"/>${gp > 0 ? `<circle cx="60" cy="60" r="${R}" fill="none" stroke="#69C7AB" stroke-width="11" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - gp / 100)).toFixed(1)}" transform="rotate(-90 60 60)"/>` : ''}</svg><div style="position:absolute;inset:0" class="flex flex-col items-center justify-center"><b class="text-xl">${Math.floor(gp)}%</b></div></div><div>เวลาฝึกสะสม<br><b class="text-base">${fmtHM(p.minutes)}</b><br>จากเป้าหมาย ${cfg.hourGoal} ชม.</div></div>` : ''}
                <div class="grid grid-cols-2 gap-2">
                    ${cfg.hourGoal ? '' : stat(fmtHM(p.minutes), 'เวลาฝึกสะสม')}
                    ${stat(`${logs.length} ครั้ง`, 'จำนวนครั้งที่ฝึก')}
                    ${stat(`${active.filter(t => p.completed[t.id]).length} / ${active.length} ชุด`, 'การบ้านที่ฝึกครบ')}
                    ${stat(last ? csFmtDT(last) : lastDate ? formatThaiDate(lastDate) : 'ยังไม่มีบันทึก', 'บันทึกล่าสุด')}
                </div>
            </div>
            <div class="md:col-span-2 space-y-3">${csPhases(sid).map(x => `<div class="p-4 rounded-2xl" style="background:#F6FBF9;border:1px solid #D3E6DF"><div class="flex flex-wrap justify-between gap-2 mb-1.5"><b>ความก้าวหน้าของการบ้าน • ${escapeHTML(x.name)}</b><b style="color:#2E7D55">${x.pct}% (${x.got} จาก ${x.need} ครั้ง)</b></div>${csBar(x.pct, 'green')}<div class="mt-1.5" style="color:#2C5E50">🌿 ${csCheer(x.pct)}</div></div>`).join('')}</div>
        </div></div>`;
}
function csRenderPath(p) {
    const stages = csCfg().stages;
    return `<div class="cs-card p-5 space-y-3"><div class="font-bold text-base text-earth-800">เส้นทางการพัฒนาทักษะ</div>
        <div class="flex gap-3 overflow-x-auto pb-2" tabindex="0" aria-label="ขั้นการฝึก เลื่อนดูได้">${stages.map((g, i) => {
            const c = csColor(g.color), done = !!p.stages[g.id];
            return `<div class="rounded-2xl p-3 text-center" style="min-width:9.5rem;flex:1 0 9.5rem;background:${g.open ? c.bg : '#F7F8F8'};border:2px solid ${done ? c.mid : g.open ? c.line : '#E2E6E5'};${g.open ? '' : 'color:#6B7573'}">
                <div style="${g.open ? '' : 'opacity:.35;filter:grayscale(.6)'};display:flex;justify-content:center">${csIcon(g.icon, 64, g.name)}</div>
                <div class="font-bold" style="color:${g.open ? c.deep : '#6B7573'}">${i + 1}. ${escapeHTML(g.name)}</div>
                <div class="text-[11px]">${!g.open ? '🔒 รอเปิดการเรียนรู้' : done ? '✓ ฝึกครบขั้นนี้แล้ว' : escapeHTML(g.note || 'เปิดเรียนแล้ว')}</div></div>`;
        }).join('')}</div></div>`;
}
function csTopicCard(t, sid, isSelf) {
    const c = csColor(t.color), x = csTopicStat(sid, t), on = csTopicFilter === t.id, can = csCanRecord(t), tid = escapeHTML(t.id);
    return `<div class="rounded-2xl p-4 flex flex-col gap-2.5" style="background:${c.bg};border:2px solid ${on ? c.deep : c.line};box-shadow:0 2px 8px rgba(0,0,0,.04)">
        <button type="button" onclick="csPickTopic('${tid}')" class="text-left flex gap-3 items-start" aria-pressed="${on}" title="ดูประวัติเฉพาะชุดนี้">
            ${csIcon(t.icon, 60, '')}<span class="min-w-0"><span class="font-bold" style="color:${c.deep}">ครั้งที่ ${escapeHTML(t.order)}</span>${isSelf && csIsNew(t, sid) ? ' <span class="cs-pill" style="background:#FFE1D6;color:#99390F">🔔 งานใหม่</span>' : ''}<br><b class="text-sm text-earth-800">${escapeHTML(t.title)}</b></span></button>
        <div class="flex flex-wrap gap-1.5">${csPill(x.status, x.extra)}${t.status === 'closed' ? '<span class="cs-pill" style="background:#E6E9E8;color:#5B6663">ปิดรับบันทึก</span>' : ''}</div>
        <div>ฝึกแล้ว <b>${x.n}</b> ครั้ง • ขั้นต่ำ ${t.minCount}${t.goalCount > t.minCount ? ` • เป้าหมาย ${t.goalCount}` : ''} • รวม <b>${fmtHM(x.mins)}</b>${t.minHours ? ` (ขั้นต่ำ ${t.minHours} ชม.)` : ''}</div>
        ${csBar(Math.round(x.counted / t.minCount * 100), t.color)}
        ${x.n >= t.minCount && !x.done && x.needMins ? `<div>ครบจำนวนครั้งแล้ว ฝึกเพิ่มอีก ${fmtHM(x.needMins)} จะครบเกณฑ์เวลา</div>` : ''}
        ${x.done && t.doneMsg ? `<div class="font-semibold" style="color:${c.deep}">✨ ${escapeHTML(t.doneMsg)}</div>` : ''}
        ${t.dueDate ? `<div class="text-gray-600">กำหนดส่ง ${formatThaiDate(t.dueDate)}${t.dueDate < getTodayISO() && !x.done ? ' (เลยกำหนด ยังบันทึกได้)' : ''}</div>` : ''}
        ${x.r ? `<div class="p-2.5 rounded-xl bg-white">${hasScore(x.r.score) ? scorePill(x.r.score, x.r.maxScore) : ''} ${x.r.comment ? `<div class="whitespace-pre-wrap"><b>ข้อเสนอแนะ:</b> ${escapeHTML(x.r.comment)}</div>` : ''}<div class="text-[11px] text-gray-500">โดย ${escapeHTML(x.r.by || '')} ${x.r.at ? csFmtDT(x.r.at) : ''}</div></div>` : ''}
        <div class="flex flex-wrap gap-2 mt-auto pt-1">${isSelf && can ? `<button type="button" onclick="csOpenForm('${tid}')" class="cs-btn text-white" style="background:${c.deep}">+ เพิ่มบันทึก</button>` : ''}<button type="button" onclick="csShowTopic('${tid}')" class="cs-btn" style="background:#fff;border:1px solid ${c.line};color:${c.deep}">รายละเอียด</button>${!isSelf && x.n ? `<button type="button" onclick="csOpenReview('${escapeHTML(sid)}','${tid}')" class="cs-btn text-white" style="background:${c.deep}">ตรวจ / ให้ข้อเสนอแนะ</button>` : ''}</div></div>`;
}
function csRenderCards(sid, isSelf) {
    const stages = csCfg().stages, act = csActiveTopics();
    const old = csTopics().filter(t => !act.includes(t) && csLogs(sid).some(l => l.topicId === t.id));
    const group = (key, title, list, color, icon) => list.length ? `<details ${csClosed[key] ? '' : 'open'} ontoggle="csClosed['${key}'] = !this.open" class="cs-card p-4"><summary class="cursor-pointer font-bold text-earth-800 text-base"><span class="inline-flex items-center gap-2 align-middle">${csIcon(icon, 34)} ${escapeHTML(title)} <span class="text-gray-500 text-xs">(${list.length} ชุด)</span></span></summary><div class="grid gap-3 mt-3" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,18rem),1fr))">${list.map(t => csTopicCard(t, sid, isSelf)).join('')}</div></details>` : '';
    return `<div class="space-y-3"><div class="font-bold text-base text-earth-800">การบ้านฝึกให้การปรึกษา</div>
        ${stages.map((g, i) => group(g.id, `ขั้นที่ ${i + 1} ${g.name}`, act.filter(t => t.stageId === g.id), g.color, g.icon)).join('')}
        ${group('_x', 'อื่น ๆ', act.filter(t => !csStage(t.stageId)), 'mint', 'leaf')}${group('_old', 'ชุดที่เก็บเข้าคลังแล้ว (เปิดอ่านย้อนหลังได้)', old, 'gray', 'leaf')}</div>`;
}
function csRenderHours(sid) {
    const logs = csLogs(sid), sum = {};
    logs.forEach(l => { if (!l.noHours) { const k = logModeKey(l); sum[k] = (sum[k] || 0) + logMinutes(l); } });
    const refl = logs.reduce((a, l) => a + (Number(l.reflectMinutes) || 0), 0), noT = logs.filter(l => !l.topicId);
    const box = (a, m, c) => `<div class="p-3 rounded-2xl" style="background:${csColor(c).bg};border:1px solid ${csColor(c).line}"><div class="text-gray-600">${a}</div><div class="text-base font-bold" style="color:${csColor(c).deep}">${fmtHM(m || 0)}</div></div>`;
    return `<div class="cs-card p-5 space-y-3"><div class="font-bold text-base text-earth-800">ชั่วโมงสะสมแยกตามประเภท</div><div class="grid grid-cols-2 lg:grid-cols-4 gap-2">${box('แบบสังเกต', sum.observe, 'green')}${box('การปรึกษาในชีวิตประจำวัน', sum.everyday, 'yellow')}${box('การปรึกษาแบบมีรูปแบบ', sum.structured, 'blue')}${box('รวมทั้งหมด', csProgress(sid).minutes, 'mint')}</div>
        <p class="text-gray-600">นับเฉพาะเวลาสนทนา 60 นาที = 1 ชั่วโมง และแยกจากเวลาปฏิบัติธรรม 30 วัน${refl ? ` • เวลาเขียนทบทวน ${fmtHM(refl)} (ไม่นับรวม)` : ''}${noT.length ? ` • บันทึกที่ยังไม่ระบุหัวข้อ ${noT.length} รายการ นับเวลาให้ครบแล้ว` : ''}</p></div>`;
}
function csRenderCalendar(sid, isSelf) {
    const logs = csLogs(sid), months = csMonths(logs), tk = getTodayISO().slice(0, 7);
    if (!months.some(m => m.key === csMonth)) csMonth = (months.find(m => m.key === tk) || months[0]).key;
    const m = months.find(x => x.key === csMonth), first = new Date(m.yearCE, m.month - 1, 1).getDay(), n = new Date(m.yearCE, m.month, 0).getDate(), by = {};
    logs.forEach(l => { if (l.date) (by[l.date] = by[l.date] || []).push(l); });
    let cells = '<div></div>'.repeat(first);
    for (let d = 1; d <= n; d++) {
        const iso = toDateISO(m.yearCE, m.month, d), list = by[iso] || [], mins = list.reduce((a, l) => a + logMinutes(l), 0), sel = csDate === iso, g = {};
        list.forEach(l => { const k = l.topicId || ''; g[k] = (g[k] || 0) + 1; });
        const keys = Object.keys(g), c0 = keys.length ? csColor((csTopic(keys[0]) || { color: 'gray' }).color) : null;
        const names = keys.map(k => `${(csTopic(k) || { title: 'ยังไม่ระบุหัวข้อ' }).title} ${g[k]} ครั้ง`).join(', ');
        cells += `<button type="button" onclick="csPickDate('${iso}')" aria-pressed="${sel}" aria-label="${d} ${m.label}${names ? `: ${escapeHTML(names)} รวม ${fmtHM(mins)}` : ''}" title="${escapeHTML(names)}" class="rounded-xl p-1 text-left" style="min-height:4.6rem;overflow:hidden;background:${list.length ? c0.bg : '#fff'};border:${sel ? '3px solid #1B5544' : `1px solid ${list.length ? c0.line : '#E1ECE8'}`}"><b class="text-[11px]">${d}</b>${list.length ? `<div class="flex flex-wrap" style="gap:1px">${keys.map(k => { const t = csTopic(k); return `<span class="inline-flex items-center text-[10px] font-bold">${csIcon(t ? t.icon : 'leaf', 20)}${g[k] > 1 ? '×' + g[k] : ''}</span>`; }).join('')}</div><div class="text-[10px] leading-tight">${mins >= 60 ? Math.round(mins / 6) / 10 + ' ชม.' : mins + ' น.'}</div>` : ''}</button>`;
    }
    const i = months.indexOf(m);
    return `<div class="cs-card p-4 sm:p-5 space-y-3"><div class="flex flex-wrap items-center justify-between gap-2"><div><div class="font-bold text-base text-earth-800">ปฏิทินแห่งการเติบโต${isSelf ? 'ของฉัน' : ''}</div><div class="text-gray-600">กดวันที่เพื่อดูบันทึกของวันนั้น กดซ้ำเพื่อดูทั้งหมด</div></div>
        <div class="flex items-center gap-2"><button type="button" aria-label="เดือนก่อนหน้า" ${i ? '' : 'disabled'} onclick="csMonth='${i ? months[i - 1].key : ''}'; renderApp();" class="cs-btn" style="background:#EAF4F0">◀</button><b class="cs-btn text-white" style="background:#1B5544">${escapeHTML(m.label)}</b><button type="button" aria-label="เดือนถัดไป" ${i < months.length - 1 ? '' : 'disabled'} onclick="csMonth='${i < months.length - 1 ? months[i + 1].key : ''}'; renderApp();" class="cs-btn" style="background:#EAF4F0">▶</button></div></div>
        <div class="grid grid-cols-7 gap-1 sm:gap-1.5 text-center font-bold text-gray-600">${['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'].map(x => `<div>${x}</div>`).join('')}</div><div class="grid grid-cols-7 gap-1 sm:gap-1.5">${cells}</div>
        <div class="flex flex-wrap gap-x-4 gap-y-1 text-gray-700">${csActiveTopics().map(t => `<span class="inline-flex items-center gap-1">${csIcon(t.icon, 22)} ${escapeHTML(t.title)}</span>`).join('')}<span class="inline-flex items-center gap-1">${csIcon('leaf', 22)} ยังไม่ระบุหัวข้อ</span></div></div>`;
}
function csMonths(logs) {
    const set = new Map(TERM_CALENDAR_MONTHS.map(m => [`${m.yearCE}-${String(m.month).padStart(2, '0')}`, m])), T = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    logs.map(l => l.date).concat([getTodayISO()]).forEach(d => { const m = String(d || '').match(/^(\d{4})-(\d{2})/); if (m && !set.has(`${m[1]}-${m[2]}`)) set.set(`${m[1]}-${m[2]}`, { yearCE: +m[1], month: +m[2], label: `${T[+m[2] - 1]} ${+m[1] + 543}` }); });
    return [...set.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([key, m]) => Object.assign({ key }, m));
}
function csBadgeList() {
    const cfg = csCfg(), act = csActiveTopics(), list = [];
    cfg.badges.filter(b => b.type === 'first').forEach(b => list.push(b));
    csTopics().filter(t => t.badgeName && act.includes(t)).forEach(t => list.push({ id: 'T-' + t.id, name: t.badgeName, color: t.color, icon: t.icon, on: true, type: 'topic', cond: `ฝึกครบ “${t.title}”` }));
    cfg.badges.filter(b => b.type !== 'first').forEach(b => list.push(b));
    return list;
}
function csBadgeCond(b) { return b.cond || (b.type === 'first' ? 'บันทึกครั้งแรก' : b.type === 'hours' ? `สะสมครบ ${b.hours} ชั่วโมง` : `ฝึกครบ ${(b.topics || []).length} ชุดที่กำหนด`); }
function csRenderBadges(p) {
    const list = csBadgeList(), ids = new Set(list.map(b => b.id));
    Object.keys(p.badges).forEach(id => { if (!ids.has(id)) { const t = csTopic(id.replace(/^T-/, '')); list.push({ id, name: p.badges[id].name, color: t ? t.color : 'mint', icon: t ? t.icon : 'star', on: true, cond: 'รางวัลที่เคยได้รับ' }); } });
    const show = list.filter(b => (b.on !== false && (b.type !== 'hours' || b.hours > 0)) || p.badges[b.id]);
    return `<div class="cs-card p-5 space-y-3"><div class="font-bold text-base text-earth-800">ตราสัญลักษณ์แห่งการเรียนรู้ (${show.filter(b => p.badges[b.id]).length} / ${show.length})</div>
        <div class="grid gap-3" style="grid-template-columns:repeat(auto-fill,minmax(8.5rem,1fr))">${show.map(b => { const g = p.badges[b.id]; return `<div class="text-center flex flex-col items-center gap-1">${csMedal(b.color, b.icon, !!g, 96, csNewBadges.includes(b.id) && Date.now() < csSwayUntil)}<b class="leading-snug ${g ? 'text-earth-800' : 'text-gray-500'}">${escapeHTML(b.name)}</b><span class="text-[11px] text-gray-600">${escapeHTML(csBadgeCond(b))}</span><span class="text-[11px] ${g ? 'text-emerald-800 font-bold' : 'text-gray-500'}">${g ? 'ได้รับแล้ว' : 'ยังไม่ได้รับ'}</span></div>`; }).join('')}</div></div>`;
}
function csAnswer(a) {
    let v = Array.isArray(a.value) ? a.value.map(escapeHTML).join(' • ') : escapeHTML(a.value || '');
    if (a.type === 'scale' && a.value) v = `${a.value} / 5`;
    if (a.type === 'duration' && a.value) v = fmtHM(Number(a.value) || 0);
    if (a.type === 'datetime' && a.value) v = csFmtDT(a.value);
    if (a.otherText) v += (v ? ' • ' : '') + 'อื่น ๆ: ' + escapeHTML(a.otherText);
    return v;
}
function csLogBody(l) {
    const qa = Array.isArray(l.qa) ? l.qa.filter(a => (Array.isArray(a.value) ? a.value.length : a.value) || a.otherText) : [];
    const legacy = [['conversationWith', 'สนทนากับใคร เป็นอย่างไรบ้าง'], ['selfObsBefore', 'ก่อนเริ่มบทสนทนา'], ['selfObsDuring', 'ระหว่างการสนทนา'], ['selfObsAfter', 'หลังจบบทสนทนา'], ['strengthWell', 'สิ่งที่ทำได้ดี'], ['areaImprove', 'สิ่งที่ต้องพัฒนา'], ['counselingNote', 'บันทึกเพิ่มเติม']].filter(([k]) => l[k]);
    return `${l.relation || l.atmosphere ? `<div>${l.relation ? `<b>ความสัมพันธ์:</b> ${escapeHTML(l.relation)}` : ''}${l.atmosphere ? ` <b>บรรยากาศ:</b> ${escapeHTML(l.atmosphere)}` : ''}</div>` : ''}
        ${CS_SECTIONS.map(([k, name]) => { const x = qa.filter(a => a.sec === k); return x.length ? `<div class="p-3 rounded-xl bg-white space-y-1"><div class="font-bold text-sage-800">${name}</div>${x.map(a => `<div><span class="text-gray-600">${escapeHTML(a.label)}</span><div class="whitespace-pre-wrap break-words">${csAnswer(a)}</div></div>`).join('')}</div>` : ''; }).join('')}
        ${legacy.length ? `<div class="p-3 rounded-xl bg-white space-y-1">${legacy.map(([k, n]) => `<div><span class="text-gray-600">${n}:</span> <span class="whitespace-pre-wrap break-words">${escapeHTML(l[k])}</span></div>`).join('')}</div>` : ''}`;
}
function csMayEdit(l) {
    const r = currentSession.role;
    if (r === 'admin') return true;
    if (r === 'teacher') return l.createdById === currentSession.userId;
    if (l.studentId !== currentSession.userId) return false;
    const t = csTopic(l.topicId), rv = l.topicId && csReview(l.studentId, l.topicId);
    return !(t && t.status === 'archived') && !(rv && rv.status === 'passed' && String(l.createdAt || '') <= String(rv.at || ''));
}
function csLogCard(l) {
    const t = csTopic(l.topicId), c = csColor(t ? t.color : 'gray'), id = escapeHTML(String(l.id).replace(/'/g, ''));
    return `<article class="rounded-2xl p-4 space-y-2" style="background:${c.bg};border:1px solid ${c.line}"><div class="flex flex-wrap items-start justify-between gap-2"><div class="flex gap-2 items-center">${csIcon(t ? t.icon : 'leaf', 38)}<div><b style="color:${c.deep}">${escapeHTML(t ? t.title : l.topicTitle || 'ยังไม่ระบุหัวข้อ')}</b><div>${l.date ? formatThaiDate(l.date) : 'ไม่ระบุวันที่'}${l.startTime ? ` ${escapeHTML(l.startTime)} น.` : ''} • <b>${logMinutes(l) ? fmtHM(logMinutes(l)) : escapeHTML(l.counselingDuration || 'ไม่ระบุเวลา')}</b> • ${escapeHTML((CS_MODES.find(m => m[0] === l.counselingMode) || [0, l.counselingMode || 'ไม่ระบุประเภท'])[1])}${l.noHours ? ' • ไม่นับรวมชั่วโมงสะสม' : ''}</div></div></div>
        ${csMayEdit(l) ? `<div class="flex gap-2"><button type="button" onclick="csOpenForm('', '${id}')" class="cs-btn" style="background:#fff;border:1px solid ${c.line}">แก้ไข</button><button type="button" onclick="csDelete('${id}')" class="cs-btn" style="background:#fff;border:1px solid #F3C1B2;color:#99390F">ลบ</button></div>` : ''}</div>
        ${csLogBody(l)}
        ${l.instructorFeedback ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950"><b>Comment จากผู้ตรวจ${l.reviewedBy ? ` (${escapeHTML(l.reviewedBy)})` : ''}:</b> <span class="whitespace-pre-wrap">${escapeHTML(l.instructorFeedback)}</span></div>` : ''}
        ${logEmojiBlock(l)}
        ${csIsStaff() ? `<div class="flex flex-col sm:flex-row gap-2"><input id="feedback-input-${id}" type="text" value="${escapeHTML(l.instructorFeedback || '')}" placeholder="เขียน Comment ถึงนักศึกษา…" class="cs-in"><button type="button" onclick="saveInstructorFeedback('${id}')" class="cs-btn text-white" style="background:#2E8B70;white-space:nowrap">บันทึก Comment</button></div>` : ''}</article>`;
}
function csRenderHistory(sid, isSelf) {
    let list = csLogs(sid).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || b.id).localeCompare(String(a.createdAt || a.id)));
    if (csTopicFilter !== 'all') list = list.filter(l => (l.topicId || '') === csTopicFilter);
    if (csDate) list = list.filter(l => l.date === csDate);
    const opts = csTopics().filter(t => csActiveTopics().includes(t) || csLogs(sid).some(l => l.topicId === t.id));
    return `<div class="cs-card p-5 space-y-3" id="cs-history"><div class="flex flex-wrap items-center justify-between gap-2"><div class="font-bold text-base text-earth-800">ประวัติการฝึก (${list.length})${csDate ? ` • ${formatThaiDate(csDate)}` : ''}</div><div class="flex flex-wrap gap-2 items-center"><select id="cs-filter" aria-label="กรองตามหัวข้อ" onchange="csTopicFilter = this.value; renderApp();" class="cs-in" style="width:auto;max-width:100%"><option value="all">ทุกหัวข้อ</option>${opts.map(t => `<option value="${escapeHTML(t.id)}" ${csTopicFilter === t.id ? 'selected' : ''}>${escapeHTML(t.title)}</option>`).join('')}<option value="" ${csTopicFilter === '' ? 'selected' : ''}>ยังไม่ระบุหัวข้อ</option></select>${csDate || csTopicFilter !== 'all' ? `<button type="button" onclick="csDate=''; csTopicFilter='all'; renderApp();" class="cs-btn" style="background:#EAF4F0">แสดงทั้งหมด</button>` : ''}${isSelf ? `<button type="button" onclick="csOpenForm(csTopicFilter === 'all' ? '' : csTopicFilter)" class="cs-btn text-white" style="background:#1B5544">+ เพิ่มบันทึก</button>` : ''}</div></div>
        ${list.length ? list.map(csLogCard).join('') : `<div class="p-6 text-center text-gray-600">${csDate ? 'ไม่มีบันทึกในวันที่เลือก' : 'ยังไม่มีบันทึก'}</div>`}</div>`;
}
function csRenderPerson(sid, isSelf) {
    const p = csProgress(sid);
    const news = isSelf ? csActiveTopics().filter(t => csIsNew(t, sid)) : [];
    return `<div class="space-y-5 text-xs">
        ${news.length ? `<div class="p-4 rounded-2xl" style="background:#FFF6DE;border:1px solid #F3DC86">🔔 <b>การบ้านที่เปิดใหม่:</b> ${news.map(t => escapeHTML(t.title)).join(' • ')}</div>` : ''}
        ${csHero(p, sid, isSelf)}
        ${isSelf ? `<div class="text-center"><button type="button" onclick="csOpenForm('')" class="cs-btn text-white text-sm" style="background:#1B5544;padding:.9rem 2rem">+ เพิ่มบันทึกการฝึก</button></div>` : ''}
        ${csRenderPath(p)}${csRenderCards(sid, isSelf)}${csRenderHours(sid)}${csRenderCalendar(sid, isSelf)}${csRenderHistory(sid, isSelf)}${csRenderBadges(p)}
        <p class="text-center font-semibold p-4" style="color:#2C5E50">ยิ่งรู้จักใจตนเอง ยิ่งมีพื้นที่ให้เข้าใจผู้อื่น<br>ทุกขณะของการรับฟัง คือการภาวนาในความสัมพันธ์</p></div>`;
}
function csScrollHistory() { setTimeout(() => { const e = document.getElementById('cs-history'); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - 170, behavior: 'smooth' }); }, 50); }
function csPickTopic(id) { csTopicFilter = csTopicFilter === id ? 'all' : id; csDate = ''; renderApp(); if (csTopicFilter === id) csScrollHistory(); }
function csPickDate(iso) { csDate = csDate === iso ? '' : iso; csTopicFilter = 'all'; renderApp(); if (csDate) csScrollHistory(); }
function csGuide(t) {
    const row = (a, b) => b ? `<div><b>${a}:</b> <span class="whitespace-pre-wrap">${escapeHTML(b)}</span></div>` : '';
    return `${row('วัตถุประสงค์', t.objective)}${row('คำอธิบาย', t.description)}${row('วิธีฝึก', t.method)}${(t.docs || []).length ? `<div class="flex flex-wrap gap-2 pt-1">${t.docs.map(d => { const u = safeLink(d.url); return u ? `<a href="${escapeHTML(u)}" target="_blank" rel="noopener noreferrer" class="cs-btn" style="background:#fff;border:1px solid #D3E6DF">📎 ${escapeHTML(d.title)}</a>` : ''; }).join('')}</div>` : ''}`;
}
function csShowTopic(id) {
    const t = csTopic(id); if (!t) return; const c = csColor(t.color), g = csStage(t.stageId);
    openModal(`ครั้งที่ ${t.order} • ${t.title}`, `<div class="space-y-3 text-xs"><div class="p-4 rounded-2xl space-y-2" style="background:${c.bg};border:1px solid ${c.line}">${csIcon(t.icon, 72)}${g ? `<div><b>ขั้นการฝึก:</b> ${escapeHTML(g.name)}</div>` : ''}${csGuide(t)}<div><b>เกณฑ์:</b> อย่างน้อย ${t.minCount} ครั้ง${t.goalCount > t.minCount ? ` เป้าหมาย ${t.goalCount} ครั้ง` : ''}${t.minHours ? ` และ ${t.minHours} ชั่วโมง` : ''}</div></div><div><b>คำถามในแบบบันทึก</b><ul class="list-disc pl-5">${(t.questions || []).map(q => `<li>${escapeHTML((CS_SECTIONS.find(x => x[0] === q.sec) || [0, ''])[1])}: ${escapeHTML(q.label)}</li>`).join('')}</ul></div></div>`);
}

// ---------- แบบบันทึก ----------
function csOpenForm(topicId, logId, preview) {
    const l = logId ? (appData.logs || []).find(x => x.id === logId) : null;
    if (l && !csMayEdit(l)) return showToast('บันทึกนี้แก้ไขไม่ได้', 'error');
    const t = preview || csTopic(topicId);
    csForm = { logId: l ? l.id : `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, edit: !!l, log: l, topicId: l ? l.topicId || '' : (t && (preview || csCanRecord(t)) ? t.id : ''), preview: preview || null, sid: l ? l.studentId : currentSession.role === 'student' ? currentSession.userId : csPerson };
    const dk = csForm.edit ? csForm.logId : 'new';
    csForm.key = dk;
    csForm.v = preview ? {} : csDrafts[dk] || (l ? { topicId: l.topicId || '', date: l.date, startTime: l.startTime, hours: Math.floor(logMinutes(l) / 60), minutes: logMinutes(l) % 60, reflectMinutes: l.reflectMinutes, mode: l.counselingMode, relation: l.relation, atmosphere: l.atmosphere, ans: Object.fromEntries((l.qa || []).map(a => [a.id, { value: a.value, otherText: a.otherText }])) } : {});
    if (csForm.edit && csForm.v.topicId !== undefined) csForm.topicId = csForm.v.topicId;
    if (!csForm.edit && !topicId && !preview && csForm.v.topicId) csForm.topicId = csForm.v.topicId;
    openModal(preview ? 'ดูตัวอย่างแบบบันทึก (ยังไม่เผยแพร่)' : l ? 'แก้ไขบันทึกการฝึก' : 'เพิ่มบันทึกการฝึก', '', true);
    csPaintForm();
}
function csFormQuestions() {
    const l = csForm.log;
    if (l && (l.topicId || '') === csForm.topicId && Array.isArray(l.qa) && l.qa.length) return l.qa;
    const t = csForm.preview || csTopic(csForm.topicId);
    return t ? t.questions || [] : CS_GENERAL_QUESTIONS;
}
function csField(q) {
    const a = ((csForm.v.ans || {})[q.id]) || {}, n = `csq-${escapeHTML(q.id)}`, v = a.value;
    const req = q.required ? ' <span style="color:#B3261E" aria-hidden="true">*</span>' : '';
    const opt = (type, o) => `<label class="flex items-start gap-2 p-2 rounded-xl bg-white cursor-pointer" style="border:1px solid #E1ECE8"><input type="${type}" name="${n}" value="${escapeHTML(o)}" ${(Array.isArray(v) ? v.includes(o) : v === o) ? 'checked' : ''} class="mt-1 w-4 h-4"> <span>${escapeHTML(o)}</span></label>`;
    let f = '';
    if (q.type === 'multi' || q.type === 'single') f = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">${(q.options || []).map(o => opt(q.type === 'multi' ? 'checkbox' : 'radio', o)).join('')}</div>`;
    else if (q.type === 'scale') f = `<div class="flex flex-wrap gap-2">${['1', '2', '3', '4', '5'].map(o => opt('radio', o)).join('')}</div>`;
    else if (q.type === 'select') f = `<select id="${n}" class="cs-in"><option value="">— เลือก —</option>${(q.options || []).map(o => `<option ${v === o ? 'selected' : ''}>${escapeHTML(o)}</option>`).join('')}</select>`;
    else if (q.type === 'short') f = `<input id="${n}" type="text" maxlength="500" value="${escapeHTML(v || '')}" class="cs-in">`;
    else if (q.type === 'datetime') f = `<input id="${n}" type="datetime-local" value="${escapeHTML(v || '')}" class="cs-in">`;
    else if (q.type === 'duration') f = `<div class="flex items-center gap-2"><input id="${n}-h" type="number" min="0" aria-label="ชั่วโมง" value="${v ? Math.floor(v / 60) : ''}" class="cs-in"> ชม. <input id="${n}-m" type="number" min="0" max="59" aria-label="นาที" value="${v ? v % 60 : ''}" class="cs-in"> นาที</div>`;
    else f = `<textarea id="${n}" rows="3" maxlength="6000" class="cs-in">${escapeHTML(v || '')}</textarea>`;
    if (q.other) f += `<input id="${n}-o" type="text" maxlength="500" value="${escapeHTML(a.otherText || '')}" placeholder="อื่น ๆ (ระบุ)" aria-label="อื่น ๆ" class="cs-in mt-1.5">`;
    return /multi|single|scale|duration/.test(q.type) ? `<fieldset><legend class="font-semibold mb-1">${escapeHTML(q.label)}${req}</legend>${f}</fieldset>` : `<div><label for="${n}" class="block font-semibold mb-1">${escapeHTML(q.label)}${req}</label>${f}</div>`;
}
function csPaintForm() {
    const F = csForm, v = F.v, t = F.preview || csTopic(F.topicId), c = csColor(t ? t.color : 'mint'), qs = csFormQuestions();
    const staffNew = !F.edit && currentSession.role !== 'student' && !F.preview;
    const list = F.preview ? [F.preview] : csActiveTopics().filter(x => csCanRecord(x) || x.id === F.topicId);
    if (!F.preview && t && !list.includes(t)) list.push(t);
    const mode = v.mode || (t ? t.mode : CS_MODES[0][0]);
    const el = document.getElementById('modal-body');
    el.innerHTML = `<form id="cs-form" onsubmit="csSubmit(event)" oninput="csKeepDraft()" class="space-y-4 text-xs">
        <div class="p-3.5 rounded-2xl" style="background:#FFF8E1;border:1px solid #F3DC86;color:#5C4400">🤝 ${CS_ETHICS}</div>
        ${staffNew ? `<div><b>บันทึกแทน:</b> ${escapeHTML(((appData.students || []).find(x => x.id === F.sid) || {}).name || '')}</div>` : ''}
        <div><label for="cs-topic" class="block font-bold mb-1">เลือกหัวข้อการฝึก</label><select id="cs-topic" onchange="csChangeTopic(this.value)" ${F.preview ? 'disabled' : ''} class="cs-in font-bold" style="background:${c.bg};border-color:${c.line}">${list.map(x => `<option value="${escapeHTML(x.id)}" ${x.id === F.topicId ? 'selected' : ''}>ครั้งที่ ${escapeHTML(x.order)} • ${escapeHTML(x.title)}</option>`).join('')}${F.preview ? '' : `<option value="" ${F.topicId ? '' : 'selected'}>ฝึกทั่วไป (ไม่ระบุหัวข้อการบ้าน)</option>`}</select></div>
        <div class="p-4 rounded-2xl flex gap-3" style="background:${c.bg};border:1px solid ${c.line}">${csIcon(t ? t.icon : 'chat', 72)}<div class="space-y-1 min-w-0">${t ? csGuide(t) : 'บันทึกเวลาฝึกที่ไม่อยู่ในชุดการบ้าน นับรวมในชั่วโมงสะสม'}</div></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label for="cs-date" class="block font-semibold mb-1">วันที่สนทนา *</label><input id="cs-date" type="date" required max="${getTodayISO()}" value="${escapeHTML(v.date || (csDate && csDate <= getTodayISO() ? csDate : getTodayISO()))}" class="cs-in"></div>
            <div><label for="cs-time" class="block font-semibold mb-1">เวลาเริ่ม</label><input id="cs-time" type="time" value="${escapeHTML(v.startTime || '')}" class="cs-in"></div>
            <fieldset><legend class="font-semibold mb-1">ระยะเวลาสนทนา *</legend><div class="flex items-center gap-2"><input id="cs-h" type="number" min="0" max="23" inputmode="numeric" aria-label="ชั่วโมง" value="${escapeHTML(v.hours || '')}" placeholder="0" class="cs-in"> ชม. <input id="cs-m" type="number" min="0" max="1440" inputmode="numeric" aria-label="นาที" value="${escapeHTML(v.minutes || '')}" placeholder="0" class="cs-in"> นาที</div></fieldset>
            <div><label for="cs-refl" class="block font-semibold mb-1">เวลาเขียนทบทวน (นาที) <span class="font-normal text-gray-600">ไม่นับรวมชั่วโมง</span></label><input id="cs-refl" type="number" min="0" max="1440" inputmode="numeric" value="${escapeHTML(v.reflectMinutes || '')}" placeholder="0" class="cs-in"></div>
            <div><label for="cs-mode" class="block font-semibold mb-1">ประเภทชั่วโมง</label><select id="cs-mode" class="cs-in">${CS_MODES.map(m => `<option value="${escapeHTML(m[0])}" ${m[0] === mode ? 'selected' : ''}>${m[1]}</option>`).join('')}</select></div>
            <div><label for="cs-rel" class="block font-semibold mb-1">ความสัมพันธ์กับคู่สนทนา <span class="font-normal text-gray-600">ไม่ระบุชื่อ</span></label><input id="cs-rel" type="text" list="cs-rel-l" maxlength="300" value="${escapeHTML(v.relation || '')}" class="cs-in"><datalist id="cs-rel-l">${CS_RELATIONS.map(r => `<option value="${r}">`).join('')}</datalist></div>
            <div class="sm:col-span-2"><label for="cs-atm" class="block font-semibold mb-1">บรรยากาศของการสนทนา</label><input id="cs-atm" type="text" maxlength="1000" value="${escapeHTML(v.atmosphere || '')}" placeholder="เช่น ผ่อนคลายระหว่างมื้อเย็น" class="cs-in"></div>
        </div>
        ${CS_SECTIONS.map(([k, name]) => { const x = qs.filter(q => q.sec === k); return x.length ? `<section class="p-4 rounded-2xl space-y-3" style="background:${c.bg};border:1px solid ${c.line}"><h3 class="font-bold text-sm" style="color:${c.deep}">${name}</h3>${x.map(csField).join('')}</section>` : ''; }).join('')}
        <div class="flex flex-col sm:flex-row gap-2 sm:justify-end"><button type="button" onclick="closeModal()" class="cs-btn" style="background:#EAF4F0">${F.preview ? 'ปิดตัวอย่าง' : 'ปิด (เก็บร่างไว้)'}</button>${F.preview ? '' : `<button id="cs-save" type="submit" class="cs-btn text-white" style="background:#1B5544">${F.edit ? 'บันทึกการแก้ไข' : 'บันทึก'}</button>`}</div></form>`;
}
function csReadForm() {
    const g = id => (document.getElementById(id)?.value || '').trim(), ans = Object.assign({}, csForm.v.ans || {});
    csFormQuestions().forEach(q => {
        const n = `csq-${q.id}`;
        let val;
        if (q.type === 'multi') val = [...document.getElementsByName(n)].filter(x => x.checked).map(x => x.value);
        else if (q.type === 'single' || q.type === 'scale') val = ([...document.getElementsByName(n)].find(x => x.checked) || {}).value || '';
        else if (q.type === 'duration') { const m = (Number(g(n + '-h')) || 0) * 60 + (Number(g(n + '-m')) || 0); val = m ? String(m) : ''; }
        else val = g(n);
        ans[q.id] = { value: val, otherText: q.other ? g(n + '-o') : '' };
    });
    return { topicId: csForm.topicId, date: g('cs-date'), startTime: g('cs-time'), hours: g('cs-h'), minutes: g('cs-m'), reflectMinutes: g('cs-refl'), mode: g('cs-mode'), relation: g('cs-rel'), atmosphere: g('cs-atm'), ans };
}
function csKeepDraft() { if (!csForm || csForm.preview) return; csForm.v = csReadForm(); csDrafts[csForm.key] = csForm.v; }
function csChangeTopic(id) {
    csForm.v = csReadForm();
    csForm.v.ans = {};   // คำถามคนละชุด: ไม่นำคำตอบข้ามหัวข้อ
    if (csForm.log && (csForm.log.topicId || '') === id) csForm.v.ans = Object.fromEntries((csForm.log.qa || []).map(a => [a.id, { value: a.value, otherText: a.otherText }]));
    csForm.topicId = id; csForm.v.topicId = id;
    const t = csTopic(id); csForm.v.mode = t ? t.mode : csForm.v.mode;
    csPaintForm(); document.getElementById('cs-topic')?.focus();
}
async function csSubmit(ev) {
    ev.preventDefault();
    if (csBusy || !csForm || csForm.preview) return;
    csKeepDraft();
    const v = csForm.v, mins = (Number(v.hours) || 0) * 60 + (Number(v.minutes) || 0), qs = csFormQuestions();
    if (mins < 1) { showToast('กรุณาใส่ระยะเวลาสนทนา', 'error'); document.getElementById('cs-m')?.focus(); return; }
    const miss = qs.find(q => q.required && !((a => (Array.isArray(a.value) ? a.value.length : a.value) || a.otherText)(v.ans[q.id] || {})));
    if (miss) { showToast(`กรุณาตอบ: ${miss.label}`, 'error'); (document.getElementById(`csq-${miss.id}`) || document.getElementsByName(`csq-${miss.id}`)[0])?.focus(); return; }
    csBusy = true; const b = document.getElementById('cs-save'); if (b) { b.disabled = true; b.textContent = 'กำลังบันทึก…'; }
    try {
        const r = await lmsCall('lmsCounselSave', { log: { id: csForm.logId, studentId: csForm.sid, topicId: csForm.topicId, date: v.date, startTime: v.startTime, minutes: mins, reflectMinutes: Number(v.reflectMinutes) || 0, counselingMode: v.mode, relation: v.relation, atmosphere: v.atmosphere,
            qa: qs.map(q => Object.assign(csForm.topicId ? { id: q.id } : { id: q.id, sec: q.sec, type: q.type, label: q.label, required: false, options: q.options || [], other: !!q.other }, v.ans[q.id] || {})) } });
        const wasDone = !!csProgress(r.log.studentId).completed[r.log.topicId];
        delete csDrafts[csForm.key];
        csApply(r); csForm = null; closeModal();
        const t = csTopic(r.log.topicId), now = !!t && !wasDone && !!r.progress.completed[t.id];
        csSwayUntil = Date.now() + 5000; csNewBadges = r.newBadges || [];
        csTopicFilter = 'all'; csDate = '';
        renderApp(); showToast('บันทึกการฝึกเรียบร้อยแล้ว 🌿');
        if (currentSession.role === 'student') window.scrollTo({ top: 0, behavior: 'smooth' });
        if (now || csNewBadges.length) csCelebrate(now ? t : null, csNewBadges);
    } catch (e) {
        if (e.auth) { handleAuthExpired(e.message); return; }
        showToast(e.message || 'บันทึกไม่สำเร็จ ข้อความที่พิมพ์ยังอยู่ ลองอีกครั้งได้', 'error');
        if (b) { b.disabled = false; b.textContent = 'ลองบันทึกอีกครั้ง'; }
    } finally { csBusy = false; }
}
function csCelebrate(t, ids) {
    const all = csBadgeList().filter(b => ids.includes(b.id));
    openModal(t ? 'ฝึกครบตามเกณฑ์แล้ว' : 'ได้รับตราสัญลักษณ์ใหม่', `<div class="text-center space-y-4 text-xs">${t ? `<div class="p-4 rounded-2xl" style="background:${csColor(t.color).bg}"><div class="flex justify-center">${csIcon(t.icon, 96)}</div><p class="text-base font-bold" style="color:${csColor(t.color).deep}">${escapeHTML(t.doneMsg || 'ขอบคุณที่ฝึกด้วยความเพียร')}</p><p>สถานะเปลี่ยนเป็น “ฝึกครบแล้ว รอตรวจ” โดยไม่ต้องส่งซ้ำ</p></div>` : ''}${all.length ? `<div class="flex flex-wrap justify-center gap-5">${all.map(b => `<div class="flex flex-col items-center gap-1">${csMedal(b.color, b.icon, true, 120, true)}<b>${escapeHTML(b.name)}</b></div>`).join('')}</div>` : ''}<button type="button" onclick="closeModal()" class="cs-btn text-white" style="background:#1B5544">ขอบคุณ</button></div>`);
}
// นำผลจากเซิร์ฟเวอร์มาใส่ในหน้า พร้อมปรับ snapshot เพื่อไม่ให้ส่งซ้ำ
function csApply(r) {
    appData.logs = appData.logs || []; appData.counselProgress = appData.counselProgress || {};
    const id = r.log ? r.log.id : r.id, i = appData.logs.findIndex(l => l.id === id), snap = syncSnapshot && syncSnapshot.logs;
    if (r.log) { if (i >= 0) appData.logs[i] = r.log; else appData.logs.unshift(r.log); if (snap) snap[id] = JSON.stringify(r.log); }
    else { if (i >= 0) appData.logs.splice(i, 1); if (snap) delete snap[id]; }
    appData.counselProgress[r.log ? r.log.studentId : r.studentId] = r.progress;
}
async function csDelete(id) {
    const l = (appData.logs || []).find(x => x.id === id); if (!l || csBusy) return;
    if (!confirm(`ลบบันทึกวันที่ ${l.date ? formatThaiDate(l.date) : '-'} (${fmtHM(logMinutes(l))}) ถาวร?\nจำนวนครั้ง ชั่วโมง และความก้าวหน้าจะคำนวณใหม่`)) return;
    csBusy = true;
    try { csApply(await lmsCall('lmsCounselDelete', { id })); showToast('ลบบันทึกแล้ว', 'info'); }
    catch (e) { if (e.auth) handleAuthExpired(e.message); else showToast(e.message, 'error'); }
    finally { csBusy = false; renderApp(); }
}

// ---------- แท็บการบ้านและคะแนน (นักศึกษา) ----------
function csHomeworkSection(sid) {
    if (!csReady() || !appData.counselTopics) return '';
    const list = csActiveTopics();
    return list.length ? `<div class="cs-card p-5 space-y-3"><div class="flex flex-wrap justify-between gap-2 items-center"><div><b class="text-sm text-earth-800">🌳 การบ้านฝึกให้การปรึกษา</b><div class="text-gray-600">เชื่อมกับแบบบันทึกอัตโนมัติ เมื่อฝึกครบไม่ต้องส่งซ้ำ</div></div><button type="button" onclick="goTab('counseling_log')" class="cs-btn text-white" style="background:#1B5544">เปิดแบบบันทึก</button></div>
        ${list.map(t => { const x = csTopicStat(sid, t), c = csColor(t.color); return `<div class="p-3 rounded-2xl flex flex-wrap items-center gap-3" style="background:${c.bg};border:1px solid ${c.line}">${csIcon(t.icon, 42)}<div class="flex-1" style="min-width:12rem"><b>ครั้งที่ ${escapeHTML(t.order)} ${escapeHTML(t.title)}</b><div>${x.n} / ${t.minCount} ครั้ง • ${fmtHM(x.mins)}${t.dueDate ? ` • กำหนดส่ง ${formatThaiDate(t.dueDate)}` : ''}</div>${x.r && x.r.comment ? `<div class="whitespace-pre-wrap"><b>ข้อเสนอแนะ:</b> ${escapeHTML(x.r.comment)}</div>` : ''}</div><div class="space-y-1">${csPill(x.status, x.extra)}<div>${x.r && hasScore(x.r.score) ? scorePill(x.r.score, x.r.maxScore) : ''}</div></div></div>`; }).join('')}</div>` : '';
}

// ---------- อาจารย์และ Admin ----------
function csOverall(sid) {
    const logs = csLogs(sid); if (!logs.length) return 'none';
    const xs = csActiveTopics().map(t => csTopicStat(sid, t).status);
    return xs.includes('wait') || xs.includes('resent') ? 'wait' : xs.includes('revise') ? 'revise' : xs.length && xs.every(s => s === 'passed') ? 'passed' : 'doing';
}
function csPct(sid) { const ps = csPhases(sid), need = ps.reduce((a, p) => a + p.need, 0); return need ? Math.round(ps.reduce((a, p) => a + p.got, 0) * 10000 / need) / 100 : 0; }
function csRows() {
    const q = csQ.trim().toLowerCase();
    return (appData.students || []).filter(s => (!q || `${s.code} ${s.name} ${s.nickname || ''}`.toLowerCase().includes(q)) && (!csGroup || String(classGroupOf(s) || '') === csGroup)
        && (!csModeF || csLogs(s.id).some(l => logModeKey(l) === csModeF)) && (!csStatusF || csOverall(s.id) === csStatusF)).sort((a, b) => String(a.code).localeCompare(String(b.code)));
}
function csRenderStaff() {
    const wait = csWaiting().length, admin = currentSession.role === 'admin';
    if (csView === 'manage' && !admin) csView = 'overview';
    const tabs = [['overview', '📊 ภาพรวม'], ['check', `✅ รอตรวจ${wait ? ` (${wait})` : ''}`], ['person', '🌳 รายบุคคล'], ...(admin ? [['manage', '🛠️ จัดการหัวข้อการฝึกและการบ้าน']] : [])];
    return `<div class="space-y-5 text-xs"><div class="p-5 rounded-2xl vp-hero"><h2 class="text-lg font-bold">🌳 ต้นไม้แห่งการเกื้อกูล</h2><p style="color:#DCF0E8">ติดตามการฝึกให้การปรึกษาของนักศึกษา ข้อมูลนี้ใช้เพื่อดูแลการเรียนรู้ ไม่ใช้จัดอันดับหรือตัดสินความสามารถจากจำนวนชั่วโมง</p></div>
        <div class="flex gap-2 overflow-x-auto pb-1">${tabs.map(([k, l]) => `<button type="button" onclick="csView='${k}'; renderApp();" aria-pressed="${csView === k}" class="cs-btn whitespace-nowrap" style="${csView === k ? 'background:#1D4238;color:#fff' : 'background:#fff;border:1px solid #D3E6DF'}">${l}</button>`).join('')}</div>
        ${csView === 'check' ? csRenderCheck() : csView === 'person' ? csRenderPick() : csView === 'manage' ? csRenderManage() : csRenderOverview()}</div>`;
}
function csRenderOverview() {
    const all = appData.students || [], act = csActiveTopics(), started = all.filter(s => csLogs(s.id).length), mins = all.reduce((a, s) => a + csProgress(s.id).minutes, 0);
    const full = act.length ? all.filter(s => act.every(t => csProgress(s.id).completed[t.id])).length : 0;
    const box = (a, b) => `<div class="cs-card p-3 text-center"><div class="text-lg font-bold text-earth-800">${b}</div><div class="text-gray-600">${a}</div></div>`;
    const rows = csRows(), groups = [...new Set(all.map(s => classGroupOf(s)).filter(Boolean))].sort((a, b) => a - b);
    const sel = (id, v, opts, label) => `<select id="${id}" aria-label="${label}" onchange="${v} = this.value; renderApp();" class="cs-in" style="width:auto">${opts.map(([k, l]) => `<option value="${k}" ${String({ csGroup, csModeF, csStatusF }[v]) === String(k) ? 'selected' : ''}>${escapeHTML(l)}</option>`).join('')}</select>`;
    return `<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">${box('นักศึกษาทั้งหมด', all.length)}${box('เริ่มฝึกแล้ว', started.length)}${box('ยังไม่เริ่ม', all.length - started.length)}${box('ฝึกครบทุกชุดที่เปิด', full)}${box('ชั่วโมงรวม', fmtHM(mins))}${box('เฉลี่ยต่อผู้เริ่มฝึก', fmtHM(started.length ? mins / started.length : 0))}</div>
        <div class="cs-card p-5 space-y-3"><b class="text-base">จำนวนผู้ฝึกแยกตามหัวข้อ</b>${act.map(t => { const n = all.filter(s => csLogs(s.id).some(l => l.topicId === t.id)).length, d = all.filter(s => csProgress(s.id).completed[t.id]).length, c = csColor(t.color); return `<div class="flex items-center gap-2">${csIcon(t.icon, 34)}<div class="flex-1"><div class="flex flex-wrap justify-between gap-x-3"><b>${escapeHTML(t.title)}</b><span>ฝึกแล้ว ${n} คน • ครบเกณฑ์ ${d} คน</span></div><div style="height:1.1rem;border-radius:.5rem;background:${c.bg};position:relative;overflow:hidden"><div style="position:absolute;inset:0 auto 0 0;width:${all.length ? n / all.length * 100 : 0}%;background:${c.soft}"></div><div style="position:absolute;inset:0 auto 0 0;width:${all.length ? d / all.length * 100 : 0}%;background:${c.mid}"></div></div></div></div>`; }).join('')}<div class="text-gray-600">สีเข้ม = ครบเกณฑ์ • สีอ่อน = เริ่มฝึกแล้ว</div></div>
        <div class="cs-card p-5 space-y-3"><div class="flex flex-wrap gap-2 items-center"><input id="cs-search" type="search" value="${escapeHTML(csQ)}" oninput="csQ = this.value; renderApp();" placeholder="ค้นหาชื่อหรือรหัส…" aria-label="ค้นหาชื่อหรือรหัส" class="cs-in" style="flex:1 1 12rem;width:auto">
            ${sel('cs-g', 'csGroup', [['', 'ทุกกลุ่ม'], ...groups.map(g => [g, `กลุ่ม ${g}`])], 'กรองตามกลุ่ม')}${sel('cs-mf', 'csModeF', [['', 'ทุกประเภทการฝึก'], ['observe', 'แบบสังเกต'], ['everyday', 'ในชีวิตประจำวัน'], ['structured', 'แบบมีรูปแบบ']], 'กรองตามประเภท')}${sel('cs-sf', 'csStatusF', [['', 'ทุกสถานะ'], ...Object.entries(CS_STATUS).map(([k, v]) => [k, v[0]])], 'กรองตามสถานะ')}
            ${canGrade() ? `<button type="button" onclick="csExport()" class="cs-btn text-white" style="background:#2E7D55">📥 ส่งออก Excel (${rows.length} คน)</button>` : ''}</div>
            <div class="overflow-x-auto"><table class="w-full text-left" style="min-width:${46 + act.length * 7}rem"><thead><tr style="background:#EAF4F0"><th class="p-2.5">รหัส • ชื่อ-นามสกุล</th>${act.map(t => `<th class="p-2.5">${csIcon(t.icon, 26)}<div class="text-[11px]">${escapeHTML(t.title)}</div></th>`).join('')}<th class="p-2.5">ชั่วโมงรวม</th><th class="p-2.5">ความก้าวหน้า</th><th class="p-2.5">สถานะ</th><th></th></tr></thead><tbody>${rows.map(s => `<tr style="border-top:1px solid #E1ECE8"><td class="p-2.5"><b>${escapeHTML(s.code)}</b> ${escapeHTML(s.name)}</td>${act.map(t => { const x = csTopicStat(s.id, t); return `<td class="p-2.5">${x.n}${x.done ? ' ✓' : ''}</td>`; }).join('')}<td class="p-2.5">${fmtHM(csProgress(s.id).minutes)}</td><td class="p-2.5">${csPct(s.id)}%</td><td class="p-2.5">${csPill(csOverall(s.id))}</td><td class="p-2.5"><button type="button" onclick="csOpenPerson('${escapeHTML(s.id)}')" class="cs-btn whitespace-nowrap" style="background:#EAF4F0">ดูประวัติ</button></td></tr>`).join('') || '<tr><td class="p-5 text-gray-600">ไม่พบนักศึกษาตามเงื่อนไข</td></tr>'}</tbody></table></div></div>`;
}
function csOpenPerson(id) { csPerson = id; csView = 'person'; csTopicFilter = 'all'; csDate = ''; renderApp(); window.scrollTo({ top: 0 }); }
function csRenderPick() {
    const all = (appData.students || []).slice().sort((a, b) => String(a.code).localeCompare(String(b.code)));
    if (!all.some(s => s.id === csPerson)) csPerson = (all.find(s => csLogs(s.id).length) || all[0] || {}).id || '';
    return `<div class="cs-card p-4 flex flex-col sm:flex-row gap-2 sm:items-center"><label for="cs-person" class="font-bold">นักศึกษา:</label><select id="cs-person" onchange="csOpenPerson(this.value)" class="cs-in">${all.map(s => `<option value="${escapeHTML(s.id)}" ${s.id === csPerson ? 'selected' : ''}>${escapeHTML(s.code)} • ${escapeHTML(s.name)} (${csLogs(s.id).length} บันทึก)</option>`).join('')}</select><button type="button" onclick="csOpenForm('')" class="cs-btn" style="background:#EAF4F0;white-space:nowrap">+ บันทึกแทนนักศึกษา</button></div>${csPerson ? csRenderPerson(csPerson, false) : ''}`;
}
function csRenderCheck() {
    const w = csWaiting();
    return `<div class="cs-card p-5 space-y-3"><b class="text-base">ชุดที่ฝึกครบแล้ว รอตรวจ (${w.length})</b>${w.length ? w.map(({ st, t, x }) => { const c = csColor(t.color); return `<div class="p-3 rounded-2xl flex flex-wrap items-center gap-3" style="background:${c.bg};border:1px solid ${c.line}">${csIcon(t.icon, 42)}<div class="flex-1" style="min-width:12rem"><b>${escapeHTML(st.code)} ${escapeHTML(st.name)}</b><div>${escapeHTML(t.title)} • ${x.n} ครั้ง • ${fmtHM(x.mins)}</div></div><button type="button" onclick="csOpenReview('${escapeHTML(st.id)}','${escapeHTML(t.id)}')" class="cs-btn text-white" style="background:${c.deep}">เปิดอ่านและตรวจ</button></div>`; }).join('') : '<div class="p-6 text-center text-gray-600">ไม่มีชุดที่รอตรวจ</div>'}</div>`;
}
function csOpenReview(sid, tid) {
    const t = csTopic(tid), st = (appData.students || []).find(x => x.id === sid); if (!t || !st || !csIsStaff()) return;
    if (typeof v7Claim === 'function') setTimeout(() => v7Claim(csReviewKey(sid, tid), 'cs-claim'), 0);
    const x = csTopicStat(sid, t), r = x.r || {};
    openModal(`${st.code} ${st.name} • ${t.title}`, `<div class="space-y-4 text-xs"><div>${csPill(x.status, x.extra)} ฝึก ${x.n} ครั้ง (ขั้นต่ำ ${t.minCount}) • ${fmtHM(x.mins)}${x.done ? '' : ' • <b>ยังไม่ครบเกณฑ์</b>'}</div>
        <div class="space-y-3" style="max-height:45vh;overflow-y:auto">${x.logs.map(l => `<div class="rounded-2xl p-3 space-y-2" style="background:${csColor(t.color).bg}"><b>${formatThaiDate(l.date)} • ${fmtHM(logMinutes(l))}</b>${csLogBody(l)}</div>`).join('')}</div>
        <div id="cs-claim"></div><div><b>ผลการประเมิน (เกณฑ์ 3 ระดับ)</b>${rubricSelect('cs-score', r.score)}</div>${renderRubricGuide(false)}
        <div><label for="cs-cmt" class="block font-bold mb-1">ข้อเสนอแนะถึงนักศึกษา</label><textarea id="cs-cmt" rows="4" maxlength="4000" class="cs-in">${escapeHTML(r.comment || '')}</textarea></div>
        <div class="flex flex-col sm:flex-row gap-2"><button type="button" onclick="csSaveReview('${escapeHTML(sid)}','${escapeHTML(tid)}','passed')" class="cs-btn text-white flex-1" style="background:#2E7D55">✓ ตรวจผ่าน</button><button type="button" onclick="csSaveReview('${escapeHTML(sid)}','${escapeHTML(tid)}','revise')" class="cs-btn flex-1" style="background:#FFE1D6;color:#99390F">ขอให้ปรับปรุงเพิ่มเติม</button></div></div>`, true);
}
function csSaveReview(sid, tid, status) {
    const x = csTopicStat(sid, csTopic(tid)), comment = (document.getElementById('cs-cmt').value || '').trim(), score = document.getElementById('cs-score').value;
    if (status === 'revise' && !comment) return showToast('กรุณาเขียนข้อเสนอแนะให้นักศึกษาทราบว่าควรปรับอะไร', 'error');
    if (status === 'passed' && !x.done && !confirm('ชุดนี้ยังฝึกไม่ครบเกณฑ์ ยืนยันให้ผ่าน?')) return;
    appData.reviews = appData.reviews || {};
    const prev = csReview(sid, tid) || {};
    // 18b7: baseAt กันเขียนทับผลตรวจของผู้อื่น · ผู้ตรวจ บทบาท และประวัติ บันทึกที่เซิร์ฟเวอร์
    appData.reviews[csReviewKey(sid, tid)] = { studentId: sid, subject: '', kind: 'การบ้านฝึกปรึกษา', topicId: tid, status, score, maxScore: '3', comment, by: currentSession.displayName, at: new Date().toISOString(), baseAt: String(prev.at || ''), history: prev.history || [] };
    if (typeof v7Release === 'function') v7Release(csReviewKey(sid, tid));
    saveAppData(appData); closeModal(); showToast(status === 'passed' ? 'บันทึกผล “ตรวจผ่านแล้ว”' : 'ส่งข้อเสนอแนะให้ปรับปรุงแล้ว'); renderApp();
}

// ---------- ส่งออก Excel (.xlsx) ----------
function csXlsx(sheets) {
    const enc = new TextEncoder(), esc = v => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const col = i => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/';
    const names = sheets.map((s, i) => (s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 27) || 'Sheet') + (sheets.findIndex(x => x.name.slice(0, 27) === s.name.slice(0, 27)) < i ? ' ' + (i + 1) : ''));
    const files = { '[Content_Types].xml': `${H}<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
        '_rels/.rels': `${H}<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
        'xl/workbook.xml': `${H}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
        'xl/_rels/workbook.xml.rels': `${H}<Relationships xmlns="${P}relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
        'xl/styles.xml': `${H}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Tahoma"/></font><font><b/><sz val="11"/><name val="Tahoma"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>` };
    sheets.forEach((s, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = `${H}<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.rows[0].map((_, c) => `<col min="${c + 1}" max="${c + 1}" width="${c === 1 ? 34 : 18}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r, y) => `<row r="${y + 1}">${r.map((v, x) => typeof v === 'number' && isFinite(v) ? `<c r="${col(x)}${y + 1}"><v>${v}</v></c>` : `<c r="${col(x)}${y + 1}" t="inlineStr"${y ? '' : ' s="1"'}><is><t xml:space="preserve">${esc(v == null ? '' : v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`; });
    const T = csXlsx.t || (csXlsx.t = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }));
    const crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
    const parts = [], dir = []; let off = 0;
    const le = (...a) => { const o = []; a.forEach(([v, n]) => { for (let i = 0; i < n; i++) o.push((v >>> (8 * i)) & 255); }); return new Uint8Array(o); };
    Object.keys(files).forEach(n => { const nb = enc.encode(n), d = enc.encode(files[n]), c = crc(d), h = [[20, 2], [2048, 2], [0, 2], [0, 2], [0x5D8E, 2], [c, 4], [d.length, 4], [d.length, 4], [nb.length, 2], [0, 2]];
        parts.push(le([0x04034B50, 4], ...h), nb, d); dir.push(le([0x02014B50, 4], [20, 2], ...h, [0, 2], [0, 2], [0, 2], [0, 4], [off, 4]), nb); off += 30 + nb.length + d.length; });
    const size = dir.reduce((a, b) => a + b.length, 0), N = Object.keys(files).length;
    return new Blob([...parts, ...dir, le([0x06054B50, 4], [0, 2], [0, 2], [N, 2], [N, 2], [size, 4], [off, 4], [0, 2])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function csDownload(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function csH(m) { return Math.round((m || 0) / 60 * 100) / 100; }
function csSummarySheet(list) {
    const ts = csActiveTopics();
    return { name: 'สรุปรายบุคคล', rows: [['รหัส', 'ชื่อ-นามสกุล', 'กลุ่ม', ...ts.flatMap(t => [`${t.order}. ${t.title} (ครั้ง)`, `${t.order}. สถานะ`, `${t.order}. ระดับประเมิน`]), 'จำนวนครั้งทั้งหมด', 'ชั่วโมงแบบสังเกต', 'ชั่วโมงในชีวิตประจำวัน', 'ชั่วโมงแบบมีรูปแบบ', 'ชั่วโมงรวม', 'ความก้าวหน้า (%)', 'สถานะรวม'],
        ...list.map(s => { const logs = csLogs(s.id), h = k => csH(logs.filter(l => !l.noHours && logModeKey(l) === k).reduce((a, l) => a + logMinutes(l), 0)); return [s.code, s.name, classGroupOf(s) || '', ...ts.flatMap(t => { const x = csTopicStat(s.id, t); return [x.n, CS_STATUS[x.status][0] + (x.extra ? ' + ฝึกเกินเกณฑ์' : ''), x.r && hasScore(x.r.score) ? Number(x.r.score) : '']; }), logs.length, h('observe'), h('everyday'), h('structured'), csH(csProgress(s.id).minutes), csPct(s.id), CS_STATUS[csOverall(s.id)][0]]; })] };
}
function csExport() { if (!canGrade()) return; csDownload(csXlsx([csSummarySheet(csRows())]), `สรุปการฝึกให้การปรึกษา_${getTodayISO()}.xlsx`); }
function csExportTopic(id) {
    const t = csTopic(id); if (!t || currentSession.role !== 'admin') return;
    const all = (appData.students || []).slice().sort((a, b) => String(a.code).localeCompare(String(b.code)));
    csDownload(csXlsx([{ name: t.title, rows: [['รหัส', 'ชื่อ-นามสกุล', 'จำนวนครั้ง', 'ขั้นต่ำ', 'ชั่วโมง', 'สถานะ', 'ระดับประเมิน', 'ข้อเสนอแนะ', 'ผู้ตรวจ'], ...all.map(s => { const x = csTopicStat(s.id, t), r = x.r || {}; return [s.code, s.name, x.n, t.minCount, csH(x.mins), CS_STATUS[x.status][0], r.score ? Number(r.score) : '', r.comment || '', r.by || '']; })] }]), `การบ้าน_${t.order}_${getTodayISO()}.xlsx`);
}

// ---------- จัดการหัวข้อการฝึกและการบ้าน (Admin) ----------
function csRenderManage() {
    const cfg = csCfg(), list = csTopics(), today = getTodayISO();
    const btn = (f, l, s) => `<button type="button" onclick="${f}" class="cs-btn" style="${s || 'background:#fff;border:1px solid #D3E6DF'}">${l}</button>`;
    return `<div class="flex flex-wrap gap-2">${btn('csNewTopic()', '+ เพิ่มการบ้านใหม่', 'background:#1B5544;color:#fff')}${btn('csOpenCfg()', '⚙️ ขั้นการฝึก เป้าหมายชั่วโมง และรางวัล')}</div>
        ${['published', 'draft', 'closed', 'archived'].map(k => { const ts = list.filter(t => t.status === k); return ts.length ? `<div class="cs-card p-4 space-y-3"><b class="text-base">${CS_PUB[k][0]} (${ts.length})</b>${ts.map(t => { const c = csColor(t.color), logs = (appData.logs || []).filter(l => l.topicId === t.id), ppl = new Set(logs.map(l => l.studentId)), done = [...ppl].filter(s => csProgress(s).completed[t.id]).length, id = escapeHTML(t.id), g = csStage(t.stageId);
            return `<div class="p-3 rounded-2xl space-y-2" style="background:${c.bg};border:1px solid ${c.line}"><div class="flex flex-wrap gap-3 items-center">${csIcon(t.icon, 48)}<div class="flex-1" style="min-width:13rem"><b>ครั้งที่ ${escapeHTML(t.order)} • ${escapeHTML(t.title)}</b><div>${g ? `ขั้น${escapeHTML(g.name)}${g.open ? '' : ' 🔒 (ขั้นนี้ยังปิด)'}` : 'ไม่ระบุขั้น'} • ${escapeHTML(t.phase)} • ขั้นต่ำ ${t.minCount} ครั้ง • ${(t.questions || []).length} คำถาม${t.openDate ? ` • เปิด ${formatThaiDate(t.openDate)}${t.openDate > today ? ' ⏰ ตั้งเวลาไว้' : ''}` : ''}${t.dueDate ? ` • ส่ง ${formatThaiDate(t.dueDate)}` : ''}</div><div class="text-gray-700">สถิติ: ผู้ฝึก ${ppl.size} คน • ${logs.length} บันทึก • ครบเกณฑ์ ${done} คน • ${fmtHM(logs.reduce((a, l) => a + logMinutes(l), 0))}</div></div></div>
                <div class="flex flex-wrap gap-2">${btn(`csEditTopic('${id}')`, 'แก้ไข')}${btn(`csOpenForm('', '', csTopic('${id}'))`, 'ดูตัวอย่าง')}${btn(`csCopyTopic('${id}')`, 'คัดลอก')}${t.status !== 'published' ? btn(`csSetStatus('${id}','published')`, t.status === 'draft' ? 'เผยแพร่' : 'เปิดอีกครั้ง') : btn(`csSetStatus('${id}','closed')`, 'ปิดรับบันทึก')}${t.status !== 'archived' ? btn(`csSetStatus('${id}','archived')`, 'เก็บเข้าคลัง') : ''}${btn(`csExportTopic('${id}')`, 'Excel')}${logs.length ? '' : btn(`csRemoveTopic('${id}')`, 'ลบ', 'background:#fff;border:1px solid #F3C1B2;color:#99390F')}</div></div>`; }).join('')}</div>` : ''; }).join('')}
        <p class="text-gray-600">การบ้านที่มีผู้บันทึกแล้วลบถาวรไม่ได้ ให้ปิดหรือเก็บเข้าคลังแทน ชั่วโมงและประวัติจะยังอยู่ครบ</p>`;
}
function csPutTopic(t, msg) {
    const i = appData.counselTopics.findIndex(x => x.id === t.id);
    if (t.status === 'published' && !t.publishedAt) t.publishedAt = new Date().toISOString();
    if (i >= 0) appData.counselTopics[i] = t; else appData.counselTopics.push(t);
    saveAppData(appData); showToast(msg); renderApp();
}
function csSetStatus(id, status) {
    const t = csTopic(id); if (!t) return;
    if (status === 'published' && !(t.questions || []).length) return showToast('ต้องมีคำถามอย่างน้อย 1 ข้อก่อนเผยแพร่', 'error');
    const g = csStage(t.stageId);
    const q = { published: `เผยแพร่ “${t.title}” ให้นักศึกษาเห็น?${g && !g.open ? `\nขั้น “${g.name}” ยังปิดอยู่ นักศึกษาจะเห็นเมื่อเปิดขั้นนี้ใน ⚙️` : ''}`, closed: `ปิดรับบันทึก “${t.title}”?\nนักศึกษายังเห็นการ์ดและประวัติ แต่เพิ่มบันทึกไม่ได้`, archived: `เก็บ “${t.title}” เข้าคลัง?\nชั่วโมง ประวัติ และรางวัลเดิมยังอยู่ครบ` }[status];
    if (!confirm(q)) return;
    csPutTopic(Object.assign({}, t, { status }), 'อัปเดตสถานะการบ้านแล้ว');
}
function csRemoveTopic(id) {
    const t = csTopic(id); if (!t || !confirm(`ลบการบ้าน “${t.title}” ถาวร?`)) return;
    appData.counselTopics = appData.counselTopics.filter(x => x.id !== id); saveAppData(appData); showToast('ลบการบ้านแล้ว', 'info'); renderApp();
}
function csNextOrder() { return Math.max(0, ...csTopics().map(t => Number(t.order) || 0)) + 1; }
function csNewTopic() {
    csEdit = { id: `CT-${Date.now()}`, order: csNextOrder(), title: '', objective: '', description: '', method: '', stageId: (csCfg().stages.find(s => s.open) || {}).id || '', phase: 'ช่วงที่ 2', mode: CS_MODES[0][0], minCount: 3, goalCount: 3, minHours: 0, countHours: true, color: 'green', icon: 'sprout', doneMsg: '', badgeName: '', openDate: '', dueDate: '', status: 'draft', notify: true, docs: [],
        questions: [['before', 'ก่อนสนทนา ฉันเตรียมตัวอย่างไร'], ['during', 'ระหว่างสนทนา ฉันสังเกตเห็นอะไร'], ['after', 'หลังสนทนา ฉันได้เรียนรู้อะไร']].map(([sec, label], i) => ({ id: 'q' + (i + 1), sec, type: 'long', label, required: true, options: [], other: false })) };
    openModal('เพิ่มการบ้านใหม่', '', true); csPaintEdit();
}
function csEditTopic(id) { csEdit = JSON.parse(JSON.stringify(csTopic(id))); openModal('แก้ไขการบ้าน', '', true); csPaintEdit(); }
function csCopyTopic(id) { csEdit = Object.assign(JSON.parse(JSON.stringify(csTopic(id))), { id: `CT-${Date.now()}`, order: csNextOrder(), phase: 'ช่วงที่ 2', status: 'draft', publishedAt: '', createdAt: '', openDate: '', dueDate: '', badgeName: '' }); csEdit.title += ' (สำเนา)'; openModal('คัดลอกเป็นการบ้านใหม่', '', true); csPaintEdit(); }
function csColorPick(id, v) { return `<select id="${id}" class="cs-in">${Object.entries(CS_COLORS).map(([k, c]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${c.name}</option>`).join('')}</select>`; }
function csIconPick(id, v) { const own = !CS_ICONS[v]; return `<select id="${id}" class="cs-in">${Object.entries(CS_ICON_NAMES).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}<option value="_" ${own ? 'selected' : ''}>กำหนดเอง →</option></select><input id="${id}-x" type="text" maxlength="600" value="${own ? escapeHTML(v || '') : ''}" placeholder="กำหนดเอง: อีโมจิ หรือลิงก์รูป https://" aria-label="อีโมจิหรือลิงก์รูป" class="cs-in mt-1">`; }
function csIconRead(id) { const s = document.getElementById(id).value, x = document.getElementById(id + '-x').value.trim(); return s === '_' ? x || 'sprout' : s; }
function csPaintEdit() {
    const t = csEdit, used = (appData.logs || []).some(l => l.topicId === t.id);
    const f = (id, label, html, wide) => `<div class="${wide ? 'sm:col-span-2' : ''}"><label for="ce-${id}" class="block font-semibold mb-1">${label}</label>${html}</div>`;
    const inp = (id, type, v, extra) => `<input id="ce-${id}" type="${type}" value="${escapeHTML(v == null ? '' : v)}" ${extra || ''} class="cs-in">`;
    const ta = (id, v) => `<textarea id="ce-${id}" rows="2" class="cs-in">${escapeHTML(v || '')}</textarea>`;
    const sec = (n, b) => `<section class="p-4 rounded-2xl space-y-3" style="background:#F6FBF9;border:1px solid #D3E6DF"><h3 class="font-bold text-sm">${n}</h3>${b}</section>`;
    document.getElementById('modal-body').innerHTML = `<form onsubmit="csSaveEdit(event)" class="space-y-4 text-xs">
        ${used ? '<div class="p-3 rounded-xl bg-amber-50 border border-amber-200">มีผู้บันทึกในชุดนี้แล้ว การแก้คำถามมีผลกับบันทึกใหม่เท่านั้น คำถามและคำตอบเดิมยังอ่านได้ครบ ผู้ที่ผ่านแล้วไม่เสียสถานะเมื่อเปลี่ยนเกณฑ์</div>' : ''}
        ${sec('1. ข้อมูลการบ้าน', `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${f('order', 'ครั้งที่ (ลำดับ)', inp('order', 'number', t.order, 'min="0" required'))}${f('title', 'ชื่อการบ้าน', inp('title', 'text', t.title, 'required maxlength="200"'))}${f('stage', 'ขั้นกระบวนการ', `<select id="ce-stage" class="cs-in">${csCfg().stages.map((g, i) => `<option value="${escapeHTML(g.id)}" ${g.id === t.stageId ? 'selected' : ''}>${i + 1}. ${escapeHTML(g.name)}${g.open ? '' : ' 🔒'}</option>`).join('')}</select>`)}${f('phase', 'ช่วงการเรียนรู้ (คิดเปอร์เซ็นต์แยกตามช่วง)', inp('phase', 'text', t.phase, 'list="ce-ph"') + `<datalist id="ce-ph">${[...new Set(csTopics().map(x => x.phase))].map(p => `<option value="${escapeHTML(p)}">`).join('')}</datalist>`)}${f('mode', 'ประเภทชั่วโมง', `<select id="ce-mode" class="cs-in">${CS_MODES.map(m => `<option value="${escapeHTML(m[0])}" ${m[0] === t.mode ? 'selected' : ''}>${m[1]}</option>`).join('')}</select>`)}${f('objective', 'วัตถุประสงค์', ta('objective', t.objective), 1)}${f('description', 'คำอธิบาย', ta('description', t.description), 1)}${f('method', 'วิธีฝึก', ta('method', t.method), 1)}</div>`)}
        ${sec('2. เกณฑ์การฝึก', `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">${f('min', 'จำนวนครั้งขั้นต่ำ', inp('min', 'number', t.minCount, 'min="1" required'))}${f('goal', 'จำนวนครั้งเป้าหมาย', inp('goal', 'number', t.goalCount, 'min="1"'))}${f('minh', 'ชั่วโมงขั้นต่ำ (0 = ไม่กำหนด)', inp('minh', 'number', t.minHours, 'min="0" step="0.5"'))}</div><label class="flex gap-2 items-center"><input id="ce-count" type="checkbox" ${t.countHours !== false ? 'checked' : ''} class="w-4 h-4"> นับรวมในชั่วโมงสะสม</label>`)}
        ${sec('3. ภาพและรางวัล', `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${f('color', 'สี', csColorPick('ce-color', t.color))}${f('icon', 'รูปภาพหรือสัญลักษณ์', csIconPick('ce-icon', t.icon))}${f('done', 'ข้อความเมื่อฝึกครบ', inp('done', 'text', t.doneMsg))}${f('badge', 'ชื่อตราสัญลักษณ์รางวัล (เว้นว่าง = ไม่มี)', inp('badge', 'text', t.badgeName))}</div>`)}
        ${sec('4. กำหนดการและเอกสาร', `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">${f('open', 'วันเปิด (ตั้งเวลาเผยแพร่)', inp('open', 'date', t.openDate))}${f('due', 'กำหนดส่ง', inp('due', 'date', t.dueDate))}${f('status', 'สถานะ', `<select id="ce-status" class="cs-in">${Object.entries(CS_PUB).map(([k, v]) => `<option value="${k}" ${k === t.status ? 'selected' : ''}>${v[0]}</option>`).join('')}</select>`)}</div><label class="flex gap-2 items-center"><input id="ce-notify" type="checkbox" ${t.notify !== false ? 'checked' : ''} class="w-4 h-4"> แจ้งเตือนงานใหม่ในระบบ</label>
            <div class="space-y-2">${t.docs.map((d, i) => `<div class="flex flex-col sm:flex-row gap-2"><input id="ce-dt-${i}" value="${escapeHTML(d.title)}" placeholder="ชื่อเอกสาร" aria-label="ชื่อเอกสาร" class="cs-in"><input id="ce-du-${i}" value="${escapeHTML(d.url)}" placeholder="https://" aria-label="ลิงก์เอกสาร" class="cs-in"><button type="button" onclick="csEd(t => t.docs.splice(${i}, 1))" class="cs-btn" style="background:#fff;border:1px solid #F3C1B2;color:#99390F">ลบ</button></div>`).join('')}<div class="flex flex-wrap gap-2"><button type="button" onclick="csEd(t => t.docs.push({ title: '', url: '' }))" class="cs-btn" style="background:#fff;border:1px solid #D3E6DF">+ ลิงก์เอกสาร</button><label class="cs-btn cursor-pointer" style="background:#fff;border:1px solid #D3E6DF">📤 อัปโหลด PDF / รูปภาพ (ไม่เกิน 15 MB)<input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onchange="csUpload(this)" class="hidden"></label></div></div>`)}
        ${sec(`5. แบบฟอร์มคำถาม (${t.questions.length} ข้อ)`, `${t.questions.map((q, i) => `<div class="p-3 rounded-2xl bg-white space-y-2" style="border:1px solid #D3E6DF"><div class="flex flex-wrap items-center justify-between gap-2"><b>ข้อ ${i + 1}</b><span class="flex gap-1"><button type="button" aria-label="เลื่อนขึ้น" ${i ? '' : 'disabled'} onclick="csEd(t => t.questions.splice(${i - 1}, 0, t.questions.splice(${i}, 1)[0]))" class="cs-btn" style="background:#EAF4F0">▲</button><button type="button" aria-label="เลื่อนลง" ${i < t.questions.length - 1 ? '' : 'disabled'} onclick="csEd(t => t.questions.splice(${i + 1}, 0, t.questions.splice(${i}, 1)[0]))" class="cs-btn" style="background:#EAF4F0">▼</button><button type="button" onclick="csEd(t => t.questions.splice(${i}, 1))" class="cs-btn" style="background:#FFF;border:1px solid #F3C1B2;color:#99390F">ลบ</button></span></div>
                <textarea id="cq-l-${i}" rows="2" placeholder="คำถาม" aria-label="คำถามข้อ ${i + 1}" class="cs-in">${escapeHTML(q.label)}</textarea><div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><select id="cq-s-${i}" aria-label="ช่วง" class="cs-in">${CS_SECTIONS.map(([k, n]) => `<option value="${k}" ${k === q.sec ? 'selected' : ''}>${n}</option>`).join('')}</select><select id="cq-t-${i}" aria-label="ชนิดคำตอบ" onchange="csEd(() => {})" class="cs-in">${CS_QTYPES.map(([k, n]) => `<option value="${k}" ${k === q.type ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
                ${/multi|single|select/.test(q.type) ? `<textarea id="cq-o-${i}" rows="4" placeholder="ตัวเลือก บรรทัดละ 1 ข้อ" aria-label="ตัวเลือก" class="cs-in">${escapeHTML((q.options || []).join('\n'))}</textarea><label class="flex gap-2 items-center"><input id="cq-x-${i}" type="checkbox" ${q.other ? 'checked' : ''} class="w-4 h-4"> มีช่อง “อื่น ๆ” ให้ระบุ</label>` : ''}<label class="flex gap-2 items-center"><input id="cq-r-${i}" type="checkbox" ${q.required ? 'checked' : ''} class="w-4 h-4"> บังคับตอบ</label></div>`).join('')}<button type="button" onclick="csEd(t => t.questions.push({ id: 'q' + Date.now().toString(36), sec: 'after', type: 'long', label: '', required: false, options: [], other: false }))" class="cs-btn" style="background:#fff;border:1px solid #D3E6DF">+ เพิ่มคำถาม</button>`)}
        <div class="flex flex-col sm:flex-row gap-2 sm:justify-end"><button type="button" onclick="closeModal()" class="cs-btn" style="background:#EAF4F0">ยกเลิก</button><button type="button" onclick="csPreviewEdit()" class="cs-btn" style="background:#fff;border:1px solid #2E8B70">👁 ดูตัวอย่าง</button><button type="submit" class="cs-btn text-white" style="background:#1B5544">บันทึกการบ้าน</button></div></form>`;
}
function csReadEdit() {
    const g = id => (document.getElementById(id)?.value || '').trim(), ck = id => !!document.getElementById(id)?.checked, t = csEdit;
    Object.assign(t, { order: Number(g('ce-order')) || 0, title: g('ce-title'), stageId: g('ce-stage'), phase: g('ce-phase') || 'ช่วงที่ 1', mode: g('ce-mode'), objective: g('ce-objective'), description: g('ce-description'), method: g('ce-method'), minCount: Math.max(1, Math.round(Number(g('ce-min')) || 1)), minHours: Math.max(0, Number(g('ce-minh')) || 0), countHours: ck('ce-count'), color: g('ce-color'), icon: csIconRead('ce-icon'), doneMsg: g('ce-done'), badgeName: g('ce-badge'), openDate: g('ce-open'), dueDate: g('ce-due'), status: g('ce-status'), notify: ck('ce-notify') });
    t.goalCount = Math.max(t.minCount, Math.round(Number(g('ce-goal')) || t.minCount));
    t.docs.forEach((d, i) => { d.title = g(`ce-dt-${i}`); d.url = g(`ce-du-${i}`); });
    t.questions.forEach((q, i) => { q.label = g(`cq-l-${i}`); q.sec = g(`cq-s-${i}`); q.type = g(`cq-t-${i}`); q.required = ck(`cq-r-${i}`); const o = document.getElementById(`cq-o-${i}`); if (o) { q.options = o.value.split('\n').map(x => x.trim()).filter(Boolean); q.other = ck(`cq-x-${i}`); } });
}
function csEd(fn) { const b = document.getElementById('modal-body'), p = b.closest('[class*="overflow"]') || b, y = p.scrollTop; csReadEdit(); fn(csEdit); csPaintEdit(); p.scrollTop = y; }
function csPreviewEdit() {
    csReadEdit(); const keep = csEdit;
    csOpenForm('', '', JSON.parse(JSON.stringify(keep)));
    const b = document.querySelector('#cs-form button[onclick="closeModal()"]'); if (b) { b.textContent = '← กลับไปแก้ไข'; b.onclick = e => { e.preventDefault(); csEdit = keep; openModal('แก้ไขการบ้าน', '', true); csPaintEdit(); }; }
}
function csSaveEdit(ev) {
    ev.preventDefault(); csReadEdit(); const t = csEdit;
    if (!t.title) return showToast('กรุณาใส่ชื่อการบ้าน', 'error');
    t.docs = t.docs.filter(d => d.url); if (t.docs.some(d => !/^https:\/\//i.test(d.url))) { csPaintEdit(); return showToast('ลิงก์เอกสารต้องขึ้นต้นด้วย https://', 'error'); }
    const bad = t.questions.findIndex(q => !q.label || (/multi|single|select/.test(q.type) && q.options.length < 2 && !q.other));
    if (bad >= 0) return showToast(`ข้อ ${bad + 1}: กรุณาใส่คำถาม และตัวเลือกอย่างน้อย 2 ข้อ`, 'error');
    if (t.status === 'published' && !t.questions.length) return showToast('ต้องมีคำถามอย่างน้อย 1 ข้อก่อนเผยแพร่', 'error');
    if (t.openDate && t.dueDate && t.dueDate < t.openDate) return showToast('กำหนดส่งต้องไม่ก่อนวันเปิด', 'error');
    closeModal(); csPutTopic(t, 'บันทึกการบ้านแล้ว'); csEdit = null;
}
async function csUpload(input) {
    const f = input.files[0]; if (!f) return;
    if (f.size > 15 * 1048576) return showToast('ไฟล์ใหญ่เกิน 15 MB', 'error');
    showToast('กำลังอัปโหลด…', 'info');
    try {
        const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
        const r = await lmsCall('lmsCounselUpload', { fileName: f.name, mimeType: f.type, title: f.name, dataBase64: b64 });
        if (csEdit) csEd(t => t.docs.push(r.doc)); showToast('อัปโหลดแล้ว อย่าลืมกดบันทึกการบ้าน');
    } catch (e) { showToast(e.message || 'อัปโหลดไม่สำเร็จ', 'error'); }
}
// ขั้นการฝึก เป้าหมายชั่วโมง และรางวัล
function csOpenCfg() { csEditCfg = JSON.parse(JSON.stringify(csCfg())); openModal('ขั้นการฝึก เป้าหมายชั่วโมง และรางวัล', '', true); csPaintCfg(); }
function csPaintCfg() {
    const c = csEditCfg, mv = (k, i, n) => `<button type="button" aria-label="เลื่อนขึ้น" ${i ? '' : 'disabled'} onclick="csCfgDo(c => c.${k}.splice(${i - 1}, 0, c.${k}.splice(${i}, 1)[0]))" class="cs-btn" style="background:#EAF4F0">▲</button><button type="button" aria-label="เลื่อนลง" ${i < n - 1 ? '' : 'disabled'} onclick="csCfgDo(c => c.${k}.splice(${i + 1}, 0, c.${k}.splice(${i}, 1)[0]))" class="cs-btn" style="background:#EAF4F0">▼</button>`;
    document.getElementById('modal-body').innerHTML = `<form onsubmit="csSaveCfg(event)" class="space-y-4 text-xs">
        <div class="p-4 rounded-2xl" style="background:#F6FBF9;border:1px solid #D3E6DF"><label for="cg-goal" class="font-bold">เป้าหมายชั่วโมงฝึกทั้งหลักสูตร (0 = ยังไม่กำหนด แสดงเฉพาะเวลาจริง)</label><input id="cg-goal" type="number" min="0" value="${c.hourGoal}" class="cs-in mt-1"></div>
        <div class="space-y-2"><b class="text-sm">ขั้นการฝึก</b>${c.stages.map((g, i) => `<div class="p-3 rounded-2xl space-y-2" style="background:${csColor(g.color).bg};border:1px solid ${csColor(g.color).line}"><div class="flex flex-wrap gap-2 items-center"><b>ขั้นที่ ${i + 1}</b>${mv('stages', i, c.stages.length)}<label class="flex gap-1.5 items-center font-bold"><input id="cg-o-${i}" type="checkbox" ${g.open ? 'checked' : ''} class="w-4 h-4"> เปิดการเรียนรู้</label>${csTopics().some(t => t.stageId === g.id) ? '' : `<button type="button" onclick="csCfgDo(c => c.stages.splice(${i}, 1))" class="cs-btn" style="background:#fff;color:#99390F">ลบ</button>`}</div><div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><input id="cg-n-${i}" value="${escapeHTML(g.name)}" aria-label="ชื่อขั้น" class="cs-in"><input id="cg-t-${i}" value="${escapeHTML(g.note)}" placeholder="คำอธิบายสั้น" aria-label="คำอธิบาย" class="cs-in"><div>${csColorPick(`cg-c-${i}`, g.color)}</div><div>${csIconPick(`cg-i-${i}`, g.icon)}</div></div></div>`).join('')}<button type="button" onclick="csCfgDo(c => c.stages.push({ id: 'S' + Date.now().toString(36), name: 'ขั้นใหม่', note: '', color: 'mint', icon: 'leaf', open: false }))" class="cs-btn" style="background:#fff;border:1px solid #D3E6DF">+ เพิ่มขั้น</button></div>
        <div class="space-y-2"><b class="text-sm">ตราสัญลักษณ์รางวัล</b><div class="text-gray-600">รางวัลของแต่ละชุดตั้งชื่อได้ในหน้าแก้ไขการบ้าน</div>${c.badges.map((b, i) => `<div class="p-3 rounded-2xl bg-white space-y-2" style="border:1px solid #D3E6DF"><div class="flex flex-wrap gap-2 items-center">${csMedal(b.color, b.icon, true, 48)}${mv('badges', i, c.badges.length)}<label class="flex gap-1.5 items-center"><input id="cb-o-${i}" type="checkbox" ${b.on !== false ? 'checked' : ''} class="w-4 h-4"> ใช้งาน</label><button type="button" onclick="csCfgDo(c => c.badges.splice(${i}, 1))" class="cs-btn" style="background:#fff;color:#99390F">ลบ</button></div><div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><input id="cb-n-${i}" value="${escapeHTML(b.name)}" aria-label="ชื่อรางวัล" class="cs-in"><select id="cb-t-${i}" aria-label="เงื่อนไข" onchange="csCfgDo(() => {})" class="cs-in">${[['first', 'บันทึกครั้งแรก'], ['hours', 'สะสมชั่วโมง'], ['topics', 'ฝึกครบชุดที่เลือก']].map(([k, n]) => `<option value="${k}" ${k === b.type ? 'selected' : ''}>${n}</option>`).join('')}</select>${b.type === 'hours' ? `<input id="cb-h-${i}" type="number" min="1" value="${b.hours || 10}" aria-label="จำนวนชั่วโมง" class="cs-in">` : ''}${b.type === 'topics' ? `<div class="sm:col-span-2 flex flex-wrap gap-x-4">${csTopics().map(t => `<label class="flex gap-1.5 items-center"><input type="checkbox" name="cb-p-${i}" value="${escapeHTML(t.id)}" ${(b.topics || []).includes(t.id) ? 'checked' : ''}> ${escapeHTML(t.title)}</label>`).join('')}</div>` : ''}<div>${csColorPick(`cb-c-${i}`, b.color)}</div><div>${csIconPick(`cb-i-${i}`, b.icon)}</div></div></div>`).join('')}<button type="button" onclick="csCfgDo(c => c.badges.push({ id: 'B-' + Date.now().toString(36), type: 'hours', hours: 10, topics: [], name: 'รางวัลใหม่', color: 'mint', icon: 'star', on: true }))" class="cs-btn" style="background:#fff;border:1px solid #D3E6DF">+ เพิ่มรางวัล</button></div>
        <div class="flex gap-2 justify-end"><button type="button" onclick="closeModal()" class="cs-btn" style="background:#EAF4F0">ยกเลิก</button><button type="submit" class="cs-btn text-white" style="background:#1B5544">บันทึก</button></div></form>`;
}
function csReadCfg() {
    const g = id => (document.getElementById(id)?.value || '').trim(), ck = id => !!document.getElementById(id)?.checked, c = csEditCfg;
    c.hourGoal = Math.max(0, Number(g('cg-goal')) || 0);
    c.stages.forEach((s, i) => Object.assign(s, { open: ck(`cg-o-${i}`), name: g(`cg-n-${i}`), note: g(`cg-t-${i}`), color: g(`cg-c-${i}`), icon: csIconRead(`cg-i-${i}`) }));
    c.badges.forEach((b, i) => { Object.assign(b, { on: ck(`cb-o-${i}`), name: g(`cb-n-${i}`), type: g(`cb-t-${i}`), color: g(`cb-c-${i}`), icon: csIconRead(`cb-i-${i}`) }); if (document.getElementById(`cb-h-${i}`)) b.hours = Math.max(0, Number(g(`cb-h-${i}`)) || 0); const p = document.getElementsByName(`cb-p-${i}`); if (p.length) b.topics = [...p].filter(x => x.checked).map(x => x.value); });
}
function csCfgDo(fn) { csReadCfg(); fn(csEditCfg); csPaintCfg(); }
function csSaveCfg(ev) {
    ev.preventDefault(); csReadCfg();
    if (csEditCfg.stages.some(s => !s.name) || csEditCfg.badges.some(b => !b.name)) return showToast('กรุณาใส่ชื่อขั้นและชื่อรางวัลให้ครบ', 'error');
    if (csEditCfg.badges.some(b => b.type === 'topics' && !(b.topics || []).length)) return showToast('รางวัลแบบ “ฝึกครบชุดที่เลือก” ต้องเลือกอย่างน้อย 1 ชุด', 'error');
    appData.counselConfig = csEditCfg; saveAppData(appData); closeModal(); showToast('บันทึกการตั้งค่าแล้ว'); renderApp();
}
