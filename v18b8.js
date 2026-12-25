/* ═══ VOCP 18b8 · Live Classroom Interactive (20.12.2569) ═══
 * ต่อยอดห้องเรียนสด 18b7 — แถบเครื่องมือ 10 อย่าง · จอนำเสนอแยกหน้าต่างเดียว เปลี่ยนกิจกรรมได้โดยไม่ต้องแชร์ Zoom ใหม่
 * จอนำเสนอได้รับเฉพาะผลรวม/ข้อความที่อาจารย์อนุมัติ (ไม่มี token · ไม่มีชื่อ ยกเว้นคำถามที่ผู้ถามเลือกแสดงชื่อ)
 * นักศึกษา: การ์ด "กิจกรรมสดในห้องเรียน" บน Dashboard (ดึงสถานะทุก 15 วินาที · ไม่เปลี่ยนหน้าที่กำลังใช้)
 * ไม่บันทึกชั่วโมงเรียน/ชั่วโมงปฏิบัติธรรมจากกิจกรรมสด
 */
(function () {
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const jsq = s => esc(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
    const TOOLS = [['checkin', '🌿', 'เช็กอิน • เช็กใจ'], ['checkout', '🌙', 'เช็กเอาต์ • เช็กใจ'], ['poll', '📊', 'Live Poll'], ['wordcloud', '☁️', 'Word Cloud'],
        ['random', '🎲', 'สุ่มกลุ่ม'], ['timer', '⏱️', 'จับเวลา'], ['qa', '🙋', 'Q&A'], ['reflection', '🍃', 'Reflection'], ['meditation', '🪷', 'ภาวนา'], ['summary', '📋', 'สรุปผล']];
    const TNAME = Object.fromEntries(TOOLS.map(t => [t[0], t[2]]));
    const POLL_KINDS = [['single', 'เลือกคำตอบเดียว'], ['multi', 'เลือกได้หลายคำตอบ'], ['yesno', 'ใช่ / ไม่ใช่'], ['agree', 'เห็นด้วย / ไม่เห็นด้วย'], ['likert5', 'ระดับความคิดเห็น 1–5'], ['score10', 'ระดับคะแนน 1–10']];
    const WC_EX = ['วันนี้ใจของท่านเป็นอย่างไร', 'สิ่งที่ได้เรียนรู้ในวันนี้คืออะไร', 'หนึ่งคำที่สะท้อนความรู้สึกของท่านในขณะนี้', 'เมื่อพูดถึงความทุกข์ ท่านนึกถึงคำว่าอะไร'];
    const RF_EX = ['วันนี้ท่านได้เรียนรู้อะไรเกี่ยวกับตนเอง', 'สิ่งใดที่กระทบใจท่านมากที่สุด', 'ท่านจะนำสิ่งที่เรียนรู้ไปใช้ในชีวิตอย่างไร'];
    const SHAPES = [['cloud', 'เมฆคำ'], ['heart', 'รูปหัวใจ'], ['tree', 'รูปต้นไม้'], ['lotus', 'รูปดอกบัว']];
    const PALETTE = ['#1F5A3A', '#2E7D55', '#B8892B', '#5E8C3A', '#C9A227', '#3F7F6B', '#8A6D1F', '#4C9A6A', '#A87B2C', '#2D6B4F'];
    const DUR = [[0, 'ไม่จำกัดเวลา'], [30, '30 วินาที'], [60, '1 นาที'], [120, '2 นาที'], [180, '3 นาที'], [300, '5 นาที'], [600, '10 นาที']];
    const QA_ST = { new: 'ใหม่', show: 'ขึ้นจอ', pin: 'ปักหมุด', answered: 'ตอบแล้ว', hidden: 'ซ่อน', later: 'ตอบภายหลัง' };

    const v8 = window.v8 = { tool: 'checkin', screen: '', hidden: false, acts: [], templates: [], sesId: '', loading: false, sel: {}, res: {}, lastRes: 0,
        preview: false, sound: true, paired: false,
        timer: { total: 300, left: 300, endAt: 0, running: false, title: '', note: '', alerted: {} },
        random: { picked: [], history: [], noRepeat: true, exclude: true, use: null, spinning: false, last: 0, order: [] },
        med: { scene: '', ambient: '', voice: '', mins: 10, endAt: 0, left: 600, running: false, view: 'scene', book: '', page: 0 },
        summary: null };
    try { const t = JSON.parse(localStorage.getItem('v8timer') || 'null'); if (t) Object.assign(v8.timer, t, { alerted: {} }); } catch (e) { /* ไม่มี */ }
    const lc = () => window.v7lc;
    const actsOf = type => v8.acts.filter(a => a.type === type);
    const curAct = type => v8.acts.find(a => a.id === v8.sel[type]) || actsOf(type).slice(-1)[0] || null;

    /* ───────────── ข้อมูลกิจกรรม (เฉพาะผู้ควบคุม) ───────────── */
    async function loadActs(force) {
        const sid = lc() && lc().sesId; if (!sid) return;
        if (!force && v8.sesId === sid) return;
        v8.sesId = sid; v8.loading = true;
        try { const r = await lmsCall('lmsLiveList', { sessionId: sid }); if (v8.sesId === sid) { v8.acts = r.acts; v8.templates = r.templates; } }
        catch (e) { showToast(e.message, 'error'); }
        finally { v8.loading = false; }
        repaint();
    }
    async function fetchRes(a, fresh) {
        if (!a || !['poll', 'wordcloud', 'qa', 'reflection'].includes(a.type)) return;
        try { const r = await lmsCall('lmsLiveResults', { id: a.id, fresh: !!fresh }); v8.res[a.id] = r.result; const x = v8.acts.find(y => y.id === a.id); if (x) x.status = r.status; }
        catch (e) { if (e.auth) return handleAuthExpired(e.message); }
        repaint(true);
    }
    function repaint(resultsOnly) {
        // resultsOnly: อัปเดตเฉพาะผล ไม่สร้างฟอร์มใหม่ระหว่างที่ผู้สอนกำลังพิมพ์
        if (resultsOnly) { const rr = document.getElementById('v8-results'); if (rr) rr.innerHTML = resultsHtml(); presUpdate(); return; }
        const el = document.getElementById('v8-tool'); if (el) { const y = window.scrollY; el.innerHTML = toolHtml(); window.scrollTo(0, y); }
        presUpdate();
    }

    /* ───────────── แผงควบคุม ───────────── */
    window.v8Panel = function () {
        if (lc() && lc().sesId && v8.sesId !== lc().sesId) setTimeout(() => loadActs(), 0);
        if (v8.preview) setTimeout(previewUpdate, 30);
        ensureTick();
        return `<section class="v8-panel" aria-label="เครื่องมือ Live Classroom">
            <div class="v8-tools" role="tablist">${TOOLS.map(([k, ic, l]) => `<button type="button" role="tab" aria-selected="${v8.tool === k}" class="${v8.tool === k ? 'on' : ''}${v8.screen === k ? ' live' : ''}" onclick="v8Tool('${k}')"><span aria-hidden="true">${ic}</span>${l}</button>`).join('')}</div>
            <div class="v8-actions">
                <button type="button" class="v8-pri" onclick="v8Present()">▶ เปิดจอนำเสนอแยก</button>
                <button type="button" onclick="v8Preview()">${v8.preview ? '🙈 ปิด Preview' : '👁 Preview'}</button>
                <button type="button" class="v8-show" onclick="v8Show()">📺 แสดงผลบนจอ</button>
                <button type="button" onclick="v8Hide()">${v8.hidden ? '▶ แสดงต่อ' : '⏸ ซ่อนผลชั่วคราว'}</button>
                <button type="button" onclick="v8Full()">⛶ Full Screen</button>
                <button type="button" class="v8-end" onclick="v8End()">⏹ จบกิจกรรม</button>
                <button type="button" onclick="v8RefreshAll()" title="โหลดข้อมูลล่าสุด และวาดจอนำเสนอใหม่">🔄 อัปเดต</button>
                <span class="v8-onair">${v8.screen ? `บนจอขณะนี้: <b>${esc(TNAME[v8.screen])}</b>${v8.hidden ? ' (ซ่อนอยู่)' : ''}` : 'ยังไม่ได้แสดงบนจอ'}</span>
            </div>
            ${v8.preview ? '<p class="v8-prevlab" id="v8-prevlab" aria-live="polite"></p><div class="v8-prev"><iframe id="v8-prev" title="Preview จอนำเสนอ"></iframe></div>' : ''}
            <div id="v8-tool">${toolHtml()}</div>
            <p class="lc-foot">เลือกเครื่องมือเพื่อเตรียมกิจกรรม แล้วกด “แสดงผลบนจอ” เมื่อพร้อม — จอนำเสนอเปลี่ยนตามโดยไม่ต้องแชร์ Zoom ใหม่ • จอนำเสนอไม่แสดงชื่อหรือข้อมูลรายบุคคล</p>
        </section>`;
    };
    window.v8Tool = function (k) { v8.tool = k; if (k === 'summary') loadSummary(); renderApp(); const a = curAct(k); if (a) fetchRes(a); };
    function toolHtml() {
        const f = { checkin: checkHtml, checkout: checkHtml, poll: pollHtml, wordcloud: wcHtml, random: randomHtml, timer: timerHtml, qa: qaHtml, reflection: reflHtml, meditation: medHtml, summary: sumHtml }[v8.tool];
        return f ? f() : '';
    }
    const actPick = type => {
        const list = actsOf(type), a = curAct(type);
        if (!list.length) return '';
        return `<label class="v8-row">กิจกรรมของคาบนี้<select onchange="v8Sel('${type}', this.value)">${list.map(x => `<option value="${esc(x.id)}" ${a && a.id === x.id ? 'selected' : ''}>${esc(x.title || TNAME[type])} • ${x.status === 'open' ? '🟢 เปิดรับ' : x.status === 'closed' ? 'ปิดแล้ว' : 'ร่าง'}</option>`).join('')}</select></label>`;
    };
    window.v8Sel = function (type, id) { v8.sel[type] = id; repaint(); fetchRes(curAct(type), true); };
    const ctlBtns = a => !a ? '' : `<div class="v8-ctl">${a.status === 'open'
        ? `<span class="v8-badge on">🟢 กำลังเปิดรับคำตอบ${a.closesAt ? ` • ปิดอัตโนมัติ ${esc(v7hms(a.closesAt))}` : ''}</span><button type="button" onclick="v8Ctl('${esc(a.id)}','close')">⏹ ปิดรับคำตอบ</button>`
        : `<button type="button" class="v8-pri" onclick="v8Ctl('${esc(a.id)}','open')">${a.status === 'closed' ? '🔁 เปิดรับอีกครั้ง' : '▶ เปิดรับคำตอบ'}</button>${a.status !== 'open' ? `<button type="button" onclick="v8Ctl('${esc(a.id)}','delete')">🗑 ลบ</button>` : ''}`}
        <button type="button" onclick="v8Refresh('${esc(a.id)}')">🔄 ผลล่าสุด</button></div>`;
    // 18b11: ปุ่มอัปเดตของแผงเครื่องมือ — โหลดกิจกรรม ผล และจำนวนเช็กอินใหม่ แล้ววาดจอนำเสนอใหม่ทั้งหน้า
    window.v8RefreshAll = async function () {
        const s = v8.screen || v8.tool, a = curAct(s);
        showToast('กำลังอัปเดต…');
        const jobs = [loadActs(true)];
        if (window.v7lcFetch) jobs.push(v7lcFetch(true));
        if (s === 'summary') jobs.push(loadSummary());
        await Promise.all(jobs);
        const b = curAct(s) || a; if (b) await fetchRes(b, true);
        presKey = ''; presUpdate(true); repaint();
        showToast('อัปเดตแล้ว');
    };
    window.v8Refresh = function (id) { fetchRes(v8.acts.find(a => a.id === id), true); };
    window.v8Ctl = async function (id, op) {
        if (op === 'delete' && !confirm('ลบกิจกรรมนี้? (ผลที่บันทึกไว้จะไม่แสดงในสรุป)')) return;
        try {
            const r = await lmsCall('lmsLiveCtl', { id, op });
            const i = v8.acts.findIndex(a => a.id === id);
            if (op === 'delete') v8.acts.splice(i, 1); else if (i >= 0) v8.acts[i] = r.act;
            if (r.act && r.act.result) v8.res[id] = r.act.result;
            showToast(op === 'open' ? 'เปิดรับคำตอบแล้ว — นักศึกษาเห็นการ์ดกิจกรรมบน Dashboard' : op === 'close' ? 'ปิดรับคำตอบและบันทึกผลแล้ว' : 'ลบแล้ว');
            repaint(); if (op === 'open') fetchRes(r.act, true);
        } catch (e) { showToast(e.message, 'error'); }
    };
    async function saveAct(act, toTemplate) {
        const r = await lmsCall('lmsLiveSave', { act: Object.assign({ sessionId: v8.sesId }, act) });
        v8.acts.push(r.act); v8.sel[r.act.type] = r.act.id;
        if (toTemplate) { try { const t = await lmsCall('lmsLiveSave', { act: Object.assign({}, act, { template: true }) }); v8.templates.push(t.act); } catch (e) { showToast('บันทึกลงคลังไม่สำเร็จ: ' + e.message, 'error'); } }
        return r.act;
    }
    const tplPick = type => {
        const t = v8.templates.filter(x => x.type === type);
        return t.length ? `<label class="v8-row">ใช้คำถามจากคลัง<select onchange="v8FromTpl(this.value)"><option value="">— เลือก —</option>${t.map(x => `<option value="${esc(x.id)}">${esc(x.title)}</option>`).join('')}</select></label>` : '';
    };
    window.v8FromTpl = async function (id) {
        const t = v8.templates.find(x => x.id === id); if (!t) return;
        const a = Object.assign({}, t); ['id', 'template', 'status', 'result', 'createdAt', 'createdBy', 'createdById', 'updatedAt', 'sessionId', 'openedAt', 'closesAt', 'closedAt'].forEach(k => delete a[k]);
        try { await saveAct(a); showToast('คัดลอกคำถามจากคลังเข้าคาบนี้แล้ว'); repaint(); } catch (e) { showToast(e.message, 'error'); }
    };

    /* ── 1–2 เช็กอิน / เช็กเอาต์ (ใช้ข้อมูลห้องเรียนสด 18b7) ── */
    function checkHtml() {
        const L = lc(), T = (k, label) => `<label class="lc-tg"><input type="checkbox" ${L.show[k] ? 'checked' : ''} onchange="v7LcToggle('${k}', this.checked)"> ${label}</label>`;
        return `<h3>${v8.tool === 'checkin' ? 'วันนี้...ใจของเราเป็นอย่างไร (ก่อนเรียน)' : 'หลังเรียนวันนี้...ใจเราเป็นอย่างไร'}</h3>
            <div class="lc-tgs">${T(v8.tool === 'checkin' ? 'checkin' : 'checkout', v8.tool === 'checkin' ? 'จำนวนผู้เช็กอิน' : 'จำนวนผู้เช็กเอาต์')}${T('mind', 'จำนวนผู้เช็กใจ')}${T('mood', 'อารมณ์ภาพรวม')}${T('energy', 'พลังชีวิตเฉลี่ย')}${T('tree', 'ต้นไม้แห่งความรู้สึก')}${v8.tool === 'checkout' ? T('compare', 'เปรียบเทียบก่อน/หลังเรียน') : ''}</div>
            <p class="v8-ckn" id="v8-ckn" aria-live="polite">${window.v7lcCountsHtml ? v7lcCountsHtml() : ''}</p>
            <p class="lc-foot">ตัวเลขอัปเดตอัตโนมัติทุก 5 วินาที (รายชื่อรายบุคคลอยู่ด้านล่าง) • อารมณ์และพลังชีวิตแสดงเมื่อมีผู้ตอบอย่างน้อย ${v7MOOD.MIN_GROUP} คน</p>`;
    }

    /* ── 3 Live Poll ── */
    function pollHtml() {
        const a = curAct('poll');
        return `<div class="v8-grid"><div>
            <h3>สร้างคำถามใหม่</h3>
            <form class="v8-form" onsubmit="event.preventDefault(); v8PollNew(this)">
                <label>รูปแบบ<select name="kind" onchange="this.form.options.closest('label').hidden = !['single','multi'].includes(this.value)">${POLL_KINDS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
                <label>คำถาม<input name="title" maxlength="200" required placeholder="เช่น วันนี้ท่านเข้าใจเนื้อหามากน้อยเพียงใด"></label>
                <label>ตัวเลือก (บรรทัดละ 1 ข้อ)<textarea name="options" rows="4" placeholder="ตัวเลือกที่ 1&#10;ตัวเลือกที่ 2"></textarea></label>
                <label>เวลาตอบ<select name="dur">${DUR.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
                <label>กราฟ<select name="chart"><option value="bar">กราฟแท่ง</option><option value="pie">กราฟวงกลม</option></select></label>
                <label class="v8-chk"><input type="checkbox" name="hide"> ซ่อนผลจนกว่าจะปิดรับคำตอบ</label>
                <label class="v8-chk"><input type="checkbox" name="change"> อนุญาตให้แก้คำตอบ</label>
                <label class="v8-chk"><input type="checkbox" name="tpl"> บันทึกไว้ใช้ครั้งถัดไป</label>
                <button type="submit" class="v8-pri">＋ สร้างคำถาม</button>
            </form>${tplPick('poll')}</div>
            <div>${actPick('poll')}${a ? `<h3>${esc(a.title)}</h3><p class="lc-foot">${esc((POLL_KINDS.find(k => k[0] === a.kind) || [])[1] || '')}${a.hideUntilClosed ? ' • ซ่อนผลจนปิดรับ' : ''}</p>${ctlBtns(a)}<div id="v8-results">${resultsHtml()}</div>` : '<p class="lc-empty">ยังไม่มีคำถามในคาบนี้</p>'}</div></div>`;
    }
    window.v8PollNew = async function (f) {
        const b = f.querySelector('button[type=submit]'); b.disabled = true;
        try {
            await saveAct({ type: 'poll', kind: f.kind.value, title: f.title.value, options: f.options.value.split('\n').map(x => x.trim()).filter(Boolean), durationSec: Number(f.dur.value), chart: f.chart.value, hideUntilClosed: f.hide.checked, allowChange: f.change.checked }, f.tpl.checked);
            showToast('สร้างคำถามแล้ว — กด “เปิดรับคำตอบ” เมื่อพร้อม'); repaint();
        } catch (e) { b.disabled = false; showToast(e.message, 'error'); }
    };
    function pollChart(a, r, big) {
        const counts = (r && r.counts) || a.options.map(() => 0), tot = counts.reduce((x, y) => x + y, 0) || 0;
        const pct = n => tot ? Math.round(n * 1000 / tot) / 10 : 0;
        if (a.chart === 'pie') {
            let ang = -Math.PI / 2; const R = 100, C = 110;
            const seg = counts.map((n, i) => {
                if (!n) return '';
                const a0 = ang, a1 = ang + (n / tot) * Math.PI * 2; ang = a1;
                if (n === tot) return `<circle cx="${C}" cy="${C}" r="${R}" fill="${PALETTE[i % PALETTE.length]}"/>`;
                const p = (t) => `${C + R * Math.cos(t)},${C + R * Math.sin(t)}`;
                return `<path d="M${C},${C} L${p(a0)} A${R},${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z" fill="${PALETTE[i % PALETTE.length]}"/>`;
            }).join('');
            return `<div class="v8-pie${big ? ' big' : ''}"><svg viewBox="0 0 220 220" role="img" aria-label="กราฟวงกลม">${tot ? seg : `<circle cx="${C}" cy="${C}" r="${R}" fill="#EEE9D8"/>`}</svg>
                <ul>${a.options.map((o, i) => `<li><i style="background:${PALETTE[i % PALETTE.length]}"></i>${esc(o)} <b>${counts[i]}</b> (${pct(counts[i])}%)</li>`).join('')}</ul></div>`;
        }
        const max = Math.max(1, ...counts);
        return `<div class="v8-bars${big ? ' big' : ''}">${a.options.map((o, i) => `<div class="v8-bar"><span class="v8-bl">${esc(o)}</span><span class="v8-bt"><i style="width:${counts[i] / max * 100}%;background:${PALETTE[i % PALETTE.length]}"></i></span><b>${counts[i]}</b><small>${pct(counts[i])}%</small></div>`).join('')}</div>`;
    }

    /* ── 4 Word Cloud ── */
    function wcHtml() {
        const a = curAct('wordcloud');
        return `<div class="v8-grid"><div><h3>สร้างคำถาม Word Cloud</h3>
            <form class="v8-form" onsubmit="event.preventDefault(); v8WcNew(this)">
                <label>คำถามปลายเปิดสั้น ๆ<input name="title" list="v8-wcex" maxlength="200" required placeholder="${esc(WC_EX[0])}"></label>
                <datalist id="v8-wcex">${WC_EX.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
                <label>จำนวนคำต่อคน<select name="max"><option value="1">1 คำ</option><option value="2">2 คำ</option><option value="3">3 คำ</option></select></label>
                <label>รูปแบบการแสดงผล<select name="shape">${SHAPES.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
                <label>เวลาตอบ<select name="dur">${DUR.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
                <label class="v8-chk"><input type="checkbox" name="tpl"> บันทึกไว้ใช้ครั้งถัดไป</label>
                <button type="submit" class="v8-pri">＋ สร้างคำถาม</button></form>${tplPick('wordcloud')}</div>
            <div>${actPick('wordcloud')}${a ? `<h3>${esc(a.title)}</h3>${ctlBtns(a)}
                <label class="v8-row">รูปแบบบนจอ<select onchange="v8WcShape('${esc(a.id)}', this.value)">${SHAPES.map(([k, l]) => `<option value="${k}" ${a.shape === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
                <div id="v8-results">${resultsHtml()}</div>` : '<p class="lc-empty">ยังไม่มีคำถามในคาบนี้</p>'}</div></div>`;
    }
    window.v8WcNew = async function (f) {
        const b = f.querySelector('button[type=submit]'); b.disabled = true;
        try { await saveAct({ type: 'wordcloud', title: f.title.value, maxWords: Number(f.max.value), shape: f.shape.value, durationSec: Number(f.dur.value) }, f.tpl.checked); showToast('สร้างคำถามแล้ว'); repaint(); }
        catch (e) { b.disabled = false; showToast(e.message, 'error'); }
    };
    window.v8WcShape = function (id, shape) { const a = v8.acts.find(x => x.id === id); if (a) { a.shape = shape; presUpdate(true); drawPreviewCloud(); } };
    window.v8WcHide = async function (id, k, hide) {
        try { await lmsCall('lmsLiveMod', { id, key: k, hide }); fetchRes(v8.acts.find(a => a.id === id), true); } catch (e) { showToast(e.message, 'error'); }
    };
    /** จัดวางเมฆคำบน canvas: คำที่ตอบซ้ำมากใหญ่กว่า · วนก้นหอยหาตำแหน่งที่ไม่ซ้อนและอยู่ในรูปทรง */
    function inShape(shape, x, y) { // x,y ∈ [-1,1]
        if (shape === 'heart') { const X = x * 1.25, Y = -y * 1.3 + 0.25; return Math.pow(X * X + Y * Y - 1, 3) - X * X * Y * Y * Y <= 0; }
        if (shape === 'tree') return (x * x / 0.95 + (y + 0.22) * (y + 0.22) / 0.55 <= 1) || (Math.abs(x) < 0.13 && y > 0.25 && y < 0.98);
        if (shape === 'lotus') { const pet = (cx, cy, rx, ry, rot) => { const c = Math.cos(rot), s = Math.sin(rot), dx = x - cx, dy = y - cy, u = dx * c + dy * s, v = -dx * s + dy * c; return u * u / (rx * rx) + v * v / (ry * ry) <= 1; };
            return pet(0, -0.15, 0.3, 0.75, 0) || pet(-0.45, 0.05, 0.27, 0.62, -0.75) || pet(0.45, 0.05, 0.27, 0.62, 0.75) || pet(-0.72, 0.35, 0.22, 0.45, -1.25) || pet(0.72, 0.35, 0.22, 0.45, 1.25) || (y > 0.45 && y < 0.75 && Math.abs(x) < 0.85); }
        return x * x + y * y * 1.6 <= 1; // cloud
    }
    function drawCloud(canvas, words, shape, title) {
        const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
        ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#FFFDF4'; ctx.fillRect(0, 0, W, H);
        const top = title ? 70 : 10, ch = H - top - 10, cx = W / 2, cy = top + ch / 2, rx = W * 0.46, ry = ch * 0.48;
        // พื้นหลังรูปทรงจาง ๆ
        const img = ctx.createImageData(W, H); const tint = { cloud: [234, 244, 236], heart: [252, 232, 232], tree: [232, 244, 228], lotus: [250, 236, 240] }[shape] || [234, 244, 236];
        for (let py = 0; py < H; py += 2) for (let px = 0; px < W; px += 2) if (inShape(shape, (px - cx) / rx, (py - cy) / ry)) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const o = ((py + dy) * W + px + dx) * 4; img.data[o] = tint[0]; img.data[o + 1] = tint[1]; img.data[o + 2] = tint[2]; img.data[o + 3] = 255; }
        const bg = document.createElement('canvas'); bg.width = W; bg.height = H; bg.getContext('2d').putImageData(img, 0, 0); ctx.drawImage(bg, 0, 0);
        if (title) { ctx.fillStyle = '#1F5A3A'; ctx.font = `700 ${Math.round(W / 34)}px Sarabun, "Noto Sans Thai", Thonburi, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(title, W / 2, 38); }
        const list = words.filter(w => !w.hidden).slice(0, 80); if (!list.length) return 0;
        const maxN = list[0].n, minF = Math.max(14, W / 60), maxF = Math.min(W / 7, ch / 4.2), placed = [];
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        const fits = (x, y, w, h) => {
            const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2]];
            if (!pts.every(([px, py]) => inShape(shape, (px - cx) / rx, (py - cy) / ry))) return false;
            return !placed.some(p => x < p.x + p.w + 4 && x + w + 4 > p.x && y < p.y + p.h + 2 && y + h + 2 > p.y);
        };
        let shown = 0;
        list.forEach((wd, i) => {
            let f = minF + (maxF - minF) * Math.sqrt(wd.n / maxN);
            for (let tries = 0; tries < 4; tries++, f *= 0.78) {
                ctx.font = `${wd.n === maxN ? 800 : 700} ${Math.round(f)}px Sarabun, "Noto Sans Thai", Thonburi, sans-serif`;
                const w = ctx.measureText(wd.text).width, h = f * 1.05;
                for (let t = 0; t < 1400; t++) {
                    const ang = t * 0.35, rad = t * 0.9;
                    const x = cx + rad * Math.cos(ang) * (rx / ry) * 0.85 - w / 2, y = cy + rad * Math.sin(ang) - h / 2;
                    if (fits(x, y, w, h)) { placed.push({ x, y, w, h }); ctx.fillStyle = PALETTE[i % PALETTE.length]; ctx.fillText(wd.text, x, y + h * 0.82); shown++; return; }
                    if (rad > Math.max(rx, ry) * 1.2) break;
                }
            }
        });
        return shown;
    }
    function drawPreviewCloud() {
        const a = curAct('wordcloud'), cv = document.getElementById('v8-wc-canvas');
        if (a && cv) drawCloud(cv, (v8.res[a.id] && v8.res[a.id].words) || [], a.shape || 'cloud', '');
    }
    window.v8WcPng = function (id) {
        const a = v8.acts.find(x => x.id === id); if (!a) return;
        const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 900;
        drawCloud(cv, (v8.res[a.id] && v8.res[a.id].words) || [], a.shape || 'cloud', a.title);
        cv.toBlob(b => { const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = `wordcloud-${a.id}.png`; l.click(); }, 'image/png');
    };
    window.v8WcCsv = function (id) {
        const a = v8.acts.find(x => x.id === id), r = v8.res[id]; if (!a || !r) return;
        csvDownload(`wordcloud-${a.id}.csv`, [['คำถาม', a.title], ['ผู้ร่วมกิจกรรม', r.n], [], ['คำ', 'จำนวน', 'ซ่อน']].concat((r.words || []).map(w => [w.text, w.n, w.hidden ? 'ซ่อน' : ''])));
    };

    /* ── ผลของกิจกรรมที่เลือก (Poll / Word Cloud / Q&A / Reflection) ── */
    function resultsHtml() {
        const a = curAct(v8.tool); if (!a) return '';
        const r = v8.res[a.id], n = r ? r.n : 0, total = r ? r.total : (window.v7lc && v7lc.data ? v7lc.data.rows.length : 0);
        const head = `<p class="v8-count">ผู้ร่วมกิจกรรม <b>${n}</b> / ${total} คน</p>`;
        if (a.type === 'poll') return head + pollChart(a, r) + (a.hideUntilClosed && a.status === 'open' ? '<p class="lc-foot">🙈 จอนำเสนอซ่อนผลไว้จนกว่าจะปิดรับคำตอบ</p>' : '');
        if (a.type === 'wordcloud') {
            setTimeout(drawPreviewCloud, 0);
            const ws = (r && r.words) || [];
            return head + `<canvas id="v8-wc-canvas" width="900" height="480" class="v8-canvas" aria-label="ตัวอย่างเมฆคำ"></canvas>
                <div class="v8-ctl"><button type="button" onclick="v8WcPng('${esc(a.id)}')">🖼 บันทึก PNG</button><button type="button" onclick="v8WcCsv('${esc(a.id)}')">📥 ส่งออกข้อมูล (Excel)</button></div>
                <p class="lc-foot">ตรวจคำก่อนแสดงบนจอ — กด 🚫 เพื่อซ่อนคำที่ไม่เหมาะสม</p>
                <div class="v8-words">${ws.map(w => `<span class="${w.hidden ? 'off' : ''}">${esc(w.text)} <b>${w.n}</b><button type="button" onclick="v8WcHide('${esc(a.id)}','${jsq(w.k)}',${!w.hidden})" aria-label="${w.hidden ? 'แสดงคำนี้' : 'ซ่อนคำนี้'}">${w.hidden ? '↩' : '🚫'}</button></span>`).join('') || '<em>ยังไม่มีคำตอบ</em>'}</div>`;
        }
        if (a.type === 'qa') {
            const qs = (r && r.questions) || [];
            const order = { pin: 0, show: 1, new: 2, later: 3, answered: 4, hidden: 5 };
            return head + `<p class="lc-foot">ผู้สอนเห็นชื่อผู้ถามทุกคำถาม • “ไม่แสดงชื่อ” หมายถึงไม่แสดงชื่อบนจอนำเสนอเท่านั้น • คำถามขึ้นจอเฉพาะที่ท่านกด “ขึ้นจอ” หรือ “ปักหมุด”</p>
                <div class="v8-qs">${qs.slice().sort((x, y) => order[x.state] - order[y.state] || String(x.at).localeCompare(String(y.at))).map(q => `<div class="v8-q st-${q.state}">
                    <p>${esc(q.text)}</p><small>${esc(q.who.code || '')} ${esc(q.who.name || '')}${q.anon ? ' • 🙈 ไม่แสดงชื่อบนจอ' : ' • แสดงชื่อบนจอได้'} • ${esc(v7hms(q.at))} • <b>${QA_ST[q.state]}</b></small>
                    <div>${['show', 'pin', 'answered', 'later', 'hidden', 'new'].filter(s => s !== q.state).map(s => `<button type="button" onclick="v8QaSet('${esc(a.id)}','${jsq(q.qid)}','${s}')">${{ show: '📺 ขึ้นจอ', pin: '📌 ปักหมุด', answered: '✓ ตอบแล้ว', later: '🕓 ตอบภายหลัง', hidden: '🚫 ซ่อน', new: '↩ กลับเป็นใหม่' }[s]}</button>`).join('')}</div></div>`).join('') || '<em>ยังไม่มีคำถาม</em>'}</div>`;
        }
        if (a.type === 'reflection') {
            const ns = (r && r.notes) || [];
            return head + `<p class="lc-foot">ข้อความขึ้นจอได้เฉพาะที่นักศึกษา “ยินยอม” และท่านเลือกแล้ว • ไม่แสดงชื่อบนจอ • แยกจากบันทึกสะท้อนการเรียนรู้ส่วนบุคคล</p>
                <div class="v8-qs">${ns.map(x => `<div class="v8-q ${x.shown ? 'st-show' : ''}"><p>${esc(x.text)}</p><small>${esc(x.who.code || '')} ${esc(x.who.name || '')} • ${x.consent ? '✅ ยินยอมให้แสดงบนจอ' : '🔒 ไม่ยินยอม (ไม่ขึ้นจอ)'}</small>
                    ${x.consent ? `<div><button type="button" onclick="v8RfShow('${esc(a.id)}','${jsq(x.uid)}',${!x.shown})">${x.shown ? '↩ เอาลงจากจอ' : '📺 เลือกขึ้นจอ'}</button></div>` : ''}</div>`).join('') || '<em>ยังไม่มีข้อความ</em>'}</div>`;
        }
        return '';
    }
    window.v8QaSet = async function (id, key, state) { try { await lmsCall('lmsLiveMod', { id, key, state }); fetchRes(v8.acts.find(a => a.id === id), true); } catch (e) { showToast(e.message, 'error'); } };
    window.v8RfShow = async function (id, key, show) { try { await lmsCall('lmsLiveMod', { id, key, show }); fetchRes(v8.acts.find(a => a.id === id), true); } catch (e) { showToast(e.message, 'error'); } };

    /* ── 5 สุ่มกลุ่ม ── */
    function allGroups() { return [...new Set((appData.students || []).map(s => typeof classGroupOf === 'function' ? classGroupOf(s) : 0).filter(Boolean))].sort((a, b) => a - b); }
    function randState() {
        const R = v8.random, act = actsOf('random').slice(-1)[0];
        if (act && !R.loadedFrom) { R.loadedFrom = act.id; R.history = act.history || []; R.use = act.groups && act.groups.length ? act.groups : null; R.picked = R.history.map(h => h.g); }
        return R;
    }
    function randomHtml() {
        const R = randState(), groups = allGroups(), use = R.use || groups;
        const left = use.filter(g => !(R.exclude && R.picked.includes(g)));
        return `<h3>สุ่มกลุ่มนำเสนอ</h3>
            <p class="lc-foot">ใช้กลุ่มจากข้อมูลนักศึกษาจริง (${groups.length} กลุ่ม) • รองรับจำนวนกลุ่มที่เปลี่ยนในอนาคตโดยอัตโนมัติ</p>
            <div class="v8-groups">${groups.map(g => `<label class="${R.picked.includes(g) ? 'done' : ''}"><input type="checkbox" ${use.includes(g) ? 'checked' : ''} onchange="v8RandUse(${g}, this.checked)"> กลุ่ม ${g}${typeof classGroupName === 'function' && classGroupName(g) ? ` <small>${esc(classGroupName(g))}</small>` : ''}${R.picked.includes(g) ? ' ✓' : ''}</label>`).join('') || '<em>ยังไม่มีข้อมูลกลุ่มนักศึกษา</em>'}</div>
            <div class="v8-ctl"><label class="v8-chk"><input type="checkbox" ${R.noRepeat ? 'checked' : ''} onchange="v8.random.noRepeat = this.checked"> ไม่สุ่มซ้ำจนกว่าจะครบทุกกลุ่ม</label>
                <label class="v8-chk"><input type="checkbox" ${R.exclude ? 'checked' : ''} onchange="v8.random.exclude = this.checked; v8RepaintTool()"> ยกเว้นกลุ่มที่นำเสนอแล้ว</label>
                <label class="v8-chk"><input type="checkbox" ${v8.sound ? 'checked' : ''} onchange="v8.sound = this.checked"> เสียงประกอบ</label></div>
            <div class="v8-ctl"><button type="button" class="v8-pri" onclick="v8RandPick()" ${left.length ? '' : 'disabled'}>🎲 สุ่มกลุ่มนำเสนอ</button><button type="button" onclick="v8RandOrder()">🔀 สุ่มลำดับการนำเสนอทุกกลุ่ม</button><button type="button" onclick="v8RandReset()">↺ Reset สำหรับกิจกรรมใหม่</button></div>
            ${R.order.length ? `<p><b>ลำดับการนำเสนอ:</b> ${R.order.map((g, i) => `${i + 1}. กลุ่ม ${g}`).join(' → ')}</p>` : ''}
            <p class="v8-count">เหลือ ${left.length} กลุ่ม${R.last ? ` • ล่าสุด: <b>กลุ่มที่ ${R.last}</b>` : ''}</p>
            <details><summary>ประวัติการสุ่ม (${R.history.length})</summary><ol>${R.history.map(h => `<li>กลุ่มที่ ${h.g} • ${esc(new Date(h.at).toLocaleString('th-TH'))}</li>`).join('')}</ol></details>`;
    }
    window.v8RepaintTool = () => repaint();
    window.v8RandUse = function (g, on) { const R = randState(); const use = (R.use || allGroups()).slice(); const i = use.indexOf(g); if (on && i < 0) use.push(g); if (!on && i >= 0) use.splice(i, 1); R.use = use.sort((a, b) => a - b); repaint(); };
    async function randPersist() {
        const R = v8.random, act = actsOf('random').slice(-1)[0];
        try {
            const r = await lmsCall('lmsLiveSave', { act: { id: act ? act.id : undefined, sessionId: v8.sesId, type: 'random', title: 'สุ่มกลุ่มนำเสนอ', groups: R.use || [], history: R.history } });
            if (!act) { v8.acts.push(r.act); R.loadedFrom = r.act.id; } else Object.assign(act, r.act);
        } catch (e) { showToast('บันทึกประวัติการสุ่มไม่สำเร็จ: ' + e.message, 'error'); }
    }
    window.v8RandPick = function () {
        const R = randState(), use = R.use || allGroups();
        let pool = use.filter(g => !(R.exclude && R.picked.includes(g)));
        if (!R.exclude && R.noRepeat) { const notYet = use.filter(g => !R.picked.includes(g)); pool = notYet.length ? notYet : use; if (!notYet.length) R.picked = []; }
        if (!pool.length) return showToast('สุ่มครบทุกกลุ่มแล้ว — กด Reset เพื่อเริ่มกิจกรรมใหม่');
        const buf = new Uint32Array(1); crypto.getRandomValues(buf);
        const g = pool[buf[0] % pool.length];
        R.last = g; R.picked.push(g); R.history.push({ g, at: new Date().toISOString() }); R.spinAt = Date.now(); R.pool = pool;
        v8.screen = 'random'; v8.hidden = false; presUpdate(true); if (v8.sound) chime(); repaint(); randPersist();
    };
    window.v8RandOrder = function () {
        const R = randState(), use = (R.use || allGroups()).slice();
        for (let i = use.length - 1; i > 0; i--) { const b = new Uint32Array(1); crypto.getRandomValues(b); const j = b[0] % (i + 1); [use[i], use[j]] = [use[j], use[i]]; }
        R.order = use; v8.screen = 'random'; R.spinAt = 0; presUpdate(true); repaint();
    };
    window.v8RandReset = function () { if (!confirm('เริ่มการสุ่มใหม่สำหรับกิจกรรมใหม่? (ประวัติเดิมยังเก็บไว้)')) return; const R = v8.random; R.picked = []; R.last = 0; R.order = []; R.history.push({ g: 0, at: new Date().toISOString() }); repaint(); presUpdate(true); randPersist(); };

    /* ── 6 จับเวลากิจกรรม (แยกจากตัวจับเวลาภาวนา · ไม่นับชั่วโมง) ── */
    const fmt = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(x).padStart(2, '0'); };
    const tLeft = () => { const T = v8.timer; return T.running ? Math.max(0, (T.endAt - Date.now()) / 1000) : T.left; };
    const tSave = () => { try { const T = v8.timer; localStorage.setItem('v8timer', JSON.stringify({ total: T.total, left: tLeft(), endAt: T.endAt, running: T.running, title: T.title, note: T.note })); } catch (e) { /* ไม่เป็นไร */ } };
    function timerHtml() {
        const T = v8.timer;
        return `<h3>จับเวลากิจกรรม</h3><p class="lc-foot">แยกจากตัวจับเวลาภาวนา • ไม่นำไปคำนวณชั่วโมงปฏิบัติธรรม</p>
            <div class="v8-presets">${[1, 3, 5, 10, 15, 20, 30, 45, 60].map(m => `<button type="button" onclick="v8TSet(${m * 60})">${m} นาที</button>`).join('')}<label>กำหนดเอง <input type="number" min="1" max="180" value="" placeholder="นาที" onchange="this.value && v8TSet(this.value * 60)"></label></div>
            <div class="v8-form"><label>ชื่อกิจกรรม<input maxlength="120" value="${esc(T.title)}" oninput="v8.timer.title = this.value; v8TSaveP()" placeholder="เช่น Workshop กลุ่มย่อย"></label>
                <label>โจทย์ / คำชี้แจง<textarea rows="3" maxlength="600" oninput="v8.timer.note = this.value; v8TSaveP()" placeholder="แสดงบนจอพร้อมเวลาคงเหลือ">${esc(T.note)}</textarea></label></div>
            <p class="v8-big" id="v8-tleft">${fmt(tLeft())}</p>
            <div class="v8-ctl">${T.running ? '<button type="button" onclick="v8TPause()">⏸ หยุดพัก</button>' : `<button type="button" class="v8-pri" onclick="v8TStart()">${tLeft() < T.total && tLeft() > 0 ? '▶ ทำต่อ' : '▶ เริ่มจับเวลา'}</button>`}
                <button type="button" onclick="v8TAdd(60)">＋1 นาที</button><button type="button" onclick="v8TAdd(300)">＋5 นาที</button><button type="button" onclick="v8TAdd(-60)">－1 นาที</button>
                <button type="button" onclick="v8TSet(v8.timer.total)">↺ ตั้งเวลาใหม่</button><button type="button" onclick="v8TEnd()">⏹ จบกิจกรรม</button></div>
            <p class="lc-foot">แจ้งเตือนบนจอเมื่อเหลือ 5 นาทีและ 1 นาที • ครบเวลามีเสียงระฆังเบา ๆ (เปิดเสียงคอมพิวเตอร์และเลือก “Share sound” ใน Zoom)</p>`;
    }
    window.v8TSaveP = () => { tSave(); presUpdate(); };
    window.v8TSet = function (sec) { const T = v8.timer; sec = Math.max(60, Math.min(180 * 60, Math.round(Number(sec) || 300))); Object.assign(T, { total: sec, left: sec, running: false, endAt: 0, alerted: {} }); tSave(); repaint(); };
    window.v8TStart = function () { const T = v8.timer; audioUnlock(); if (tLeft() <= 0) T.left = T.total; T.endAt = Date.now() + T.left * 1000; T.running = true; T.alerted = {}; v8.screen = 'timer'; v8.hidden = false; tSave(); presUpdate(true); repaint(); };
    window.v8TPause = function () { const T = v8.timer; T.left = tLeft(); T.running = false; tSave(); repaint(); presUpdate(); };
    window.v8TAdd = function (d) { const T = v8.timer; if (T.running) T.endAt = Math.max(Date.now(), T.endAt + d * 1000); else T.left = Math.max(0, T.left + d); T.total = Math.max(T.total + (d > 0 ? d : 0), 60); T.alerted = {}; tSave(); repaint(); presUpdate(); };
    window.v8TEnd = function () { const T = v8.timer; T.running = false; T.left = 0; tSave(); repaint(); presUpdate(true); };
    function timerTick() {
        const T = v8.timer; if (!T.running) return;
        const left = tLeft();
        if (left <= 300 && left > 60 && !T.alerted[5] && T.total > 300) { T.alerted[5] = 1; softChime(); }
        if (left <= 60 && !T.alerted[1] && T.total > 60) { T.alerted[1] = 1; softChime(); }
        if (left <= 0) { T.running = false; T.left = 0; tSave(); bell('end'); repaint(); }
        const el = document.getElementById('v8-tleft'); if (el) el.textContent = fmt(left);
    }

    /* ── เสียง (เล่นจากหน้าควบคุม · Zoom แชร์เสียงคอมพิวเตอร์) ── */
    function audioUnlock() { try { if (typeof prAudioCtx === 'function') prAudioCtx(); } catch (e) { /* ไม่มีเสียง */ } }
    // 18b14: ใช้คลังเสียงขันทิเบตเดียวกับห้องภาวนา (เสียง จำนวนครั้ง และระดับเสียงที่ผู้สอนเลือก)
    function bell(which) { try { if (typeof prBellStrike === 'function') prBellStrike(which); } catch (e) { /* ไม่มีเสียง */ } }
    let bellT = [];
    const bellStop = () => { bellT.forEach(clearTimeout); bellT = []; };
    function bellRing(which) { bellStop(); const n = typeof prBellCount === 'function' ? prBellCount(which) : 1, gap = ((prc().bell && prc().bell.gapSec) || 5) * 1000; for (let i = 0; i < n; i++) bellT.push(setTimeout(() => bell(which), i * gap)); }
    function tone(freqs, dur, vol) {
        try { const c = typeof prAudioCtx === 'function' ? prAudioCtx() : null; if (!c) return; const t = c.currentTime + 0.02;
            freqs.forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.12); g.gain.linearRampToValueAtTime(vol, t + i * 0.12 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + dur); o.connect(g).connect(c.destination); o.start(t + i * 0.12); o.stop(t + i * 0.12 + dur + 0.05); });
        } catch (e) { /* ไม่มีเสียง */ }
    }
    const chime = () => tone([523, 659, 784], 1.2, 0.08), softChime = () => tone([660, 880], 0.9, 0.05);

    /* ── 7 Q&A / 8 Live Reflection ── */
    function qaHtml() {
        const a = curAct('qa');
        return `<div class="v8-grid"><div><h3>ถามตอบระหว่างเรียน</h3>
            <form class="v8-form" onsubmit="event.preventDefault(); v8QaNew(this)"><label>หัวข้อ (ถ้ามี)<input name="title" maxlength="200" placeholder="ถามตอบระหว่างเรียน"></label><button type="submit" class="v8-pri">＋ สร้างกิจกรรม Q&A</button></form>
            <p class="lc-foot">นักศึกษาส่งคำถามได้คนละไม่เกิน 5 คำถาม • ไม่มีคำถามใดขึ้นจออัตโนมัติ</p></div>
            <div>${actPick('qa')}${a ? `<h3>${esc(a.title)}</h3>${ctlBtns(a)}<div id="v8-results">${resultsHtml()}</div>` : '<p class="lc-empty">ยังไม่มีกิจกรรม Q&A ในคาบนี้</p>'}</div></div>`;
    }
    window.v8QaNew = async function (f) { try { await saveAct({ type: 'qa', title: f.title.value }); showToast('สร้างกิจกรรม Q&A แล้ว'); repaint(); } catch (e) { showToast(e.message, 'error'); } };
    function reflHtml() {
        const a = curAct('reflection');
        return `<div class="v8-grid"><div><h3>Live Reflection</h3>
            <form class="v8-form" onsubmit="event.preventDefault(); v8RfNew(this)"><label>คำถามสะท้อนการเรียนรู้<input name="title" list="v8-rfex" maxlength="200" required placeholder="${esc(RF_EX[0])}"></label>
                <datalist id="v8-rfex">${RF_EX.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
                <label>เวลาตอบ<select name="dur">${DUR.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
                <label class="v8-chk"><input type="checkbox" name="tpl"> บันทึกไว้ใช้ครั้งถัดไป</label>
                <button type="submit" class="v8-pri">＋ สร้างคำถาม</button></form>${tplPick('reflection')}
            <p class="lc-foot">แยกจากบันทึกสะท้อนการเรียนรู้ส่วนบุคคล • ไม่นำข้อความเดิมขึ้นจออัตโนมัติ • ขึ้นจอได้เฉพาะข้อความที่นักศึกษายินยอม</p></div>
            <div>${actPick('reflection')}${a ? `<h3>${esc(a.title)}</h3>${ctlBtns(a)}<div id="v8-results">${resultsHtml()}</div>` : '<p class="lc-empty">ยังไม่มีคำถามในคาบนี้</p>'}</div></div>`;
    }
    window.v8RfNew = async function (f) { try { await saveAct({ type: 'reflection', title: f.title.value, durationSec: Number(f.dur.value) }, f.tpl.checked); showToast('สร้างคำถามแล้ว'); repaint(); } catch (e) { showToast(e.message, 'error'); } };

    /* ── 9 นำภาวนาร่วมกัน (ใช้ทรัพยากรห้องสวดมนต์เดิม · ไม่บันทึกชั่วโมงรายบุคคล) ── */
    const prc = () => (typeof prCfgNow === 'function' ? prCfgNow() : { scenes: [], ambients: [], voices: [], books: [], bell: { startCount: 3, gapSec: 5, endCount: 1 } });
    let medAudio = null, voiceAudio = null;
    function medHtml() {
        const c0 = prc(), c = Object.assign({}, c0, { books: (c0.books || []).filter(x => x.kind !== 'link' && x.base) }), M = v8.med;
        if (!M.scene && c.scenes[0]) M.scene = c.scenes[0].id;
        if (!M.book && c.books[0]) { M.book = c.books[0].id; M.page = ((c.books[0].shortcuts || [])[0] || {}).page || 1; }
        const b = c.books.find(x => x.id === M.book);
        const opt = (list, cur) => list.map(x => `<option value="${esc(x.id)}" ${x.id === cur ? 'selected' : ''}>${esc(x.title)}</option>`).join('');
        setTimeout(presLive, 0);
        return `<h3>🪷 นำภาวนาร่วมกัน</h3><div class="v8-prs"><span id="v8-prs"></span><small>นักศึกษาเข้าร่วมได้จากการ์ด “ภาวนาร่วมกันในห้องเรียน” ในหน้าภาพรวม (ไม่ต้องเปิดกล้อง/ไมค์) · รูปและชื่อเล่นแสดงบนจอนำเสนอ ผู้เลือกไม่เปิดเผยตัวตนนับรวมแต่ไม่แสดง</small></div><p class="lc-foot">ใช้หนังสือ เสียง ภาพ และระฆังจากห้องสวดมนต์และภาวนาเดิม • ไม่บันทึกชั่วโมงปฏิบัติธรรมรายบุคคลจากการเปิดนำภาวนา</p>
            <div class="v8-ctl"><button type="button" class="${M.view === 'scene' ? 'v8-pri' : ''}" onclick="v8MedView('scene')">🌄 ภาพธรรมชาติ + เวลาภาวนา</button><button type="button" class="${M.view === 'book' ? 'v8-pri' : ''}" onclick="v8MedView('book')">📖 หนังสือสวดมนต์</button><button type="button" onclick="vpNav('prayer')">เปิดห้องสวดมนต์เต็มรูปแบบ</button></div>
            <div class="v8-form v8-2">
                <label>ภาพธรรมชาติ<select onchange="v8.med.scene = this.value; v8PresMed()">${opt(c.scenes, M.scene)}</select></label>
                <label>เสียงบรรยากาศ<select onchange="v8MedAmb(this.value)"><option value="">— ไม่มี —</option>${opt(c.ambients, M.ambient)}</select></label>
                <label>เสียงนำปฏิบัติ<select onchange="v8MedVoice(this.value)"><option value="">— ไม่มี —</option>${opt(c.voices, M.voice)}</select></label>
                <label>เวลาภาวนา<select onchange="v8.med.mins = Number(this.value); v8.med.left = v8.med.mins * 60; v8PresMed()">${[3, 5, 10, 15, 20, 30, 45, 60].map(m => `<option value="${m}" ${M.mins === m ? 'selected' : ''}>${m} นาที</option>`).join('')}</select></label>
            </div>
            ${voiceHtml(c)}
            ${typeof prBellPanelHtml === 'function' ? `<details class="pr-room v8-bells" ${M.bellOpen ? 'open' : ''} ontoggle="v8.med.bellOpen = this.open"><summary>🔔 เสียงขันทิเบต</summary>${prBellPanelHtml()}</details>` : ''}
            <div class="v8-ctl">${M.running ? '<button type="button" onclick="v8MedPause()">⏸ หยุดพัก</button>' : `<button type="button" class="v8-pri" onclick="v8MedStart()">🔔 ${M.left < M.mins * 60 && M.left > 0 ? 'ทำต่อ' : 'เริ่มภาวนา (ตีระฆัง)'}</button>`}<button type="button" onclick="v8MedStop()">⏹ จบการภาวนา</button><button type="button" onclick="v8MedBell()">🔔 ตีระฆัง 1 ครั้ง</button></div>
            <p class="v8-big" id="v8-mleft">${fmt(M.running ? (M.endAt - Date.now()) / 1000 : M.left)}</p>
            ${b ? `<div class="v8-form v8-2"><label>หนังสือ<select onchange="v8.med.book = this.value; v8.med.page = 1; v8.med.view = 'book'; v8RepaintTool(); v8PresMed()">${opt(c.books, M.book)}</select></label>
                <label>บท<select onchange="v8MedPage(Number(this.value))"><option value="">— ไปยังบท —</option>${(b.shortcuts || []).concat(b.chapters || []).map(x => `<option value="${x.page}">${esc(x.label)} (หน้า ${x.page})</option>`).join('')}</select></label></div>
                <div class="v8-ctl"><button type="button" onclick="v8MedPage(v8.med.page - 1)">◀ หน้าก่อน</button><label class="v8-pg">หน้า <input type="number" min="1" max="${b.count || 1}" value="${M.page}" onchange="v8MedPage(Number(this.value))" aria-label="ไปหน้า"> / ${b.count || '?'}</label><button type="button" onclick="v8MedPage(v8.med.page + 1)">หน้าถัดไป ▶</button></div>` : ''}`;
    }
    // 18b11: เปลี่ยนหน้า/บท/ภาพขณะนำภาวนา → จอนำเสนอเปลี่ยนตามทันที (เดิมเปลี่ยนเฉพาะเมื่อกด "แสดงผลบนจอ" ก่อน)
    const medOnAir = () => { if (v8.screen !== 'meditation') { v8.screen = 'meditation'; v8.hidden = false; return true; } return false; };
    function medPreload() { const M = v8.med, b = prc().books.find(x => x.id === M.book); if (!b || M.view !== 'book') return; [M.page + 1, M.page + 2].forEach(k => { if (k <= (b.count || 0)) { const i = new Image(); i.src = new URL(b.base + 'p' + String(k).padStart(3, '0') + '.' + (b.ext || 'png'), location.href).href; } }); }
    // 18b12: เพื่อนร่วมภาวนา — ห้อง live:<คาบ> เปิดเมื่อผู้สอนอยู่ที่เครื่องมือภาวนา/จอแสดงการภาวนา
    function presLive() {
        if (typeof vpPresJoin !== 'function' || !lc() || !lc().sesId || currentSession.viewAs) return;
        vpPresJoin('live:' + lc().sesId, { getSt: () => v8.med.running ? 'med' : 'online', running: () => !!v8.med.running, getAnon: () => false });
        const el = document.getElementById('v8-prs'); if (el) vpPresMount(el, { mini: true });
    }
    function presHost(doc) {
        const m = doc && doc.querySelector('.med'); if (!m || typeof vpPresMount !== 'function') return;
        presLive();
        vpPresMount(m, { isRunning: () => !!v8.med.running });
    }
    window.v8PresMed = () => { const ch = medOnAir(); presUpdate(true); if (ch) renderApp(); };
    window.v8MedView = function (v) { v8.med.view = v; medOnAir(); repaint(); presUpdate(true); renderApp(); medPreload(); };
    window.v8MedPage = function (p) {
        const b = prc().books.find(x => x.id === v8.med.book); if (!b || !p) return;
        v8.med.page = Math.max(1, Math.min(b.count || 1, p)); v8.med.view = 'book';
        const ch = medOnAir(); if (ch) renderApp(); else repaint();
        if (!presDoc() && !v8.preview) showToast('เปิดจอนำเสนอแยกก่อน (▶ เปิดจอนำเสนอแยก) แล้วหน้าหนังสือจะขึ้นจอ');
        presUpdate(true); medPreload();
    };
    const src = u => (typeof prAudioSrc === 'function' ? prAudioSrc(u) : u);
    // 18b11: โหลดเสียงผ่านตัวโหลดของห้องสวดมนต์ (ไฟล์ Google Drive ต้องดึงผ่านเซิร์ฟเวอร์ · เก็บแคชไว้ในเครื่อง) — เดิมใช้ลิงก์ Drive ตรงจึงเล่นไม่ได้
    const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; };
    const isYt = u => typeof prIsYouTube === 'function' ? prIsYouTube(u) : /youtu\.?be/.test(String(u || ''));
    function loadAudio(url, onProg) { return typeof prMediaLoad === 'function' ? prMediaLoad(url, onProg) : Promise.resolve(src(url)); }
    const VS = { st: '', pct: 0, err: '', yt: '', vol: 80 };
    function vstText() { return VS.st === 'loading' ? `กำลังโหลดเสียง… ${VS.pct || 0}%` : VS.st === 'playing' ? '🔊 กำลังเล่นเสียงนำปฏิบัติ' : VS.st === 'paused' ? 'หยุดเสียงชั่วคราว' : VS.st === 'error' ? '⚠️ ' + VS.err : VS.st === 'yt' ? '▶ เล่นในกรอบ YouTube มุมซ้ายล่างของจอ (ถ้าไม่เริ่มเอง กด ▶ ในกรอบ)' : ''; }
    function vstPaint() { const el = document.getElementById('v8-vst'); if (el) el.textContent = vstText(); }
    function voiceHtml(c) {
        const v = c.voices.find(x => x.id === v8.med.voice);
        if (!c.voices.length) return '';
        const on = VS.st === 'playing' || VS.st === 'loading' || VS.st === 'yt';
        return `<div class="v8-voice" role="group" aria-label="เสียงนำปฏิบัติ"><b>🎧 เสียงนำปฏิบัติ</b>
            <div class="v8-ctl">${on ? '<button type="button" onclick="v8VoiceStop()">⏹ หยุดเสียงนำ</button>' : `<button type="button" class="v8-pri" onclick="v8VoicePlay()" ${v ? '' : 'disabled'}>▶ ${VS.st === 'paused' ? 'เล่นต่อ' : 'ฟังเสียงนำปฏิบัติ'}</button>`}${VS.st === 'playing' ? '<button type="button" onclick="v8VoicePause()">⏸ พัก</button>' : ''}
            ${v && !isYt(v.url) ? `<label class="v8-vol">ระดับเสียง <input type="range" min="0" max="100" value="${VS.vol}" oninput="v8VoiceVol(this.value)" aria-label="ระดับเสียงนำปฏิบัติ"></label>` : ''}</div>
            <span class="v8-vst" id="v8-vst" aria-live="polite">${esc(v ? vstText() : 'เลือกเสียงนำปฏิบัติจากช่องด้านบนก่อน')}</span>
            <p class="lc-foot">เสียงเล่นจากเครื่องผู้สอน • ถ้าต้องการให้ผู้เรียนใน Zoom ได้ยิน ให้ติ๊ก “Share sound / แชร์เสียง” ตอนแชร์หน้าจอ</p></div>`;
    }
    // YouTube เล่นในกรอบลอยมุมจอ (ไม่หยุดเมื่อสลับเครื่องมือหรือเปลี่ยนหน้า)
    function ytDock(id) {
        let d = document.getElementById('v8-ytdock');
        if (!id) { if (d) d.remove(); return; }
        if (!d) { d = document.createElement('div'); d.id = 'v8-ytdock'; d.className = 'v8-ytdock'; document.body.appendChild(d); }
        if (d.dataset.id === id) return;
        d.dataset.id = id;
        d.innerHTML = `<div class="v8-ytbar"><b>🎧 เสียงนำปฏิบัติ</b><button type="button" onclick="v8VoiceStop()" aria-label="ปิดเสียงนำปฏิบัติ">✕ ปิด</button></div><iframe src="https://www.youtube-nocookie.com/embed/${esc(id)}?autoplay=1&rel=0" title="เสียงนำปฏิบัติ (YouTube)" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    }
    window.v8VoicePlay = function () {
        const v = prc().voices.find(x => x.id === v8.med.voice); if (!v || !v.url) return showToast('เลือกเสียงนำปฏิบัติก่อน', 'error');
        audioUnlock();
        if (isYt(v.url)) { const id = ytId(v.url); if (!id) { window.open(v.url, '_blank', 'noopener'); return; } VS.yt = id; VS.st = 'yt'; ytDock(id); repaint(); return; }
        if (voiceAudio && voiceAudio._url === v.url) { voiceAudio.play().then(() => { VS.st = 'playing'; repaint(); }).catch(e => { VS.st = 'error'; VS.err = 'เล่นเสียงไม่ได้ — ลองกดอีกครั้ง'; repaint(); }); return; }
        if (voiceAudio) { voiceAudio.pause(); voiceAudio = null; }
        VS.st = 'loading'; VS.pct = 0; VS.yt = ''; repaint();
        const want = v.url;
        loadAudio(v.url, r => { VS.pct = r.pct || 0; vstPaint(); }).then(s => {
            if (VS.st !== 'loading' || (prc().voices.find(x => x.id === v8.med.voice) || {}).url !== want) return;
            const a = new Audio(s); a._url = want; a.volume = VS.vol / 100; voiceAudio = a;
            a.onended = () => { VS.st = ''; repaint(); };
            return a.play().then(() => { VS.st = 'playing'; repaint(); });
        }).catch(e => { VS.st = 'error'; VS.err = (e && e.message) || 'เล่นเสียงไม่ได้'; repaint(); });
    };
    window.v8VoicePause = function () { if (voiceAudio) voiceAudio.pause(); VS.st = 'paused'; repaint(); };
    window.v8VoiceStop = function () { if (voiceAudio) { voiceAudio.pause(); voiceAudio.currentTime = 0; } VS.st = ''; VS.yt = ''; ytDock(''); repaint(); };
    window.v8VoiceVol = function (x) { VS.vol = Math.max(0, Math.min(100, Number(x) || 0)); if (voiceAudio) voiceAudio.volume = VS.vol / 100; };
    window.v8MedAmb = function (id) {
        v8.med.ambient = id; if (medAudio) { medAudio.pause(); medAudio = null; }
        const a = prc().ambients.find(x => x.id === id); if (!a || !a.url || !v8.med.running || isYt(a.url)) return;
        loadAudio(a.url).then(s => { if (v8.med.ambient !== id || !v8.med.running) return; medAudio = new Audio(s); medAudio.loop = true; medAudio.volume = 0.5; return medAudio.play(); }).catch(() => showToast('เล่นเสียงบรรยากาศไม่ได้', 'error'));
    };
    window.v8MedVoice = function (id) { v8.med.voice = id; if (voiceAudio) { voiceAudio.pause(); voiceAudio = null; } VS.st = ''; VS.yt = ''; ytDock(''); repaint(); };
    window.v8MedBell = function () { audioUnlock(); bell('start'); };
    window.v8MedStart = function () {
        const M = v8.med; audioUnlock();
        if (M.left <= 0 || M.left > M.mins * 60) M.left = M.mins * 60;
        M.endAt = Date.now() + M.left * 1000; M.running = true; M.view = 'scene'; v8.screen = 'meditation'; v8.hidden = false;
        bellRing('start');
        v8MedAmb(M.ambient);
        if (M.voice && VS.st !== 'playing' && VS.st !== 'yt') v8VoicePlay();
        repaint(); presUpdate(true);
    };
    window.v8MedPause = function () { const M = v8.med; bellStop(); M.left = Math.max(0, (M.endAt - Date.now()) / 1000); M.running = false; if (medAudio) medAudio.pause(); if (voiceAudio && VS.st === 'playing') { voiceAudio.pause(); VS.st = 'paused'; } repaint(); presUpdate(true); };
    window.v8MedStop = function () { const M = v8.med; bellStop(); M.running = false; M.left = M.mins * 60; if (medAudio) { medAudio.pause(); medAudio = null; } if (voiceAudio) { voiceAudio.pause(); voiceAudio = null; } VS.st = ''; VS.yt = ''; ytDock(''); repaint(); presUpdate(true); };
    function medTick() {
        const M = v8.med; if (!M.running) return;
        const left = (M.endAt - Date.now()) / 1000;
        if (left <= 0) { M.running = false; M.left = 0; bellRing('end'); if (medAudio) { medAudio.pause(); medAudio = null; } repaint(); presUpdate(true); }
        const el = document.getElementById('v8-mleft'); if (el) el.textContent = fmt(left);
    }

    /* ── 10 สรุปผลหลังเรียน ── */
    async function loadSummary() {
        const sid = lc() && lc().sesId; if (!sid) return;
        v8.summary = { sid, loading: true };
        try { const r = await lmsCall('lmsLiveSummary', { sessionId: sid }); v8.summary = { sid, acts: r.acts }; } catch (e) { v8.summary = { sid, err: e.message }; }
        repaint();
    }
    function sumData() {
        const L = lc(), rows = (L && L.data && L.data.rows) || [], st = window.v7lcStats ? v7lcStats(rows) : {};
        const both = rows.filter(r => r.inEnergy && r.outEnergy);
        const avg = (xs, k) => xs.length ? Math.round(xs.reduce((s, r) => s + r[k], 0) / xs.length) / 10 : null;
        const ses = (appData.sessions || []).find(s => s.id === (L && L.sesId)) || {};
        const reflN = rows.filter(r => r.reflected).length;
        const acts = (v8.summary && v8.summary.acts) || [];
        return { ses, rows, st, both, nIn: rows.filter(r => r.inEnergy).length, nOut: rows.filter(r => r.outEnergy).length,
            eIn: v8.paired ? avg(both, 'inEnergy') : st.energyIn, eOut: v8.paired ? avg(both, 'outEnergy') : st.energyOut, reflN, acts,
            participants: new Set(acts.flatMap(a => a.result && a.result.n ? [a.id] : [])).size,
            unanswered: acts.filter(a => a.type === 'qa').reduce((s, a) => s + ((a.result && a.result.questions) || []).filter(q => !['answered', 'hidden'].includes(q.state)).length, 0) };
    }
    function sumHtml() {
        const S = v8.summary;
        if (!S || S.sid !== (lc() && lc().sesId)) { setTimeout(loadSummary, 0); return '<p class="lc-empty">กำลังโหลดสรุปผล…</p>'; }
        if (S.loading) return '<p class="lc-empty">กำลังโหลดสรุปผล…</p>';
        if (S.err) return `<p class="lc-empty">⚠️ ${esc(S.err)}</p>`;
        const D = sumData(), st = D.st, M = v7MOOD;
        const moodLine = (o, list) => o ? list.map(m => `${M.MOOD_EMOJI[m]} ${esc(m)} ${o[m] || 0}`).join(' • ') : `ผู้ตอบน้อยกว่า ${M.MIN_GROUP} คน (ไม่แสดงเพื่อกันระบุตัวบุคคล)`;
        const f1 = v => v == null ? '–' : v.toFixed(1);
        return `<h3>สรุปผลหลังเรียน • ${esc(formatThaiDate(D.ses.date || ''))} • ${esc(typeof sessionDisplayTitle === 'function' ? sessionDisplayTitle(D.ses) : D.ses.title || '')}</h3>
            <div class="v8-ctl"><button type="button" onclick="v8SumCsv()">📥 Excel</button><button type="button" onclick="v8SumPdf()">🖨 PDF</button><button type="button" onclick="v8SumPng()">🖼 PNG</button><button type="button" onclick="v8SumReload()">🔄 โหลดใหม่</button></div>
            <table class="v8-sum"><tbody>
                <tr><th>จำนวนผู้ลงทะเบียน</th><td>${st.n || 0} คน</td></tr>
                <tr><th>เช็กอิน / เช็กเอาต์</th><td>${st.checkin || 0} / ${st.checkout || 0} คน</td></tr>
                <tr><th>เช็กใจก่อน / หลังเรียน</th><td>${st.mindIn || 0} / ${st.mindOut || 0} คน</td></tr>
                <tr><th>อารมณ์ก่อนเรียน</th><td>${moodLine(st.moodIn, M.MOODS_IN)}</td></tr>
                <tr><th>อารมณ์หลังเรียน</th><td>${moodLine(st.moodOut, M.MOODS_OUT)}</td></tr>
                <tr><th>พลังชีวิตเฉลี่ย (1–10)</th><td>ก่อน <b>${f1(D.eIn)}</b> (${v8.paired ? D.both.length : D.nIn} คน) → หลัง <b>${f1(D.eOut)}</b> (${v8.paired ? D.both.length : D.nOut} คน)
                    <label class="v8-chk"><input type="checkbox" ${v8.paired ? 'checked' : ''} onchange="v8.paired = this.checked; v8RepaintTool()"> เปรียบเทียบเฉพาะผู้ตอบครบทั้งก่อนและหลัง (${D.both.length} คน)</label></td></tr>
                <tr><th>ผู้ส่ง Reflection ประจำคาบ</th><td>${D.reflN} คน</td></tr>
                <tr><th>คำถาม Q&A ที่ยังไม่ได้ตอบ</th><td>${D.unanswered} คำถาม</td></tr>
            </tbody></table>
            <h4>กิจกรรมสด (${D.acts.filter(a => a.type !== 'random' && a.type !== 'timer').length})</h4>
            ${D.acts.filter(a => ['poll', 'wordcloud', 'qa', 'reflection'].includes(a.type)).map(a => { const r = a.result || {}; return `<div class="v8-sumact"><b>${esc(TNAME[a.type])}: ${esc(a.title)}</b> <small>ผู้ร่วมกิจกรรม ${r.n || 0} คน • ${a.status === 'open' ? 'ยังเปิดรับ' : 'ปิดแล้ว'}</small>
                ${a.type === 'poll' ? pollChart(a, r) : a.type === 'wordcloud' ? `<p>${(r.words || []).filter(w => !w.hidden).slice(0, 15).map(w => `${esc(w.text)} (${w.n})`).join(' • ') || '–'}</p>` : a.type === 'qa' ? `<p>${(r.questions || []).length} คำถาม</p>` : `<p>${(r.notes || []).length} ข้อความ • ยินยอมให้แสดง ${(r.notes || []).filter(n => n.consent).length}</p>`}</div>`; }).join('') || '<p class="lc-foot">ยังไม่มีกิจกรรมสดในคาบนี้</p>'}
            ${(() => { const R = actsOf('random').slice(-1)[0]; return R && (R.history || []).length ? `<p class="lc-foot">สุ่มกลุ่มนำเสนอ: ${(R.history || []).filter(h => h.g).map(h => 'กลุ่ม ' + h.g).join(', ')}</p>` : ''; })()}`;
    }
    window.v8SumReload = function () { loadSummary(); if (window.v7lcFetch) v7lcFetch(); };
    function csvDownload(name, lines) {
        const csv = '\ufeff' + lines.map(l => (l || []).map(v => { const t = String(v == null ? '' : v); return /[",\n]|^[=+\-@]/.test(t) ? '"' + t.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"' : t; }).join(',')).join('\r\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    }
    window.v8SumCsv = function () {
        const D = sumData(), st = D.st, M = v7MOOD;
        const L = [['สรุปผลหลังเรียน', D.ses.title || '', D.ses.date || ''], [], ['จำนวนผู้ลงทะเบียน', st.n], ['เช็กอิน', st.checkin], ['เช็กเอาต์', st.checkout], ['เช็กใจก่อนเรียน', st.mindIn], ['เช็กใจหลังเรียน', st.mindOut],
            ['พลังชีวิตเฉลี่ยก่อนเรียน', D.eIn, 'ผู้ตอบ', v8.paired ? D.both.length : D.nIn], ['พลังชีวิตเฉลี่ยหลังเรียน', D.eOut, 'ผู้ตอบ', v8.paired ? D.both.length : D.nOut], ['เปรียบเทียบเฉพาะผู้ตอบครบ', v8.paired ? 'ใช่' : 'ไม่'],
            ['ผู้ส่ง Reflection ประจำคาบ', D.reflN], ['คำถาม Q&A ที่ยังไม่ได้ตอบ', D.unanswered], []];
        if (st.moodIn) L.push(['อารมณ์ก่อนเรียน'].concat(M.MOODS_IN.map(m => m + ' ' + (st.moodIn[m] || 0))));
        if (st.moodOut) L.push(['อารมณ์หลังเรียน'].concat(M.MOODS_OUT.map(m => m + ' ' + (st.moodOut[m] || 0))));
        D.acts.forEach(a => { const r = a.result || {}; if (a.type === 'poll') { L.push([], ['Live Poll', a.title, 'ผู้ตอบ', r.n || 0]); a.options.forEach((o, i) => L.push(['', o, (r.counts || [])[i] || 0])); }
            if (a.type === 'wordcloud') { L.push([], ['Word Cloud', a.title, 'ผู้ตอบ', r.n || 0]); (r.words || []).filter(w => !w.hidden).forEach(w => L.push(['', w.text, w.n])); }
            if (a.type === 'qa') L.push([], ['Q&A', a.title, 'คำถาม', (r.questions || []).length]);
            if (a.type === 'reflection') L.push([], ['Live Reflection', a.title, 'ข้อความ', (r.notes || []).length]); });
        csvDownload(`สรุปห้องเรียนสด-${D.ses.date || ''}-${(lc() || {}).sesId}.csv`, L);
    };
    window.v8SumPdf = function () {
        const w = window.open('', '_blank', 'width=900,height=1000'); if (!w) return showToast('กรุณาอนุญาตป๊อปอัป', 'error');
        w.document.write(`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>สรุปผลหลังเรียน</title><style>body{font-family:Sarabun,"Noto Sans Thai",sans-serif;padding:24px;color:#1E3B2C}table{border-collapse:collapse;width:100%}th,td{border:1px solid #DDD;padding:6px 10px;text-align:left}th{background:#F3F7EE;width:38%}.v8-bar{display:grid;grid-template-columns:10rem 1fr 3rem 3rem;gap:6px;align-items:center}.v8-bt{background:#EEE;height:12px;border-radius:6px;display:block}.v8-bt i{display:block;height:12px;border-radius:6px}.v8-ctl,.v8-chk{display:none}.v8-pie svg{width:160px}.v8-pie ul{list-style:none;padding:0}.v8-pie i{display:inline-block;width:10px;height:10px;margin-right:6px}@media print{button{display:none}}</style></head><body>${sumHtml()}<p style="color:#777;font-size:12px">พิมพ์เมื่อ ${new Date().toLocaleString('th-TH')} • ข้อมูลภาพรวม ไม่ระบุตัวบุคคล</p><script>setTimeout(()=>print(),400)<\/script></body></html>`);
        w.document.close();
    };
    window.v8SumPng = function () {
        const D = sumData(), st = D.st, cv = document.createElement('canvas'); cv.width = 1400; cv.height = 900;
        const c = cv.getContext('2d'), F = (w, s) => `${w} ${s}px Sarabun, "Noto Sans Thai", Thonburi, sans-serif`;
        c.fillStyle = '#FBF7EC'; c.fillRect(0, 0, 1400, 900); c.fillStyle = '#1F5A3A'; c.fillRect(0, 0, 1400, 70);
        c.fillStyle = '#fff'; c.font = F(700, 30); c.fillText('VOCP Learning Space • สรุปผลหลังเรียน', 30, 46);
        c.fillStyle = '#1E3B2C'; c.font = F(700, 30); c.fillText(`${D.ses.title || ''}  ${D.ses.date || ''}`.slice(0, 70), 30, 120);
        const cards = [['ลงทะเบียน', st.n], ['เช็กอิน', st.checkin], ['เช็กเอาต์', st.checkout], ['เช็กใจก่อน', st.mindIn], ['เช็กใจหลัง', st.mindOut], ['Reflection', D.reflN]];
        cards.forEach(([l, v], i) => { const x = 30 + (i % 3) * 450, y = 160 + Math.floor(i / 3) * 150; c.fillStyle = '#fff'; c.fillRect(x, y, 420, 130); c.strokeStyle = '#E6D9A8'; c.strokeRect(x, y, 420, 130); c.fillStyle = '#3C5A48'; c.font = F(700, 26); c.fillText(l, x + 24, y + 44); c.fillStyle = '#1F5A3A'; c.font = F(800, 56); c.fillText(String(v || 0), x + 24, y + 108); });
        const f1 = v => v == null ? '–' : v.toFixed(1);
        c.fillStyle = '#1E3B2C'; c.font = F(700, 32); c.fillText(`พลังชีวิตเฉลี่ย  ก่อน ${f1(D.eIn)}  →  หลัง ${f1(D.eOut)}  (${v8.paired ? 'เฉพาะผู้ตอบครบ ' + D.both.length + ' คน' : 'ผู้ตอบ ' + D.nIn + ' / ' + D.nOut + ' คน'})`, 30, 520);
        let y = 590; c.font = F(600, 24);
        D.acts.filter(a => ['poll', 'wordcloud', 'qa', 'reflection'].includes(a.type)).slice(0, 8).forEach(a => { c.fillText(`• ${TNAME[a.type]}: ${String(a.title || '').slice(0, 50)} — ผู้ร่วม ${(a.result && a.result.n) || 0} คน`, 30, y); y += 36; });
        c.fillStyle = '#7A8A7E'; c.font = F(400, 18); c.fillText('ข้อมูลภาพรวม ไม่ระบุตัวบุคคล', 30, 880);
        cv.toBlob(b => { const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = `สรุปห้องเรียนสด-${D.ses.date || ''}.png`; l.click(); }, 'image/png');
    };

    /* ───────────── จอนำเสนอแยก (หน้าต่างเดียว · ไม่มี token) ───────────── */
    const PRES8_CSS = `.cover[hidden]{display:none!important}.cover{position:fixed;inset:0;background:#FBF7EC;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-size:34px;color:#1F5A3A;z-index:9}.cover img{width:min(420px,60vw);opacity:.9}
    .fs{position:fixed;right:14px;bottom:12px;z-index:10;border:0;border-radius:99px;background:#1F5A3Acc;color:#fff;padding:8px 14px;font-size:16px;cursor:pointer;opacity:.25}.fs:hover{opacity:1}
    .wrap{padding:10px 30px 24px}.q{font-size:clamp(24px,3.4vw,46px);font-weight:800;text-align:center;margin:8px 0 12px}.n{text-align:center;font-size:22px;color:#3C5A48;margin-bottom:12px}
    .v8-bars{display:grid;gap:16px;max-width:1200px;margin:0 auto}.v8-bar{display:grid;grid-template-columns:minmax(8rem,22%) 1fr 4.5rem 5rem;gap:14px;align-items:center;font-size:clamp(18px,2.2vw,30px);font-weight:700}
    .v8-bt{background:#EFE9D6;border-radius:99px;height:clamp(22px,3vw,40px);display:block;overflow:hidden}.v8-bt i{display:block;height:100%;border-radius:99px;transition:width .8s ease}.v8-bar small{color:#6B7A72}
    .v8-pie{display:flex;gap:40px;align-items:center;justify-content:center;flex-wrap:wrap}.v8-pie svg{width:min(48vh,440px)}.v8-pie ul{list-style:none;padding:0;font-size:clamp(18px,2.2vw,30px);font-weight:700;display:grid;gap:10px}.v8-pie li i{display:inline-block;width:22px;height:22px;border-radius:6px;margin-right:10px;vertical-align:-3px}
    .wc{display:block;margin:0 auto;max-width:100%;border-radius:24px;box-shadow:0 6px 30px #1F5A3A1a}
    .rand{display:flex;flex-direction:column;align-items:center;gap:18px;padding-top:4vh}.rand .lead{font-size:clamp(22px,3vw,40px);font-weight:700;text-align:center}.rand{--cw:min(70vw,max(520px,36vw),76vh)}.rand .card{flex:none;min-width:0;padding:0;white-space:nowrap;width:var(--cw);aspect-ratio:4/3;border-radius:36px;background:linear-gradient(135deg,#FDF3D2,#E7F5EA);border:4px solid #E8C766;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.18);font-weight:900;color:#1F5A3A;box-shadow:0 10px 40px #B8892B33}
    .card.spin{animation:flip .25s linear infinite}@keyframes flip{0%{transform:rotateY(0)}50%{transform:rotateY(90deg)}100%{transform:rotateY(0)}}.card.land{animation:land .9s cubic-bezier(.2,1.4,.4,1)}@keyframes land{from{transform:scale(.6);opacity:.3}to{transform:scale(1);opacity:1}}
    .order{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;max-width:1200px}.order span{background:#fff;border:2px solid #E6D9A8;border-radius:20px;padding:14px 22px;font-size:clamp(20px,2.4vw,34px);font-weight:800}
    .timer{display:flex;flex-wrap:wrap;gap:clamp(16px,3vw,60px);align-items:center;justify-content:center;padding:3vh 4vw}.ring{position:relative;flex:none;width:min(64vh,46vw,900px);aspect-ratio:1;container-type:inline-size}.ring svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}.ring b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;line-height:1;white-space:nowrap;text-box:trim-both cap alphabetic;font-size:clamp(40px,9vh,120px);font-size:24cqi;font-variant-numeric:tabular-nums}.ring b.long{font-size:clamp(28px,6vh,80px);font-size:15.5cqi}
    .tnote{flex:0 1 auto;min-width:0;max-width:min(100%,900px);overflow-wrap:anywhere}.tnote:not(:has(h2,p,.alert)){display:none}@media (max-aspect-ratio:1/1){.timer{flex-direction:column;text-align:center}.ring{width:min(78vw,56vh)}}
    .tnote h2{font-size:clamp(28px,3.4vw,50px);margin:0 0 12px}.tnote p{font-size:clamp(20px,2.4vw,34px);white-space:pre-wrap;line-height:1.5}.alert{display:inline-block;background:#FDF3D2;border:2px solid #E8C766;border-radius:99px;padding:8px 22px;font-size:26px;font-weight:700;color:#7A4B00}
    .qs{display:grid;gap:18px;max-width:1300px;margin:0 auto}.qq{background:#fff;border-radius:24px;padding:20px 26px;border-left:10px solid #2E7D55;font-size:clamp(20px,2.5vw,36px);font-weight:700}.qq.pin{border-left-color:#E8C766;background:#FFFBEA}.qq small{display:block;font-size:18px;color:#6B7A72;font-weight:500;margin-top:6px}
    .notes{position:relative;min-height:70vh;background:url(__BASE__tree-day.jpg) center/contain no-repeat}.notes .nt{position:absolute;width:min(300px,24vw);padding:16px 18px;border-radius:14px;font-size:clamp(16px,1.7vw,24px);font-weight:600;box-shadow:0 6px 18px #0002;transform:rotate(var(--r));line-height:1.4}
    .med{position:fixed;inset:0;background-size:cover;background-position:center;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:9vh;color:#fff;text-shadow:0 2px 14px #0008}.med b{line-height:1.1;white-space:nowrap;font-size:clamp(44px,min(16vh,17vw),260px);font-variant-numeric:tabular-nums}.med p{font-size:clamp(22px,3vh,36px);margin:6px}
    .med.vp-pres-host{justify-content:center;padding-bottom:20vh}body.vp-has-pres .fs{display:none}
    .book{display:flex;justify-content:center;padding:8px}.book img{max-height:calc(100vh - 90px);max-width:100%;border-radius:10px;box-shadow:0 8px 30px #0003;background:#fff}
    .sum{max-width:1300px;margin:0 auto;display:grid;gap:16px}.sum .row{display:flex;gap:16px;flex-wrap:wrap}
    /* 18b12.1: จอเล็ก/แนวตั้ง/เตี้ย (มือถือ Tablet จอพับ) */
    .top{gap:4px 14px;flex-wrap:wrap}.q,.lead,.qq,.nt{overflow-wrap:anywhere}.fs{bottom:calc(12px + env(safe-area-inset-bottom,0px))}
    @media (max-width:900px){.main{grid-template-columns:minmax(0,1fr)}}
    @media (max-width:700px){.top{font-size:15px;padding:8px 14px}.wrap{padding:8px 14px 60px}.stats,.main{padding-left:12px;padding-right:12px;gap:10px}.card .ic{font-size:32px}.moods{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.mood{padding:8px}.mood div{font-size:17px}.mood b{font-size:24px}.note{padding:18px;font-size:18px}.tree p{font-size:18px}
      .v8-bar{grid-template-columns:minmax(0,1fr) auto auto;gap:4px 10px}.v8-bar .v8-bt{grid-column:1/-1;grid-row:2}.v8-pie{gap:16px}
      .notes{min-height:0;display:grid;gap:12px;background:none}.notes .nt{position:static;width:auto;transform:none}.order span{padding:8px 14px}.qq{padding:14px 16px}.cover{font-size:24px;text-align:center}}
    @media (max-height:480px){.top{font-size:14px;padding:5px 14px}.rand{padding-top:1vh;gap:8px}.rand{--cw:min(50vw,72vh)}.q{font-size:22px;margin:4px 0 6px}.n{font-size:16px;margin-bottom:6px}.wc{max-height:calc(100vh - 125px)}.v8-bars{gap:8px}.v8-bar{font-size:17px}.v8-bt{height:18px}.wrap{padding-bottom:56px}h1{font-size:24px}.card{padding:8px 14px;gap:10px}.card .ic{font-size:28px}.card b{font-size:30px}.cmp svg{width:28px;height:28px}.timer{padding:2vh 4vw}.med.vp-pres-host{padding-bottom:0}.med .vpp-bar{display:none}.med p{margin:2px}h1{margin:6px 0 2px}}
    .card>div{min-width:0}.cmp{flex-wrap:wrap}.sum{padding:0 16px}.wc{max-height:calc(100vh - 260px)}
    @media (min-aspect-ratio:1/1){.timer{flex-wrap:nowrap}}
    @media (max-width:900px),(max-height:600px){.notes{min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px;background:none}.notes .nt{position:static;width:auto;transform:none}body{padding-bottom:52px}}
    @media (min-width:1800px) and (min-height:900px){.wrap,.sum,.stats,.top,.moods{zoom:1.2}.wc{max-height:58vh}.notes{min-height:62vh}}
    @media (min-width:2300px) and (min-height:1200px){.wrap,.sum,.stats,.top,.moods{zoom:1.5}.wc{max-height:47vh}.notes{min-height:50vh}}`;
    window.v8Present = function () {
        let w = lc().win && !lc().win.closed ? lc().win : window.open('', 'vocp-live-present', 'width=1280,height=760');
        if (!w) return showToast('เบราว์เซอร์บล็อกหน้าต่างใหม่ — กรุณาอนุญาตป๊อปอัปสำหรับเว็บไซต์นี้', 'error');
        lc().win = w; writePresenter(w.document);
        if (!v8.screen) v8.screen = v8.tool;
        presUpdate(true);
        try { w.focus(); } catch (e) { /* ignore */ }
    };
    function writePresenter(doc) {
        const base = new URL('live/', location.href).href;
        doc.open();
        doc.write(`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>จอนำเสนอ • VOCP Learning Space</title><style>${window.v7PRES_CSS || ''}${PRES8_CSS.replace(/__BASE__/g, base)}</style></head>
            <body><div id="root"></div><div id="cover" class="cover" hidden><img src="${base}tree-day.jpg" alt=""><span>🌿 สักครู่นะคะ...</span></div>
            <button class="fs" onclick="document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(()=>{})" title="เต็มจอ">⛶ เต็มจอ</button>
            <script>setInterval(function(){try{if(window.opener&&!window.opener.closed&&window.opener.v8Tick)window.opener.v8Tick();}catch(e){}},1000);<\/script></body></html>`);
        doc.close();
    }
    function presDoc() { const w = lc() && lc().win; return w && !w.closed ? w.document : null; }
    function presHtml(force, scr) {
        const s = scr || v8.screen, base = new URL('live/', location.href).href;
        const top = (label) => `<div class="top"><span>🪷 | VOCP Learning Space</span><span class="st"><i class="dot"></i>${esc(label)} | <span class="clk">${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false })}</span> น.</span></div>`;
        if (['poll', 'wordcloud', 'qa', 'reflection'].includes(s)) {
            const a = curAct(s); if (!a) return top(TNAME[s]) + `<div class="wrap"><p class="q">${v8.loading ? 'กำลังโหลดกิจกรรม…' : `ยังไม่มี ${esc(TNAME[s])} ในคาบนี้`}</p><p class="n">${v8.loading ? '' : 'สร้างคำถามที่แผงด้านล่าง แล้วกด “แสดงผลบนจอ”'}</p></div>`;
            const r = v8.res[a.id] || {}, n = `<p class="n">ผู้ร่วมกิจกรรม ${r.n || 0} คน${a.status === 'open' ? ' • กำลังเปิดรับคำตอบ' : a.status === 'closed' ? ' • ปิดรับคำตอบแล้ว' : ''}</p>`;
            if (s === 'poll') return top('Live Poll') + `<div class="wrap"><p class="q">${esc(a.title)}</p>${n}${a.hideUntilClosed && a.status !== 'closed' ? '<p class="q" style="font-size:32px;color:#6B7A72">🙈 ผลจะแสดงเมื่อปิดรับคำตอบ</p>' : pollChart(a, r, true)}</div>`;
            if (s === 'wordcloud') return top('Word Cloud') + `<div class="wrap"><p class="q">${esc(a.title)}</p>${n}<canvas id="wc" class="wc" width="1500" height="780"></canvas></div>`;
            if (s === 'qa') { const qs = (r.questions || []).filter(q => q.state === 'show' || q.state === 'pin').sort((x, y) => (x.state === 'pin' ? 0 : 1) - (y.state === 'pin' ? 0 : 1));
                return top('ถามตอบ') + `<div class="wrap"><p class="q">${esc(a.title)}</p><div class="qs">${qs.map(q => `<div class="qq ${q.state}">${q.state === 'pin' ? '📌 ' : ''}${esc(q.text)}<small>${q.anon ? 'ไม่ระบุชื่อ' : esc(q.who.nickname || q.who.name || '')}</small></div>`).join('') || '<p class="n">ยังไม่มีคำถามที่เลือกขึ้นจอ</p>'}</div></div>`; }
            const ns = (r.notes || []).filter(x => x.shown && x.consent), bgs = ['#FDF3D2', '#E7F5EA', '#FBE6E6', '#EEE6F8', '#E3EEF8', '#FDF1DC'];
            return top('Live Reflection') + `<div class="wrap"><p class="q">${esc(a.title)}</p><div class="notes">${ns.map((x, i) => { const col = i % 4, row = Math.floor(i / 4); return `<div class="nt" style="left:${3 + col * 24}%;top:${2 + row * 22 + (col % 2) * 6}%;background:${bgs[i % bgs.length]};--r:${((i * 37) % 7) - 3}deg">${esc(x.text)}</div>`; }).join('') || '<p class="n">ยังไม่มีข้อความที่เลือกขึ้นจอ</p>'}</div></div>`;
        }
        if (s === 'random') { const R = v8.random;
            if (R.order.length && !R.spinAt) return top('สุ่มลำดับการนำเสนอ') + `<div class="rand"><p class="lead">ลำดับการแบ่งปันการเรียนรู้</p><div class="order">${R.order.map((g, i) => `<span>${i + 1}. กลุ่ม ${g}</span>`).join('')}</div></div>`;
            return top('สุ่มกลุ่มนำเสนอ') + `<div class="rand"><p class="lead">กลุ่มที่ได้รับเชิญให้แบ่งปันการเรียนรู้ คือ</p><div class="card" id="rcard">${R.last ? 'กลุ่มที่ ' + R.last : '?'}</div></div>`; }
        if (s === 'timer') { const T = v8.timer;
            return top(T.running ? 'กำลังจับเวลา' : 'จับเวลากิจกรรม') + `<div class="timer"><div class="ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" fill="none" stroke="#EFE9D6" stroke-width="16"/><circle id="tring" cx="100" cy="100" r="88" fill="none" stroke="#2E7D55" stroke-width="16" stroke-linecap="round" stroke-dasharray="553" stroke-dashoffset="0"/></svg><b id="tnum"></b></div>
                <div class="tnote">${T.title ? `<h2>${esc(T.title)}</h2>` : ''}${T.note ? `<p>${esc(T.note)}</p>` : ''}<div id="talert"></div></div></div>`; }
        if (s === 'meditation') { const M = v8.med, c = prc();
            if (M.view === 'book') { const b = c.books.find(x => x.id === M.book); return b ? `<div class="book"><img alt="หนังสือสวดมนต์ หน้า ${M.page}" src="${new URL(b.base + 'p' + String(M.page).padStart(3, '0') + '.' + (b.ext || 'png'), location.href).href}"></div>` : ''; }
            const sc = c.scenes.find(x => x.id === M.scene) || c.scenes[0];
            return `<div class="med" style="background-image:url('${sc ? new URL(sc.url, location.href).href : base + 'tree-day.jpg'}')"><p>${M.running ? 'ภาวนาร่วมกัน' : M.left <= 0 ? 'อนุโมทนาค่ะ 🙏' : 'เตรียมกายใจให้สงบ'}</p><b id="mnum">${fmt(M.running ? (M.endAt - Date.now()) / 1000 : M.left)}</b><p>หายใจเข้า...รู้ หายใจออก...รู้</p></div>`; }
        if (s === 'summary') { const D = sumData(), st = D.st, f1 = v => v == null ? '–' : v.toFixed(1);
            const card = (ic, l, v, of) => `<div class="card" style="all:unset;flex:1;min-width:220px;background:#fff;border:2px solid #E6D9A8;border-radius:22px;padding:14px 22px;display:flex;gap:16px;align-items:center"><span style="font-size:40px">${ic}</span><div><small style="display:block;font-size:18px;font-weight:700;color:#3C5A48">${l}</small><b style="font-size:48px">${v}</b>${of ? `<i style="font-style:normal;font-size:22px">/${of}</i>` : ''}</div></div>`;
            return top('สรุปผลหลังเรียน') + `<h1>สรุปการเรียนรู้วันนี้</h1><div class="sum"><div class="row">${card('👥', 'เช็กอิน', st.checkin || 0, st.n)}${card('🌙', 'เช็กเอาต์', st.checkout || 0, st.n)}${card('🤍', 'เช็กใจ ก่อน/หลัง', (st.mindIn || 0) + ' / ' + (st.mindOut || 0))}</div>
                <div class="row">${card('🌱', 'พลังชีวิตเฉลี่ย ก่อน → หลัง', f1(D.eIn) + ' → ' + f1(D.eOut))}${card('💭', 'ผู้ส่ง Reflection', D.reflN, st.n)}${card('🙋', 'คำถามรอคำตอบ', D.unanswered)}</div>
                ${D.acts.filter(a => a.type === 'poll').slice(-1).map(a => `<p class="q" style="font-size:30px">${esc(a.title)}</p>${pollChart(a, a.result || {}, true)}`).join('')}</div><div class="foot">ข้อมูลภาพรวม ไม่ระบุตัวบุคคล</div>`; }
        return '';
    }
    let presKey = '';
    function presUpdate(force) {
        const doc = presDoc(), s = v8.screen;
        const cov = doc && doc.getElementById('cover'); if (cov) cov.hidden = !v8.hidden;
        if (v8.preview) previewUpdate();
        if (!doc || !s || v8.hidden) return;
        if (s === 'checkin' || s === 'checkout') { if (force || presKey !== s) { presKey = s; if (window.v7lc) v7lc.presKey = ''; } if (window.v7lcPresentUpdate) v7lcPresentUpdate(true); return; }
        const root = doc.getElementById('root'); if (!root) return;
        const a = curAct(s), r = a && v8.res[a.id];
        const key = s + '|' + (a ? a.id + a.status + (a.shape || '') + JSON.stringify(r ? [r.n, r.counts, r.words && r.words.map(w => w.k + w.n + w.hidden), r.questions && r.questions.map(q => q.qid + q.state), r.notes && r.notes.map(n => n.uid + n.shown)] : '') : '')
            + (s === 'random' ? v8.random.last + '|' + v8.random.spinAt + '|' + v8.random.order.join() : '') + (s === 'timer' ? v8.timer.title + v8.timer.note : '') + (s === 'meditation' ? JSON.stringify([v8.med.view, v8.med.scene, v8.med.book, v8.med.page, v8.med.running]) : '')
            + (s === 'summary' ? JSON.stringify(v8.summary && v8.summary.acts ? v8.summary.acts.length : 0) + v8.paired : '');
        if (!force && key === presKey) return;
        presKey = key; root.innerHTML = presHtml();
        if (s === 'meditation') presHost(doc);
        if (s === 'wordcloud' && a) drawCloud(doc.getElementById('wc'), (r && r.words) || [], a.shape || 'cloud', '');
        if (s === 'random' && v8.random.spinAt && Date.now() - v8.random.spinAt < 3000) {
            const card = doc.getElementById('rcard'), pool = v8.random.pool || allGroups(), t0 = Date.now(); card.classList.add('spin');
            const iv = setInterval(() => { if (Date.now() - t0 > 2400) { clearInterval(iv); card.classList.remove('spin'); card.classList.add('land'); card.textContent = 'กลุ่มที่ ' + v8.random.last; if (v8.sound) chime(); return; } card.textContent = 'กลุ่มที่ ' + pool[Math.floor(Math.random() * pool.length)]; }, 110);
        }
        presTick();
    }
    function presTick(d, scr) {
        if (!d) { const pf = v8.preview && document.getElementById('v8-prev'); if (pf && pf.contentDocument) presTick(pf.contentDocument, v8.tool); }
        const doc = d || presDoc(); if (!doc || v8.hidden) return;
        doc.querySelectorAll('.clk').forEach(e => { e.textContent = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false }); });
        const sc = scr || v8.screen;
        if (sc === 'timer') {
            const T = v8.timer, left = tLeft(), num = doc.getElementById('tnum'), ring = doc.getElementById('tring'), al = doc.getElementById('talert');
            if (num) { num.textContent = fmt(left); num.classList.toggle('long', num.textContent.length > 5); }
            if (ring) { ring.setAttribute('stroke-dashoffset', String(553 * (1 - (T.total ? left / T.total : 0)))); ring.setAttribute('stroke', left <= 60 ? '#C9A227' : '#2E7D55'); }
            if (al) al.innerHTML = left <= 0 && !T.running ? '<span class="alert">🔔 หมดเวลา</span>' : left <= 60 ? '<span class="alert">เหลือเวลา 1 นาที</span>' : left <= 300 && T.total > 300 ? '<span class="alert">เหลือเวลา 5 นาที</span>' : '';
        }
        if (sc === 'meditation') { const M = v8.med, el = doc.getElementById('mnum'); if (el) el.textContent = fmt(M.running ? (M.endAt - Date.now()) / 1000 : M.left); }
    }
    // 18b12 fix: Preview แสดง "เครื่องมือที่เลือกอยู่" (ดูก่อนกดแสดงผลบนจอ) · เขียนกรอบใหม่เมื่อเอกสารว่าง/ถูกแทนที่ · เช็กอิน/เช็กเอาต์แสดงภาพจริง
    // 18b12.1: ย่อภาพตัวอย่าง (1280×720) ให้พอดีกรอบทุกขนาดจอ
    function previewFit(f) { f = f || document.getElementById('v8-prev'); const b = f && f.parentElement; if (b && b.clientWidth) f.style.transform = `scale(${b.clientWidth / 1280})`; }
    window.addEventListener('resize', () => previewFit());
    function previewUpdate() {
        const f = document.getElementById('v8-prev'); if (!f) return;
        if (!f.dataset.w) { f.dataset.w = '1'; f.addEventListener('load', () => setTimeout(previewUpdate, 0)); }
        const d = f.contentDocument; if (!d) return;
        previewFit(f);
        if (!d.getElementById('root')) writePresenter(d);
        const root = d.getElementById('root'); if (!root) return;
        const t = v8.tool, lab = document.getElementById('v8-prevlab');
        if (lab) lab.innerHTML = `👁 ตัวอย่าง: <b>${esc(TNAME[t] || '')}</b> ${v8.screen === t && !v8.hidden ? '<span class="v8-badge on">ตรงกับจอนำเสนอ</span>' : '<span class="v8-badge">ยังไม่ขึ้นจอ — กด “แสดงผลบนจอ” เมื่อพร้อม</span>'}`;
        if (t === 'checkin' || t === 'checkout') {
            const L = lc();
            if (!L || !L.data || !window.v7lcPresentUpdate) { root.innerHTML = '<p class="q" style="padding:40px">กำลังโหลดข้อมูลเช็กอิน…</p>'; return; }
            const w0 = L.win, k0 = L.presKey, s0 = v8.screen;
            try { L.win = { closed: false, document: d }; L.presKey = ''; v8.screen = t; v7lcPresentUpdate(true); }
            finally { L.win = w0; L.presKey = k0; v8.screen = s0; }
            return;
        }
        root.innerHTML = presHtml(true, t);
        if (t === 'meditation') presHost(d);
        presTick(d, t);
        if (t === 'wordcloud') { const a = curAct('wordcloud'), c = d.getElementById('wc'); if (a && c) drawCloud(c, (v8.res[a.id] || {}).words || [], a.shape || 'cloud', ''); }
    }
    window.v8Preview = function () { v8.preview = !v8.preview; renderApp(); setTimeout(previewUpdate, 50); };
    window.v8Show = function () {
        v8.screen = v8.tool; v8.hidden = false;
        if (v8.tool === 'summary' && !v8.summary) loadSummary();
        const a = curAct(v8.tool); if (a) fetchRes(a, true);
        if (!presDoc()) v8Present(); else presUpdate(true);
        renderApp();
    };
    window.v8Hide = function () { v8.hidden = !v8.hidden; presUpdate(true); renderApp(); };
    window.v8Full = function () {
        const w = lc().win;
        if (!w || w.closed) return showToast('เปิดจอนำเสนอแยกก่อน แล้วกดปุ่ม “⛶ เต็มจอ” ที่มุมขวาล่างของจอนำเสนอ', 'error');
        try { w.focus(); w.document.documentElement.requestFullscreen().catch(() => showToast('กดปุ่ม “⛶ เต็มจอ” ที่มุมขวาล่างของจอนำเสนอ (เบราว์เซอร์ต้องการให้กดในหน้าต่างนั้น)')); }
        catch (e) { showToast('กดปุ่ม “⛶ เต็มจอ” ที่มุมขวาล่างของจอนำเสนอ'); }
    };
    window.v8End = function () {
        const t = v8.screen || v8.tool, a = curAct(t);
        if (a && a.status === 'open') v8Ctl(a.id, 'close');
        if (t === 'timer') v8TEnd();
        if (t === 'meditation') { v8MedStop(); if (typeof vpPresClose === 'function' && lc() && lc().sesId) vpPresClose('live:' + lc().sesId); }
        v8.screen = ''; presKey = '';
        const doc = presDoc(); if (doc && doc.getElementById('root')) doc.getElementById('root').innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:90vh;gap:18px;font-size:34px;color:#1F5A3A"><span>🙏 ขอบคุณที่ร่วมกิจกรรม</span></div>';
        renderApp();
    };

    /* ───────────── จังหวะการอัปเดต (เรียกจากจอนำเสนอทุก 1 วินาที — ไม่ถูกหน่วงเมื่อแท็บควบคุมอยู่เบื้องหลัง) ───────────── */
    let lastLive = 0, lastRes = 0, tickTimer = null;
    window.v8Tick = function () {
        timerTick(); medTick(); presTick(); if (window.vpPresTick) vpPresTick();
        if (v8.preview && (v8.tool === 'checkin' || v8.tool === 'checkout') && Date.now() - (v8.prevAt || 0) > 5000) { v8.prevAt = Date.now(); previewUpdate(); }
        const now = Date.now(), onLive = currentTab === 'live_class' || (lc() && lc().win && !lc().win.closed);
        if (!onLive || !currentSession || currentSession.viewAs) return;
        const s = v8.screen || v8.tool, a = curAct(s);
        if (a && (a.status === 'open' || !v8.res[a.id]) && now - lastRes > 4000) { lastRes = now; fetchRes(a); }
        // 18b11: จอนำเสนอเปิดอยู่ → ดึงจำนวนเช็กอินทุก 5 วินาที แม้แท็บควบคุมถูกบัง (Chrome หน่วงตัวจับเวลาของแท็บที่ถูกบังได้ถึง 1 นาที)
        if ((s === 'checkin' || s === 'checkout' || s === 'summary') && now - lastLive > 5000 && window.v7lcFetch) { lastLive = now; v7lcFetch(); }
    };
    function ensureTick() { if (!tickTimer) tickTimer = setInterval(() => { if (!(lc() && lc().win && !lc().win.closed)) v8Tick(); }, 1000); }

    /* ═════════════ นักศึกษา: การ์ด "กิจกรรมสดในห้องเรียน" ═════════════ */
    const sv = { acts: [], recent: [], seen: {}, timer: null, last: 0, err: '' };
    window.v8StudentCard = function () {
        if (!currentSession || currentSession.role !== 'student') return '';
        if (currentSession.viewAs) return '';
        stuEnsurePoll();
        return `<div id="v8-live" aria-live="polite">${stuCardInner()}</div>`;
    };
    const TYPE_TH = { poll: 'Live Poll – แบบสำรวจสด', wordcloud: 'Word Cloud – เมฆคำแห่งการเรียนรู้', qa: 'Q&A – ถามตอบ', reflection: 'Live Reflection – สะท้อนการเรียนรู้' };
    function stuCardInner() {
        const open = sv.acts, recent = sv.recent.filter(r => !open.some(a => a.id === r.id)).slice(-1), md = sv.med;
        if (!open.length && !recent.length && !md) return '';
        return `<section class="v8-stu"><h3>🌟 กิจกรรมสดในห้องเรียน</h3>${md ? `<div class="v8-stu-item"><div><b>🪷 ภาวนาร่วมกันในห้องเรียน</b><small>${esc(md.title || '')}${md.running ? ' • <span class="on">🟢 กำลังภาวนา</span>' : ' • ผู้สอนกำลังเตรียม'} • ไม่ต้องเปิดกล้องหรือไมโครโฟน</small></div><button type="button" class="vp-btn" onclick="v8JoinMed()">เข้าร่วมภาวนา</button></div>` : ''}${open.map(a => {
            const st = a.type === 'qa' ? (a.answered ? `ส่งคำถามแล้ว ${(a.mine || []).length} คำถาม` : 'กำลังเปิดรับคำถาม') : a.answered ? 'ส่งคำตอบแล้ว • รอผลกิจกรรม' : 'กำลังเปิดรับคำตอบ';
            return `<div class="v8-stu-item"><div><b>${esc(a.title)}</b><small>${esc(TYPE_TH[a.type] || '')} • <span class="${a.answered ? 'ok' : 'on'}">${a.answered ? '✓ ' : '🟢 '}${st}</span>${a.closesAt ? ` • ปิดรับ ${esc(v7hms(a.closesAt))}` : ''}</small></div>
                <button type="button" class="vp-btn" onclick="v8Join('${esc(a.id)}')">${a.answered && !(a.allowChange || a.type === 'qa') ? 'ดูคำตอบของฉัน' : 'เข้าร่วมกิจกรรม'}</button></div>`; }).join('')}
            ${recent.map(r => `<div class="v8-stu-item done"><div><b>${esc(r.title || '')}</b><small>${esc(TYPE_TH[r.type] || '')} • ปิดกิจกรรมแล้ว</small></div></div>`).join('')}</section>`;
    }
    function stuEnsurePoll() {
        if (sv.timer) return;
        sv.timer = setInterval(stuPoll, 15000);
        setTimeout(stuPoll, 300);
    }
    async function stuPoll() {
        if (!currentSession || currentSession.role !== 'student' || currentSession.viewAs) { clearInterval(sv.timer); sv.timer = null; return; }
        if (document.visibilityState === 'hidden') return;
        try {
            const r = await lmsCall('lmsLiveNow', {});
            sv.acts = r.acts || []; sv.recent = r.recent || []; sv.med = r.med || null;
            sv.acts.forEach(a => { if (!sv.seen[a.id]) { sv.seen[a.id] = 1; if (!a.answered && currentTab !== 'overview') showToast('🌟 มีกิจกรรมสดในห้องเรียน — เข้าร่วมได้จากหน้าภาพรวม'); } });
        } catch (e) { if (e.auth) { clearInterval(sv.timer); sv.timer = null; } return; }
        const el = document.getElementById('v8-live'); if (el) el.innerHTML = stuCardInner();
    }
    window.v8JoinMed = function () {
        if (!sv.med) return showToast('กิจกรรมภาวนาจบแล้ว', 'error');
        try { sessionStorage.setItem('vpPresRoom', sv.med.room); } catch (e) { }
        vpNav('prayer'); if (typeof prSub === 'function') prSub('med');
    };
    window.v8Join = function (id) {
        const a = sv.acts.find(x => x.id === id); if (!a) return showToast('กิจกรรมนี้ปิดแล้ว', 'error');
        const mine = a.mine, lock = a.answered && !a.allowChange && a.type !== 'qa';
        let body = '';
        if (a.type === 'poll') {
            const multi = a.kind === 'multi', ch = (mine && mine.choices) || [];
            body = `<p class="v8-stu-q">${esc(a.title)}</p>${a.prompt ? `<p>${esc(a.prompt)}</p>` : ''}<div class="v8-opts ${a.kind === 'score10' || a.kind === 'likert5' ? 'nums' : ''}">${a.options.map((o, i) => `<label><input type="${multi ? 'checkbox' : 'radio'}" name="v8o" value="${i}" ${ch.includes(i) ? 'checked' : ''} ${lock ? 'disabled' : ''}><span>${esc(o)}</span></label>`).join('')}</div>${multi ? '<p class="lc-foot">เลือกได้หลายคำตอบ</p>' : ''}`;
        } else if (a.type === 'wordcloud') {
            const ws = (mine && mine.words) || [];
            body = `<p class="v8-stu-q">${esc(a.title)}</p><p class="lc-foot">พิมพ์ได้ ${a.maxWords} คำ (หรือวลีสั้น ๆ) • ภาษาไทยหรืออังกฤษ</p>${Array.from({ length: a.maxWords }, (_, i) => `<input class="v8-in" name="v8w" maxlength="30" value="${esc(ws[i] || '')}" ${lock ? 'disabled' : ''} placeholder="คำที่ ${i + 1}">`).join('')}`;
        } else if (a.type === 'qa') {
            body = `<p class="v8-stu-q">${esc(a.title)}</p><div class="fj-note">ผู้สอนเห็นชื่อผู้ถามทุกคำถาม • เลือก “ไม่แสดงชื่อบนจอ” เพื่อไม่ให้ชื่อปรากฏบนจอนำเสนอ • คำถามจะขึ้นจอเมื่อผู้สอนเลือกเท่านั้น</div>
                <textarea class="v8-in" name="v8t" rows="3" maxlength="500" placeholder="พิมพ์คำถามของท่าน"></textarea><label class="v8-chk"><input type="checkbox" name="v8anon" checked> ไม่แสดงชื่อบนจอนำเสนอ</label>
                ${(mine || []).length ? `<p><b>คำถามที่ส่งแล้ว</b></p><ul>${mine.map(q => `<li>${esc(q.text)}${q.anon ? ' <small>(ไม่แสดงชื่อ)</small>' : ''}</li>`).join('')}</ul>` : ''}`;
        } else if (a.type === 'reflection') {
            body = `<p class="v8-stu-q">${esc(a.title)}</p><textarea class="v8-in" name="v8t" rows="3" maxlength="300" ${lock ? 'disabled' : ''} placeholder="เขียนสั้น ๆ ตามที่รู้สึก">${esc((mine && mine.text) || '')}</textarea>
                <label class="v8-chk"><input type="checkbox" name="v8consent" ${mine && mine.consent ? 'checked' : ''} ${lock ? 'disabled' : ''}> ยินยอมให้นำข้อความนี้ขึ้นจอนำเสนอ (ไม่แสดงชื่อ)</label>
                <p class="lc-foot">ถ้าไม่ติ๊ก ผู้สอนจะอ่านได้แต่ไม่นำขึ้นจอ • แยกจากบันทึกสะท้อนการเรียนรู้ประจำคาบ</p>`;
        }
        openModal(TYPE_TH[a.type] || 'กิจกรรมสด', `<form class="v8-stu-form" onsubmit="event.preventDefault(); v8Submit('${esc(a.id)}', this)">${body}
            ${lock ? '<p class="v8-okmsg">✓ ส่งคำตอบแล้ว • รอผลกิจกรรมบนจอ</p>' : `<button type="submit" class="vp-btn">${a.type === 'qa' ? 'ส่งคำถาม' : a.answered ? 'แก้ไขคำตอบ' : 'ส่งคำตอบ'}</button>`}</form>`);
    };
    window.v8Submit = async function (id, f) {
        const a = sv.acts.find(x => x.id === id); if (!a) return;
        let answer = {};
        if (a.type === 'poll') answer = { choices: [...f.querySelectorAll('input[name=v8o]:checked')].map(x => Number(x.value)) };
        if (a.type === 'wordcloud') answer = { words: [...f.querySelectorAll('input[name=v8w]')].map(x => x.value) };
        if (a.type === 'qa') answer = { text: f.v8t.value, anon: f.v8anon.checked };
        if (a.type === 'reflection') answer = { text: f.v8t.value, consent: f.v8consent.checked };
        const b = f.querySelector('button[type=submit]'); if (b) b.disabled = true;
        try {
            const r = await lmsCall('lmsLiveAnswer', { id, answer });
            a.answered = true; a.mine = r.mine; closeModal(); showToast(a.type === 'qa' ? 'ส่งคำถามแล้ว' : 'ส่งคำตอบแล้ว ขอบคุณค่ะ');
            const el = document.getElementById('v8-live'); if (el) el.innerHTML = stuCardInner();
        } catch (e) { if (b) b.disabled = false; showToast(e.message, 'error'); }
    };
})();
