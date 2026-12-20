/* Mindful Check-in / Check-out ใจ และระดับพลังชีวิต (18b3 · 18/12/2569)
 * - เปิดเองหลังบันทึกเวลาเข้า/ออกเรียนลงเซิร์ฟเวอร์สำเร็จ (แสดงเวลาที่บันทึกจริง) หรือกดจากการ์ดเช็กชื่อ
 * - ไม่มีการเลือกไว้ล่วงหน้า · ทุกข้อข้ามได้ · ไม่มีผลต่อเวลาเรียน · บันทึกผ่าน lmsMindfulSave (แยกจากเช็กชื่อ)
 * - ภาพทั้งหมดวาดด้วย SVG ในไฟล์นี้ ไม่โหลดรูปภายนอก
 */
(function () {
    const MOODS = {
        in: ['สดชื่น', 'สงบ', 'กระตือรือร้น', 'เหนื่อยล้า', 'กังวล', 'เฉย ๆ'],
        out: ['เบิกบาน', 'สงบ', 'อิ่มใจ', 'เหนื่อยล้า', 'กังวล', 'เฉย ๆ']
    };
    const TINT = { 'สดชื่น': '#fbe7e1', 'เบิกบาน': '#fbe7e1', 'สงบ': '#e6efe1', 'กระตือรือร้น': '#fbf0d9', 'อิ่มใจ': '#fbe6e6',
        'เหนื่อยล้า': '#f6f0dc', 'กังวล': '#ece6f3', 'เฉย ๆ': '#e3edf3' };
    const LEARNED = ['ได้ความรู้ใหม่', 'เกิดความคิดใหม่', 'เข้าใจสิ่งที่เรียนมากขึ้น', 'เกิดการตระหนักรู้ในตนเอง',
        'เชื่อมโยงกับประสบการณ์เดิมได้', 'ยังมีข้อสงสัย', 'ยังไม่แน่ใจ'];
    const ENERGY = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]; // 18b7: ระดับ 1–10 (เก็บเป็น ×10 เข้ากับข้อมูลเดิม 20/40/…/100)
    const BAT = ['#e06a5c', '#e8805a', '#f0a05a', '#f2bb4e', '#f2cf4a', '#cfd451', '#a8cc55', '#8cc65a', '#62b152', '#3f9b4a'];
    // 18b8: กลับมาใช้รูปแบตเตอรี่ (ตามคำขอ) — 10 ช่อง เติมตามระดับ 1–10
    function battery10(n) {
        const col = BAT[n - 1];
        const segs = Array.from({ length: 10 }, (_, i) => `<rect x="${6.5 + i * 6.5}" y="8" width="5.2" height="24" rx="1.5" fill="${i < n ? col : '#ece7dc'}"/>`).join('');
        return `<svg viewBox="0 0 84 40" class="mf-bat" aria-hidden="true"><rect x="2" y="3" width="72" height="34" rx="6" fill="#fff" stroke="#6b6458" stroke-width="3"/>${segs}<rect x="75" y="13" width="6" height="14" rx="2" fill="#6b6458"/></svg>`;
    }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    /* ── หน้าหัวกลมสีเหลืองพาสเทล ── */
    function face(mood) {
        const eyeArc = (x) => `<path d="M${x - 7} 47 q7 -8 14 0" fill="none" stroke="#6b4a2b" stroke-width="3.2" stroke-linecap="round"/>`;
        const eyeClosed = (x) => `<path d="M${x - 7} 45 q7 7 14 0" fill="none" stroke="#6b4a2b" stroke-width="3.2" stroke-linecap="round"/>`;
        const eyeDot = (x) => `<circle cx="${x}" cy="46" r="3.6" fill="#6b4a2b"/>`;
        const cheeks = '<circle cx="31" cy="60" r="6" fill="#f6a9a0" opacity=".55"/><circle cx="69" cy="60" r="6" fill="#f6a9a0" opacity=".55"/>';
        let eyes = '', mouth = '', extra = '';
        switch (mood) {
            case 'สดชื่น':
                eyes = eyeArc(38) + eyeArc(62);
                mouth = '<path d="M40 60 q10 13 20 0 z" fill="#c4473d"/>';
                extra = [0, 40, 80, 120, 160, 200, 320].map(a => `<line x1="50" y1="2" x2="50" y2="-6" stroke="#f2c230" stroke-width="3.5" stroke-linecap="round" transform="rotate(${a - 60} 50 50)"/>`).join('');
                break;
            case 'เบิกบาน':
                eyes = eyeArc(38) + eyeArc(62);
                mouth = '<path d="M38 59 q12 15 24 0 z" fill="#c4473d"/>';
                extra = '<path d="M14 18 l-6 -6 M20 12 l-2 -8" stroke="#f2c230" stroke-width="3" stroke-linecap="round"/>';
                break;
            case 'สงบ':
                eyes = eyeClosed(38) + eyeClosed(62);
                mouth = '<path d="M42 61 q8 6 16 0" fill="none" stroke="#6b4a2b" stroke-width="3" stroke-linecap="round"/>';
                break;
            case 'กระตือรือร้น':
                eyes = eyeArc(38) + eyeDot(62);
                mouth = '<path d="M40 59 q10 12 20 0 z" fill="#c4473d"/>';
                extra = '<circle cx="86" cy="14" r="7" fill="#fbe27a" stroke="#e0b52a" stroke-width="1.5"/><rect x="83" y="20" width="6" height="5" rx="1" fill="#c9c2b0"/><path d="M86 0 v-4 M97 8 l4 -3 M75 8 l-4 -3" stroke="#f2c230" stroke-width="2.5" stroke-linecap="round"/>';
                break;
            case 'อิ่มใจ':
                eyes = eyeArc(38) + eyeArc(62);
                mouth = '<path d="M43 58 q7 6 14 0" fill="none" stroke="#6b4a2b" stroke-width="3" stroke-linecap="round"/>';
                extra = '<path d="M50 92 c-14 -9 -22 -16 -22 -24 c0 -6 5 -10 10 -10 c5 0 9 3 12 7 c3 -4 7 -7 12 -7 c5 0 10 4 10 10 c0 8 -8 15 -22 24z" fill="#e8636b"/><ellipse cx="24" cy="74" rx="8" ry="6" fill="#f5cf55"/><ellipse cx="76" cy="74" rx="8" ry="6" fill="#f5cf55"/>';
                break;
            case 'เหนื่อยล้า':
                eyes = eyeClosed(38) + eyeClosed(62);
                mouth = '<ellipse cx="50" cy="64" rx="8" ry="10" fill="#8a3b2e"/>';
                extra = '<text x="74" y="22" font-size="13" font-weight="700" fill="#6b4a2b" font-family="sans-serif">z</text><text x="83" y="14" font-size="16" font-weight="700" fill="#6b4a2b" font-family="sans-serif">z</text><ellipse cx="38" cy="80" rx="9" ry="7" fill="#f5cf55" stroke="#e3b63c" stroke-width="1"/>';
                break;
            case 'กังวล':
                eyes = eyeDot(38) + eyeDot(62) + '<path d="M30 36 l12 -4 M70 36 l-12 -4" stroke="#6b4a2b" stroke-width="2.6" stroke-linecap="round"/>';
                mouth = '<path d="M40 66 q10 -9 20 0" fill="none" stroke="#6b4a2b" stroke-width="3" stroke-linecap="round"/>';
                extra = '<path d="M84 52 q5 9 0 13 q-5 -4 0 -13z" fill="#7cc0e8"/>';
                break;
            default: // เฉย ๆ
                eyes = eyeDot(38) + eyeDot(62);
                mouth = '<line x1="41" y1="63" x2="59" y2="63" stroke="#6b4a2b" stroke-width="3" stroke-linecap="round"/>';
        }
        return `<svg viewBox="-6 -10 112 112" class="mf-face" aria-hidden="true">
            <defs><radialGradient id="mfg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff1a8"/><stop offset="1" stop-color="#f6cf55"/></radialGradient></defs>
            ${extra.startsWith('<line') ? extra : ''}<circle cx="50" cy="50" r="38" fill="url(#mfg)"/>${cheeks}${eyes}${mouth}${extra.startsWith('<line') ? '' : extra}</svg>`;
    }

    /* ── แบตเตอรี่พลังชีวิต 5 ระดับ (รูปแบบเดียวกันทั้งสองหน้า) ── */

    let st = null; // { sesId, phase, time, mood, energy, learned:Set, busy }

    function keyOf(sesId, phase) { return `${currentSession.userId}_${sesId}_${phase}`; }
    function answered(sesId, phase) { return !!((appData.mindful || {})[keyOf(sesId, phase)]); }

    function render() {
        const el = document.getElementById('mf-root');
        if (!el || !st) return;
        const isIn = st.phase === 'in';
        const keep = el.scrollTop; // กดเลือกแล้วไม่เด้งกลับขึ้นบนสุด (มือถือ)
        el.innerHTML = `<div class="mf-card" role="dialog" aria-modal="true" aria-labelledby="mf-title">
            <div class="mf-leaf mf-leaf-l" aria-hidden="true"></div><div class="mf-leaf mf-leaf-r" aria-hidden="true"></div>
            <div class="mf-brand">VOCP Learning Space</div>
            <h2 id="mf-title" class="mf-title">${isIn ? 'Check-in ใจ' : 'Check-out ใจ'}</h2>
            ${st.time ? `<div class="mf-time"><span class="mf-tick">✓</span> ${isIn ? 'บันทึกเวลาเข้าเรียนแล้ว' : 'บันทึกเวลาออกแล้ว'} ${esc(st.time)}</div>` : ''}
            <div class="mf-q"><h3>${isIn ? 'ก่อนเรียน' : 'หลังเรียน'} ขณะนี้ท่านรู้สึกอย่างไร?</h3><span class="mf-hint">เลือกได้ 1 ข้อ</span></div>
            <div class="mf-moods" role="radiogroup" aria-label="ความรู้สึก">${MOODS[st.phase].map(m => `
                <button type="button" role="radio" aria-checked="${st.mood === m}" class="mf-mood ${st.mood === m ? 'is-on' : ''}" style="--tint:${TINT[m]}" onclick="mfPick('mood','${m}')">
                    ${face(m)}<span>${m}</span>${st.mood === m ? '<i class="mf-check">✓</i>' : ''}</button>`).join('')}</div>
            <div class="mf-q"><h3>ขณะนี้ท่านมีพลังชีวิตอยู่ในระดับใด?</h3></div>
            <div class="mf-bats mf-bats10" role="radiogroup" aria-label="ระดับพลังชีวิต 1 ถึง 10">${ENERGY.map((v, i) => `
                <button type="button" role="radio" aria-checked="${st.energy === v}" aria-label="ระดับ ${i + 1}" class="mf-batbtn ${st.energy === v ? 'is-on' : ''}" onclick="mfPick('energy',${v})">
                    ${battery10(i + 1)}<span>${i + 1}</span>${st.energy === v ? '<i class="mf-check">✓</i>' : ''}</button>`).join('')}</div>
            <div class="mf-energy-scale"><span>1 = พลังน้อย</span><span>10 = เต็มเปี่ยม</span></div>
            ${isIn ? '' : `<div class="mf-q"><h3>วันนี้ท่านได้เรียนรู้อะไรบ้าง?</h3><span class="mf-hint">เลือกได้มากกว่า 1 ข้อ</span></div>
            <div class="mf-learn">${LEARNED.map((x, i) => `<label class="mf-li"><input type="checkbox" ${st.learned.has(x) ? 'checked' : ''} onchange="mfPick('learned',${i})"><span>${x}</span></label>`).join('')}</div>`}
            ${isIn ? `<div class="mf-lotus" aria-hidden="true">${lotus()}</div><p class="mf-quote">ลองหยุดสักครู่ แล้วฟังใจตนเอง</p>` : ''}
            <div class="mf-msg" id="mf-msg" role="status"></div>
            <div class="mf-foot">
                <span class="mf-note">ตอบตามสมัครใจ ไม่มีผลต่อเวลาเรียน</span>
                <div class="mf-btns"><button type="button" class="mf-save" onclick="mfSave()" ${st.busy ? 'disabled' : ''}>${st.busy ? 'กำลังบันทึก…' : (isIn ? 'บันทึก Check-in ใจ' : 'บันทึก Check-out ใจ')}</button>
                <button type="button" class="mf-skip" onclick="mfClose()">ข้าม</button></div>
            </div></div>`;
        el.scrollTop = keep;
    }
    function lotus() {
        const p = (r, c) => `<path d="M60 52 C${52} 40 ${54} 22 60 12 C${66} 22 ${68} 40 60 52Z" fill="${c}" transform="rotate(${r} 60 52)"/>`;
        return `<svg viewBox="0 0 120 64" width="120" height="64"><ellipse cx="60" cy="56" rx="54" ry="7" fill="#cfe6dc"/><ellipse cx="28" cy="55" rx="16" ry="5" fill="#8fbf7a"/><ellipse cx="94" cy="55" rx="16" ry="5" fill="#8fbf7a"/>
            ${p(-60, '#f6c3d2')}${p(60, '#f6c3d2')}${p(-30, '#f3a9c0')}${p(30, '#f3a9c0')}${p(0, '#ee8fae')}</svg>`;
    }

    window.mfPick = function (k, v) {
        if (!st) return;
        if (k === 'learned') { const x = LEARNED[v]; st.learned.has(x) ? st.learned.delete(x) : st.learned.add(x); return; } // ไม่ต้องวาดใหม่
        st[k] = st[k] === v ? null : v; // กดซ้ำ = ยกเลิกการเลือก
        render();
    };
    window.mfOpen = function (sesId, phase, time) {
        if (!currentSession || currentSession.role !== 'student' || currentSession.viewAs) return;
        const old = (appData.mindful || {})[keyOf(sesId, phase)] || null;
        const att = (appData.attendance || {})[`${currentSession.userId}_${sesId}`] || {};
        st = { sesId, phase, time: time || att[phase === 'in' ? 'checkInTime' : 'checkOutTime'] || '',
            mood: old && old.mood || null, energy: old && Number(old.energy) || null,
            learned: new Set(old && old.learned ? String(old.learned).split(', ') : []), busy: false };
        let el = document.getElementById('mf-root');
        if (!el) { el = document.createElement('div'); el.id = 'mf-root'; el.className = 'mf-overlay'; document.body.appendChild(el); }
        el.classList.add('is-open');
        document.body.classList.add('mf-lock');
        render();
        setTimeout(() => el.querySelector('.mf-mood')?.focus(), 50);
    };
    window.mfClose = function () {
        st = null;
        const el = document.getElementById('mf-root');
        if (el) { el.classList.remove('is-open'); el.innerHTML = ''; }
        document.body.classList.remove('mf-lock');
    };
    window.mfSave = async function () {
        if (!st || st.busy) return;
        const learned = [...st.learned];
        if (!st.mood && !st.energy && !learned.length) { const m = document.getElementById('mf-msg'); if (m) m.textContent = 'ยังไม่ได้เลือกคำตอบ — กด "ข้าม" ได้หากไม่ต้องการตอบ'; return; }
        st.busy = true; render();
        try {
            const d = await lmsCall('lmsMindfulSave', { sessionId: st.sesId, phase: st.phase, mood: st.mood || '', energy: st.energy || 0, learned });
            appData.mindful = Object.assign({}, appData.mindful || {}, { [d.record.id]: d.record });
            const ph = st.phase;
            mfClose();
            showToast(ph === 'in' ? 'บันทึก Check-in ใจแล้ว ขอให้เรียนอย่างมีความสุข 🌿' : 'บันทึก Check-out ใจแล้ว ขออนุโมทนา 🙏');
            if (typeof renderApp === 'function') renderApp();
        } catch (e) {
            if (e.auth) { mfClose(); handleAuthExpired(e.message); return; }
            if (st) { st.busy = false; render(); const m = document.getElementById('mf-msg'); if (m) m.textContent = e.message + ' (เวลาเรียนบันทึกไว้แล้ว ไม่ได้รับผลกระทบ)'; }
        }
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && st) mfClose(); });

    /** ปุ่มบนการ์ดเช็กชื่อ: เปิด Check-in/out ใจได้ภายหลัง (ถ้ายังไม่ได้ตอบ) */
    window.mfCardButtons = function (sesId) {
        if (!currentSession || currentSession.role !== 'student' || currentSession.viewAs) return '';
        const att = (appData.attendance || {})[`${currentSession.userId}_${sesId}`] || {};
        const b = (ph, label) => `<button type="button" onclick="mfOpen('${esc(sesId)}','${ph}')" class="mf-cardbtn ${answered(sesId, ph) ? 'is-done' : ''}">${answered(sesId, ph) ? '✓ ' : '🌿 '}${label}</button>`;
        return (att.checkInTime ? b('in', 'Check-in ใจ') : '') + (att.checkOutTime ? b('out', 'Check-out ใจ') : '');
    };
    window.mfAnswered = answered;
})();
