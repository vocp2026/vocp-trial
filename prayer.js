/* ห้องสวดมนต์และภาวนา VOCP (18b6 · 19/12/2569)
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
        id: 'BK-VIPASSANA', title: 'คู่มือสวดมนต์แปล และการเจริญวิปัสสนากรรมฐาน', kind: 'pages', base: 'prayer/book/', ext: 'png', count: 144,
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
    bell: { startCount: 3, gapSec: 5, endCount: 1 },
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
const PR_KIND_LABEL = { books: 'หนังสือสวดมนต์', voices: 'เสียงนำปฏิบัติ', ambients: 'เสียงบรรยากาศ', scenes: 'ภาพบรรยากาศ', bells: 'เสียงระฆัง' };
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
        volVoice: 80, volAmbient: 35, volBell: 80, sceneId: '', plain: false, ambientId: '', voiceId: '', pairSound: true, hideTime: false, bookId: '', zoom: 1, wide: false }, p, { __u: prPrefKey() });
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
function prBellSynth(t0) {
    const ctx = prAudioCtx(); if (!ctx) return;
    prSetBellVol();
    const f0 = 174;
    const modes = [[1, 1, 18], [2.71, .55, 12], [5.13, .26, 8], [8.27, .12, 5], [12.1, .05, 3]];
    modes.forEach(([r, amp, dec], i) => {
        [-0.6, 0.6].forEach(det => { // คู่ความถี่ห่างกันเล็กน้อย = เสียงหวีดวนแบบขัน
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'sine'; o.frequency.value = f0 * r + det * (i + 1) * 0.7;
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(amp * 0.22, t0 + 0.012 + i * 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
            o.connect(g).connect(prBellGain); o.start(t0); o.stop(t0 + dec + 0.1);
        });
    });
    // เสียงไม้ตีขันสั้น ๆ (นุ่ม)
    const len = Math.floor(ctx.sampleRate * 0.05), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const n = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 900; ng.gain.value = 0.25;
    n.connect(lp).connect(ng).connect(prBellGain); n.start(t0);
}
function prBellStrike() {
    const cfg = prCfg(), bell = prDef(cfg.bells);
    if (bell && bell.kind !== 'synth' && bell.url) {
        const a = new Audio(prAudioSrc(bell.url)); a.volume = prP().volBell / 100;
        a.play().catch(() => { const ctx = prAudioCtx(); if (ctx) prBellSynth(ctx.currentTime + 0.02); });
        return;
    }
    const ctx = prAudioCtx(); if (ctx) prBellSynth(ctx.currentTime + 0.02);
}

/* ═════════════════════════ เสียงนำปฏิบัติ / เสียงบรรยากาศ ═════════════════════════ */
const prA = { voice: null, ambient: null, fade: {} };
function prEl(kind) {
    if (!prA[kind]) { const a = new Audio(); a.preload = 'none'; a.loop = kind === 'ambient'; prA[kind] = a; a.addEventListener('error', () => prMsgLine(kind, 'เล่นเสียงไม่ได้ โปรดตรวจไฟล์หรือลิงก์')); }
    return prA[kind];
}
function prMsgLine(kind, t) { const el = document.getElementById('pr-msg-' + kind); if (el) el.textContent = t || ''; }
function prItem(kind) {
    const cfg = prCfg(), p = prP(), list = kind === 'voice' ? cfg.voices : cfg.ambients;
    const id = kind === 'voice' ? p.voiceId : p.ambientId;
    return list.find(x => x.id === id) || prDef(list);
}
function prTargetVol(kind) { return (kind === 'voice' ? prP().volVoice : prP().volAmbient) / 100; }
function prFade(kind, to, ms, after) {
    const a = prEl(kind); clearInterval(prA.fade[kind]);
    const from = a.volume, t0 = Date.now();
    prA.fade[kind] = setInterval(() => {
        const k = Math.min(1, (Date.now() - t0) / ms);
        a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
        if (k >= 1) { clearInterval(prA.fade[kind]); if (after) after(); }
    }, 60);
}
function prPlay(kind) {
    const on = kind === 'voice' ? prP().voiceOn : prP().ambientOn, it = prItem(kind);
    if (!on || !it || !it.url || prIsYouTube(it.url)) return;
    const a = prEl(kind), src = prAudioSrc(it.url);
    if (a.dataset.src !== src) { a.src = src; a.dataset.src = src; }
    a.volume = 0;
    a.play().then(() => prFade(kind, prTargetVol(kind), kind === 'ambient' ? 3500 : 800)).catch(e => { if (e && e.name !== 'AbortError') prMsgLine(kind, 'เล่นเสียงไม่ได้ โปรดตรวจไฟล์หรือลิงก์'); });
}
function prStop(kind, reset, ms) {
    const a = prA[kind]; if (!a) return;
    prFade(kind, 0, ms == null ? (kind === 'ambient' ? 3500 : 600) : ms, () => { a.pause(); if (reset) try { a.currentTime = 0; } catch (e) { } });
}
function prStopAll(reset, ms) { prStop('voice', reset, ms); prStop('ambient', reset, ms); }

/* ═════════════════════════ จับเวลาภาวนา ═════════════════════════ */
// phase: idle → prep (ระฆังเริ่ม + ข้อความ) → run ⇄ paused → ending (ระฆังจบ + ข้อความ) → done (สรุป)
const pm = { phase: 'idle', total: 0, remaining: 0, endAt: 0, runStart: 0, pauseStart: 0, paused: 0, timers: [], msg: '', result: null, id: '' };
function prMins() { const p = prP(), s = prCfg().settings; const m = Number(p.mins) || s.defaultMin || 10; return Math.max(1, Math.min(s.maxMin || 120, m)); }
function prClear() { pm.timers.forEach(clearTimeout); pm.timers = []; }
function prShowMsg(t) {
    pm.msg = t || '';
    document.querySelectorAll('.pr-cue').forEach(el => {
        el.classList.remove('on');
        setTimeout(() => { el.textContent = pm.msg; if (pm.msg) el.classList.add('on'); }, pm.msg ? 450 : 0);
    });
}
window.prStart = function () {
    if (pm.phase !== 'idle' && pm.phase !== 'done') return;
    prAudioCtx(); prClear();
    const cfg = prCfg(), p = prP();
    pm.total = prMins() * 60000; pm.remaining = pm.total; pm.paused = 0; pm.result = null; pm.id = 'MED-' + Date.now();
    pm.phase = 'prep'; pm.prepStart = Date.now();
    const n = p.bellStart ? cfg.bell.startCount : 0, gap = (cfg.bell.gapSec || 5) * 1000, msgs = p.msgOn ? cfg.messages.start : [];
    const steps = Math.max(n, msgs.length);
    for (let i = 0; i < steps; i++) {
        pm.timers.push(setTimeout(() => { if (i < n) prBellStrike(); if (msgs[i]) prShowMsg(msgs[i]); }, i * gap));
    }
    const prep = steps ? steps * gap : 0;
    pm.timers.push(setTimeout(prRunBegin, prep));
    prUpdate(true);
};
function prRunBegin() {
    if (pm.phase !== 'prep') return;
    prShowMsg('');
    pm.phase = 'run'; pm.runStart = Date.now(); pm.endAt = Date.now() + pm.remaining;
    prPlay('voice'); prPlay('ambient');
    prUpdate(true);
}
window.prPause = function () {
    if (pm.phase !== 'run') return;
    pm.remaining = Math.max(0, pm.endAt - Date.now()); pm.pauseStart = Date.now(); pm.phase = 'paused';
    prStop('voice', false, 300); prStop('ambient', false, 1500);
    prUpdate(true);
};
window.prResume = function () {
    if (pm.phase !== 'paused') return;
    pm.paused += Date.now() - pm.pauseStart; pm.endAt = Date.now() + pm.remaining; pm.phase = 'run';
    const v = prA.voice; if (prP().voiceOn && v && v.src && !v.ended) { v.play().then(() => prFade('voice', prTargetVol('voice'), 600)).catch(() => { }); }
    prPlay('ambient');
    prUpdate(true);
};
/** จบการภาวนา (ครบเวลา หรือกด "สิ้นสุด") — เวลาจริงไม่รวมช่วงเตรียมตัว ช่วงหลังสิ้นสุด และเวลาพัก */
window.prFinish = function (early) {
    if (pm.phase === 'prep') { prReset(); return; }
    if (pm.phase !== 'run' && pm.phase !== 'paused') return;
    const now = Date.now();
    if (pm.phase === 'paused') pm.paused += now - pm.pauseStart;
    const net = Math.max(0, Math.min(pm.total, now - pm.runStart - pm.paused));
    pm.result = { id: pm.id, date: (typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10)), start: pm.runStart, end: now, netMs: net, pausedMs: pm.paused, planned: pm.total, early: !!early };
    pm.remaining = 0; pm.phase = 'ending'; prClear();
    prStop('voice', true, 1200); prStop('ambient', true, 6000);
    const cfg = prCfg(), p = prP(), gap = (cfg.bell.gapSec || 5) * 1000, n = p.bellEnd ? cfg.bell.endCount : 0, msgs = p.msgOn ? cfg.messages.end : [];
    for (let i = 0; i < n; i++) pm.timers.push(setTimeout(prBellStrike, i * gap));
    msgs.forEach((m, i) => pm.timers.push(setTimeout(() => prShowMsg(m), 300 + i * 4500)));
    // ไม่ตัดหางเสียงระฆัง: ไปหน้าสรุปหลังข้อความครบ (เสียงระฆังยังกังวานต่อเอง)
    pm.timers.push(setTimeout(() => { prShowMsg(''); pm.phase = 'done'; prExitFocus(); prRerender(); }, Math.max(n ? (n - 1) * gap + 4000 : 1500, 300 + msgs.length * 4500)));
    prUpdate(true);
};
window.prReset = function () {
    prClear(); prStopAll(true, 400); prShowMsg('');
    pm.phase = 'idle'; pm.result = null; pm.remaining = prMins() * 60000; pm.total = pm.remaining;
    prUpdate(true);
};
function prTick() {
    if (pm.phase === 'run') { pm.remaining = Math.max(0, pm.endAt - Date.now()); if (!pm.remaining) return prFinish(false); }
    prUpdate(false);
}
setInterval(prTick, 250);

function prFmt(ms) { const s = Math.ceil(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
function prRingHtml(big) {
    const r = 92, c = 2 * Math.PI * r;
    return `<div class="pr-clock${big ? ' big' : ''}" role="timer" aria-live="off">
        <svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="${r}" class="pr-ring-bg"/><circle cx="110" cy="110" r="${r}" class="pr-ring" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="0"/></svg>
        <div class="pr-time" data-pr-time>${prFmt(pm.phase === 'idle' ? prMins() * 60000 : pm.remaining)}</div>
        <div class="pr-sub" data-pr-sub></div></div>`;
}
/** อัปเดตเฉพาะตัวเลข วงแหวน และปุ่ม (ไม่ render ทั้งหน้า) */
function prUpdate(buttons) {
    const total = pm.phase === 'idle' ? prMins() * 60000 : pm.total || 1;
    const rem = pm.phase === 'idle' ? total : pm.phase === 'prep' ? total : pm.remaining;
    const frac = Math.max(0, Math.min(1, rem / total));
    document.querySelectorAll('.pr-ring').forEach(el => { const c = Number(el.getAttribute('stroke-dasharray')); el.setAttribute('stroke-dashoffset', (c * (1 - frac)).toFixed(1)); });
    const hide = prP().hideTime && pm.phase !== 'idle';
    document.querySelectorAll('[data-pr-time]').forEach(el => { el.textContent = hide ? '' : prFmt(rem); el.classList.toggle('pr-hidden', hide); });
    const sub = { idle: '', prep: 'เตรียมกายและใจ', run: '', paused: 'พักชั่วคราว', ending: 'ครบเวลาแล้ว', done: '' }[pm.phase] || '';
    document.querySelectorAll('[data-pr-sub]').forEach(el => { el.textContent = hide && pm.phase === 'run' ? 'กำลังภาวนา' : sub; });
    if (buttons) {
        document.querySelectorAll('[data-pr-ctl]').forEach(el => { el.innerHTML = prCtlHtml(el.dataset.prCtl === 'focus'); });
        document.querySelectorAll('[data-pr-lock]').forEach(el => { el.disabled = pm.phase !== 'idle' && pm.phase !== 'done'; });
    }
}
function prCtlHtml(focus) {
    const b = (fn, label, cls) => `<button type="button" class="pr-btn ${cls || ''}" onclick="${fn}">${label}</button>`;
    let h = '';
    if (pm.phase === 'idle' || pm.phase === 'done') h = b('prStart()', 'เริ่มภาวนา', 'pr-main') + b('prReset()', 'ตั้งใหม่');
    else if (pm.phase === 'prep') h = `<span class="pr-note">กำลังเตรียมตัว…</span>` + b('prReset()', 'ยกเลิก');
    else if (pm.phase === 'run') h = b('prPause()', 'พัก', 'pr-main') + b('prFinish(true)', 'สิ้นสุด') + b('prReset()', 'ตั้งใหม่');
    else if (pm.phase === 'paused') h = b('prResume()', 'ทำต่อ', 'pr-main') + b('prFinish(true)', 'สิ้นสุด') + b('prReset()', 'ตั้งใหม่');
    else if (pm.phase === 'ending') h = `<span class="pr-note">ค่อย ๆ กลับมา…</span>`;
    if (focus) h += b('prExitFocus()', 'ออกจากโหมดเต็มจอ', 'pr-ghost');
    else if (pm.phase !== 'ending') h += b('prFocus()', '⛶ โหมดภาวนาเต็มจอ', 'pr-ghost');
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
    const p = prP(), sub = p.sub === 'med' ? 'med' : 'read';
    setTimeout(prAfter, 0);
    return `<div class="pr-room">
        <div class="pr-head"><div class="pr-title"><b>VOCP</b> ห้องสวดมนต์และภาวนา</div>
            <div class="pr-tabs" role="tablist"><button type="button" role="tab" aria-selected="${sub === 'read'}" class="${sub === 'read' ? 'on' : ''}" onclick="prSub('read')">สวดมนต์</button><button type="button" role="tab" aria-selected="${sub === 'med'}" class="${sub === 'med' ? 'on' : ''}" onclick="prSub('med')">ภาวนา</button>
            ${isAdmin() ? `<button type="button" class="pr-admin-link" onclick="vpNav('prayer_admin')">⚙️ จัดการ</button>` : ''}</div></div>
        ${sub === 'read' ? prReadHtml() : prMedHtml()}
    </div>`;
};

/* ───────── สวดมนต์: หนังสือแบบพลิกหน้า ───────── */
function prBook() { const cfg = prCfg(), p = prP(); return cfg.books.find(b => b.id === p.bookId) || prDef(cfg.books); }
function prPage(b) { const n = Number(prP().pages[b.id]) || ((b.shortcuts || [])[0] || {}).page || 1; return Math.max(1, Math.min(b.count || 1, n)); }
function prPageSrc(b, n) { return b.base + 'p' + String(n).padStart(3, '0') + '.' + (b.ext || 'png'); }
function prReadHtml() {
    const cfg = prCfg(), b = prBook();
    if (!b) return `<div class="pr-empty">ยังไม่มีหนังสือสวดมนต์ที่เผยแพร่</div>`;
    const bookSel = cfg.books.length > 1 ? `<select class="pr-sel" onchange="prP().bookId=this.value;prSave();renderApp()" aria-label="เลือกหนังสือ">${cfg.books.map(x => `<option value="${esc(x.id)}" ${x.id === b.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>` : '';
    if (b.kind === 'link') {
        const did = prDriveId(b.url);
        return `<div class="pr-book-wrap">${bookSel}<h2 class="pr-h">${esc(b.title)}</h2>
            ${did ? `<iframe class="pr-frame" src="https://drive.google.com/file/d/${esc(did)}/preview" allow="fullscreen" loading="lazy" title="${esc(b.title)}"></iframe>` : ''}
            <p><a class="pr-btn pr-main" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">เปิดหนังสือในแท็บใหม่</a></p></div>`;
    }
    const n = prPage(b);
    return `<div class="pr-book-wrap">
        ${bookSel}
        <nav class="pr-short" aria-label="ปุ่มลัด">${(b.shortcuts || []).map(s => `<button type="button" class="pr-chip" onclick="prGo(${s.page})">${esc(s.label)} <small>หน้า ${s.page}</small></button>`).join('')}
            ${(b.chapters || []).length ? `<select class="pr-sel" aria-label="เลือกบท" onchange="if(this.value)prGo(+this.value);this.value=''"><option value="">เลือกบท…</option>${b.chapters.map(s => `<option value="${s.page}">${esc(s.label)} (หน้า ${s.page})</option>`).join('')}</select>` : ''}</nav>
        <div class="pr-desk" id="pr-desk" tabindex="0" aria-label="หนังสือสวดมนต์ ใช้ปุ่มลูกศรซ้ายขวาเพื่อพลิกหน้า">
            <img id="pr-page" alt="หน้าที่ ${n}" src="${esc(prPageSrc(b, n))}" draggable="false" decoding="async">
        </div>
        <div class="pr-bar">
            <button type="button" class="pr-btn" id="pr-prev" onclick="prGo(prCurPage()-1)" ${n <= 1 ? 'disabled' : ''}>‹ ก่อนหน้า</button>
            <label class="pr-pg">หน้า <input id="pr-num" type="number" min="1" max="${b.count}" value="${n}" onchange="prGo(+this.value)" onkeydown="if(event.key==='Enter')this.blur()"> / ${b.count}</label>
            <button type="button" class="pr-btn" id="pr-next" onclick="prGo(prCurPage()+1)" ${n >= b.count ? 'disabled' : ''}>ถัดไป ›</button>
            <span class="pr-gap"></span>
            <button type="button" class="pr-btn" aria-label="ย่อ" onclick="prZoom(-.25)">−</button>
            <button type="button" class="pr-btn" id="pr-fit" onclick="prP().wide=!prP().wide;prP().zoom=1;prSave();prSize()">${prP().wide ? 'พอดีหน้า' : 'เต็มความกว้าง'}</button>
            <button type="button" class="pr-btn" aria-label="ขยาย" onclick="prZoom(.25)">＋</button>
            <button type="button" class="pr-btn" id="pr-full" onclick="prBookFull()">เต็มจอ</button>
        </div>
        ${b.source || b.url ? `<p class="pr-src">${b.url ? `<a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.title)}</a>` : esc(b.title)}${b.source ? ' · ' + esc(b.source) : ''}</p>` : ''}
    </div>`;
}
window.prCurPage = function () { const b = prBook(); return b ? prPage(b) : 1; };
window.prGo = function (i) {
    const b = prBook(); if (!b || b.kind === 'link') return;
    const old = prPage(b), n = Math.max(1, Math.min(b.count, Math.round(Number(i)) || old));
    prP().pages[b.id] = n; prSave();
    const img = document.getElementById('pr-page');
    if (!img) return renderApp();
    img.src = prPageSrc(b, n); img.alt = 'หน้าที่ ' + n;
    const num = document.getElementById('pr-num'); if (num) num.value = n;
    const pv = document.getElementById('pr-prev'), nx = document.getElementById('pr-next');
    if (pv) pv.disabled = n <= 1; if (nx) nx.disabled = n >= b.count;
    const desk = document.getElementById('pr-desk'); if (desk) desk.scrollTo(0, 0);
    if (n !== old && img.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        img.animate([{ transform: `perspective(1800px) rotateY(${n > old ? -55 : 55}deg)`, opacity: .35 }, { transform: 'perspective(1800px) rotateY(0deg)', opacity: 1 }], { duration: 320, easing: 'ease-out' });
    prPreload(b, n);
};
function prPreload(b, n) { [n + 1, n - 1].forEach(k => { if (k >= 1 && k <= b.count) { const i = new Image(); i.src = prPageSrc(b, k); } }); }
window.prZoom = function (d) { const p = prP(); p.zoom = Math.min(4, Math.max(.5, (p.zoom || 1) + d)); prSave(); prSize(); };
window.prSize = function () {
    const desk = document.getElementById('pr-desk'), img = document.getElementById('pr-page'); if (!desk || !img) return;
    const p = prP(), full = document.fullscreenElement === desk;
    const h = full ? window.innerHeight - 20 : Math.max(420, window.innerHeight - 260);
    const w = (p.wide ? desk.clientWidth - 16 : Math.min(desk.clientWidth - 16, h * 0.707)) * (p.zoom || 1);
    img.style.width = Math.round(w) + 'px';
    const fit = document.getElementById('pr-fit'); if (fit) fit.textContent = p.wide ? 'พอดีหน้า' : 'เต็มความกว้าง';
};
window.prBookFull = async function () {
    const desk = document.getElementById('pr-desk'); if (!desk) return;
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await (desk.requestFullscreen || desk.webkitRequestFullscreen).call(desk); }
    catch (e) { showToast('เบราว์เซอร์นี้ไม่รองรับเต็มจอ ลองหมุนจอแนวนอนหรือกด "เต็มความกว้าง"', 'info'); }
};
document.addEventListener('fullscreenchange', () => { const f = document.getElementById('pr-full'); if (f) f.textContent = document.fullscreenElement ? 'ออกเต็มจอ' : 'เต็มจอ'; setTimeout(window.prSize, 50); if (!document.fullscreenElement && prFocusOn) prExitFocus(true); });
window.addEventListener('resize', () => window.prSize && window.prSize());
document.addEventListener('keydown', e => {
    if (typeof currentTab === 'undefined' || currentTab !== 'prayer' || prP().sub === 'med') return;
    if (!document.getElementById('pr-desk') || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); prGo(prCurPage() + (e.key === 'ArrowRight' ? 1 : -1)); }
});
let prTouch = null;
document.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('#pr-desk')) prTouch = [e.touches[0].clientX, e.touches[0].clientY]; else prTouch = null; }, { passive: true });
document.addEventListener('touchend', e => {
    if (!prTouch || (prP().zoom || 1) > 1) return;
    const t = e.changedTouches[0], dx = prTouch[0] - t.clientX, dy = prTouch[1] - t.clientY; prTouch = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) prGo(prCurPage() + Math.sign(dx));
}, { passive: true });

/* ───────── ภาวนา ───────── */
function prToggle(key, label, extra) {
    return `<label class="pr-sw"><input type="checkbox" ${prP()[key] ? 'checked' : ''} onchange="prSet('${key}',this.checked)"><span class="pr-sw-ui" aria-hidden="true"></span><span>${label}</span>${extra || ''}</label>`;
}
function prRange(key, label) { return `<input type="range" min="0" max="100" value="${Number(prP()[key])}" aria-label="${label}" oninput="prSet('${key}',+this.value,true)" class="pr-range">`; }
window.prSet = function (k, v, live) {
    const p = prP(); p[k] = v; prSave();
    if (k === 'volVoice' || k === 'volAmbient') { const kind = k === 'volVoice' ? 'voice' : 'ambient'; const a = prA[kind]; if (a && !a.paused) { clearInterval(prA.fade[kind]); a.volume = v / 100; } }
    if (k === 'volBell') prSetBellVol();
    if ((k === 'voiceOn' || k === 'ambientOn') && (pm.phase === 'run')) { const kind = k === 'voiceOn' ? 'voice' : 'ambient'; v ? prPlay(kind) : prStop(kind, false); }
    if (k === 'hideTime') prUpdate(false);
    if (!live && (k === 'mins')) { if (pm.phase === 'idle' || pm.phase === 'done') { pm.phase = 'idle'; prUpdate(true); } }
};
window.prPickSound = function (kind, id) {
    const p = prP(); if (kind === 'voice') p.voiceId = id; else p.ambientId = id; prSave();
    prMsgLine(kind, '');
    const it = prItem(kind);
    const ext = document.getElementById('pr-ext-' + kind);
    if (ext) { ext.hidden = !(it && prIsYouTube(it.url)); if (it) ext.href = it.url; }
    if (pm.phase === 'run') { const a = prA[kind]; if (a) { a.pause(); a.dataset.src = ''; } prPlay(kind); }
};
window.prMinsPick = function (m) {
    const s = prCfg().settings; m = Math.round(Number(m));
    if (!(m >= 1 && m <= (s.maxMin || 120))) return showToast(`กำหนดเวลาได้ 1–${s.maxMin || 120} นาที`, 'error');
    prP().mins = m; prSave();
    if (pm.phase === 'idle' || pm.phase === 'done') { pm.phase = 'idle'; pm.result = null; }
    document.querySelectorAll('.pr-dur').forEach(b => b.classList.toggle('on', Number(b.dataset.m) === m));
    prUpdate(true);
};
function prMedHtml() {
    const cfg = prCfg(), p = prP(), s = cfg.settings, sc = prScene();
    if (pm.phase === 'done' && pm.result) return prDoneHtml();
    const voice = prItem('voice'), amb = prItem('ambient'), mins = prMins();
    const head = s.headLines.map((t, i) => i === 0 ? `<strong>${esc(t)}</strong>` : `<span>${esc(t)}</span>`).join('');
    return `<section class="pr-med">
        ${s.linkUrl ? `<a class="pr-brand" href="${esc(s.linkUrl)}" target="_blank" rel="noopener noreferrer" title="เปิดในแท็บใหม่">${head}</a>` : `<div class="pr-brand">${head}</div>`}
        <h2 class="pr-h">ตั้งเวลาภาวนา</h2>
        <p class="pr-lead">ผ่อนคลายกาย ค่อย ๆ รับรู้ลมหายใจตามธรรมชาติ</p>
        <div class="pr-scene" style="${prSceneStyle(sc, 'circle')}"></div>
        <div class="pr-stage">${prRingHtml(false)}<div class="pr-cue" aria-live="polite">${esc(pm.msg)}</div></div>
        <div class="pr-durs" role="group" aria-label="เลือกเวลา">${s.durations.map(m => `<button type="button" class="pr-dur ${m === mins ? 'on' : ''}" data-m="${m}" data-pr-lock onclick="prMinsPick(${m})">${m} นาที</button>`).join('')}
            <label class="pr-custom">กำหนดเอง <input type="number" min="1" max="${s.maxMin}" value="${mins}" data-pr-lock onchange="prMinsPick(this.value)" aria-label="กำหนดเวลาเอง (นาที)"> นาที</label></div>
        <div class="pr-ctl" data-pr-ctl="main">${prCtlHtml(false)}</div>
        <p class="pr-note">เปิดหน้านี้ไว้ระหว่างภาวนา</p>
        <div class="pr-card">
            <div class="pr-row">${prToggle('voiceOn', 'เสียงนำปฏิบัติ')}</div>
            ${cfg.voices.length ? `<select class="pr-sel" aria-label="เลือกเสียงนำปฏิบัติ" onchange="prPickSound('voice',this.value)">${cfg.voices.map(x => `<option value="${esc(x.id)}" ${voice && x.id === voice.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>` : `<div class="pr-muted">ยังไม่มีเสียงนำปฏิบัติ (ผู้ดูแลระบบเพิ่มได้)</div>`}
            ${prRange('volVoice', 'ระดับเสียงนำปฏิบัติ')}
            <a id="pr-ext-voice" class="pr-link" target="_blank" rel="noopener noreferrer" ${voice && prIsYouTube(voice.url) ? `href="${esc(voice.url)}"` : 'hidden'}>เปิดฟังเสียงนำจาก YouTube ในแท็บใหม่</a>
            <div class="pr-muted" id="pr-msg-voice"></div>
            <hr>
            <div class="pr-row">${prToggle('ambientOn', 'เสียงบรรยากาศ')}</div>
            ${cfg.ambients.length ? `<select class="pr-sel" aria-label="เลือกเสียงบรรยากาศ" onchange="prPickSound('ambient',this.value)">${cfg.ambients.map(x => `<option value="${esc(x.id)}" ${amb && x.id === amb.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>` : `<div class="pr-muted">ยังไม่มีเสียงบรรยากาศ</div>`}
            ${prRange('volAmbient', 'ระดับเสียงบรรยากาศ')}
            <div class="pr-muted" id="pr-msg-ambient"></div>
            <hr>
            <div class="pr-row">${prToggle('bellStart', 'ระฆังเริ่มต้น')}${prToggle('bellEnd', 'ระฆังสิ้นสุด')}</div>
            <div class="pr-row"><span class="pr-lbl">ระดับเสียงระฆัง</span><button type="button" class="pr-btn pr-small" onclick="prBellStrike()">🔔 ลองฟัง</button></div>
            ${prRange('volBell', 'ระดับเสียงระฆัง')}
            <hr>
            <div class="pr-row">${prToggle('msgOn', 'ข้อความเกื้อกูลใจ')}${prToggle('hideTime', 'ซ่อนตัวเลขเวลา')}</div>
            <p class="pr-muted">เสียงนำปฏิบัติและเสียงบรรยากาศเล่นพร้อมกันได้ · เสียงบรรยากาศเล่นวนและค่อย ๆ ดังขึ้น–เบาลง</p>
        </div>
        <button type="button" class="pr-btn pr-scene-btn" onclick="prGallery()">🏞️ เลือกพื้นที่พักใจของคุณ</button>
        <p class="pr-tag">“${esc(s.tagline)}”</p>
    </section>`;
}
function prDoneHtml() {
    const r = pm.result, cfg = prCfg(), netMin = Math.floor(r.netMs / 60000), netSec = Math.floor(r.netMs / 1000) % 60;
    const t = d => new Date(d).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
    const saved = prSavedMed(r.id);
    const canSave = isStudent() && netMin >= 1;
    const anim = pm.bloomShown !== r.id; pm.bloomShown = r.id; // ภาพบัวบานเล่นครั้งเดียวต่อการภาวนาหนึ่งครั้ง
    return `<section class="pr-med pr-done${anim ? ' pr-anim' : ''}">
        <div class="pr-tree" role="img" aria-label="ดอกบัวกำลังเบ่งบาน"><span class="pr-bud"></span><span class="pr-bloom"></span></div>
        ${cfg.messages.thanks.map((m, i) => i === 0 ? `<h2 class="pr-h">${esc(m)}</h2>` : `<p class="pr-lead">${esc(m)}</p>`).join('')}
        <div class="pr-card pr-sum">
            <div><span>วันที่</span><b>${typeof formatThaiDate === 'function' ? formatThaiDate(r.date) : r.date}</b></div>
            <div><span>เวลาเริ่ม</span><b>${t(r.start)}</b></div>
            <div><span>เวลาสิ้นสุด</span><b>${t(r.end)}</b></div>
            <div><span>ปฏิบัติจริง (หักเวลาพัก)</span><b>${netMin} นาที ${netSec} วินาที</b></div>
            ${r.pausedMs >= 1000 ? `<div><span>เวลาพัก</span><b>${Math.round(r.pausedMs / 60000)} นาที</b></div>` : ''}
        </div>
        <div class="pr-ctl">
            ${canSave ? (saved ? `<span class="pr-ok">✓ ส่งข้อมูลไปที่แบบบันทึกแล้ว</span><button type="button" class="pr-btn" onclick="prToRecord(true)">เปิดแบบบันทึกอีกครั้ง</button>` : `<button type="button" class="pr-btn pr-main" onclick="prToRecord()">บันทึกการปฏิบัติธรรม</button>`) : ''}
            <button type="button" class="pr-btn" onclick="prAgain()">ภาวนาอีกครั้ง</button>
            <button type="button" class="pr-btn" onclick="prBack()">กลับสู่ห้องภาวนา</button>
        </div>
        ${isStudent() && netMin < 1 ? '<p class="pr-muted">ระยะเวลาน้อยกว่า 1 นาที จึงยังไม่บันทึกเป็นชั่วโมงปฏิบัติ</p>' : ''}
        ${isStudent() ? '<p class="pr-muted">ระบบไม่นับชั่วโมงจากการเปิดตัวจับเวลา — ชั่วโมงจะนับเมื่อท่านตรวจและกดบันทึกในแบบบันทึกการปฏิบัติธรรมประจำวันเท่านั้น</p>' : ''}
    </section>`;
}
window.prAgain = function () { pm.phase = 'idle'; pm.result = null; renderApp(); setTimeout(prStart, 50); };
window.prBack = function () { pm.phase = 'idle'; pm.result = null; renderApp(); window.scrollTo(0, 0); };

/* ───────── ส่งต่อไป "ปฏิบัติธรรมประจำวัน" (ส่วนที่ 3) ───────── */
function prSavedKey() { return 'vocpPrayerSaved:' + (currentSession ? currentSession.userId : ''); }
function prSavedMed(id) {
    try { if ((JSON.parse(localStorage.getItem(prSavedKey()) || '[]')).indexOf(id) >= 0) return true; } catch (e) { }
    const st = (appData.practiceByUser || {})[currentSession && currentSession.userId] || {};
    return (st.daily || []).some(x => x.medRef === id);
}
window.prToRecord = function (again) {
    const r = pm.result; if (!r || !isStudent()) return;
    const st = (appData.practiceByUser || {})[currentSession.userId] || {};
    if ((st.daily || []).some(x => x.medRef === r.id)) { showToast('การภาวนาครั้งนี้บันทึกไว้แล้ว — ไม่บันทึกซ้ำ', 'info'); return; }
    const netMin = Math.floor(r.netMs / 60000);
    const hm = d => { const x = new Date(d); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
    const startMin = new Date(r.start).getHours() * 60 + new Date(r.start).getMinutes();
    const endMin = (startMin + netMin) % 1440;
    const fields = {
        date: r.date, place: 'ห้องภาวนาออนไลน์ VOCP', start: hm(r.start), end: String(Math.floor(endMin / 60)).padStart(2, '0') + ':' + String(endMin % 60).padStart(2, '0'),
        act_sit: '1', medRef: r.id,
        during: r.pausedMs >= 60000 ? `(ภาวนาจริง ${netMin} นาที หักเวลาพัก ${Math.round(r.pausedMs / 60000)} นาที · เวลาสิ้นสุดจริง ${hm(r.end)} น.)` : ''
    };
    const key = typeof pmDraftLocalKey === 'function' ? pmDraftLocalKey('daily:new') : 'vocpDraft:' + currentSession.userId + ':daily:new';
    let old = null; try { old = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { }
    const hasOld = old && old.fields && Object.keys(old.fields).some(k => k !== 'date' && old.fields[k]);
    if (hasOld && old.fields.medRef !== r.id && !confirm('มีฉบับร่างการปฏิบัติประจำวันที่ยังไม่ได้บันทึกอยู่\nต้องการแทนที่ด้วยข้อมูลจากการภาวนาครั้งนี้หรือไม่?')) return;
    try { localStorage.setItem(key, JSON.stringify({ fields, savedAt: new Date().toISOString(), synced: false })); } catch (e) { }
    if (appData.practiceDrafts) delete appData.practiceDrafts['daily:new'];
    try { const L = JSON.parse(localStorage.getItem(prSavedKey()) || '[]'); if (L.indexOf(r.id) < 0) L.push(r.id); localStorage.setItem(prSavedKey(), JSON.stringify(L.slice(-50))); } catch (e) { }
    if (typeof pmEditDailyId !== 'undefined') try { pmEditDailyId = ''; } catch (e) { }
    sessionStorage.setItem('vocpPmSection', '3');
    if (typeof pmGo === 'function') { currentTab = 'practice_retreat'; pmGo(3); } else vpNav('practice_retreat');
    setTimeout(() => { const f = document.getElementById('pm-daily-form'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
    showToast(`เติมวันที่และเวลาให้แล้ว (ปฏิบัติจริง ${netMin} นาที) — กรุณาเพิ่มรายละเอียดแล้วกดบันทึกเพื่อยืนยัน`, 'info');
};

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
        if (p.pairSound && sc && sc.ambientId && cfg.ambients.some(a => a.id === sc.ambientId)) { p.ambientId = sc.ambientId; if (pm.phase === 'run') { const a = prA.ambient; if (a) { a.pause(); a.dataset.src = ''; } prPlay('ambient'); } }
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
    if (prP().sub !== 'med') { prSize(); const b = prBook(); if (b && b.kind !== 'link') prPreload(b, prPage(b)); }
}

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
const PR_ED_TABS = [['books', '1. หนังสือสวดมนต์'], ['voices', '2. เสียงนำปฏิบัติ'], ['ambients', '3. เสียงบรรยากาศ'], ['scenes', '4. ภาพบรรยากาศ'], ['bells', '5. เสียงระฆัง'], ['messages', '6. ข้อความเกื้อกูลใจ'], ['settings', '7. ตั้งค่าห้องภาวนา']];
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
        <label class="pr-chk"><input type="radio" name="def-${list}" ${it.isDefault ? 'checked' : ''} onchange="prEdSet('${list}',${i},'isDefault',true,true)"> ค่าเริ่มต้น</label>
        ${extra || ''}
        <span class="pr-gap"></span>
        <button type="button" class="pr-btn pr-small" ${i === 0 ? 'disabled' : ''} onclick="prEdMove('${list}',${i},-1)" aria-label="เลื่อนขึ้น">▲</button>
        <button type="button" class="pr-btn pr-small" ${i === n - 1 ? 'disabled' : ''} onclick="prEdMove('${list}',${i},1)" aria-label="เลื่อนลง">▼</button>
        <button type="button" class="pr-btn pr-small pr-danger" onclick="prEdDel('${list}',${i})">ลบ</button>
    </div>`;
}
function prEdAudioRow(list, i, it) {
    const yt = prIsYouTube(it.url);
    return `<div class="pr-adm-row ${it.published ? '' : 'off'}">${prEdRowHead(list, i, it)}
        <div class="pr-adm-row-b"><input class="pr-in" value="${esc(it.url || '')}" ${it.kind === 'synth' ? 'disabled placeholder="เสียงสังเคราะห์ในเบราว์เซอร์ (ไม่ต้องใช้ไฟล์)"' : ''} aria-label="ลิงก์" onchange="prEdSet('${list}',${i},'url',this.value.trim())">
        ${it.kind === 'synth' ? `<button type="button" class="pr-btn pr-small" onclick="prBellSynth(prAudioCtx().currentTime+.02)">🔔 ลองฟัง</button>`
            : yt ? `<a class="pr-link" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">เปิดลิงก์ YouTube</a> <span class="pr-muted">(YouTube เล่นในแท็บใหม่ ไม่เล่นพร้อมตัวจับเวลา)</span>`
            : `<audio controls preload="none" src="${esc(prAudioSrc(it.url))}"></audio>`}
        ${it.fileId ? '<span class="pr-muted">ไฟล์ใน Google Drive</span>' : ''}</div></div>`;
}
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
    if (t === 'books') return prEd.books.map((b, i) => `<div class="pr-adm-row ${b.published ? '' : 'off'}">${prEdRowHead('books', i, b)}
        <div class="pr-adm-row-b">${b.kind === 'pages' ? `<span class="pr-muted">หนังสือแบบภาพ ${b.count} หน้า (${esc(b.base)})</span>` : `<input class="pr-in" value="${esc(b.url)}" aria-label="ลิงก์หนังสือ" onchange="prEdSet('books',${i},'url',this.value.trim())">`}
        <label>แหล่งที่มา <input class="pr-in" value="${esc(b.source || '')}" maxlength="200" oninput="prEdSet('books',${i},'source',this.value)"></label>
        ${b.kind === 'pages' ? `<label>ปุ่มลัด (บรรทัดละ 1 รายการ: ชื่อ | เลขหน้า)<textarea class="pr-in" rows="5" onchange="prEdLines('books',${i},'shortcuts',this.value)">${esc((b.shortcuts || []).map(s => s.label + ' | ' + s.page).join('\n'))}</textarea></label>
        <label>สารบัญ (บรรทัดละ 1 รายการ: ชื่อบท | เลขหน้า)<textarea class="pr-in" rows="5" onchange="prEdLines('books',${i},'chapters',this.value)">${esc((b.chapters || []).map(s => s.label + ' | ' + s.page).join('\n'))}</textarea></label>` : ''}</div></div>`).join('')
        + `<form class="pr-adm-add" onsubmit="prEdAddBook(event)"><b>+ เพิ่มหนังสือจากลิงก์</b> <span class="pr-muted">(PDF หรือ Google Drive · แสดงแบบฝังหน้าและเปิดในแท็บใหม่ — แบบพลิกหน้าใช้กับหนังสือภาพที่ติดตั้งในเว็บไซต์)</span>
            <input class="pr-in" name="title" required maxlength="80" placeholder="ชื่อหนังสือ"><input class="pr-in" type="url" name="url" required placeholder="https://…"><button type="submit" class="pr-btn pr-main">เพิ่ม</button></form>`;
    if (t === 'voices' || t === 'ambients' || t === 'bells') return (prEd[t].length ? prEd[t].map((x, i) => prEdAudioRow(t, i, x)).join('') : `<div class="pr-empty">ยังไม่มีรายการ</div>`) + prEdAddForm(t)
        + (t === 'bells' ? `<div class="pr-adm-row"><b>จำนวนครั้งและจังหวะระฆัง</b><div class="pr-adm-grid">
            <label>ระฆังเริ่มต้น (ครั้ง)<input class="pr-in" type="number" min="0" max="5" value="${prEd.bell.startCount}" onchange="prEd.bell.startCount=+this.value;prEdMark()"></label>
            <label>ห่างกัน (วินาที)<input class="pr-in" type="number" min="3" max="15" value="${prEd.bell.gapSec}" onchange="prEd.bell.gapSec=+this.value;prEdMark()"></label>
            <label>ระฆังสิ้นสุด (ครั้ง)<input class="pr-in" type="number" min="0" max="5" value="${prEd.bell.endCount}" onchange="prEd.bell.endCount=+this.value;prEdMark()"></label></div>
            <p class="pr-muted">เริ่มจับเวลาภาวนาหลังระฆังเริ่มต้นครั้งสุดท้าย (เช่น 3 ครั้ง ห่างกัน 5 วินาที = เริ่มจับเวลาวินาทีที่ 15)</p></div>` : '');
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
            else if (file.size > 15 * 1024 * 1024) throw new Error('ไฟล์ใหญ่เกิน 15 MB');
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
window.prBellSynth = prBellSynth; window.prAudioCtx = prAudioCtx; window.prBellStrike = prBellStrike; window.prP = prP; window.prSave = prSave;
window.prState = () => ({ phase: pm.phase, remaining: pm.remaining, total: pm.total, result: pm.result, msg: pm.msg, paused: pm.paused });
window.prDefaults = () => clone(PR_DEFAULT);
window.prCfgNow = prCfg;
})();
