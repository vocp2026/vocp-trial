/* ห้องสวดมนต์และภาวนา VOCP (18b6 · 19/12/2569 · ปรับปรุง 18b9 · 20/12/2569: หนังสือหน้าคู่/ซูม/โหมดนำสวด · หน้าภาวนา 2 คอลัมน์
 *   · เสียงนำจาก Drive ผ่าน Apps Script · เสียงบรรยากาศวนแบบ Crossfade · เช็กใจก่อน/หลังภาวนา · ประเภทการปฏิบัติ)
 * - ทุกบทบาท: สวดมนต์ (หนังสือแบบพลิกหน้า) และภาวนา (จับเวลา ระฆัง เสียง ภาพบรรยากาศ)
 * - Admin: จัดการหนังสือ เสียง ภาพ ระฆัง ข้อความ และค่าตั้ง (เก็บส่วนกลาง lmsPrayerSave · ไฟล์อยู่ใน Google Drive)
 * - ไม่นับชั่วโมงเอง: หลังภาวนา นักศึกษากด "บันทึกการปฏิบัติธรรม" → เติมแบบฟอร์มส่วนที่ 3 ให้ ตรวจและยืนยันเอง
 * - โหลดหนังสือ ภาพ เสียง และฟอนต์ เมื่อเปิดห้องเท่านั้น (ไม่โหลดพร้อมหน้า Login)
 */
(function () {
'use strict';

/* ───────── ค่าเริ่มต้น (ใช้เมื่อ Admin ยังไม่เคยบันทึกค่าตั้ง) ───────── */
const PR_DEFAULT = {
    books: [{
        id: 'BK-VIPASSANA', title: 'คู่มือสวดมนต์แปล และการเจริญวิปัสสนากรรมฐาน', kind: 'pages', base: 'prayer/book/', ext: 'png', count: 144, hiBase: 'prayer/book-hi/', hiExt: 'png', hiW: 1600, loW: 976,
        source: 'สถาบันวิปัสสนาธุระ มหาวิทยาลัยมหาจุฬาลงกรณราชวิทยาลัย', published: true, isDefault: true,
        url: 'https://vipassana.mcu.ac.th/wp-content/uploads/2021/05/%E0%B8%84%E0%B8%B9%E0%B9%88%E0%B8%A1%E0%B8%B7%E0%B8%AD%E0%B8%AA%E0%B8%A7%E0%B8%94%E0%B8%A1%E0%B8%95%E0%B9%8C%E0%B9%81%E0%B8%9B%E0%B8%A5%E0%B8%AA%E0%B8%A0%E0%B8%B2%E0%B8%9A%E0%B8%B1%E0%B8%99%E0%B8%A7%E0%B8%B4%E0%B8%9B%E0%B8%B1%E0%B8%AA%E0%B8%AA%E0%B8%99%E0%B8%B2%E0%B8%98%E0%B8%B8%E0%B8%A3%E0%B8%B0-2.pdf',
        shortcuts: [{ label: 'ทำวัตรเช้า', page: 7 }, { label: 'ทำวัตรเย็น', page: 28 }, { label: 'กรวดน้ำเย็น', page: 40 }, { label: 'แผ่เมตตา', page: 41 }, { label: 'มหาสติปัฏฐาน 4', page: 43 }],
        chapters: [{ label: 'ปกใน', page: 1 }, { label: 'สารบัญ', page: 4 }, { label: 'วิธีอ่าน', page: 6 }, { label: 'ทำวัตรเช้า', page: 7 }, { label: 'ทำวัตรเย็น', page: 28 },
            { label: 'พุทธานุสสติ', page: 30 }, { label: 'ธัมมานุสสติ', page: 32 }, { label: 'สังฆานุสสติ', page: 34 }, { label: 'กรวดน้ำเย็น', page: 40 },
            { label: 'แผ่เมตตา', page: 41 }, { label: 'มหาสติปัฏฐาน 4 (ย่อ)', page: 43 }, { label: 'บทสวดมนต์พิเศษ', page: 48 }]
    }],
    voices: [],
    ambients: [
        { id: 'AM-WATER', title: 'น้ำไหล', kind: 'url', url: 'prayer/audio/water.mp3', published: true, isDefault: true },
        { id: 'AM-SEA', title: 'คลื่นทะเล', kind: 'url', url: 'prayer/audio/sea.mp3', published: true },
        { id: 'AM-NATURE', title: 'ธรรมชาติ · สายลมและเสียงนก', kind: 'url', url: 'prayer/audio/nature.mp3', published: true }
    ],
    scenes: [
        { id: 'SC-MOUNTAIN', title: 'ภูเขาและสายหมอก', url: 'prayer/scenes/mountains.svg', pos: 50, bright: 100, ambientId: 'AM-NATURE', published: true, isDefault: true },
        { id: 'SC-SUNRISE', title: 'พระอาทิตย์ขึ้น', url: 'prayer/scenes/sunrise.svg', pos: 60, bright: 100, ambientId: 'AM-NATURE', published: true },
        { id: 'SC-SEA', title: 'ทะเลและชายหาด', url: 'prayer/scenes/sea.svg', pos: 50, bright: 100, ambientId: 'AM-SEA', published: true },
        { id: 'SC-WATERFALL', title: 'น้ำตกและลำธาร', url: 'prayer/scenes/waterfall.svg', pos: 50, bright: 100, ambientId: 'AM-WATER', published: true },
        { id: 'SC-FOREST', title: 'ป่าไม้และธรรมชาติ', url: 'prayer/scenes/forest.svg', pos: 60, bright: 100, ambientId: 'AM-NATURE', published: true },
        { id: 'SC-LOTUS', title: 'ดอกบัวและสระบัว', url: 'prayer/scenes/lotus.svg', pos: 60, bright: 100, ambientId: 'AM-WATER', published: true }
    ],
    bells: [{ id: 'BL-SYNTH', title: 'ขันทิเบต (เสียงสังเคราะห์ ทุ้มนุ่ม)', kind: 'synth', published: true, isDefault: true }],
    bell: { startCount: 3, gapSec: 5, endCount: 1, endId: '' },
    messages: {
        start: ['วางเรื่องราวที่ผ่านมา', 'กลับมารับรู้กายและใจ', 'อยู่กับปัจจุบันขณะ'],
        end: ['ค่อย ๆ กลับมารับรู้กายและใจ', 'พร้อมนำสติกลับไปสู่ชีวิตประจำวัน'],
        thanks: ['ขอบคุณที่ให้เวลากับการดูแลใจตนเอง', 'วันนี้ ท่านได้เรียนรู้อะไร จากกายและใจของท่านบ้าง']
    },
    settings: {
        durations: [3, 5, 10, 15, 20, 30, 45, 60], defaultMin: 10, maxMin: 120,
        linkUrl: 'https://www.budmcu.org/', headLines: ['VOCP', 'ฝึกสติ นั่งสมาธิ', 'ภาวนาออนไลน์'],
        tagline: 'ให้ธรรมชาติภายนอก เกื้อกูลการเรียนรู้ธรรมชาติภายใน'
    }
};
const PR_LISTS = ['books', 'voices', 'ambients', 'scenes', 'bells'];
const PR_KIND_LABEL = { books: 'หนังสือสวดมนต์', voices: 'เสียงนำปฏิบัติ', ambients: 'เสียงบรรยากาศ', scenes: 'ภาพบรรยากาศ', bells: 'เสียงขันทิเบต/ระฆัง' };
const PR_UPLOAD_KIND = { voices: 'voice', ambients: 'ambient', scenes: 'background', bells: 'bell' };

const esc = s => (typeof escapeHTML === 'function' ? escapeHTML(s == null ? '' : String(s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
const clone = o => JSON.parse(JSON.stringify(o));
const isAdmin = () => !!(currentSession && currentSession.role === 'admin' && !currentSession.viewAs);
const isStudent = () => !!(currentSession && currentSession.role === 'student' && !currentSession.viewAs);

/** ค่าตั้งที่ใช้งาน: ของเซิร์ฟเวอร์ (เผยแพร่แล้ว) หรือค่าเริ่มต้น */
function prCfg() {
    const srv = appData && appData.prayer && appData.prayer.cfg;
    const c = srv ? clone(srv) : clone(PR_DEFAULT);
    if (!c.bell) c.bell = clone(PR_DEFAULT.bell);
    c.messages = Object.assign({}, PR_DEFAULT.messages, c.messages || {});
    ['start', 'end', 'thanks'].forEach(k => { if (!Array.isArray(c.messages[k]) || !c.messages[k].length) c.messages[k] = PR_DEFAULT.messages[k].slice(); });
    c.settings = Object.assign({}, PR_DEFAULT.settings, c.settings || {});
    if (!c.settings.durations || !c.settings.durations.length) c.settings.durations = PR_DEFAULT.settings.durations.slice();
    if (!c.settings.headLines || !c.settings.headLines.length) c.settings.headLines = PR_DEFAULT.settings.headLines.slice();
    // หนังสือเดิมที่บันทึกไว้ในฐานข้อมูลก่อนมีภาพความละเอียดสูง: เติมค่าจากค่าตั้งต้น (ไฟล์ชุดเดียวกัน)
    (c.books || []).forEach(b => { const d = PR_DEFAULT.books.find(x => x.id === b.id && x.base === b.base); if (d && !b.hiBase) Object.assign(b, { hiBase: d.hiBase, hiExt: d.hiExt, hiW: d.hiW, loW: d.loW }); });
    PR_LISTS.forEach(k => { c[k] = (c[k] || []).filter(x => x.published); });
    return c;
}
const prDef = list => list.find(x => x.isDefault) || list[0] || null;

/* ───────── ค่าที่ผู้ใช้เลือก (จำรายบุคคลในเครื่องนี้) ───────── */
function prPrefKey() { return 'vocpPrayer:' + (currentSession ? currentSession.userId : 'guest'); }
let prPrefs = null;
function prP() {
    if (prPrefs && prPrefs.__u === prPrefKey()) return prPrefs;
    let p = {};
    try { p = JSON.parse(localStorage.getItem(prPrefKey()) || '{}') || {}; } catch (e) { p = {}; }
    prPrefs = Object.assign({ sub: 'read', pages: {}, mins: 0, voiceOn: false, ambientOn: true, bellStart: true, bellEnd: true, msgOn: true,
        volVoice: 80, volAmbient: 35, volBell: 80, sceneId: '', plain: false, ambientId: '', voiceId: '', pairSound: true, hideTime: false, bookId: '', zoom: 1, wide: false,
        spread: 'auto', clockShow: true, clockSize: 'm', clockPos: 'center', checkBefore: true, voiceLen: false, bellStartId: '', bellEndId: '', bellStartN: 0, bellEndN: 0, acts: ['sit'], actOther: '' }, p, { __u: prPrefKey() });
    return prPrefs;
}
function prSave() { try { const p = Object.assign({}, prP()); delete p.__u; localStorage.setItem(prPrefKey(), JSON.stringify(p)); } catch (e) { } }

/* ───────── ฟอนต์ Noto Sans Thai (โหลดเมื่อเปิดห้องเท่านั้น) ───────── */
let prFontLoaded = false;
function prLoadFont() {
    if (prFontLoaded) return; prFontLoaded = true;
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;600;700&display=swap';
    document.head.appendChild(l);
}

/* ───────── ลิงก์สื่อ: แปลงลิงก์ Google Drive ให้เล่น/แสดงได้ ───────── */
function prDriveId(u) { const m = String(u || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([A-Za-z0-9_-]{10,})/); return m ? m[1] : ''; }
function prAudioSrc(u) { const id = prDriveId(u); return id ? 'https://drive.google.com/uc?export=download&id=' + id : u; }
function prImgSrc(u) { const id = prDriveId(u); return id ? 'https://lh3.googleusercontent.com/d/' + id + '=w1920' : u; }
function prIsYouTube(u) { return /(^https:\/\/)(www\.)?(youtube\.com|youtu\.be)\//i.test(String(u || '')); }

/* ═════════════════════════ ระฆังขันทิเบต (สังเคราะห์) ═════════════════════════ */
let prCtx = null, prBellGain = null;
function prAudioCtx() {
    try { if (!prCtx) { prCtx = new (window.AudioContext || window.webkitAudioContext)(); prBellGain = prCtx.createGain(); prBellGain.connect(prCtx.destination); } if (prCtx.state === 'suspended') prCtx.resume(); } catch (e) { prCtx = null; }
    return prCtx;
}
function prSetBellVol() { if (prBellGain) prBellGain.gain.value = Math.pow(prP().volBell / 100, 1.5) * 0.9; }
/** เสียงขันทิเบต: ความถี่หลักทุ้ม + โหมดการสั่นแบบขัน (ไม่ใช่ฮาร์มอนิก) + จังหวะสั่นช้า · หางเสียงยาว ~18 วินาที */
function prBellSynth(t0, out) {
    const ctx = prAudioCtx(); if (!ctx) return;
    prSetBellVol(); out = out || prBellGain;
    const f0 = 174;
    const modes = [[1, 1, 18], [2.71, .55, 12], [5.13, .26, 8], [8.27, .12, 5], [12.1, .05, 3]];
    modes.forEach(([r, amp, dec], i) => {
        [-0.6, 0.6].forEach(det => { // คู่ความถี่ห่างกันเล็กน้อย = เสียงหวีดวนแบบขัน
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'sine'; o.frequency.value = f0 * r + det * (i + 1) * 0.7;
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(amp * 0.22, t0 + 0.012 + i * 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
            o.connect(g).connect(out); o.start(t0); o.stop(t0 + dec + 0.1);
        });
    });
    // เสียงไม้ตีขันสั้น ๆ (นุ่ม)
    const len = Math.floor(ctx.sampleRate * 0.05), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const n = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 900; ng.gain.value = 0.25;
    n.connect(lp).connect(ng).connect(out); n.start(t0);
}
/* ───────── 18b14: คลังเสียงขันทิเบต — ใช้ร่วมกันในห้องภาวนาและ Live Classroom ─────────
 * - เลือกเสียงเริ่มต้น/สิ้นสุด จำนวนครั้ง และระดับเสียงแยกตามผู้ใช้ (จำในเครื่อง) · ไม่เลือก = ค่าของระบบ
 * - ไฟล์เสียงถอดรหัสไว้ล่วงหน้าแล้วเล่นผ่าน WebAudio: ตีซ้อนกันได้ ปล่อยหางเสียงจนจบ และปรับความดังบน iPhone ได้
 * - ไฟล์ยังไม่พร้อมหรือเล่นไม่ได้ → ใช้เสียงขันทิเบตเดิม (สังเคราะห์) แทนเสมอ */
const prBellBufs = {};
let prBellLive = [], prBellTrying = '';
function prBellItem(which) {
    const cfg = prCfg(), L = cfg.bells, p = prP();
    return L.find(x => x.id === (which === 'end' ? p.bellEndId : p.bellStartId)) || (which === 'end' && L.find(x => x.id === cfg.bell.endId)) || prDef(L);
}
function prBellCount(which) {
    const p = prP(), c = prCfg().bell, end = which === 'end';
    if (!p[end ? 'bellEnd' : 'bellStart']) return 0;
    return Number(p[end ? 'bellEndN' : 'bellStartN']) || (end ? c.endCount : c.startCount) || 0;
}
/** โหลดและถอดรหัสไฟล์เสียงไว้ให้พร้อม (ไม่ต้องรอผู้ใช้กดปุ่ม) */
function prBellLoad(it) {
    if (!it || it.kind === 'synth' || !it.url) return Promise.resolve(null);
    const k = prMediaKey(it.url), old = prBellBufs[k];
    if (old && !old.err) return old.p;
    const rec = prBellBufs[k] = { buf: null, err: '' };
    rec.p = (async () => {
        const src = await prMediaLoad(it.url);
        const ab = await (await fetch(src)).arrayBuffer();
        const C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
        rec.buf = await new Promise((ok, no) => { const r = C.decodeAudioData(ab, ok, no); if (r && r.catch) r.catch(no); });
        return rec.buf;
    })().catch(e => { rec.err = (e && e.message) || 'เล่นไฟล์เสียงไม่ได้'; throw new Error(rec.err); });
    return rec.p;
}
function prBellReady() { ['start', 'end'].forEach(w => prBellLoad(prBellItem(w)).catch(() => { })); }
/** ตี 1 ครั้ง · คืนความยาวเสียงโดยประมาณ (วินาที) */
function prBellPlay(it) {
    const ctx = prAudioCtx(); if (!ctx) return 0;
    prSetBellVol();
    const g = ctx.createGain(), rec = it && it.url ? prBellBufs[prMediaKey(it.url)] : null, h = { g, src: null }; let dur = 18;
    g.connect(prBellGain);
    if (rec && rec.buf) { h.src = ctx.createBufferSource(); h.src.buffer = rec.buf; h.src.connect(g); h.src.start(); dur = rec.buf.duration; }
    else { if (it && it.kind !== 'synth') prBellLoad(it).catch(() => { }); prBellSynth(ctx.currentTime + 0.02, g); }
    prBellLive.push(h); setTimeout(() => { prBellLive = prBellLive.filter(x => x !== h); try { g.disconnect(); } catch (e) { } }, dur * 1000 + 500);
    return dur;
}
function prBellStrike(which) { return prBellPlay(prBellItem(which === 'end' ? 'end' : 'start')); }
/** หยุดเสียงที่กำลังกังวาน (ใช้กับการทดลองฟัง) */
function prBellHush() {
    if (!prCtx) return; const t = prCtx.currentTime;
    prBellLive.forEach(h => { try { h.g.gain.setValueAtTime(1, t); h.g.gain.linearRampToValueAtTime(0, t + .25); if (h.src) h.src.stop(t + .3); } catch (e) { } });
    prBellLive = [];
}
let prBellTryT = 0;
function prBellTryPaint() { document.querySelectorAll('[data-bell-try]').forEach(b => { const on = b.dataset.bellTry === prBellTrying; b.textContent = on ? '⏹ หยุด' : '▶ ลองฟัง'; b.setAttribute('aria-pressed', on); }); }
function prBellTryStop() { clearTimeout(prBellTryT); if (prBellTrying) prBellHush(); prBellTrying = ''; prBellTryPaint(); }
/** ปุ่มทดลองฟัง/หยุด · key = ชื่อปุ่ม, it = รายการเสียง */
async function prBellTryItem(key, it, msgId) {
    const again = prBellTrying === key, msg = t => { const el = document.getElementById(msgId || 'pr-msg-bell'); if (el) el.textContent = t; };
    prBellTryStop(); msg(''); if (again || !it) return;
    prAudioCtx(); prBellTrying = key; prBellTryPaint();
    if (it.kind !== 'synth') {
        if (!(prBellBufs[prMediaKey(it.url)] || {}).buf) msg('กำลังโหลดเสียง…');
        try { await prBellLoad(it); msg(''); } catch (e) { msg('⚠️ เล่นไฟล์นี้ไม่ได้ ระบบจะใช้เสียงขันทิเบตเดิมแทน (' + e.message + ')'); }
        if (prBellTrying !== key) return;
    }
    prBellTryT = setTimeout(() => { prBellTrying = ''; prBellTryPaint(); }, prBellPlay(it) * 1000);
}
window.prBellTry = which => prBellTryItem(which, prBellItem(which));
window.prBellSet = function (k, v) { prP()[k] = v; prSave(); if (/Id$/.test(k)) { prBellTryStop(); prBellReady(); } const n = document.getElementById('pr-bellnote-' + (/^bellEnd/.test(k) ? 'end' : 'start')); if (n) n.textContent = (prBellItem(/^bellEnd/.test(k) ? 'end' : 'start') || {}).note || ''; const h = document.getElementById('pr-prephint'); if (h) h.textContent = prPrepHint(); };
/** แผงเลือกเสียง (ห้องภาวนาและ Live Classroom ใช้ตัวเดียวกัน) */
function prBellPanelHtml() {
    const L = prCfg().bells, p = prP();
    const one = (w, label) => {
        const W = w === 'end' ? 'bellEnd' : 'bellStart', it = prBellItem(w), n = Number(p[W + 'N']) || prCfg().bell[w + 'Count'] || 1;
        return `<div class="pr-bell"><div class="pr-row">${prToggle(W, label)}</div>
            <div class="pr-bell-r"><select class="pr-sel" aria-label="${label}: เลือกเสียง" onchange="prBellSet('${W}Id',this.value)">${L.map(x => `<option value="${esc(x.id)}" ${it && x.id === it.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>
            <select class="pr-sel" aria-label="${label}: จำนวนครั้ง" onchange="prBellSet('${W}N',+this.value)">${[1, 2, 3, 4, 5].map(k => `<option value="${k}" ${k === n ? 'selected' : ''}>${k} ครั้ง</option>`).join('')}</select>
            <button type="button" class="pr-btn pr-bs" data-bell-try="${w}" onclick="prBellTry('${w}')">${prBellTrying === w ? '⏹ หยุด' : '▶ ลองฟัง'}</button></div>
            <small class="pr-muted" id="pr-bellnote-${w}">${esc(it && it.note || '')}</small></div>`;
    };
    setTimeout(prBellReady, 0);
    return `<div class="pr-bells">${one('start', 'เสียงขันเริ่มต้น')}${one('end', 'เสียงขันสิ้นสุด')}${prRange('volBell', 'ระดับเสียงขันทิเบต')}<div class="pr-muted" id="pr-msg-bell" aria-live="polite"></div></div>`;
}
function prPrepHint() {
    const cfg = prCfg(), n = prBellCount('start'), steps = Math.max(n, prP().msgOn ? cfg.messages.start.length : 0), sec = steps * (cfg.bell.gapSec || 5);
    return 'เปิดหน้านี้ไว้ระหว่างภาวนา' + (sec ? ` · ${n ? `เสียงขัน ${n} ครั้งและ` : ''}ช่วงเตรียมใจ ${sec} วินาทีแรกไม่นับเป็นเวลาปฏิบัติ` : '');
}

/* ═════════════════════════ เสียงนำปฏิบัติ / เสียงบรรยากาศ (18b9) ═════════════════════════
 * สาเหตุที่ "เลือกเสียงนำแล้วไม่ได้ยิน" (ตรวจ 20.12.69): Google Drive ตอบ 403 (หน้า HTML) เมื่อเบราว์เซอร์ขอไฟล์แบบ audio
 * จากเว็บไซต์อื่น แม้แชร์แบบทุกคนที่มีลิงก์ → <audio> ได้ error code 4 · เสียงบรรยากาศเล่นได้เพราะเป็นไฟล์ในเว็บไซต์เอง
 * แก้: ไฟล์จาก Drive ขอผ่าน Apps Script (lmsPrayerMedia) → เล่นจาก Blob ในเครื่อง · เก็บใน Cache Storage ครั้งต่อไปไม่ต้องโหลดซ้ำ
 * - ความดังผ่าน GainNode (iPhone ปรับ volume ของ <audio> ไม่ได้) · ปลดล็อกเสียงตอนผู้ใช้กดปุ่ม (นโยบาย Autoplay)
 * - เสียงบรรยากาศ: ตัวเล่น 2 ตัวสลับกัน + Crossfade แบบ equal-power ~4 วินาที → ไม่มีช่วงเงียบหรือกระตุก · พักแล้วเล่นต่อจากตำแหน่งเดิม */
const PR_MEDIA_CACHE = 'vocp-prayer-media-v1';
const prMedia = {}; // key → { st:'loading'|'ready'|'error', src, pct, err, dur, p }
function prMediaKey(u) { return prDriveId(u) || String(u || ''); }
function prMediaState(u) { return u ? prMedia[prMediaKey(u)] || null : null; }
function prB64Bytes(s) { const bin = atob(s), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
function prMediaLoad(u, onProg) {
    const k = prMediaKey(u); if (!k) return Promise.reject(new Error('ยังไม่ได้เลือกไฟล์เสียง'));
    const old = prMedia[k];
    if (old && old.st !== 'error') return old.p;
    const rec = prMedia[k] = { st: 'loading', pct: 0, src: '', err: '', dur: 0 };
    rec.p = (async () => {
        const id = prDriveId(u);
        if (!id) { rec.src = u; }
        else {
            const ck = 'https://vocp-media.invalid/prayer/' + id;
            let blob = null;
            try { const c = await caches.open(PR_MEDIA_CACHE); const r = await c.match(ck); if (r) blob = await r.blob(); } catch (e) { /* ไม่มี Cache Storage */ }
            if (!blob) {
                if (typeof lmsCall !== 'function') throw new Error('ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์');
                const chunks = []; let parts = 1, mime = 'audio/mpeg';
                for (let i = 0; i < parts; i++) {
                    const r = await lmsCall('lmsPrayerMedia', { fileId: id, part: i });
                    if (!r || !r.ok) throw new Error((r && r.error) || 'โหลดไฟล์เสียงไม่ได้');
                    parts = Math.max(1, Number(r.parts) || 1); mime = r.mimeType || mime;
                    chunks.push(prB64Bytes(r.data || ''));
                    rec.pct = Math.round((i + 1) / parts * 100); if (onProg) onProg(rec);
                }
                blob = new Blob(chunks, { type: mime });
                try { const c = await caches.open(PR_MEDIA_CACHE); await c.put(ck, new Response(blob, { headers: { 'Content-Type': mime } })); } catch (e) { /* เก็บแคชไม่ได้ก็เล่นต่อ */ }
            }
            rec.src = URL.createObjectURL(blob);
        }
        rec.dur = await prProbeDur(rec.src);
        rec.st = 'ready'; rec.pct = 100; if (onProg) onProg(rec);
        return rec.src;
    })().catch(e => { rec.st = 'error'; rec.err = (e && e.message) || 'โหลดไฟล์เสียงไม่ได้'; if (onProg) onProg(rec); throw e; });
    if (onProg) onProg(rec);
    return rec.p;
}
/** อ่านความยาวเสียง (และตรวจว่าเบราว์เซอร์เปิดไฟล์ได้จริง) */
function prProbeDur(src) {
    return new Promise((res, rej) => {
        const a = new Audio(); a.preload = 'metadata'; a.muted = true;
        const t = setTimeout(() => res(0), 15000);
        a.onloadedmetadata = () => { clearTimeout(t); res(isFinite(a.duration) ? a.duration : 0); };
        a.onerror = () => { clearTimeout(t); rej(new Error('ไฟล์เสียงเปิดไม่ได้ (ไฟล์เสียหายหรือเบราว์เซอร์ไม่รองรับรูปแบบนี้)')); };
        a.src = src;
    });
}
/* ── ช่องเสียง: <audio> → Gain ของตัวเอง → Gain หลักของประเภท (voice/ambient) → ลำโพง ── */
const prMaster = {};
function prGraphOk(src) { return /^(blob:|data:)/.test(src) || !/^https?:/i.test(src) || src.indexOf(location.origin + '/') === 0; }
function prOut(kind) {
    const ctx = prAudioCtx(); if (!ctx) return null;
    if (!prMaster[kind]) { const g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination); prMaster[kind] = g; }
    return prMaster[kind];
}
function prNewEl(src, kind) {
    const a = new Audio(); a.preload = 'auto'; a.src = src; a._g = null;
    const ctx = prGraphOk(src) ? prAudioCtx() : null;
    if (ctx) { try { const n = ctx.createMediaElementSource(a), g = ctx.createGain(); g.gain.value = kind === 'ambient' ? 0 : 1; n.connect(g).connect(prOut(kind)); a._g = g; } catch (e) { a._g = null; } }
    if (!a._g) a.volume = 0;
    return a;
}
function prRamp(param, to, sec) { const t = prCtx.currentTime; param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.linearRampToValueAtTime(to, t + Math.max(.02, sec)); }
/** ความดังรวมของประเภทเสียง: ผ่าน Gain หลัก (หรือ volume ของ element เมื่อเป็นไฟล์จากเว็บอื่น) */
function prLevel(kind, els, to, sec, after) {
    const wired = els.filter(a => a && a._g), plain = els.filter(a => a && !a._g);
    if (wired.length && prMaster[kind] && prCtx) prRamp(prMaster[kind].gain, to, sec);
    plain.forEach(a => prFadeEl(a, kind === 'ambient' && a !== prAm.els[prAm.cur] ? 0 : to, sec * 1000));
    clearTimeout(prLevel['t' + kind]);
    if (after) prLevel['t' + kind] = setTimeout(after, sec * 1000 + 60);
}
function prFadeEl(a, to, ms) {
    clearInterval(a._fade); const from = a.volume, t0 = Date.now();
    a._fade = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / Math.max(1, ms)); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k >= 1) clearInterval(a._fade); }, 50);
}
function prTargetVol(kind) { return (kind === 'voice' ? prP().volVoice : prP().volAmbient) / 100; }
function prMsgLine(kind, t) { const el = document.getElementById('pr-msg-' + kind); if (el) el.textContent = t || ''; }
function prItem(kind) {
    const cfg = prCfg(), p = prP(), list = kind === 'voice' ? cfg.voices : cfg.ambients;
    const id = kind === 'voice' ? p.voiceId : p.ambientId;
    return list.find(x => x.id === id) || prDef(list);
}
/* ── ปลดล็อกเสียงตอนผู้ใช้กดปุ่ม (iPhone/Safari ต้องเริ่มเล่นในจังหวะที่ผู้ใช้แตะ) ── */
let prSilentUrl = '';
function prSilent() {
    if (prSilentUrl) return prSilentUrl;
    const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, s) => [...s].forEach((c, i) => b[o + i] = c.charCodeAt(0));
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    return (prSilentUrl = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
}
function prUnlockEl(a) {
    if (!a || a._unlocked) return; a._unlocked = true;
    if (a.paused) { const p = a.play(); if (p) p.then(() => { if (!a._want) a.pause(); }).catch(() => { a._unlocked = false; }); }
}
function prUnlock() {
    prAudioCtx();
    const vs = prVoiceSrcNow(); prUnlockEl(prVoiceEl(vs || prSilent()));
    const as = prAmbSrcNow(); if (as) prAmbEls(as).forEach(prUnlockEl);
}

/* ── เสียงนำปฏิบัติ ── */
const prV = { el: null, src: '', preview: false };
function prVoiceSrcNow() { const it = prItem('voice'); const m = it && prMediaState(it.url); return m && m.st === 'ready' ? m.src : ''; }
function prVoiceEl(src) {
    if (prV.el && (prV.src === src || (!src && prV.el))) return prV.el;
    // ใช้ element เดิมต่อ (ปลดล็อกแล้ว) เมื่อเปลี่ยนไฟล์ที่เล่นผ่าน Web Audio ได้
    if (prV.el && prV.el._g && prGraphOk(src)) { prV.el.pause(); prV.el.src = src; prV.src = src; return prV.el; }
    if (prV.el) try { prV.el.pause(); } catch (e) { }
    const a = prNewEl(src, 'voice');
    a.addEventListener('ended', () => { if (a._isPreview) { prV.preview = false; prVoiceStat(); } });
    a.addEventListener('error', () => { if (a.src && a.src !== prSilentUrl && a._want) prVoiceErr('เล่นไฟล์เสียงนำไม่ได้ (ไฟล์เสียหายหรือรูปแบบไม่รองรับ)'); });
    prV.el = a; prV.src = src; return a;
}
function prVoiceErr(msg) {
    prV.preview = false; prVoiceStat();
    const t = '⚠️ ' + msg;
    prMsgLine('voice', t);
    if (prVoiceErr.last !== msg || Date.now() - (prVoiceErr.at || 0) > 8000) { prVoiceErr.last = msg; prVoiceErr.at = Date.now(); if (typeof showToast === 'function') showToast('เสียงนำปฏิบัติ: ' + msg, 'error'); }
}
function prMmss(sec) { sec = Math.round(sec || 0); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
/** สถานะไฟล์เสียงนำ: กำลังโหลด / พร้อม (ความยาว) / ผิดพลาด + ปุ่มทดลองฟัง */
function prVoiceStat() {
    const it = prItem('voice'), m = it && prMediaState(it.url), el = document.getElementById('pr-vstat'), btn = document.getElementById('pr-vprev');
    if (btn) btn.textContent = prV.preview ? '■ หยุด' : '▶ ทดลองฟัง';
    if (!el) return;
    let t = '';
    if (!it) t = '';
    else if (prIsYouTube(it.url)) t = 'เสียงจาก YouTube เปิดฟังในแท็บใหม่';
    else if (!m) t = 'ยังไม่ได้โหลด · กด ▶ ทดลองฟัง เพื่อตรวจเสียง';
    else if (m.st === 'loading') t = '⏳ กำลังโหลดเสียงนำ… ' + (m.pct ? m.pct + '%' : '');
    else if (m.st === 'error') t = '⚠️ ' + m.err;
    else t = '✓ พร้อมเล่น' + (m.dur ? ' · ความยาว ' + prMmss(m.dur) + ' นาที' : '');
    el.textContent = t; el.className = 'pr-vstat' + (m && m.st === 'error' ? ' err' : m && m.st === 'ready' ? ' ok' : '');
    const vl = document.getElementById('pr-vlen-info'); if (vl) vl.textContent = m && m.dur ? '(' + prMmss(m.dur) + ' นาที)' : '';
}
async function prVoicePlay(fromStart, preview) {
    const it = prItem('voice'); if (!it || !it.url) return;
    if (prIsYouTube(it.url)) { if (preview) window.open(it.url, '_blank', 'noopener'); return; }
    const want = () => preview ? prV.preview : (pm.phase === 'run' && prP().voiceOn);
    let src;
    try { src = await prMediaLoad(it.url, prVoiceStat); } catch (e) { return prVoiceErr(e.message || 'โหลดไฟล์เสียงไม่ได้'); }
    if (!want()) return;
    const a = prVoiceEl(src); a._want = true; a._isPreview = !!preview;
    if (fromStart) try { a.currentTime = 0; } catch (e) { }
    if (a._g && prMaster.voice) prMaster.voice.gain.value = 0;
    prAudioCtx();
    a.play().then(() => { prLevel('voice', [a], prTargetVol('voice'), .8); prMsgLine('voice', ''); prVoiceStat(); })
        .catch(e => { if (e && e.name === 'AbortError') return; a._want = false; prVoiceErr(e && e.name === 'NotAllowedError' ? 'เบราว์เซอร์ยังไม่อนุญาตให้เล่นเสียง — แตะปุ่ม "▶ ทดลองฟัง" หรือ "ทำต่อ" อีกครั้ง' : 'เล่นเสียงไม่ได้'); });
}
function prVoiceStop(reset, sec) {
    const a = prV.el; if (!a) return; a._want = false;
    prLevel('voice', [a], 0, sec == null ? .6 : sec, () => { if (!a._want) { a.pause(); if (reset) try { a.currentTime = 0; } catch (e) { } } });
}
window.prVoicePreview = function () {
    prUnlock();
    if (prV.preview) { prV.preview = false; prVoiceStop(true, .3); prVoiceStat(); return; }
    if (pm.phase === 'run' || pm.phase === 'prep') return showToast('ทดลองฟังได้ก่อนเริ่มภาวนา', 'info');
    prV.preview = true; prVoiceStat(); prVoicePlay(true, true);
};

/* ── เสียงบรรยากาศ: วนต่อเนื่องแบบ Crossfade ── */
const prAm = { els: [], cur: 0, src: '', on: false, xfading: false };
function prAmbSrcNow() { const it = prItem('ambient'); const m = it && prMediaState(it.url); return m && m.st === 'ready' ? m.src : (it && !prDriveId(it.url) && !prIsYouTube(it.url) ? it.url : ''); }
function prAmbEls(src) {
    if (prAm.src === src && prAm.els.length) return prAm.els;
    prAm.els.forEach(a => { try { a._want = false; a.pause(); } catch (e) { } });
    prAm.els = [0, 1].map(() => {
        const a = prNewEl(src, 'ambient');
        a.addEventListener('timeupdate', () => prAmbCheck(a));
        a.addEventListener('ended', () => { if (prAm.on && a === prAm.els[prAm.cur]) prAmbSwap(true); });
        a.addEventListener('error', () => { if (a._want) prMsgLine('ambient', '⚠️ เล่นเสียงบรรยากาศไม่ได้ โปรดตรวจไฟล์หรือลิงก์'); });
        return a;
    });
    prAm.src = src; prAm.cur = 0; prAm.xfading = false;
    if (prAm.els[0]._g) prAm.els[0]._g.gain.value = 1;
    return prAm.els;
}
function prAmbXf(a) { const d = a.duration; return isFinite(d) && d > 0 ? Math.min(4, Math.max(.6, d / 6)) : 4; }
function prAmbCheck(a) {
    if (!prAm.on || prAm.xfading || a !== prAm.els[prAm.cur]) return;
    const d = a.duration; if (!isFinite(d) || !d) return;
    if (d - a.currentTime <= prAmbXf(a)) prAmbSwap(false);
}
/** สลับไปตัวเล่นอีกตัว: ตัวใหม่เริ่มจากต้นไฟล์และค่อย ๆ ดังขึ้น ขณะตัวเดิมค่อย ๆ เบาลง (equal-power) */
function prAmbSwap(hard) {
    const A = prAm.els[prAm.cur], B = prAm.els[1 - prAm.cur]; if (!A || !B) return;
    const left = isFinite(A.duration) ? A.duration - A.currentTime : prAmbXf(A);
    const xf = hard ? .25 : Math.max(.25, Math.min(prAmbXf(A), left));
    prAm.xfading = true; prAm.cur = 1 - prAm.cur; prAm.swaps = (prAm.swaps || 0) + 1;
    try { B.currentTime = 0; } catch (e) { }
    B._want = true; A._want = false;
    if (A._g && B._g && prCtx) {
        const N = 48, up = new Float32Array(N), dn = new Float32Array(N);
        for (let i = 0; i < N; i++) { const x = i / (N - 1); up[i] = Math.sin(x * Math.PI / 2); dn[i] = Math.cos(x * Math.PI / 2); }
        const t = prCtx.currentTime + .02;
        [[A._g.gain, dn], [B._g.gain, up]].forEach(([g, c]) => { g.cancelScheduledValues(0); g.setValueAtTime(g.value, t - .01); g.setValueCurveAtTime(c, t, xf); });
    } else { const v = prTargetVol('ambient'); B.volume = 0; prFadeEl(B, v, xf * 1000); prFadeEl(A, 0, xf * 1000); }
    B.play().catch(() => { });
    setTimeout(() => { if (A !== prAm.els[prAm.cur]) { A.pause(); try { A.currentTime = 0; } catch (e) { } } prAm.xfading = false; }, xf * 1000 + 200);
}
async function prAmbPlay() {
    const it = prItem('ambient'); if (!prP().ambientOn || !it || !it.url || prIsYouTube(it.url)) return;
    let src; try { src = await prMediaLoad(it.url); } catch (e) { return prMsgLine('ambient', '⚠️ ' + (e.message || 'โหลดเสียงบรรยากาศไม่ได้')); }
    if (!(pm.phase === 'run' && prP().ambientOn)) return;
    const els = prAmbEls(src), a = els[prAm.cur]; prAm.on = true; a._want = true;
    if (a._g && !prAm.xfading) { a._g.gain.cancelScheduledValues(0); a._g.gain.value = 1; }
    prAudioCtx();
    a.play().then(() => { prLevel('ambient', els, prTargetVol('ambient'), 3.5); prMsgLine('ambient', ''); })
        .catch(e => { if (e && e.name !== 'AbortError') prMsgLine('ambient', '⚠️ เบราว์เซอร์ยังไม่อนุญาตให้เล่นเสียง — แตะ "ทำต่อ" อีกครั้ง'); });
    if (prAm.xfading) els[1 - prAm.cur].play().catch(() => { });
}
/** หยุด/พักเสียงบรรยากาศ: ค่อย ๆ เบาลงแล้วหยุด · reset=false เล่นต่อจากตำแหน่งเดิมได้ */
function prAmbStop(reset, sec) {
    const els = prAm.els; if (!els.length) return;
    prAm.on = false;
    prLevel('ambient', els, 0, sec == null ? 3.5 : sec, () => {
        if (prAm.on) return;
        els.forEach(a => { a._want = false; a.pause(); });
        if (reset) { els.forEach(a => { try { a.currentTime = 0; } catch (e) { } if (a._g) { a._g.gain.cancelScheduledValues(0); a._g.gain.value = 0; } }); prAm.cur = 0; prAm.xfading = false; if (els[0]._g) els[0]._g.gain.value = 1; }
    });
}
function prPlay(kind) { if (kind === 'voice') prVoicePlay(false, false); else prAmbPlay(); }
function prStop(kind, reset, ms) { if (kind === 'voice') prVoiceStop(reset, ms == null ? null : ms / 1000); else prAmbStop(reset, ms == null ? null : ms / 1000); }
function prStopAll(reset, ms) { prStop('voice', reset, ms); prStop('ambient', reset, ms); }
/** สถานะเสียงและตัวจับเวลา (อ่านอย่างเดียว · ใช้ตรวจปัญหาเสียง/ทดสอบ) */
window.prAudioStatus = function () {
    const g = k => prMaster[k] ? Math.round(prMaster[k].gain.value * 100) / 100 : null;
    return { phase: pm.phase, cue: pm.msg, ctx: prCtx ? prCtx.state : 'none', before: pm.before, acts: pm.acts, result: pm.result,
        voice: { playing: !!(prV.el && !prV.el.paused), t: prV.el ? Math.round(prV.el.currentTime * 10) / 10 : 0, gain: g('voice'), preview: prV.preview },
        ambient: { playing: prAm.els.filter(a => !a.paused).length, cur: prAm.cur, swaps: prAm.swaps || 0, t: prAm.els[prAm.cur] ? Math.round(prAm.els[prAm.cur].currentTime * 10) / 10 : 0, gain: g('ambient'), on: prAm.on } };
};
/** เครื่องวัดระดับเสียงบรรยากาศ (ใช้ทดสอบความต่อเนื่อง) · silent=true: ไม่ออกลำโพง วัดอย่างเดียว */
window.prAnalyser = function (silent) {
    const ctx = prAudioCtx(), out = prOut('ambient'); if (!ctx || !out) return null;
    if (!prAnalyser.n) { prAnalyser.n = ctx.createAnalyser(); prAnalyser.n.fftSize = 2048; out.connect(prAnalyser.n); }
    if (silent) { try { out.disconnect(ctx.destination); } catch (e) { } } else { try { out.connect(ctx.destination); } catch (e) { } }
    return prAnalyser.n;
};
/** โหลดเสียงไว้ล่วงหน้าเมื่อเปิดหน้าภาวนา (ให้พร้อมก่อนกดเริ่ม) */
function prPrefetch() {
    const p = prP(), v = prItem('voice'), am = prItem('ambient');
    if (p.voiceOn && v && v.url && !prIsYouTube(v.url)) prMediaLoad(v.url, prVoiceStat).catch(() => { });
    if (p.ambientOn && am && am.url && !prIsYouTube(am.url)) prMediaLoad(am.url).catch(() => { });
    prBellReady();
    prVoiceStat();
}

/* ═════════════════════════ จับเวลาภาวนา ═════════════════════════ */
// phase: idle → (เช็กใจก่อนภาวนา) → prep (ระฆัง 3 ครั้ง + ข้อความ วินาทีที่ 0/5/10) → run ⇄ paused (เริ่มจับเวลาจริงวินาทีที่ 15)
//        → ending (ระฆัง 1 ครั้ง + ข้อความ · ปล่อยเสียงกังวาน) → done (เช็กใจหลังภาวนา + สรุป) · เวลาเตรียมตัวไม่นับเป็นชั่วโมงปฏิบัติ
const pm = { phase: 'idle', total: 0, remaining: 0, endAt: 0, runStart: 0, pauseStart: 0, paused: 0, timers: [], msg: '', result: null, id: '', before: null };
function prMins() { const p = prP(), s = prCfg().settings; const m = Number(p.mins) || s.defaultMin || 10; return Math.max(1, Math.min(s.maxMin || 120, m)); }
/** ใช้เวลาตามความยาวเสียงนำปฏิบัติ (เมื่อเปิดตัวเลือกและโหลดเสียงแล้ว) */
function prVoiceLenSec() {
    const p = prP(); if (!p.voiceOn || !p.voiceLen) return 0;
    const it = prItem('voice'), m = it && prMediaState(it.url);
    return m && m.st === 'ready' && m.dur ? Math.min((prCfg().settings.maxMin || 120) * 60, Math.ceil(m.dur)) : 0;
}
function prTotalMs() { const v = prVoiceLenSec(); return v ? v * 1000 : prMins() * 60000; }
function prClear() { pm.timers.forEach(clearTimeout); pm.timers = []; }
function prShowMsg(t) {
    pm.msg = t || '';
    document.querySelectorAll('.pr-cue').forEach(el => {
        el.classList.remove('on');
        setTimeout(() => { el.textContent = pm.msg; if (pm.msg) el.classList.add('on'); }, pm.msg ? 450 : 0);
    });
}
/* ── เช็กใจก่อน/หลังภาวนา (แยกจากเช็กใจในห้องเรียน · ไม่แสดงใน Live Classroom · ไม่บังคับตอบ) ── */
const PR_STATES = ['สงบ', 'เบิกบาน', 'ผ่อนคลาย', 'เฉย ๆ', 'ฟุ้งซ่าน', 'ง่วงซึม', 'ไม่สบายใจ', 'โปร่งเบา', 'อื่น ๆ'];
function prStateChips(name, sel, other) {
    sel = sel || [];
    return `<div class="pr-states" role="group" aria-label="เลือกได้มากกว่า 1 รายการ">${PR_STATES.map(s => `<label class="pr-st"><input type="checkbox" name="${name}" value="${esc(s)}" ${sel.indexOf(s) >= 0 ? 'checked' : ''} onchange="prStOther('${name}')"><span>${esc(s)}</span></label>`).join('')}</div>
        <input type="text" class="pr-in pr-st-other" id="${name}-other" maxlength="80" placeholder="อื่น ๆ (โปรดระบุ)" value="${esc(other || '')}" ${sel.indexOf('อื่น ๆ') >= 0 ? '' : 'hidden'}>`;
}
window.prStOther = function (name) {
    const on = !!document.querySelector(`input[name="${name}"][value="อื่น ๆ"]:checked`), o = document.getElementById(name + '-other');
    if (o) { o.hidden = !on; if (on) o.focus(); }
};
function prReadStates(name) {
    const states = [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(x => x.value);
    const o = document.getElementById(name + '-other');
    return { states, other: states.indexOf('อื่น ๆ') >= 0 && o ? o.value.trim().slice(0, 80) : '' };
}
function prStatesText(x) {
    if (!x || !x.states || !x.states.length) return '';
    return x.states.map(s => s === 'อื่น ๆ' && x.other ? x.other : s).join(', ');
}
window.prStart = function () {
    if (pm.phase !== 'idle' && pm.phase !== 'done') return;
    prUnlock();
    if (prP().checkBefore === false) return prStartGo(null);
    // 18b11: กล่องเช็กใจใช้คลาส pr-chkdlg (เดิม pr-chk ชนกับป้ายติ๊กในหน้าจัดการ จนบังทั้งหน้าจอ)
    let el = document.getElementById('pr-chk');
    if (!el) { el = document.createElement('div'); el.id = 'pr-chk'; el.className = 'pr-room pr-chkdlg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pr-chk-h'); document.body.appendChild(el); }
    const b = pm.before || {};
    el.innerHTML = `<div class="pr-chk-in">
        <h2 class="pr-h" id="pr-chk-h">ก่อนภาวนา...กายและใจเป็นอย่างไร</h2>
        <p class="pr-muted">เลือกได้มากกว่า 1 รายการ · ไม่บังคับตอบ · เห็นเฉพาะท่าน</p>
        ${prStateChips('pr-b4', b.states, b.other)}
        <label class="pr-lbl pr-chk-l">ความรู้สึกเพิ่มเติม (ถ้ามี)<textarea class="pr-in" id="pr-b4-note" rows="2" maxlength="500">${esc(b.note || '')}</textarea></label>
        <div class="pr-ctl"><button type="button" class="pr-btn pr-main" onclick="prStartGo(true)">เริ่มภาวนา</button><button type="button" class="pr-btn" onclick="prStartGo(false)">ข้าม แล้วเริ่มเลย</button><button type="button" class="pr-btn pr-ghost" onclick="prChkClose()">ยกเลิก</button></div>
        <label class="pr-sw pr-small-sw"><input type="checkbox" ${prP().checkBefore === false ? 'checked' : ''} onchange="prSet('checkBefore',!this.checked)"><span class="pr-sw-ui" aria-hidden="true"></span><span>ครั้งต่อไปไม่ต้องถาม</span></label>
    </div>`;
    el.hidden = false;
    setTimeout(() => { const f = el.querySelector('input'); if (f) f.focus(); }, 30);
};
window.prChkClose = function () { const el = document.getElementById('pr-chk'); if (el) el.remove(); };
window.prStartGo = function (save) {
    prUnlock();
    if (save === true) { const r = prReadStates('pr-b4'), n = document.getElementById('pr-b4-note'); pm.before = { states: r.states, other: r.other, note: n ? n.value.trim().slice(0, 500) : '' }; }
    else if (save === false) pm.before = null;
    prChkClose();
    if (pm.phase !== 'idle' && pm.phase !== 'done') return;
    prClear(); prBellTryStop(); prV.preview = false; prVoiceStop(true, .1);
    const cfg = prCfg(), p = prP();
    pm.total = prTotalMs(); pm.remaining = pm.total; pm.paused = 0; pm.result = null; pm.id = 'MED-' + Date.now();
    pm.acts = prActsNow();
    pm.phase = 'prep'; pm.prepStart = Date.now();
    const n = prBellCount('start'), gap = (cfg.bell.gapSec || 5) * 1000, msgs = p.msgOn ? cfg.messages.start : [];
    const steps = Math.max(n, msgs.length);
    for (let i = 0; i < steps; i++) {
        pm.timers.push(setTimeout(() => { if (i < n) prBellStrike('start'); if (msgs[i]) prShowMsg(msgs[i]); }, i * gap));
    }
    const prep = steps ? steps * gap : 0;
    pm.timers.push(setTimeout(prRunBegin, prep));
    if (document.querySelector('.pr-done')) { try { sessionStorage.removeItem(prResKey()); } catch (e) { } renderApp(); }
    prUpdate(true);
};
function prRunBegin() {
    if (pm.phase !== 'prep') return;
    prShowMsg('');
    pm.phase = 'run'; pm.runStart = Date.now(); pm.endAt = Date.now() + pm.remaining;
    prVoicePlay(true, false); prAmbPlay();
    prUpdate(true);
}
window.prPause = function () {
    if (pm.phase !== 'run') return;
    pm.remaining = Math.max(0, pm.endAt - Date.now()); pm.pauseStart = Date.now(); pm.phase = 'paused';
    prVoiceStop(false, .3); prAmbStop(false, 1.5);
    prUpdate(true);
};
window.prResume = function () {
    if (pm.phase !== 'paused') return;
    prUnlock();
    pm.paused += Date.now() - pm.pauseStart; pm.endAt = Date.now() + pm.remaining; pm.phase = 'run';
    if (prP().voiceOn && prV.el && prV.src && !prV.el.ended) prVoicePlay(false, false);
    prAmbPlay();
    prUpdate(true);
};
/** จบการภาวนา (ครบเวลา หรือกด "สิ้นสุด") — เวลาจริงไม่รวมช่วงเตรียมตัว ช่วงหลังสิ้นสุด และเวลาพัก */
window.prFinish = function (early) {
    if (pm.phase === 'prep') { prReset(); return; }
    if (pm.phase !== 'run' && pm.phase !== 'paused') return;
    const now = Date.now();
    if (pm.phase === 'paused') pm.paused += now - pm.pauseStart;
    const net = Math.max(0, Math.min(pm.total, now - pm.runStart - pm.paused));
    pm.result = { id: pm.id, date: (typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10)), start: pm.runStart, end: now, netMs: net, pausedMs: pm.paused, planned: pm.total, early: !!early,
        acts: pm.acts || prActsNow(), before: pm.before, after: null };
    prKeepResult();
    pm.remaining = 0; pm.phase = 'ending'; prClear();
    prVoiceStop(true, 1.2); prAmbStop(true, 6);
    const cfg = prCfg(), p = prP(), gap = (cfg.bell.gapSec || 5) * 1000, n = prBellCount('end'), msgs = p.msgOn ? cfg.messages.end : [];
    for (let i = 0; i < n; i++) pm.timers.push(setTimeout(() => prBellStrike('end'), i * gap));
    msgs.forEach((m, i) => pm.timers.push(setTimeout(() => prShowMsg(m), 300 + i * 4500)));
    // ไม่ตัดหางเสียงระฆัง: ไปหน้าสรุปหลังข้อความครบ (เสียงระฆังยังกังวานต่อเอง)
    pm.timers.push(setTimeout(() => { prShowMsg(''); pm.phase = 'done'; prExitFocus(); prRerender(); }, Math.max(n ? (n - 1) * gap + 4000 : 1500, 300 + msgs.length * 4500)));
    prUpdate(true);
};
window.prReset = function () {
    prClear(); prStopAll(true, 400); prShowMsg('');
    pm.phase = 'idle'; pm.result = null; pm.remaining = prTotalMs(); pm.total = pm.remaining;
    prUpdate(true);
};
/* ผลการภาวนาล่าสุด: เก็บในแท็บนี้ (กลับมาจากแบบบันทึกแล้วยังอยู่) */
function prResKey() { return 'vocpPrayerLast:' + (currentSession ? currentSession.userId : ''); }
function prKeepResult() { try { if (pm.result) sessionStorage.setItem(prResKey(), JSON.stringify(pm.result)); } catch (e) { } }
function prRestoreResult() {
    if (pm.result || pm.phase !== 'idle') return;
    try { const r = JSON.parse(sessionStorage.getItem(prResKey()) || 'null'); if (r && r.id && Date.now() - r.end < 6 * 3600000) { pm.result = r; pm.phase = 'done'; pm.bloomShown = r.id; } } catch (e) { }
}
function prTick() {
    if (pm.phase === 'run') { pm.remaining = Math.max(0, pm.endAt - Date.now()); if (!pm.remaining) return prFinish(false); }
    prUpdate(false);
}
setInterval(prTick, 250);

function prFmt(ms) { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s % 60).padStart(2, '0'); }
function prRingHtml(big) {
    const r = 96, c = 2 * Math.PI * r, p = prP();
    return `<div class="pr-clock${big ? ' big' : ''} sz-${esc(p.clockSize || 'm')}${p.clockShow === false ? ' pr-off' : ''}" role="timer" aria-live="off">
        <svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="${r}" class="pr-ring-bg"/><circle cx="110" cy="110" r="${r}" class="pr-ring" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="0"/></svg>
        <div class="pr-time" data-pr-time><span></span></div>
        <div class="pr-sub" data-pr-sub></div></div>`;
}
/* 18b12.1: ขนาดตัวเลขคิดจากขนาดวงกลม (CSS container units) · เวลาแบบ 01:00:00 ใช้ตัวเล็กลงให้พอดีวง */
function prTimeSet(el, t) {
    const s = el.firstElementChild || el.appendChild(document.createElement('span'));
    if (s.textContent !== t) s.textContent = t;
    el.classList.toggle('is-long', t.length > 5);
}
/** อัปเดตเฉพาะตัวเลข วงแหวน และปุ่ม (ไม่ render ทั้งหน้า) */
function prUpdate(buttons) {
    const total = pm.phase === 'idle' ? prTotalMs() : pm.total || 1;
    const rem = pm.phase === 'idle' ? total : pm.phase === 'prep' ? total : pm.remaining;
    const frac = Math.max(0, Math.min(1, rem / total));
    document.querySelectorAll('.pr-ring').forEach(el => { const c = Number(el.getAttribute('stroke-dasharray')); el.setAttribute('stroke-dashoffset', (c * (1 - frac)).toFixed(1)); });
    const hide = prP().hideTime && pm.phase !== 'idle';
    document.querySelectorAll('[data-pr-time]').forEach(el => { prTimeSet(el, hide ? '' : prFmt(rem)); el.classList.toggle('pr-hidden', hide); });
    const sub = { idle: prVoiceLenSec() ? 'ตามความยาวเสียงนำ' : '', prep: 'เตรียมกายและใจ', run: '', paused: 'พักชั่วคราว', ending: 'ครบเวลาแล้ว', done: '' }[pm.phase] || '';
    document.querySelectorAll('[data-pr-sub]').forEach(el => { el.textContent = hide && pm.phase === 'run' ? 'กำลังภาวนา' : sub; });
    if (buttons) {
        document.querySelectorAll('[data-pr-ctl]').forEach(el => { el.innerHTML = prCtlHtml(el.dataset.prCtl === 'focus'); });
        const lock = pm.phase !== 'idle' && pm.phase !== 'done';
        document.querySelectorAll('[data-pr-lock]').forEach(el => { el.disabled = lock || (el.classList.contains('pr-dur') && !!prVoiceLenSec()); });
    }
}
function prCtlHtml(focus) {
    const b = (fn, label, cls) => `<button type="button" class="pr-btn ${cls || ''}" onclick="${fn}">${label}</button>`;
    let h = '';
    if (pm.phase === 'idle' || pm.phase === 'done') h = b('prStart()', '🪷 เริ่มภาวนา', 'pr-main pr-go');
    else if (pm.phase === 'prep') h = `<span class="pr-note">กำลังเตรียมกายและใจ…</span>` + b('prReset()', 'ยกเลิก');
    else if (pm.phase === 'run') h = b('prPause()', 'พัก', 'pr-main') + b('prFinish(true)', 'สิ้นสุด') + b('prReset()', 'ตั้งใหม่', 'pr-ghost');
    else if (pm.phase === 'paused') h = b('prResume()', 'ทำต่อ', 'pr-main') + b('prFinish(true)', 'สิ้นสุด') + b('prReset()', 'ตั้งใหม่', 'pr-ghost');
    else if (pm.phase === 'ending') h = `<span class="pr-note">ค่อย ๆ กลับมา…</span>`;
    if (focus) h += b('prExitFocus()', 'ออกจากเต็มจอ', 'pr-ghost');
    else if (pm.phase !== 'ending') h += b('prFocus()', '⛶ เต็มจอ', 'pr-ghost');
    return h;
}

/* ───────── ภาพบรรยากาศ ───────── */
function prScene() { const cfg = prCfg(), p = prP(); if (p.plain) return null; return cfg.scenes.find(x => x.id === p.sceneId) || prDef(cfg.scenes); }
function prSceneStyle(sc, which) {
    if (!sc) return 'background:linear-gradient(#fff6e2,#f3efdf 60%,#e6efe6)';
    const u = prImgSrc(which === 'focus' ? (sc.focusUrl || sc.url) : which === 'circle' ? (sc.circleUrl || sc.url) : sc.url);
    return `background-image:url('${esc(u)}');background-size:cover;background-position:center ${Number(sc.pos == null ? 50 : sc.pos)}%;filter:brightness(${(Number(sc.bright) || 100) / 100})`;
}

/* ═════════════════════════ หน้าห้องสวดมนต์และภาวนา ═════════════════════════ */
let prRendered = false;
function prRerender() { if (typeof currentTab !== 'undefined' && (currentTab === 'prayer' || currentTab === 'prayer_admin')) renderApp(); else prUpdate(true); }
window.prSub = function (s) { prP().sub = s; prSave(); renderApp(); window.scrollTo(0, 0); };

window.prRender = function () {
    prLoadFont();
    const p = prP(), sub = p.sub === 'med' || p.sub === 'media' ? p.sub : 'read';
    if (sub === 'med') prRestoreResult();
    setTimeout(prAfter, 0);
    return `<div class="pr-room pr-${sub}-mode">
        <div class="pr-head"><div class="pr-title"><b>VOCP</b> ห้องสวดมนต์และภาวนา</div>
            <div class="pr-tabs" role="tablist"><button type="button" role="tab" aria-selected="${sub === 'read'}" class="${sub === 'read' ? 'on' : ''}" onclick="prSub('read')">📖 สวดมนต์</button><button type="button" role="tab" aria-selected="${sub === 'med'}" class="${sub === 'med' ? 'on' : ''}" onclick="prSub('med')">🪷 ภาวนา</button><button type="button" role="tab" aria-selected="${sub === 'media'}" class="${sub === 'media' ? 'on' : ''}" onclick="prSub('media')">🎬 คลังสื่อ</button>
            ${isAdmin() ? `<button type="button" class="pr-admin-link" onclick="vpNav('prayer_admin')">⚙️ จัดการ</button>` : ''}</div></div>
        ${sub === 'read' ? prReadHtml() : sub === 'media' ? lazyTabHtml('prayer', 'medialib.js', 'mlRender', 'คลังสื่อการปฏิบัติ') : prMedHtml()}
    </div>`;
};

/* ───────── สวดมนต์: หนังสือแบบพลิกหน้า (18b9) ─────────
 * หน้าคู่บนจอกว้าง · หน้าเดียวบนมือถือ · สลับได้ · ขยาย 100–300% (จำค่าเมื่อพลิกหน้า) · Ctrl/Trackpad/Pinch zoom
 * · โหลดเฉพาะหน้าที่แสดงและหน้าถัดไป · โหมดนำสวดมนต์สำหรับแชร์หน้าจอ Zoom */
const PR_ZMIN = 1, PR_ZMAX = 3;
function prBook() { const cfg = prCfg(), p = prP(); return cfg.books.find(b => b.id === p.bookId) || prDef(cfg.books); }
function prPage(b) { const n = Number(prP().pages[b.id]) || ((b.shortcuts || [])[0] || {}).page || 1; return Math.max(1, Math.min(b.count || 1, n)); }
function prPageSrc(b, n) { return b.base + 'p' + String(n).padStart(3, '0') + '.' + (b.ext || 'png'); }
function prHiSrc(b, n) { return b.hiBase ? b.hiBase + 'p' + String(n).padStart(3, '0') + '.' + (b.hiExt || b.ext || 'png') : ''; }
function prZoomV() { return Math.max(PR_ZMIN, Math.min(PR_ZMAX, Number(prP().zoom) || 1)); }
/** หน้าคู่หรือหน้าเดียว: auto = หน้าคู่เมื่อพื้นที่กว้างพอ (≥ 900px และไม่ใช่จอแนวตั้งแคบ) */
function prIsDouble() {
    const m = prP().spread || 'auto';
    if (m === '1') return false; if (m === '2') return true;
    const w = (document.getElementById('pr-desk') || document.documentElement).clientWidth || window.innerWidth;
    return w >= 900 && window.innerWidth > window.innerHeight * 0.9;
}
/** หน้าที่แสดงพร้อมกัน: ปก (หน้า 1) แสดงเดี่ยว แล้วจับคู่ 2–3, 4–5, … */
function prSpread(b, n) {
    if (!prIsDouble() || n <= 1) return [n];
    const l = n % 2 === 0 ? n : n - 1;
    return l + 1 <= b.count ? [l, l + 1] : [l];
}
function prStep(dir) {
    const b = prBook(); if (!b) return 1;
    const sp = prSpread(b, prPage(b));
    if (!prIsDouble()) return sp[0] + dir;
    return dir > 0 ? sp[sp.length - 1] + 1 : Math.max(1, sp[0] - 2 >= 1 ? sp[0] - (sp[0] === 2 ? 1 : 2) : 1);
}
function prReadHtml() {
    const cfg = prCfg(), b = prBook(), p = prP();
    if (!b) return `<div class="pr-empty">ยังไม่มีหนังสือสวดมนต์ที่เผยแพร่</div>`;
    const bookSel = cfg.books.length > 1 ? `<select class="pr-sel pr-sel-s" onchange="prP().bookId=this.value;prSave();renderApp()" aria-label="เลือกหนังสือ">${cfg.books.map(x => `<option value="${esc(x.id)}" ${x.id === b.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>` : '';
    if (b.kind === 'link') {
        const did = prDriveId(b.url);
        return `<div class="pr-book-wrap">${bookSel}<h2 class="pr-h">${esc(b.title)}</h2>
            ${did ? `<iframe class="pr-frame" src="https://drive.google.com/file/d/${esc(did)}/preview" allow="fullscreen" loading="lazy" title="${esc(b.title)}"></iframe>` : ''}
            <p><a class="pr-btn pr-main" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">เปิดหนังสือในแท็บใหม่</a></p></div>`;
    }
    const n = prPage(b), sm = p.spread || 'auto';
    return `<div class="pr-book-wrap" id="pr-bookwrap">
        <div class="pr-btool" id="pr-btool">
            <nav class="pr-short" aria-label="ปุ่มลัด">${bookSel}${(b.shortcuts || []).map(s => `<button type="button" class="pr-chip" onclick="prGo(${s.page})">${esc(s.label)} <small>${s.page}</small></button>`).join('')}
                ${(b.chapters || []).length ? `<select class="pr-sel pr-sel-s" aria-label="เลือกบท" onchange="if(this.value)prGo(+this.value);this.value=''"><option value="">เลือกบท…</option>${b.chapters.map(s => `<option value="${s.page}">${esc(s.label)} (หน้า ${s.page})</option>`).join('')}</select>` : ''}</nav>
            <div class="pr-bar">
                <button type="button" class="pr-btn pr-bs" id="pr-prev" onclick="prGo(prStep(-1))" aria-label="หน้าก่อนหน้า">‹</button>
                <label class="pr-pg"><span class="pr-vh">หน้า</span><input id="pr-num" type="number" min="1" max="${b.count}" value="${n}" onchange="prGo(+this.value)" onkeydown="if(event.key==='Enter')this.blur()" aria-label="ไปหน้า"><span id="pr-pgr"></span> / ${b.count}</label>
                <button type="button" class="pr-btn pr-bs" id="pr-next" onclick="prGo(prStep(1))" aria-label="หน้าถัดไป">›</button>
                <span class="pr-sep"></span>
                <span class="pr-seg" role="group" aria-label="รูปแบบหน้า">${[['auto', 'อัตโนมัติ'], ['1', 'หน้าเดียว'], ['2', 'หน้าคู่']].map(([k, l]) => `<button type="button" class="pr-btn pr-bs ${sm === k ? 'on' : ''}" data-spread="${k}" onclick="prSpreadSet('${k}')">${l}</button>`).join('')}</span>
                <span class="pr-sep"></span>
                <button type="button" class="pr-btn pr-bs" aria-label="ย่อ" onclick="prZoom(-.25)">−</button>
                <button type="button" class="pr-btn pr-bs pr-zl" id="pr-zl" onclick="prZoomSet(1)" title="กลับ 100%">${Math.round(prZoomV() * 100)}%</button>
                <button type="button" class="pr-btn pr-bs" aria-label="ขยาย" onclick="prZoom(.25)">＋</button>
                <button type="button" class="pr-btn pr-bs" id="pr-fit" onclick="prP().wide=!prP().wide;prP().zoom=1;prSave();prSize()" title="เต็มความกว้าง / พอดีหน้า">↔<span class="pr-bt-txt"> ${p.wide ? 'พอดีหน้า' : 'เต็มความกว้าง'}</span></button>
                <button type="button" class="pr-btn pr-bs" id="pr-full" onclick="prBookFull(false)" title="เต็มจอ">⛶<span class="pr-bt-txt"> เต็มจอ</span></button>
                <button type="button" class="pr-btn pr-bs pr-leadbtn" onclick="prBookFull(true)" title="โหมดนำสวดมนต์ (สำหรับแชร์หน้าจอใน Zoom)">🎙️<span class="pr-bt-txt"> โหมดนำสวดมนต์</span></button>
                ${(b.shortcuts || []).length || (b.chapters || []).length ? `<select class="pr-sel pr-fsonly" aria-label="เลือกบทสวด" onchange="if(this.value)prGo(+this.value);this.value='';this.blur();var d=document.getElementById('pr-desk');if(d)d.focus({preventScroll:true})"><option value="">📖 เลือกบทสวด…</option>${(b.shortcuts || []).concat((b.chapters || []).filter(c => !(b.shortcuts || []).some(s => s.page === c.page && s.label === c.label))).map(s => `<option value="${s.page}">${esc(s.label)} (หน้า ${s.page})</option>`).join('')}</select>` : ''}
                <button type="button" class="pr-btn pr-bs pr-exitbtn" onclick="prBookExit()">✕ ออก</button>
            </div>
        </div>
        <div class="pr-desk" id="pr-desk" tabindex="0" aria-label="หนังสือสวดมนต์ ใช้ปุ่มลูกศรซ้ายขวาเพื่อพลิกหน้า Ctrl และเลื่อนเพื่อขยาย">
            <div class="pr-spread" id="pr-spread"></div>
        </div>
        <div class="pr-leadhint" id="pr-leadhint">← → พลิกหน้า · ＋ − ขยาย · Esc ออก</div>
        ${b.source || b.url ? `<p class="pr-src">${b.url ? `<a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.title)}</a>` : esc(b.title)}${b.source ? ' · ' + esc(b.source) : ''} · ครบ ${b.count} หน้า</p>` : ''}
    </div>`;
}
window.prCurPage = function () { const b = prBook(); return b ? prPage(b) : 1; };
window.prStep = prStep;
/** แสดงหน้าปัจจุบัน (หน้าเดียว/หน้าคู่) โดยสร้างเฉพาะ <img> ของหน้าที่แสดง */
let prLastP = 0, prFlipUntil = 0;
function prPaint(dir) {
    const b = prBook(), box = document.getElementById('pr-spread'); if (!b || !box) return;
    const n = prPage(b), sp = prSpread(b, n);
    box.querySelectorAll('.pr-leaf,.pr-fstatic,.pr-spine').forEach(e => e.remove());
    const br0 = box.getBoundingClientRect(), old = dir ? [...box.querySelectorAll('img.pr-pimg')].map(i => { const r = i.getBoundingClientRect(); return { src: i.currentSrc || i.src, l: r.left - br0.left, t: r.top - br0.top, w: r.width, h: r.height }; }) : [];
    box.className = 'pr-spread' + (sp.length === 2 ? ' two' : '') + (prIsDouble() && sp.length === 1 ? (n === 1 ? ' cover' : ' last') : '');
    box.innerHTML = sp.map(k => `<img class="pr-pimg" alt="หน้าที่ ${k}" src="${esc(prPageSrc(b, k))}" draggable="false" decoding="async"${prHiSrc(b, k) ? ` data-hi="${esc(prHiSrc(b, k))}"` : ''}>`).join('');
    const num = document.getElementById('pr-num'); if (num) num.value = sp[0];
    const r = document.getElementById('pr-pgr'); if (r) r.textContent = sp.length === 2 ? '–' + sp[1] : '';
    const pv = document.getElementById('pr-prev'), nx = document.getElementById('pr-next');
    if (pv) pv.disabled = sp[0] <= 1; if (nx) nx.disabled = sp[sp.length - 1] >= b.count;
    document.querySelectorAll('[data-spread]').forEach(x => x.classList.toggle('on', x.dataset.spread === (prP().spread || 'auto')));
    prSize();
    if (dir && box.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) prFlip(box, old, dir, Math.abs(sp[0] - (prLastP || sp[0])) > sp.length);
    prLastP = sp[0];
    prPreload(b, sp);
}
/** 18b12: พลิกหน้าแบบหนังสือ — แผ่นกระดาษหมุนรอบสันกลาง (หน้าคู่) หรือรอบขอบซ้าย (หน้าเดียว) · ข้ามหลายหน้า/รูปแบบต่างกัน = จางเข้า */
function prFlip(box, old, dir, jump) {
    const nw = [...box.querySelectorAll('img.pr-pimg')]; if (!old.length || !nw.length) return;
    const br = box.getBoundingClientRect(), now = nw.map(i => { const r = i.getBoundingClientRect(); return { src: i.src, l: r.left - br.left, t: r.top - br.top, w: r.width, h: r.height }; });
    const same = old.length === now.length && Math.abs(old[0].w - now[0].w) < 2;
    if (!same || jump) { box.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); return; }
    const pos = r => `left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px`;
    const fwd = dir > 0, two = old.length === 2, els = [];
    // แผ่นกระดาษ = กล่องที่มีภาพ + เงาไล่ระดับ (ใช้แค่ transform/opacity → ลื่นบนทุกเครื่อง)
    const sheet = (r, org, shadeDir, lift) => {
        const d = document.createElement('div'); d.className = 'pr-leaf' + (lift ? ' lift' : ''); d.style.cssText = pos(r) + (org ? `;transform-origin:${org} center` : '');
        d.innerHTML = `<img alt="" src="${esc(r.src)}">` + (shadeDir ? `<i class="pr-shade" style="background:linear-gradient(${shadeDir},#0000 0%,#0000 35%,#00000038 100%)"></i>` : '');
        box.appendChild(d); els.push(d); return d;
    };
    const spine = (r, side) => { const g = document.createElement('i'); g.className = 'pr-spine ' + side; g.style.cssText = pos(r); box.appendChild(g); els.push(g); return g; };
    // 18b12: พลิกแบบหนังสือ 2 มิติ — แผ่นยกขึ้น (เอียงเล็กน้อย + เงาไล่เข้าหาสัน) หดเข้าสัน แล้วกางออกอีกฝั่ง
    let A = null, B = null, S = null;
    const toR = fwd ? 'to left' : 'to right', toL = fwd ? 'to right' : 'to left';
    if (two) {
        sheet(old[fwd ? 0 : 1]);                                                      // หน้าเดิมฝั่งที่ยังไม่พลิก
        S = spine(now[fwd ? 1 : 0], fwd ? 'l' : 'r');                                 // เงาที่สันบนหน้าใหม่ที่เผยออก
        A = sheet(old[fwd ? 1 : 0], fwd ? 'left' : 'right', toR, 1);                  // แผ่นที่กำลังยก (ด้านหน้า)
        B = sheet(now[fwd ? 0 : 1], fwd ? 'right' : 'left', toL, 1);                  // ด้านหลังของแผ่น = หน้าใหม่ฝั่งตรงข้าม
        B.style.transform = 'scaleX(0)';
    } else if (fwd) { S = spine(now[0], 'l'); A = sheet(old[0], 'left', 'to left', 1); }
    else { sheet(old[0]); B = sheet(now[0], 'left', 'to left', 1); B.style.transform = 'scaleX(0)'; }
    const T = two ? 820 : 600, half = two ? T / 2 : T, ov = two ? 40 : 0;
    prFlipUntil = Date.now() + T + 400;
    const go = () => {
        if (!els.length || !els[0].isConnected) return;
        const sk = fwd ? -1 : 1;
        if (A) {
            A.animate([{ transform: 'skewY(0deg) scaleX(1)' }, { transform: `skewY(${2.2 * sk}deg) scaleX(.55)`, offset: .6 }, { transform: `skewY(${2.4 * sk}deg) scaleX(0)` }], { duration: half + ov, easing: 'cubic-bezier(.45,.05,.75,.55)', fill: 'forwards' });
            const sh = A.querySelector('.pr-shade'); if (sh) sh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: half + ov, easing: 'ease-in', fill: 'forwards' });
        }
        if (B) {
            B.animate([{ transform: `skewY(${-2.4 * sk}deg) scaleX(0)` }, { transform: `skewY(${-2 * sk}deg) scaleX(.5)`, offset: .4 }, { transform: 'skewY(0deg) scaleX(1)' }], { duration: half, delay: A ? half - ov : 0, easing: 'cubic-bezier(.25,.45,.35,1)', fill: 'both' });
            const sh = B.querySelector('.pr-shade'); if (sh) sh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: half, delay: A ? half - ov : 0, easing: 'ease-out', fill: 'both' });
        }
        if (S) S.animate([{ opacity: 0 }, { opacity: 1, offset: .45 }, { opacity: 0 }], { duration: T, easing: 'ease-in-out', fill: 'forwards' });
        setTimeout(() => els.forEach(e => e.remove()), T + 40);
    };
    setTimeout(() => els.forEach(e => e.remove()), 2600);
    // รอภาพหน้าใหม่พร้อมก่อน (ไม่เกิน 350ms) — ระหว่างนั้นภาพเดิมยังคลุมอยู่ จึงไม่กระพริบ
    Promise.race([Promise.all(nw.map(i => i.decode ? i.decode().catch(() => { }) : 0)), new Promise(r => setTimeout(r, 350))]).then(() => requestAnimationFrame ? requestAnimationFrame(go) : go());
    setTimeout(go0 => { if (els.length && els[0].isConnected && !(A || B).getAnimations().length) go(); }, 420); // แท็บพื้นหลังไม่เรียก rAF
}
window.prGo = function (i) {
    const b = prBook(); if (!b || b.kind === 'link') return;
    const old = prPage(b), n = Math.max(1, Math.min(b.count, Math.round(Number(i)) || old));
    prP().pages[b.id] = n; prSave();
    if (!document.getElementById('pr-spread')) return renderApp();
    const desk = document.getElementById('pr-desk'); if (desk) desk.scrollTo(0, 0);
    prPaint(n === old ? 0 : n > old ? 1 : -1);
};
/** โหลดล่วงหน้าเฉพาะหน้าถัดไป/ก่อนหน้า (ไม่โหลดทั้งเล่ม) */
function prPreload(b, sp) {
    const lo = sp[0], hi = sp[sp.length - 1], d = sp.length;
    const useHi = b.hiBase && document.querySelector('#pr-spread img.pr-pimg[data-up]');
    [hi + 1, hi + d, lo - 1, lo - d].forEach(k => { if (k >= 1 && k <= b.count && sp.indexOf(k) < 0) { const i = new Image(); i.src = prPageSrc(b, k); if (useHi) { const h = new Image(); h.src = prHiSrc(b, k); } } });
}
window.prSpreadSet = function (k) { prP().spread = k; prSave(); prPaint(0); };
window.prZoomSet = function (z, keep) {
    const desk = document.getElementById('pr-desk'), p = prP(), old = prZoomV();
    p.zoom = Math.round(Math.max(PR_ZMIN, Math.min(PR_ZMAX, z)) * 100) / 100;
    if (!keep) prSave();
    const rx = desk && desk.scrollWidth > desk.clientWidth ? (desk.scrollLeft + desk.clientWidth / 2) / desk.scrollWidth : .5;
    const ry = desk && desk.scrollHeight > desk.clientHeight ? (desk.scrollTop + desk.clientHeight / 2) / desk.scrollHeight : 0;
    prSize();
    if (desk && p.zoom !== old) { desk.scrollLeft = rx * desk.scrollWidth - desk.clientWidth / 2; desk.scrollTop = ry * desk.scrollHeight - (ry ? desk.clientHeight / 2 : 0); }
};
window.prZoom = function (d) { prZoomSet(prZoomV() + d); };
/** ใช้ภาพความละเอียดสูงเฉพาะเมื่อหน้าแสดงใหญ่กว่าภาพปกติ (ซูม เต็มจอ จอความละเอียดสูง) · ประหยัดเน็ตบนมือถือ */
function prUpHi(imgs, w) {
    const b = prBook(); if (!b || !b.hiBase) return;
    if (w * (window.devicePixelRatio || 1) <= (b.loW || 976) * 1.1) return;
    const swap = (img, hi) => { const wait = prFlipUntil - Date.now(); if (wait > 0) return setTimeout(() => swap(img, hi), wait + 30); if (img.isConnected) img.src = hi; }; // 18b12: ไม่สลับภาพคมชัดระหว่างพลิก (กันกระตุก)
    imgs.forEach(img => { const hi = img.dataset.hi; if (!hi || img.dataset.up) return; img.dataset.up = '1'; const t = new Image(); t.onload = () => (t.decode ? t.decode().catch(() => { }) : Promise.resolve()).then(() => swap(img, hi)); t.src = hi; });
}
window.prSize = function () {
    const desk = document.getElementById('pr-desk'), box = document.getElementById('pr-spread'); if (!desk || !box) return;
    const imgs = box.querySelectorAll('img.pr-pimg'); if (!imgs.length) return;
    const p = prP(), wrap = document.getElementById('pr-bookwrap'), full = wrap && wrap.classList.contains('pr-full');
    const per = box.classList.contains('two') ? 2 : 1, z = prZoomV();
    const top = desk.getBoundingClientRect().top;
    const h = full ? window.innerHeight - 8 : Math.max(380, window.innerHeight - Math.max(60, top) - 14);
    // มือถือแนวตั้ง (หน้าเดียว จอแคบ): พอดีความกว้างจอ อ่านง่ายกว่า · จอกว้าง: พอดีความสูง
    const fitW = per === 1 && desk.clientWidth < 600 && !full ? desk.clientWidth - 10 : Math.min((desk.clientWidth - 10) / per, (h - 8) * 0.7068);
    const w = (p.wide ? (desk.clientWidth - 10) / per : fitW) * z;
    imgs.forEach(img => { img.style.width = Math.floor(w) + 'px'; });
    prUpHi(imgs, w);
    desk.classList.toggle('zoomed', z > 1 || !!p.wide);
    const zl = document.getElementById('pr-zl'); if (zl) zl.textContent = Math.round(z * 100) + '%';
    const fit = document.querySelector('#pr-fit .pr-bt-txt'); if (fit) fit.textContent = ' ' + (p.wide ? 'พอดีหน้า' : 'เต็มความกว้าง');
};
/* เต็มจอ / โหมดนำสวดมนต์: ซ่อนเมนูและสิ่งรบกวน · ใช้ได้แม้เบราว์เซอร์ไม่รองรับ Fullscreen API (iPhone) */
let prBookIdle = 0;
window.prBookFull = async function (lead) {
    const wrap = document.getElementById('pr-bookwrap'); if (!wrap) return;
    if (wrap.classList.contains('pr-full') && !!lead === wrap.classList.contains('pr-lead')) return prBookExit();
    wrap.classList.add('pr-full'); wrap.classList.toggle('pr-lead', !!lead); document.body.classList.add('pr-book-open');
    if (lead && !prP().spread) { /* โหมดนำ: หน้าคู่อัตโนมัติเมื่อจอกว้าง */ }
    try { if (!document.fullscreenElement && wrap.requestFullscreen) await wrap.requestFullscreen(); } catch (e) { /* ใช้แบบเต็มหน้าต่างแทน */ }
    prBookWake(); prPaint(0);
    const d = document.getElementById('pr-desk'); if (d) d.focus({ preventScroll: true });
    if (lead) { const hnt = document.getElementById('pr-leadhint'); if (hnt) { hnt.classList.add('on'); setTimeout(() => hnt.classList.remove('on'), 3500); } }
};
window.prBookExit = function (fromFs) {
    const wrap = document.getElementById('pr-bookwrap');
    if (wrap) wrap.classList.remove('pr-full', 'pr-lead', 'pr-idle');
    document.body.classList.remove('pr-book-open');
    if (!fromFs && document.fullscreenElement) document.exitFullscreen().catch(() => { });
    setTimeout(() => prPaint(0), 60);
};
function prBookWake() {
    const wrap = document.getElementById('pr-bookwrap'); if (!wrap || !wrap.classList.contains('pr-full')) return;
    wrap.classList.remove('pr-idle'); clearTimeout(prBookIdle);
    // 18b11: ไม่ซ่อนแถบควบคุมขณะกำลังเลือกบทหรือพิมพ์เลขหน้า
    const t = wrap.classList.contains('pr-lead') ? 2200 : 3500;
    const idle = () => { if (wrap.querySelector('.pr-btool select:focus, .pr-btool input:focus')) { prBookIdle = setTimeout(idle, 1500); return; } wrap.classList.add('pr-idle'); };
    prBookIdle = setTimeout(idle, t);
}
['mousemove', 'touchstart'].forEach(ev => document.addEventListener(ev, e => { if (e.target.closest && e.target.closest('#pr-bookwrap')) prBookWake(); }, { passive: true }));
document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) { const w = document.getElementById('pr-bookwrap'); if (w && w.classList.contains('pr-full')) prBookExit(true); }
    setTimeout(() => { window.prSize && window.prSize(); }, 60);
    if (!document.fullscreenElement && prFocusOn) prExitFocus(true);
});
let prRsT = 0;
window.addEventListener('resize', () => { clearTimeout(prRsT); prRsT = setTimeout(() => { if (document.getElementById('pr-spread')) prPaint(0); }, 120); });
document.addEventListener('keydown', e => {
    if (typeof currentTab === 'undefined' || currentTab !== 'prayer' || prP().sub === 'med') return;
    if (!document.getElementById('pr-desk') || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && document.body.classList.contains('pr-book-open'))) { e.preventDefault(); prGo(prStep(1)); prBookWake(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); prGo(prStep(-1)); prBookWake(); }
    else if ((k === '+' || k === '=') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); prZoom(.25); }
    else if (k === '-' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); prZoom(-.25); }
    else if (k === 'Escape' && document.body.classList.contains('pr-book-open')) prBookExit();
});
/* ขยายด้วย Ctrl + ล้อเมาส์ / Trackpad pinch (Chrome, Edge, Firefox ส่งเป็น ctrl+wheel · Safari ส่ง gesture) */
document.addEventListener('wheel', e => {
    if (!e.ctrlKey || !e.target.closest || !e.target.closest('#pr-desk')) return;
    e.preventDefault(); const dy = Math.max(-25, Math.min(25, e.deltaMode ? e.deltaY * 16 : e.deltaY)); prZoomSet(prZoomV() * Math.exp(-dy * 0.01), true); // ล้อเมาส์ 1 คลิก ≈ 25% · Trackpad ละเอียดกว่า clearTimeout(prZoomSet.t); prZoomSet.t = setTimeout(prSave, 400);
}, { passive: false });
let prGest = 0;
document.addEventListener('gesturestart', e => { if (e.target.closest && e.target.closest('#pr-desk')) { e.preventDefault(); prGest = prZoomV(); } });
document.addEventListener('gesturechange', e => { if (prGest) { e.preventDefault(); prZoomSet(prGest * e.scale, true); } });
document.addEventListener('gestureend', e => { if (prGest) { e.preventDefault(); prGest = 0; prSave(); } });
/* นิ้ว: ปัด = พลิกหน้า (เมื่อไม่ได้ขยาย) · สองนิ้ว = ขยาย/ย่อ */
let prTouch = null, prPinch = null;
const prDist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
document.addEventListener('touchstart', e => {
    if (!(e.target.closest && e.target.closest('#pr-desk'))) { prTouch = prPinch = null; return; }
    if (e.touches.length === 2) { prPinch = { d: prDist(e.touches), z: prZoomV() }; prTouch = null; }
    else if (e.touches.length === 1) prTouch = [e.touches[0].clientX, e.touches[0].clientY];
}, { passive: true });
document.addEventListener('touchmove', e => {
    if (!prPinch || e.touches.length !== 2) return;
    e.preventDefault(); prZoomSet(prPinch.z * prDist(e.touches) / prPinch.d, true);
}, { passive: false });
document.addEventListener('touchend', e => {
    if (prPinch) { if (e.touches.length < 2) { prPinch = null; prSave(); } return; }
    if (!prTouch || prZoomV() > 1 || prP().wide) { prTouch = null; return; }
    const t = e.changedTouches[0], dx = prTouch[0] - t.clientX, dy = prTouch[1] - t.clientY; prTouch = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) prGo(prStep(Math.sign(dx)));
}, { passive: true });

/* ───────── ภาวนา (18b9: Desktop 2 คอลัมน์ ซ้าย 65% ภาพ+นาฬิกา · ขวา 35% ตั้งค่า · มือถือเรียงแนวตั้ง) ───────── */
function prToggle(key, label, extra) {
    return `<label class="pr-sw"><input type="checkbox" ${prP()[key] ? 'checked' : ''} onchange="prSet('${key}',this.checked)"><span class="pr-sw-ui" aria-hidden="true"></span><span>${label}</span>${extra || ''}</label>`;
}
function prRange(key, label) { return `<input type="range" min="0" max="100" value="${Number(prP()[key])}" aria-label="${label}" oninput="prSet('${key}',+this.value,true)" class="pr-range">`; }
window.prSet = function (k, v, live) {
    const p = prP(); p[k] = v; prSave();
    if (k === 'volVoice' || k === 'volAmbient') {
        const kind = k === 'volVoice' ? 'voice' : 'ambient', els = kind === 'voice' ? [prV.el] : prAm.els, playing = els.some(a => a && !a.paused && a._want);
        if (playing) prLevel(kind, els, v / 100, .15);
    }
    if (k === 'volBell') prSetBellVol();
    if (k === 'bellStart' || k === 'msgOn') { const h = document.getElementById('pr-prephint'); if (h) h.textContent = prPrepHint(); }
    if ((k === 'voiceOn' || k === 'ambientOn') && pm.phase === 'run') { prUnlock(); const kind = k === 'voiceOn' ? 'voice' : 'ambient'; v ? prPlay(kind) : prStop(kind, false); }
    if (k === 'voiceOn' && v) prPrefetch();
    if (k === 'hideTime') prUpdate(false);
    if (k === 'voiceLen' || k === 'voiceOn') { if (pm.phase === 'idle' || pm.phase === 'done') { pm.total = prTotalMs(); } prUpdate(true); }
    if (k === 'clockShow' || k === 'clockSize' || k === 'clockPos') prClockApply();
    if (!live && (k === 'mins')) { if (pm.phase === 'idle' || pm.phase === 'done') { pm.phase = 'idle'; prUpdate(true); } }
};
/** ขนาด/ตำแหน่ง/ซ่อน-แสดงนาฬิกา โดยไม่ render ทั้งหน้า */
function prClockApply() {
    const p = prP();
    document.querySelectorAll('.pr-clock').forEach(el => { el.classList.remove('sz-s', 'sz-m', 'sz-l'); el.classList.add('sz-' + (p.clockSize || 'm')); el.classList.toggle('pr-off', p.clockShow === false); });
    document.querySelectorAll('.pr-stage').forEach(el => { el.classList.remove('pos-center', 'pos-top', 'pos-bottom'); el.classList.add('pos-' + (p.clockPos || 'center')); });
    document.querySelectorAll('[data-pr-opt]').forEach(b => { const [k, v] = b.dataset.prOpt.split(':'); b.classList.toggle('on', String(p[k] || (k === 'clockSize' ? 'm' : 'center')) === v); });
}
window.prPickSound = function (kind, id) {
    const p = prP(); if (kind === 'voice') p.voiceId = id; else p.ambientId = id; prSave();
    prMsgLine(kind, '');
    const it = prItem(kind);
    const ext = document.getElementById('pr-ext-' + kind);
    if (ext) { ext.hidden = !(it && prIsYouTube(it.url)); if (it) ext.href = it.url; }
    if (kind === 'voice') { if (prV.preview) { prV.preview = false; prVoiceStop(true, .2); } prPrefetch(); prUpdate(true); }
    if (pm.phase === 'run') { prUnlock(); if (kind === 'voice') { prVoiceStop(true, .2); setTimeout(() => prVoicePlay(true, false), 250); } else { prAmbStop(true, .8); setTimeout(prAmbPlay, 900); } }
};
window.prMinsPick = function (m) {
    const s = prCfg().settings; m = Math.round(Number(m));
    if (!(m >= 1 && m <= (s.maxMin || 120))) return showToast(`กำหนดเวลาได้ 1–${s.maxMin || 120} นาที`, 'error');
    prP().mins = m; prSave();
    if (pm.phase === 'idle' || pm.phase === 'done') { pm.phase = 'idle'; pm.result = null; }
    document.querySelectorAll('.pr-dur').forEach(b => b.classList.toggle('on', Number(b.dataset.m) === m));
    prUpdate(true);
};
/* ── ประเภทการปฏิบัติ (ตรงกับ 3.2 รูปแบบการปฏิบัติ ในแบบบันทึกส่วนที่ 3) ── */
const PR_ACTS = [['chant', 'สวดมนต์'], ['walk', 'เดินจงกรม'], ['sit', 'นั่งสมาธิ'], ['life', 'เจริญสติในชีวิตประจำวัน'], ['other', 'อื่น ๆ']];
function prActsNow() { const p = prP(), a = Array.isArray(p.acts) && p.acts.length ? p.acts.filter(k => PR_ACTS.some(x => x[0] === k)) : ['sit']; return { list: a.length ? a : ['sit'], other: a.indexOf('other') >= 0 ? String(p.actOther || '').slice(0, 80) : '' }; }
window.prActToggle = function (k, on) {
    const p = prP(); let a = prActsNow().list.slice();
    a = on ? Array.from(new Set(a.concat(k))) : a.filter(x => x !== k);
    p.acts = a; prSave();
    const o = document.getElementById('pr-act-other'); if (o) { o.hidden = a.indexOf('other') < 0; if (k === 'other' && on) o.focus(); }
};
function prActsHtml() {
    const a = prActsNow();
    return `<div class="pr-acts" role="group" aria-label="ประเภทการปฏิบัติ">${PR_ACTS.map(([k, l]) => `<label class="pr-st"><input type="checkbox" ${a.list.indexOf(k) >= 0 ? 'checked' : ''} data-pr-lock onchange="prActToggle('${k}',this.checked)"><span>${l}</span></label>`).join('')}</div>
        <input type="text" id="pr-act-other" class="pr-in pr-st-other" maxlength="80" placeholder="อื่น ๆ (โปรดระบุ)" value="${esc(prP().actOther || '')}" oninput="prP().actOther=this.value;prSave()" ${a.list.indexOf('other') >= 0 ? '' : 'hidden'}>`;
}
function prActsText(x) { return (x && x.list || []).map(k => k === 'other' ? (x.other || 'อื่น ๆ') : (PR_ACTS.find(a => a[0] === k) || [k, k])[1]).join(', '); }
function prOptBtns(key, opts, def) {
    const cur = String(prP()[key] || def);
    return `<span class="pr-seg">${opts.map(([v, l]) => `<button type="button" class="pr-btn pr-bs ${cur === v ? 'on' : ''}" data-pr-opt="${key}:${v}" onclick="prSet('${key}','${v}')">${l}</button>`).join('')}</span>`;
}
function prMedHtml() {
    const cfg = prCfg(), p = prP(), s = cfg.settings, sc = prScene();
    if (pm.phase === 'done' && pm.result) return prDoneHtml();
    const voice = prItem('voice'), amb = prItem('ambient'), mins = prMins(), vlen = prVoiceLenSec();
    const brand = s.headLines.map((t, i) => i === 0 ? `<strong>${esc(t)}</strong>` : `<span>${esc(t)}</span>`).join(' · ');
    const lr = prPresRoom() !== 'prayer' && typeof vpPresData === 'function' ? (vpPresData() || {}).meta : null;
    return `<section class="pr-med2">
        ${prPresRoom() !== 'prayer' ? `<div class="pr-liveroom" role="status">🪷 กำลังภาวนาร่วมกับห้องเรียน${lr && lr.title ? ' · ' + esc(lr.title) : ''} <button type="button" class="pr-btn pr-bs" onclick="prPresLeaveLive()">กลับห้องภาวนาทั่วไป</button></div>` : ''}
        <div class="pr-mgrid">
            <div class="pr-mleft">
                <div class="pr-mscene" style="${prSceneStyle(sc, 'focus')}">
                    <div class="pr-stage pos-${esc(p.clockPos || 'center')}">${prRingHtml(false)}<div class="pr-cue" aria-live="polite">${esc(pm.msg)}</div></div>
                    <button type="button" class="pr-scene-btn" onclick="prGallery()" title="เลือกพื้นที่พักใจ">🏞️ เปลี่ยนภาพ</button>
                </div>
                <p class="pr-tag">${s.linkUrl ? `<a class="pr-brand1" href="${esc(s.linkUrl)}" target="_blank" rel="noopener noreferrer">${brand}</a>` : brand} — “${esc(s.tagline)}”</p>
            </div>
            <div class="pr-mright">
                <div class="pr-ctl pr-ctl-top" data-pr-ctl="main">${prCtlHtml(false)}</div>
                <label class="pr-sw pr-presanon"><input type="checkbox" id="pr-presanon" ${p.presAnon ? 'checked' : ''} onchange="prP().presAnon=this.checked;prSave()"><span class="pr-sw-ui" aria-hidden="true"></span><span>🙈 ไม่เปิดเผยตัวตน <small class="pr-muted">· นับจำนวน ไม่แสดงชื่อ/รูป</small></span></label>
                <div class="pr-card">
                    <div class="pr-lbl">ประเภทการปฏิบัติ</div>
                    ${prActsHtml()}
                    <div class="pr-lbl">ระยะเวลา ${vlen ? `<span class="pr-muted">· ใช้ตามความยาวเสียงนำ ${prMmss(vlen)} นาที</span>` : ''}</div>
                    <div class="pr-durs" role="group" aria-label="เลือกเวลา">${s.durations.map(m => `<button type="button" class="pr-dur ${m === mins ? 'on' : ''}" data-m="${m}" data-pr-lock onclick="prMinsPick(${m})">${m}</button>`).join('')}
                        <label class="pr-custom"><input type="number" min="1" max="${s.maxMin}" value="${mins}" data-pr-lock onchange="prMinsPick(this.value)" aria-label="กำหนดเวลาเอง (นาที)"> นาที</label></div>
                </div>
                <details class="pr-card pr-fold" ${p.foldSound === false ? '' : 'open'} ontoggle="prP().foldSound=this.open;prSave()">
                    <summary>🔊 เสียง</summary>
                    <div class="pr-row">${prToggle('voiceOn', 'เสียงนำปฏิบัติ')}</div>
                    ${cfg.voices.length ? `<select class="pr-sel" aria-label="เลือกเสียงนำปฏิบัติ" onchange="prPickSound('voice',this.value)">${cfg.voices.map(x => `<option value="${esc(x.id)}" ${voice && x.id === voice.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>
                    <div class="pr-row pr-vrow"><button type="button" class="pr-btn pr-bs" id="pr-vprev" onclick="prVoicePreview()">▶ ทดลองฟัง</button><span class="pr-vstat" id="pr-vstat" aria-live="polite"></span></div>
                    ${prToggle('voiceLen', 'ใช้เวลาตามความยาวเสียงนำ', ' <span class="pr-muted" id="pr-vlen-info"></span>')}` : `<div class="pr-muted">ยังไม่มีเสียงนำปฏิบัติ (ผู้ดูแลระบบเพิ่มได้)</div>`}
                    ${prRange('volVoice', 'ระดับเสียงนำปฏิบัติ')}
                    <a id="pr-ext-voice" class="pr-link" target="_blank" rel="noopener noreferrer" ${voice && prIsYouTube(voice.url) ? `href="${esc(voice.url)}"` : 'hidden'}>เปิดฟังเสียงนำจาก YouTube ในแท็บใหม่</a>
                    <div class="pr-muted" id="pr-msg-voice" aria-live="polite"></div>
                    <hr>
                    <div class="pr-row">${prToggle('ambientOn', 'เสียงบรรยากาศ')}</div>
                    ${cfg.ambients.length ? `<select class="pr-sel" aria-label="เลือกเสียงบรรยากาศ" onchange="prPickSound('ambient',this.value)">${cfg.ambients.map(x => `<option value="${esc(x.id)}" ${amb && x.id === amb.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>` : `<div class="pr-muted">ยังไม่มีเสียงบรรยากาศ</div>`}
                    ${prRange('volAmbient', 'ระดับเสียงบรรยากาศ')}
                    <div class="pr-muted" id="pr-msg-ambient" aria-live="polite"></div>
                    <hr>
                    ${prBellPanelHtml()}
                </details>
                <details class="pr-card pr-fold" ${p.foldView ? 'open' : ''} ontoggle="prP().foldView=this.open;prSave()">
                    <summary>⏱️ นาฬิกาและข้อความ</summary>
                    <div class="pr-row">${prToggle('clockShow', 'แสดงนาฬิกา')}${prToggle('hideTime', 'ซ่อนตัวเลขเวลา')}</div>
                    <div class="pr-row"><span class="pr-lbl">ขนาด</span>${prOptBtns('clockSize', [['s', 'เล็ก'], ['m', 'กลาง'], ['l', 'ใหญ่']], 'm')}</div>
                    <div class="pr-row"><span class="pr-lbl">ตำแหน่ง</span>${prOptBtns('clockPos', [['top', 'บน'], ['center', 'กลาง'], ['bottom', 'ล่าง']], 'center')}</div>
                    <div class="pr-row">${prToggle('msgOn', 'ข้อความเกื้อกูลใจ')}</div>
                    <div class="pr-row"><label class="pr-sw"><input type="checkbox" ${p.checkBefore === false ? '' : 'checked'} onchange="prSet('checkBefore',this.checked)"><span class="pr-sw-ui" aria-hidden="true"></span><span>เช็กใจก่อนภาวนา</span></label></div>
                </details>
                <p class="pr-muted" id="pr-prephint">${prPrepHint()}</p>
            </div>
        </div>
    </section>`;
}
/* 18b12.1: ปุ่มบันทึกเห็นเสมอหลังภาวนา (แถบติดขอบล่างจอ ไม่ต้องเลื่อนหา) · ถ้ายังบันทึกไม่ได้ ให้บอกเหตุผลแทนการซ่อนปุ่ม */
function prSaveBarHtml(netMin, saved) {
    const btn = (dis) => `<button type="button" class="pr-btn pr-main pr-savebtn" ${dis ? 'disabled' : 'onclick="prToRecord()"'}>📝 บันทึกการปฏิบัติธรรมในชีวิตประจำวัน</button>`;
    let h;
    if (!isStudent()) h = btn(true) + '<p class="pr-muted">ปุ่มนี้ใช้ได้เมื่อเข้าสู่ระบบด้วยบัญชีนักศึกษา — แบบบันทึกปฏิบัติธรรมเป็นของนักศึกษาแต่ละท่าน</p>';
    else if (netMin < 1) h = btn(true) + '<p class="pr-muted">ภาวนาครบ 1 นาทีขึ้นไป จึงจะบันทึกได้</p>';
    else if (saved) h = '<span class="pr-ok">✓ ส่งข้อมูลไปที่แบบบันทึกแล้ว</span><button type="button" class="pr-btn" onclick="prToRecord(true)">เปิดแบบบันทึกอีกครั้ง</button>';
    else h = btn(false);
    return `<div class="pr-savebar" role="group" aria-label="บันทึกการภาวนา">${h}</div>`;
}
function prDoneHtml() {
    const r = pm.result, cfg = prCfg(), netMin = Math.floor(r.netMs / 60000), netSec = Math.floor(r.netMs / 1000) % 60;
    const t = d => new Date(d).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
    const saved = prSavedMed(r.id);
    const anim = pm.bloomShown !== r.id; pm.bloomShown = r.id; // ภาพบัวบานเล่นครั้งเดียวต่อการภาวนาหนึ่งครั้ง
    const a = r.after || {}, b4 = prStatesText(r.before);
    return `<section class="pr-med pr-done${anim ? ' pr-anim' : ''}">
        <div class="pr-tree" role="img" aria-label="ดอกบัวกำลังเบ่งบาน"><span class="pr-bud"></span><span class="pr-bloom"></span></div>
        ${cfg.messages.thanks.map((m, i) => i === 0 ? `<h2 class="pr-h">${esc(m)}</h2>` : `<p class="pr-thanks">${esc(m)}</p>`).join('')}
        <div class="pr-card pr-sum">
            <div><span>วันที่</span><b>${typeof formatThaiDate === 'function' ? formatThaiDate(r.date) : r.date}</b></div>
            <div><span>เวลาเริ่ม – สิ้นสุด</span><b>${t(r.start)} – ${t(r.end)}</b></div>
            <div><span>ปฏิบัติจริง (หักเวลาพัก)</span><b>${netMin} นาที ${netSec} วินาที</b></div>
            ${r.pausedMs >= 1000 ? `<div><span>เวลาพัก</span><b>${Math.round(r.pausedMs / 60000)} นาที</b></div>` : ''}
            <div><span>ประเภทการปฏิบัติ</span><b>${esc(prActsText(r.acts) || '—')}</b></div>
        </div>
        <div class="pr-card pr-after">
            <h3 class="pr-h3">หลังภาวนา...กายและใจเป็นอย่างไร</h3>
            <p class="pr-muted">เลือกได้มากกว่า 1 รายการ · ไม่บังคับตอบ · เห็นเฉพาะท่าน</p>
            ${prStateChips('pr-af', a.states, a.other)}
            <label class="pr-lbl pr-chk-l">สภาวะระหว่างปฏิบัติ<textarea class="pr-in" id="pr-af-during" rows="2" maxlength="1000" oninput="prAfterSave()">${esc(a.during || '')}</textarea></label>
            <label class="pr-lbl pr-chk-l">สภาวะหลังปฏิบัติ<textarea class="pr-in" id="pr-af-after" rows="2" maxlength="1000" oninput="prAfterSave()">${esc(a.afterText || '')}</textarea></label>
            <label class="pr-lbl pr-chk-l">สิ่งที่ได้เรียนรู้จากการภาวนา<textarea class="pr-in" id="pr-af-learn" rows="2" maxlength="1000" oninput="prAfterSave()">${esc(a.learn || '')}</textarea></label>
            <div class="pr-cmp" id="pr-cmp">${prCmpHtml(r)}</div>
        </div>
        ${prSaveBarHtml(netMin, saved)}
        <div class="pr-ctl">
            <button type="button" class="pr-btn" onclick="prAgain()">ภาวนาอีกครั้ง</button>
            <button type="button" class="pr-btn" onclick="prBack()">กลับสู่ห้องภาวนา</button>
        </div>
        ${isStudent() ? '<p class="pr-muted">ระบบไม่นับชั่วโมงจากการเปิดตัวจับเวลา — ชั่วโมงจะนับเมื่อท่านตรวจและกดบันทึกในแบบบันทึกการปฏิบัติธรรมประจำวัน (เมนู 6 ส่วนที่ 3) เท่านั้น</p>' : ''}
    </section>`;
}
/** แสดงสภาวะก่อนและหลังเคียงกัน (ไม่ตัดสินว่าดีขึ้นหรือแย่ลง) */
function prCmpHtml(r) {
    const b4 = prStatesText(r.before), af = prStatesText(r.after);
    if (!b4 && !af) return '';
    return `<div class="pr-cmp-h">สภาวะที่ท่านสังเกตได้ <span class="pr-muted">(ทุกสภาวะเป็นสิ่งที่เกิดขึ้นตามธรรมชาติ ไม่มีถูกหรือผิด)</span></div>
        <div class="pr-cmp-g"><div><span>ก่อนภาวนา</span><b>${esc(b4 || '—')}</b>${r.before && r.before.note ? `<small>${esc(r.before.note)}</small>` : ''}</div><div><span>หลังภาวนา</span><b>${esc(af || '—')}</b></div></div>`;
}
window.prAfterSave = function () {
    const r = pm.result; if (!r) return;
    const st = prReadStates('pr-af'), g = id => { const el = document.getElementById(id); return el ? el.value.trim().slice(0, 1000) : ''; };
    r.after = { states: st.states, other: st.other, during: g('pr-af-during'), afterText: g('pr-af-after'), learn: g('pr-af-learn') };
    prKeepResult();
    const c = document.getElementById('pr-cmp'); if (c) c.innerHTML = prCmpHtml(r);
};
document.addEventListener('change', e => { if (e.target && (e.target.name === 'pr-af' || e.target.id === 'pr-af-other')) prAfterSave(); });
document.addEventListener('input', e => { if (e.target && e.target.id === 'pr-af-other') prAfterSave(); });
window.prAgain = function () { try { sessionStorage.removeItem(prResKey()); } catch (e) { } pm.phase = 'idle'; pm.result = null; pm.before = null; renderApp(); setTimeout(prStart, 50); };
window.prBack = function () { try { sessionStorage.removeItem(prResKey()); } catch (e) { } pm.phase = 'idle'; pm.result = null; pm.before = null; renderApp(); window.scrollTo(0, 0); };

/* ───────── ส่งต่อไป "ปฏิบัติธรรมประจำวัน" (เมนู 6 ส่วนที่ 3) ─────────
 * เติมให้: วันที่ เวลาเริ่ม–สิ้นสุด (สุทธิหลังหักเวลาพัก) ประเภท สภาวะก่อน/ระหว่าง/หลัง และการเรียนรู้
 * นักศึกษาเติมสถานที่และตรวจข้อมูลเอง แล้วกดบันทึกเพื่อยืนยัน · ใช้แบบฟอร์ม/ฐานข้อมูลเดิม · กันบันทึกซ้ำด้วย medRef */
function prSavedKey() { return 'vocpPrayerSaved:' + (currentSession ? currentSession.userId : ''); }
function prSavedMed(id) {
    try { if ((JSON.parse(localStorage.getItem(prSavedKey()) || '[]')).indexOf(id) >= 0) return true; } catch (e) { }
    const st = (appData.practiceByUser || {})[currentSession && currentSession.userId] || {};
    return (st.daily || []).some(x => x.medRef === id);
}
function prRecordFields(r) {
    const netMin = Math.floor(r.netMs / 60000);
    const hm = d => { const x = new Date(d); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
    const startMin = new Date(r.start).getHours() * 60 + new Date(r.start).getMinutes();
    const endMin = (startMin + netMin) % 1440;
    const acts = r.acts && r.acts.list && r.acts.list.length ? r.acts.list : ['sit'], a = r.after || {}, b = r.before || {};
    const join = arr => arr.filter(Boolean).join('\n');
    const f = {
        date: r.date, place: '', start: hm(r.start), end: String(Math.floor(endMin / 60)).padStart(2, '0') + ':' + String(endMin % 60).padStart(2, '0'),
        medRef: r.id, otherActivity: acts.indexOf('other') >= 0 ? (r.acts.other || '') : '',
        before: join([prStatesText(b) ? 'เช็กใจก่อนภาวนา: ' + prStatesText(b) : '', b.note || '']),
        during: join([a.during || '', r.pausedMs >= 60000 ? `(ภาวนาจริง ${netMin} นาที หักเวลาพัก ${Math.round(r.pausedMs / 60000)} นาที · เวลาสิ้นสุดจริง ${hm(r.end)} น.)` : '']),
        after: join([prStatesText(a) ? 'เช็กใจหลังภาวนา: ' + prStatesText(a) : '', a.afterText || '', a.learn ? 'สิ่งที่ได้เรียนรู้: ' + a.learn : ''])
    };
    PR_ACTS.forEach(([k]) => { f['act_' + k] = acts.indexOf(k) >= 0 ? '1' : ''; });
    return { fields: f, netMin };
}
window.prToRecord = function (again) {
    const r = pm.result; if (!r || !isStudent()) return;
    prAfterSave();
    const st = (appData.practiceByUser || {})[currentSession.userId] || {};
    if ((st.daily || []).some(x => x.medRef === r.id)) { showToast('การภาวนาครั้งนี้บันทึกไว้แล้ว — ไม่บันทึกซ้ำ', 'info'); return; }
    const { fields, netMin } = prRecordFields(r);
    prSendDraft(fields, r.id, `เติมข้อมูลจากการภาวนาให้แล้ว (ปฏิบัติจริง ${netMin} นาที) — กรุณาเติมสถานที่ ตรวจข้อมูล แล้วกดบันทึกเพื่อยืนยัน`);
};
/** ส่งข้อมูลเป็นฉบับร่างในแบบบันทึกประจำวันเดิม (ใช้ร่วมกันระหว่างตัวจับเวลาและคลังสื่อ 18b15) · นักศึกษายืนยันเอง */
window.prSendDraft = function (fields, ref, msg) {
    const key = typeof pmDraftLocalKey === 'function' ? pmDraftLocalKey('daily:new') : 'vocpDraft:' + currentSession.userId + ':daily:new';
    let old = null; try { old = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { }
    const hasOld = old && old.fields && Object.keys(old.fields).some(k => k !== 'date' && old.fields[k]);
    if (hasOld && old.fields.medRef !== ref && !confirm('มีฉบับร่างการปฏิบัติประจำวันที่ยังไม่ได้บันทึกอยู่\nต้องการแทนที่ด้วยข้อมูลจากการภาวนาครั้งนี้หรือไม่?')) return false;
    try { localStorage.setItem(key, JSON.stringify({ fields, savedAt: new Date().toISOString(), synced: false })); } catch (e) { }
    if (appData.practiceDrafts) delete appData.practiceDrafts['daily:new'];
    try { const L = JSON.parse(localStorage.getItem(prSavedKey()) || '[]'); if (L.indexOf(ref) < 0) L.push(ref); localStorage.setItem(prSavedKey(), JSON.stringify(L.slice(-50))); } catch (e) { }
    if (typeof pmEditDailyId !== 'undefined') try { pmEditDailyId = ''; } catch (e) { }
    sessionStorage.setItem('vocpPmSection', '3');
    if (typeof pmGo === 'function') { currentTab = 'practice_retreat'; pmGo(3); } else vpNav('practice_retreat');
    setTimeout(() => { const f = document.getElementById('pm-daily-form'); if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'start' }); const pl = document.getElementById('dy-place'); if (pl && !pl.value) setTimeout(() => pl.focus({ preventScroll: true }), 600); } }, 120);
    showToast(msg, 'info');
    return true;
};
/** 18b15: ช่วงเวลาที่จะบันทึกจากสื่อ ทับกับการจับเวลาในห้องภาวนาครั้งล่าสุดหรือไม่ */
window.prTimerClash = function (start, ms) {
    prRestoreResult();
    const r = pm.result, a = pm.phase === 'run' || pm.phase === 'paused' ? [pm.runStart, Date.now()] : r ? [r.start, r.end] : null;
    return !!a && Math.min(a[1], start + ms) - Math.max(a[0], start) > 30000;
};
window.prResizeImage = prResizeImage;
window.prRecordFields = prRecordFields;

/* ───────── เลือกพื้นที่พักใจ ───────── */
window.prGallery = function () {
    const cfg = prCfg(), p = prP(), cur = prScene();
    openModal('เลือกพื้นที่พักใจของคุณ', `<div class="pr-gal-wrap">
        <p class="pr-tag">“${esc(cfg.settings.tagline)}”</p>
        <div class="pr-gal">
            <button type="button" class="pr-thumb ${p.plain ? 'on' : ''}" onclick="prPickScene('')"><span class="pr-thumb-img" style="background:linear-gradient(#fff6e2,#e6efe6)"></span><span>พื้นหลังเรียบ</span></button>
            ${cfg.scenes.map(sc => `<button type="button" class="pr-thumb ${!p.plain && cur && cur.id === sc.id ? 'on' : ''}" onclick="prPickScene('${esc(sc.id)}')"><span class="pr-thumb-img" style="${prSceneStyle(sc, 'thumb')}"></span><span>${esc(sc.title)}</span></button>`).join('')}
        </div>
        <label class="pr-sw"><input type="checkbox" ${p.pairSound ? 'checked' : ''} onchange="prSet('pairSound',this.checked)"><span class="pr-sw-ui" aria-hidden="true"></span><span>เปลี่ยนเสียงบรรยากาศตามภาพที่เลือก</span></label>
        <p class="pr-muted">เลือกภาพและเสียงแยกกันได้ — ปิดตัวเลือกด้านบน แล้วเลือกเสียงบรรยากาศเองในห้องภาวนา</p>
    </div>`, true);
};
window.prPickScene = function (id) {
    const p = prP(), cfg = prCfg();
    if (!id) { p.plain = true; } else {
        p.plain = false; p.sceneId = id;
        const sc = cfg.scenes.find(x => x.id === id);
        if (p.pairSound && sc && sc.ambientId && cfg.ambients.some(a => a.id === sc.ambientId)) { p.ambientId = sc.ambientId; if (pm.phase === 'run') { prAmbStop(true, .8); setTimeout(prAmbPlay, 900); } }
    }
    prSave(); if (typeof closeModal === 'function') closeModal(); renderApp();
    if (prFocusOn) prFocus();
};

/* ───────── Meditation Focus Mode (เต็มหน้าจอ ซ่อนเมนู) ───────── */
let prFocusOn = false;
window.prFocus = function () {
    prLoadFont();
    let el = document.getElementById('pr-focus');
    if (!el) { el = document.createElement('div'); el.id = 'pr-focus'; el.className = 'pr-room pr-focus'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'โหมดภาวนาเต็มจอ'); document.body.appendChild(el); }
    const sc = prScene();
    el.innerHTML = `<div class="pr-focus-bg" style="${prSceneStyle(sc, 'focus')}"></div><div class="pr-focus-in">
        ${prRingHtml(true)}<div class="pr-cue" aria-live="polite">${esc(pm.msg)}</div>
        <div class="pr-ctl" data-pr-ctl="focus">${prCtlHtml(true)}</div>
        <div class="pr-row pr-focus-opts">${prToggle('hideTime', 'ซ่อนตัวเลขเวลา')}</div></div>`;
    prFocusOn = true; document.body.classList.add('pr-focus-open');
    prPresMount(el, true);
    try { if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => { }); } catch (e) { }
    prUpdate(true);
};
window.prExitFocus = function (fromFs) {
    if (!prFocusOn) return;
    prFocusOn = false; document.body.classList.remove('pr-focus-open');
    const el = document.getElementById('pr-focus'); if (el) el.remove();
    if (!fromFs && document.fullscreenElement) document.exitFullscreen().catch(() => { });
    prUpdate(true);
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && prFocusOn) prExitFocus(); });

function prAfter() {
    if (typeof currentTab === 'undefined' || currentTab !== 'prayer') return;
    prUpdate(true);
    if (prP().sub === 'media') return;
    if (prP().sub !== 'med') prPaint(0);
    else { prPrefetch(); prClockApply(); prPresMount(document.querySelector('.pr-mscene'), false); }
}
/* 18b12: เพื่อนร่วมภาวนา — ห้องทั่วไป 'prayer' หรือห้องภาวนาของคาบใน Live Classroom (เข้าจากการ์ดหน้าภาพรวม) */
function prPresRoom() { try { return sessionStorage.getItem('vpPresRoom') || 'prayer'; } catch (e) { return 'prayer'; } }
function prPresMount(el, focus) {
    if (!el || typeof vpPresMount !== 'function' || !currentSession || currentSession.viewAs) return;
    const room = prPresRoom();
    vpPresJoin(room, {
        getSt: d => (['prep', 'run', 'paused', 'ending'].indexOf(pm.phase) >= 0 || (room !== 'prayer' && d && d.meta && d.meta.running)) ? 'med' : 'online',
        getAnon: () => !!prP().presAnon,
        setAnon: v => { prP().presAnon = !!v; prSave(); const c = document.getElementById('pr-presanon'); if (c) c.checked = !!v; },
        onClosed: () => { try { sessionStorage.removeItem('vpPresRoom'); } catch (e) { } showToast('กิจกรรมภาวนาในห้องเรียนจบแล้ว — กลับสู่ห้องภาวนาทั่วไป'); if (currentTab === 'prayer') renderApp(); }
    });
    vpPresMount(el, { reserve: focus ? 0 : 140, isRunning: () => pm.phase === 'run', onFull: focus ? () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); else prExitFocus(); } : () => prFocus() });
}
window.prPresLeaveLive = function () { try { sessionStorage.removeItem('vpPresRoom'); } catch (e) { } renderApp(); };

/* ───────── การ์ดบน Dashboard ───────── */
window.prDashCard = function () {
    return `<section class="pr-dash" aria-label="ห้องสวดมนต์และภาวนา">
        <div class="pr-dash-art" style="background-image:url('prayer/scenes/lotus.svg')"></div>
        <div class="pr-dash-b"><h3>ห้องสวดมนต์และภาวนา</h3><p>สวดมนต์ตามหนังสือ หรือจับเวลาภาวนาพร้อมระฆังและเสียงธรรมชาติ</p>
            <div class="pr-dash-btns"><button type="button" class="pr-btn" onclick="prP().sub='read';prSave();vpNav('prayer')">📖 สวดมนต์</button><button type="button" class="pr-btn pr-main" onclick="prP().sub='med';prSave();vpNav('prayer')">🪷 ภาวนา</button></div></div>
    </section>`;
};
/** เมนูหลักทุกบทบาท (+ เมนูจัดการสำหรับ Admin) */
window.prNavItems = function (role, navItems) {
    const i = navItems.findIndex(x => x.id === 'practice_retreat');
    navItems.splice(i >= 0 ? i + 1 : navItems.length, 0, { id: 'prayer', label: 'ห้องสวดมนต์และภาวนา' });
    if (isAdmin()) navItems.push({ id: 'prayer_admin', label: 'จัดการห้องสวดมนต์และภาวนา' });
};

/* ═════════════════════════ หน้าจัดการ (Admin) ═════════════════════════ */
let prEd = null, prEdTab = 'books', prEdDirty = false, prPreview = null;
function prEdLoad(force) {
    if (prEd && !force) return prEd;
    const srv = appData && appData.prayer && appData.prayer.cfg;
    prEd = clone(srv || PR_DEFAULT);
    PR_LISTS.forEach(k => { prEd[k] = prEd[k] || []; });
    prEd.bell = Object.assign({}, PR_DEFAULT.bell, prEd.bell || {});
    prEd.messages = Object.assign({}, clone(PR_DEFAULT.messages), prEd.messages || {});
    prEd.settings = Object.assign({}, clone(PR_DEFAULT.settings), prEd.settings || {});
    prEdDirty = false;
    return prEd;
}
const PR_ED_TABS = [['books', '1. หนังสือสวดมนต์'], ['voices', '2. เสียงนำปฏิบัติ'], ['ambients', '3. เสียงบรรยากาศ'], ['scenes', '4. ภาพบรรยากาศ'], ['bells', '5. คลังเสียงขันทิเบต'], ['messages', '6. ข้อความเกื้อกูลใจ'], ['settings', '7. ตั้งค่าห้องภาวนา'], ['media', '8. คลังสื่อการปฏิบัติ']];
window.prAdminRender = function () {
    if (!isAdmin()) return '<div class="pr-empty">เฉพาะผู้ดูแลระบบ</div>';
    prLoadFont(); prEdLoad();
    const srv = appData.prayer && appData.prayer.cfg;
    return `<div class="pr-room pr-admin">
        <div class="pr-head"><div class="pr-title"><b>VOCP</b> จัดการห้องสวดมนต์และภาวนา</div>
            <div class="pr-tabs"><button type="button" onclick="vpNav('prayer')">← กลับห้องสวดมนต์</button></div></div>
        <div class="pr-adm-bar">
            <span class="${prEdDirty ? 'pr-warn' : 'pr-muted'}">${prEdDirty ? '● มีการแก้ไขที่ยังไม่เผยแพร่' : srv ? 'ข้อมูลตรงกับที่เผยแพร่แล้ว' : 'ยังใช้ค่าเริ่มต้น (ยังไม่เคยบันทึก)'}</span>
            <span class="pr-gap"></span>
            <button type="button" class="pr-btn" onclick="prEdPreview()">👁️ Preview</button>
            <button type="button" class="pr-btn" onclick="if(!prEdDirty||confirm('ยกเลิกการแก้ไขที่ยังไม่เผยแพร่?')){prEdLoad(true);renderApp()}">ยกเลิกการแก้ไข</button>
            <button type="button" class="pr-btn pr-main" onclick="prEdPublish()">💾 บันทึกและเผยแพร่</button>
        </div>
        <nav class="pr-adm-tabs">${PR_ED_TABS.map(([k, l]) => `<button type="button" class="${prEdTab === k ? 'on' : ''}" onclick="prEdTabGo('${k}')">${l}</button>`).join('')}</nav>
        <div class="pr-adm-body">${prEdBody()}</div>
        <p class="pr-muted">ไฟล์ที่อัปโหลดเก็บใน Google Drive โฟลเดอร์ "VOCP Media Library TEST" (แยก Backgrounds · Meditation Audio · Nature Sounds · Tibetan Bells) ไม่เก็บไฟล์ใน Google Sheet · ทุกการบันทึก อัปโหลด และลบ บันทึกใน Audit Log</p>
    </div>`;
};
window.prEdTabGo = function (k) { prEdTab = k; renderApp(); };
function prEdMark() { prEdDirty = true; const s = document.querySelector('.pr-adm-bar > span'); if (s) { s.className = 'pr-warn'; s.textContent = '● มีการแก้ไขที่ยังไม่เผยแพร่'; } }
window.prEdSet = function (list, i, k, v, rerender) {
    const it = prEd[list][i]; if (!it) return;
    if (k === 'isDefault') { prEd[list].forEach((x, j) => { x.isDefault = j === i && !!v; }); if (v) it.published = true; }
    else if (k === 'published') { it.published = !!v; if (!v) it.isDefault = false; }
    else if (k === 'pos' || k === 'bright' || k === 'count') it[k] = Number(v);
    else it[k] = v;
    prEdMark(); if (rerender) renderApp(); else if (k === 'pos' || k === 'bright') { const pv = document.getElementById('pr-pv-' + i); if (pv) pv.setAttribute('style', prSceneStyle(it, 'circle')); }
};
window.prEdMove = function (list, i, d) { const a = prEd[list], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; prEdMark(); renderApp(); };
window.prEdDel = async function (list, i) {
    const it = prEd[list][i]; if (!it) return;
    if (!confirm(`ลบ "${it.title}" ออกจากรายการ?${it.fileId ? '\n\nไฟล์ใน Google Drive จะถูกย้ายไปถังขยะ (กู้คืนได้ภายใน 30 วัน)' : ''}`)) return;
    if (it.fileId) {
        try { await lmsCall('lmsPrayerDeleteFile', { fileId: it.fileId }); }
        catch (e) { if (!confirm('ลบไฟล์ใน Google Drive ไม่สำเร็จ: ' + e.message + '\nลบออกจากรายการต่อหรือไม่?')) return; }
    }
    prEd[list].splice(i, 1); prEdMark(); renderApp();
    showToast('ลบออกจากรายการแล้ว — กด "บันทึกและเผยแพร่" เพื่อให้มีผลกับผู้ใช้', 'info');
};
function prEdRowHead(list, i, it, extra) {
    const n = prEd[list].length;
    return `<div class="pr-adm-row-h">
        <input class="pr-in pr-in-title" value="${esc(it.title)}" maxlength="80" aria-label="ชื่อที่แสดง" oninput="prEdSet('${list}',${i},'title',this.value)">
        <label class="pr-chk"><input type="checkbox" ${it.published ? 'checked' : ''} onchange="prEdSet('${list}',${i},'published',this.checked,true)"> เผยแพร่</label>
        <label class="pr-chk"><input type="radio" name="def-${list}" ${it.isDefault ? 'checked' : ''} onchange="prEdSet('${list}',${i},'isDefault',true,true)"> ${list === 'bells' ? 'เสียงเริ่มต้น' : 'ค่าเริ่มต้น'}</label>
        ${extra || ''}
        <span class="pr-gap"></span>
        <button type="button" class="pr-btn pr-small" ${i === 0 ? 'disabled' : ''} onclick="prEdMove('${list}',${i},-1)" aria-label="เลื่อนขึ้น">▲</button>
        <button type="button" class="pr-btn pr-small" ${i === n - 1 ? 'disabled' : ''} onclick="prEdMove('${list}',${i},1)" aria-label="เลื่อนลง">▼</button>
        ${it.kind === 'synth' ? '' : `<button type="button" class="pr-btn pr-small pr-danger" onclick="prEdDel('${list}',${i})">ลบ</button>`}
    </div>`;
}
function prEdAudioRow(list, i, it) {
    const yt = prIsYouTube(it.url);
    if (list === 'bells') return `<div class="pr-adm-row ${it.published ? '' : 'off'}">${prEdRowHead(list, i, it, `<label class="pr-chk"><input type="radio" name="def-bell-end" ${prEdEndId() === it.id ? 'checked' : ''} onchange="prEdBellEnd(${i})"> เสียงสิ้นสุด</label>`)}
        <div class="pr-adm-row-b"><input class="pr-in" value="${esc(it.note || '')}" maxlength="200" placeholder="รายละเอียดเสียง (ไม่บังคับ)" aria-label="รายละเอียดเสียง" oninput="prEdSet('bells',${i},'note',this.value)">
        ${it.kind === 'synth' ? '<span class="pr-muted">เสียงเดิมของระบบ ใช้แทนอัตโนมัติเมื่อไฟล์อื่นเล่นไม่ได้</span>' : `<input class="pr-in" value="${esc(it.url || '')}" aria-label="ลิงก์ไฟล์เสียง" onchange="prEdSet('bells',${i},'url',this.value.trim(),true)">`}
        <span class="pr-row"><button type="button" class="pr-btn pr-small" data-bell-try="ed${i}" onclick="prEdBellTry(${i})">${prBellTrying === 'ed' + i ? '⏹ หยุด' : '▶ ลองฟัง'}</button><span class="pr-muted" id="pr-edbell-${i}" aria-live="polite">${it.fileId ? 'ไฟล์ใน Google Drive' : ''}</span></span></div></div>`;
    return `<div class="pr-adm-row ${it.published ? '' : 'off'}">${prEdRowHead(list, i, it)}
        <div class="pr-adm-row-b"><input class="pr-in" value="${esc(it.url || '')}" ${it.kind === 'synth' ? 'disabled placeholder="เสียงสังเคราะห์ในเบราว์เซอร์ (ไม่ต้องใช้ไฟล์)"' : ''} aria-label="ลิงก์" onchange="prEdSet('${list}',${i},'url',this.value.trim())">
        ${it.kind === 'synth' ? `<button type="button" class="pr-btn pr-small" onclick="prBellSynth(prAudioCtx().currentTime+.02)">🔔 ลองฟัง</button>`
            : yt ? `<a class="pr-link" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">เปิดลิงก์ YouTube</a> <span class="pr-muted">(YouTube เล่นในแท็บใหม่ ไม่เล่นพร้อมตัวจับเวลา)</span>`
            : prDriveId(it.url) ? `<span class="pr-edplay"><button type="button" class="pr-btn pr-small" onclick="prEdPlay(this,'${esc(it.url)}')">▶ โหลดและลองฟัง</button></span>`
            : `<audio controls preload="none" src="${esc(it.url)}"></audio>`}
        ${it.fileId ? '<span class="pr-muted">ไฟล์ใน Google Drive</span>' : ''}</div></div>`;
}
function prEdEndId() { const L = prEd.bells; return (L.find(x => x.id === prEd.bell.endId) || L.find(x => x.isDefault) || L[0] || {}).id; }
window.prEdBellEnd = function (i) { const it = prEd.bells[i]; prEd.bell.endId = it.id; it.published = true; prEdMark(); renderApp(); };
window.prEdBellTry = function (i) { prBellTryItem('ed' + i, prEd.bells[i], 'pr-edbell-' + i); };
/** 18b9: ลองฟังไฟล์จาก Google Drive ในหน้าจัดการ (ขอผ่าน Apps Script เหมือนหน้าภาวนา) */
window.prEdPlay = async function (btn, url) {
    const box = btn.parentElement; btn.disabled = true; btn.textContent = '⏳ กำลังโหลด…';
    try {
        const src = await prMediaLoad(url, m => { if (m.st === 'loading' && m.pct) btn.textContent = '⏳ กำลังโหลด… ' + m.pct + '%'; });
        const m = prMediaState(url);
        box.innerHTML = `<audio controls src="${src}"></audio> <span class="pr-muted">✓ เล่นได้${m && m.dur ? ' · ความยาว ' + prMmss(m.dur) + ' นาที' : ''}</span>`;
        const au = box.querySelector('audio'); if (au) au.play().catch(() => { });
    } catch (e) { btn.disabled = false; btn.textContent = '▶ ลองอีกครั้ง'; box.insertAdjacentHTML('beforeend', ` <span class="pr-warn">⚠️ ${esc(e.message || 'เล่นไม่ได้')}</span>`); }
};
function prEdAddForm(list) {
    const img = list === 'scenes';
    return `<form class="pr-adm-add" onsubmit="prEdAdd(event,'${list}')">
        <b>+ เพิ่ม${PR_KIND_LABEL[list]}</b>
        <input class="pr-in" name="title" required maxlength="80" placeholder="ชื่อที่แสดงให้ผู้ใช้เห็น">
        <label>อัปโหลดไฟล์จากเครื่อง (${img ? 'JPG, PNG, WebP · ระบบย่อภาพไม่เกิน 1920 px' : 'MP3, M4A, AAC, OGG, WAV · ไม่เกิน 15 MB'})<input type="file" name="file" accept="${img ? 'image/jpeg,image/png,image/webp' : 'audio/*'}"></label>
        <label>หรือใส่ลิงก์ HTTPS${list === 'voices' ? ' / YouTube / Google Drive' : ' / Google Drive'}<input class="pr-in" type="url" name="url" placeholder="https://…"></label>
        <button type="submit" class="pr-btn pr-main">เพิ่มในรายการ</button> <span class="pr-muted" id="pr-add-msg"></span>
    </form>`;
}
function prEdBody() {
    const t = prEdTab;
    if (t === 'media') return `<div class="pr-adm-row"><b>คลังสื่อการปฏิบัติ</b><p>เพิ่ม แก้ไข จัดลำดับ ซ่อน และลบสื่อได้ในแท็บ “คลังสื่อ” ของห้องสวดมนต์และภาวนา · บันทึกทีละรายการและมีผลทันที</p><button type="button" class="pr-btn pr-main" onclick="prP().sub='media';prSave();vpNav('prayer')">เปิดคลังสื่อ</button></div>`;
    if (t === 'books') return prEd.books.map((b, i) => `<div class="pr-adm-row ${b.published ? '' : 'off'}">${prEdRowHead('books', i, b)}
        <div class="pr-adm-row-b">${b.kind === 'pages' ? `<span class="pr-muted">หนังสือแบบภาพ ${b.count} หน้า (${esc(b.base)})</span>` : `<input class="pr-in" value="${esc(b.url)}" aria-label="ลิงก์หนังสือ" onchange="prEdSet('books',${i},'url',this.value.trim())">`}
        <label>แหล่งที่มา <input class="pr-in" value="${esc(b.source || '')}" maxlength="200" oninput="prEdSet('books',${i},'source',this.value)"></label>
        ${b.kind === 'pages' ? `<label>ปุ่มลัด (บรรทัดละ 1 รายการ: ชื่อ | เลขหน้า)<textarea class="pr-in" rows="5" onchange="prEdLines('books',${i},'shortcuts',this.value)">${esc((b.shortcuts || []).map(s => s.label + ' | ' + s.page).join('\n'))}</textarea></label>
        <label>สารบัญ (บรรทัดละ 1 รายการ: ชื่อบท | เลขหน้า)<textarea class="pr-in" rows="5" onchange="prEdLines('books',${i},'chapters',this.value)">${esc((b.chapters || []).map(s => s.label + ' | ' + s.page).join('\n'))}</textarea></label>` : ''}</div></div>`).join('')
        + `<form class="pr-adm-add" onsubmit="prEdAddBook(event)"><b>+ เพิ่มหนังสือจากลิงก์</b> <span class="pr-muted">(PDF หรือ Google Drive · แสดงแบบฝังหน้าและเปิดในแท็บใหม่ — แบบพลิกหน้าใช้กับหนังสือภาพที่ติดตั้งในเว็บไซต์)</span>
            <input class="pr-in" name="title" required maxlength="80" placeholder="ชื่อหนังสือ"><input class="pr-in" type="url" name="url" required placeholder="https://…"><button type="submit" class="pr-btn pr-main">เพิ่ม</button></form>`;
    if (t === 'voices' || t === 'ambients' || t === 'bells') return (prEd[t].length ? prEd[t].map((x, i) => prEdAudioRow(t, i, x)).join('') : `<div class="pr-empty">ยังไม่มีรายการ</div>`) + prEdAddForm(t)
        + (t === 'bells' ? `<div class="pr-adm-row"><b>ค่าเริ่มต้นของระบบ</b><div class="pr-adm-grid">
            <label>ระฆังเริ่มต้น (ครั้ง)<input class="pr-in" type="number" min="0" max="5" value="${prEd.bell.startCount}" onchange="prEd.bell.startCount=+this.value;prEdMark()"></label>
            <label>ห่างกัน (วินาที)<input class="pr-in" type="number" min="3" max="15" value="${prEd.bell.gapSec}" onchange="prEd.bell.gapSec=+this.value;prEdMark()"></label>
            <label>ระฆังสิ้นสุด (ครั้ง)<input class="pr-in" type="number" min="0" max="5" value="${prEd.bell.endCount}" onchange="prEd.bell.endCount=+this.value;prEdMark()"></label></div>
            <p class="pr-muted">เริ่มจับเวลาภาวนาหลังระฆังเริ่มต้นครั้งสุดท้าย (เช่น 3 ครั้ง ห่างกัน 5 วินาที = เริ่มจับเวลาวินาทีที่ 15) · ผู้ใช้แต่ละคนเลือกเสียงและจำนวนครั้งของตนเองได้</p></div>` : '');
    if (t === 'scenes') {
        const amb = prEd.ambients;
        return prEd.scenes.map((sc, i) => `<div class="pr-adm-row ${sc.published ? '' : 'off'}">${prEdRowHead('scenes', i, sc)}
            <div class="pr-adm-scene"><div class="pr-adm-pv" id="pr-pv-${i}" style="${prSceneStyle(sc, 'circle')}"></div>
            <div class="pr-adm-grid">
                <label>ภาพหลัก (ลิงก์)<input class="pr-in" value="${esc(sc.url)}" onchange="prEdSet('scenes',${i},'url',this.value.trim(),true)"></label>
                <label>ภาพบริเวณวงกลมจับเวลา (ไม่ใส่ = ใช้ภาพหลัก)<input class="pr-in" value="${esc(sc.circleUrl || '')}" placeholder="https://…" onchange="prEdSet('scenes',${i},'circleUrl',this.value.trim(),true)"></label>
                <label>ภาพพื้นหลังโหมดเต็มจอ (ไม่ใส่ = ใช้ภาพหลัก)<input class="pr-in" value="${esc(sc.focusUrl || '')}" placeholder="https://…" onchange="prEdSet('scenes',${i},'focusUrl',this.value.trim())"></label>
                <label>ตำแหน่งภาพ ขึ้น–ลง<input type="range" min="0" max="100" value="${Number(sc.pos == null ? 50 : sc.pos)}" oninput="prEdSet('scenes',${i},'pos',this.value)"></label>
                <label>ความสว่าง<input type="range" min="40" max="130" value="${Number(sc.bright || 100)}" oninput="prEdSet('scenes',${i},'bright',this.value)"></label>
                <label>เสียงบรรยากาศที่จับคู่<select class="pr-in" onchange="prEdSet('scenes',${i},'ambientId',this.value)"><option value="">— ไม่จับคู่ —</option>${amb.map(a => `<option value="${esc(a.id)}" ${a.id === sc.ambientId ? 'selected' : ''}>${esc(a.title)}</option>`).join('')}</select></label>
            </div></div></div>`).join('') + prEdAddForm('scenes')
            + `<p class="pr-muted">ภาพเริ่มต้น 6 แบบเป็นภาพวาด SVG ที่สร้างขึ้นใหม่สำหรับ VOCP (ไม่มีลิขสิทธิ์ผู้อื่น) · ภาพที่เพิ่มต้องได้รับอนุญาตให้เผยแพร่</p>`;
    }
    if (t === 'messages') {
        const ta = (k, rows, hint) => `<label>${hint}<textarea class="pr-in" rows="${rows}" onchange="prEd.messages['${k}']=this.value.split('\\n').map(s=>s.trim()).filter(Boolean);prEdMark()">${esc((prEd.messages[k] || []).join('\n'))}</textarea></label>`;
        return `<div class="pr-adm-row">${ta('start', 4, 'ข้อความก่อนภาวนา (บรรทัดละ 1 ประโยค · แสดงพร้อมระฆังเริ่มต้นแต่ละครั้ง)')}
            ${ta('end', 3, 'ข้อความเมื่อครบเวลา (บรรทัดละ 1 ประโยค)')}
            ${ta('thanks', 3, 'ข้อความหน้าสรุปหลังภาวนา (บรรทัดแรกเป็นหัวข้อ)')}</div>`;
    }
    if (t === 'settings') {
        const s = prEd.settings;
        return `<div class="pr-adm-row"><div class="pr-adm-grid">
            <label>ตัวเลือกเวลา (นาที คั่นด้วยจุลภาค)<input class="pr-in" value="${esc((s.durations || []).join(', '))}" onchange="prEd.settings.durations=this.value.split(/[,\\s]+/).map(Number).filter(n=>n>=1&&n<=240);prEdMark()"></label>
            <label>เวลาเริ่มต้น (นาที)<input class="pr-in" type="number" min="1" max="240" value="${s.defaultMin}" onchange="prEd.settings.defaultMin=+this.value;prEdMark()"></label>
            <label>กำหนดเองได้สูงสุด (นาที)<input class="pr-in" type="number" min="5" max="240" value="${s.maxMin}" onchange="prEd.settings.maxMin=+this.value;prEdMark()"></label>
            <label>ลิงก์ส่วนหัว (เปิดแท็บใหม่ · ไม่แสดง URL บนหน้าจอ)<input class="pr-in" type="url" value="${esc(s.linkUrl)}" onchange="prEd.settings.linkUrl=this.value.trim();prEdMark()"></label>
            <label>ข้อความส่วนหัว 3 บรรทัด<textarea class="pr-in" rows="3" onchange="prEd.settings.headLines=this.value.split('\\n').map(x=>x.trim()).filter(Boolean).slice(0,3);prEdMark()">${esc((s.headLines || []).join('\n'))}</textarea></label>
            <label>คำโปรยหน้าเลือกพื้นที่พักใจ<input class="pr-in" value="${esc(s.tagline)}" maxlength="160" onchange="prEd.settings.tagline=this.value;prEdMark()"></label>
        </div></div>`;
    }
    return '';
}
window.prEdLines = function (list, i, k, text) {
    prEd[list][i][k] = String(text || '').split('\n').map(l => { const m = l.split('|'); return { label: (m[0] || '').trim(), page: Number((m[1] || '').trim()) }; }).filter(x => x.label && x.page >= 1);
    prEdMark();
};
window.prEdAddBook = function (e) {
    e.preventDefault(); const f = e.target, url = f.url.value.trim();
    if (!/^https:\/\//i.test(url)) return showToast('ใช้ลิงก์ HTTPS เท่านั้น', 'error');
    prEd.books.push({ id: 'BK-' + Date.now(), title: f.title.value.trim(), kind: 'link', url, published: false, shortcuts: [], chapters: [] });
    prEdMark(); renderApp(); showToast('เพิ่มแล้ว (ยังไม่เผยแพร่) — ติ๊ก "เผยแพร่" แล้วกดบันทึก', 'info');
};
function prResizeImage(file) {
    return new Promise((ok, no) => {
        const img = new Image(), u = URL.createObjectURL(file);
        img.onload = () => {
            const k = Math.min(1, 1920 / Math.max(img.width, img.height)), c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
            c.toBlob(b => b ? ok(b) : no(new Error('แปลงภาพไม่ได้')), 'image/webp', 0.86);
        };
        img.onerror = () => { URL.revokeObjectURL(u); no(new Error('เปิดภาพไม่ได้')); };
        img.src = u;
    });
}
const prB64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(new Error('อ่านไฟล์ไม่ได้')); r.readAsDataURL(blob); });
window.prEdAdd = async function (e, list) {
    e.preventDefault();
    const f = e.target, title = f.title.value.trim(), file = f.file.files[0], url = f.url.value.trim(), msg = document.getElementById('pr-add-msg');
    if (!title || !!file === !!url) return showToast('ใส่ชื่อ และเลือกไฟล์หรือใส่ลิงก์อย่างใดอย่างหนึ่ง', 'error');
    if (url && !/^https:\/\/[^\s"'<>]+$/i.test(url)) return showToast('ใช้ลิงก์ HTTPS เท่านั้น', 'error');
    if (url && prIsYouTube(url) && list !== 'voices') return showToast('ลิงก์ YouTube ใช้ได้กับเสียงนำปฏิบัติเท่านั้น', 'error');
    const base = { id: { voices: 'VO', ambients: 'AM', scenes: 'SC', bells: 'BL' }[list] + '-' + Date.now(), title, published: false };
    let item;
    if (url) {
        const kind = prIsYouTube(url) ? 'youtube' : prDriveId(url) ? 'drive' : 'url';
        item = Object.assign(base, { kind, url: list === 'scenes' ? prImgSrc(url) : url });
    } else {
        const btn = f.querySelector('button[type=submit]'); btn.disabled = true; if (msg) msg.textContent = 'กำลังอัปโหลดไป Google Drive…';
        try {
            let blob = file, mime = file.type, name = file.name;
            if (list === 'scenes') { blob = await prResizeImage(file); mime = 'image/webp'; name = name.replace(/\.\w+$/, '') + '.webp'; }
            else if (/\.mp3$/i.test(name)) mime = 'audio/mpeg'; else if (/\.wav$/i.test(name)) mime = 'audio/wav'; // บางเบราว์เซอร์ไม่ส่งชนิดไฟล์
            if (list !== 'scenes' && file.size > 15 * 1024 * 1024) throw new Error('ไฟล์ใหญ่เกิน 15 MB');
            const r = await lmsCall('lmsPrayerUpload', { kind: PR_UPLOAD_KIND[list], fileName: name, mimeType: mime || 'audio/mpeg', dataBase64: await prB64(blob) });
            item = Object.assign(base, { kind: 'file', url: r.url, fileId: r.fileId });
        } catch (err) { btn.disabled = false; if (msg) msg.textContent = ''; return showToast('อัปโหลดไม่สำเร็จ: ' + err.message, 'error'); }
    }
    if (list === 'scenes') Object.assign(item, { pos: 50, bright: 100, ambientId: '' });
    prEd[list].push(item); prEdMark(); renderApp();
    showToast('เพิ่มแล้ว (ยังไม่เผยแพร่) — ตรวจ/ลองฟังก่อน แล้วติ๊ก "เผยแพร่" และกดบันทึก', 'info');
};
window.prEdPreview = function () {
    const keep = appData.prayer;
    appData.prayer = { cfg: Object.assign(clone(prEd), Object.fromEntries(PR_LISTS.map(k => [k, prEd[k].map(x => Object.assign({}, x, { published: true }))]))) };
    const html = prMedHtml(), sc = prScene();
    appData.prayer = keep;
    openModal('Preview (รวมรายการที่ยังไม่เผยแพร่ · ยังไม่มีผลกับผู้ใช้)', `<div class="pr-room pr-preview">${html}</div>
        <div class="pr-gal">${prEd.scenes.map(s => `<div class="pr-thumb"><span class="pr-thumb-img" style="${prSceneStyle(s, 'thumb')}"></span><span>${esc(s.title)}${s.published ? '' : ' (ยังไม่เผยแพร่)'}</span></div>`).join('')}</div>`, true);
    setTimeout(() => prUpdate(true), 0);
};
window.prEdPublish = async function () {
    if (!isAdmin()) return;
    const pubDef = prEd.books.some(b => b.published);
    if (!pubDef && !confirm('ยังไม่มีหนังสือที่เผยแพร่ ผู้ใช้จะไม่เห็นหนังสือสวดมนต์ บันทึกต่อหรือไม่?')) return;
    try {
        const r = await lmsCall('lmsPrayerSave', { cfg: prEd });
        appData.prayer = r.prayer; prEdLoad(true);
        showToast('บันทึกและเผยแพร่แล้ว — ผู้ใช้ทุกคนเห็นค่าล่าสุดเมื่อโหลดข้อมูลครั้งถัดไป');
        renderApp();
    } catch (e) { showToast('บันทึกไม่สำเร็จ: ' + e.message, 'error'); }
};
window.prBellSynth = prBellSynth; window.prAudioCtx = prAudioCtx; window.prBellStrike = prBellStrike; window.prBellPanelHtml = prBellPanelHtml; window.prBellCount = prBellCount; window.prBellReady = prBellReady; window.prP = prP; window.prSave = prSave;
window.prState = () => ({ phase: pm.phase, remaining: pm.remaining, total: pm.total, result: pm.result, msg: pm.msg, paused: pm.paused });
window.prDefaults = () => clone(PR_DEFAULT);
window.prCfgNow = prCfg;
// 18b12 fix: ให้ Live Classroom (v18b8.js) ใช้ตัวโหลดเสียง Drive เดียวกับห้องสวดมนต์ — เดิมไม่ได้ส่งออก จึงเล่นเสียงนำปฏิบัติจาก Drive ไม่ได้
window.prMediaLoad = prMediaLoad; window.prIsYouTube = prIsYouTube; window.prAudioSrc = prAudioSrc;
})();
