/* 18b15 คลังสื่อการปฏิบัติ (แท็บ "คลังสื่อ" ในห้องสวดมนต์และภาวนา) — โหลดไฟล์นี้เมื่อเปิดแท็บเท่านั้น
 * - โหลดคลิป/เสียงเมื่อกดเล่นเท่านั้น · เล่นในหน้าต่างของระบบ (YouTube, Google Drive, ไฟล์เสียง, วิดีโอ)
 * - การเปิดสื่อไม่เพิ่มชั่วโมง: นักศึกษาใส่เวลาที่ปฏิบัติจริงเอง แล้วยืนยันในแบบบันทึกการปฏิบัติเดิม (ระบบเดิมกันบันทึกซ้ำและหักเวลาทับซ้อน)
 * - รายการโปรดและประวัติรับชมเก็บในเครื่องของผู้ใช้เท่านั้น ไม่ส่งขึ้นเซิร์ฟเวอร์ */
(function () {
    'use strict';
    const CATS = [['chant', '📿', 'สวดมนต์'], ['sit', '🧘', 'นั่งสมาธิ'], ['walk', '👣', 'เดินจงกรม'], ['dhamma', '🎧', 'ฟังธรรม'], ['life', '🌿', 'ฝึกสติในชีวิตประจำวัน'], ['self', '🪷', 'ภาวนาด้วยตนเอง']];
    const DURS = [['', 'ทุกความยาว'], ['s', 'ไม่เกิน 10 นาที'], ['m', '11–30 นาที'], ['l', '31–60 นาที'], ['x', 'มากกว่า 60 นาที']];
    const esc = s => escapeHTML(s == null ? '' : String(s));
    const catOf = k => CATS.find(c => c[0] === k) || CATS[1];
    const admin = () => !!(currentSession && currentSession.role === 'admin' && !currentSession.viewAs);
    const student = () => !!(currentSession && currentSession.role === 'student' && !currentSession.viewAs);
    const ML = { uid: '', items: null, loading: false, err: '', q: '', cat: '', dur: '', fav: false, manage: false, busy: false };
    let play = null; // สื่อที่เปิดอยู่ { item, at, ref }

    /* ── ข้อมูลส่วนตัวในเครื่อง ── */
    const lkey = () => 'vocpMedia:' + currentSession.userId;
    const mine = () => { let m = {}; try { m = JSON.parse(localStorage.getItem(lkey()) || '{}') || {}; } catch (e) { m = {}; } return { fav: m.fav || [], hist: m.hist || [] }; };
    const keep = m => { if (currentSession.viewAs) return; try { localStorage.setItem(lkey(), JSON.stringify(m)); } catch (e) { /* เครื่องไม่อนุญาตให้เก็บ */ } };

    /* ── ลิงก์สื่อ ── */
    const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; };
    const drId = u => { const m = String(u || '').match(/(?:\/file\/d\/|[?&]id=)([A-Za-z0-9_-]{10,})/); return m ? m[1] : ''; };
    const isYt = u => /^https:\/\/(www\.|m\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(u || ''), isDr = u => /^https:\/\/([a-z.]+\.)?google\.com\//i.test(u || '') && !!drId(u);
    const kindOf = u => isYt(u) ? 'youtube' : isDr(u) ? 'drive' : 'url';
    const coverOf = x => x.cover ? (isDr(x.cover) ? 'https://lh3.googleusercontent.com/d/' + drId(x.cover) + '=w640' : x.cover) : x.kind === 'youtube' ? 'https://i.ytimg.com/vi/' + ytId(x.url) + '/mqdefault.jpg' : '';
    const openUrl = x => x.kind === 'drive' ? 'https://drive.google.com/file/d/' + drId(x.url) + '/view' : x.url;
    const srcName = x => ({ youtube: 'YouTube', drive: 'Google Drive' }[x.kind] || (x.type === 'audio' ? 'ไฟล์เสียง' : 'วิดีโอ'));
    const minsText = n => !n ? '' : n < 60 ? n + ' นาที' : Math.floor(n / 60) + ' ชม.' + (n % 60 ? ' ' + n % 60 + ' นาที' : '');

    /* ── โหลดรายการ ── */
    async function load() {
        if (ML.loading) return; ML.loading = true; ML.err = '';
        const uid = currentSession.userId;
        try { const r = await lmsCall('lmsMediaList', {}); if (currentSession && currentSession.userId === uid) { ML.items = r.items || []; ML.uid = uid; } }
        catch (e) { ML.err = e.message || 'โหลดคลังสื่อไม่สำเร็จ'; }
        ML.loading = false; paint();
    }
    window.mlReload = () => { ML.items = null; load(); paint(); };

    /* ── หน้าคลังสื่อ ── */
    window.mlRender = function () {
        if (ML.uid !== currentSession.userId) Object.assign(ML, { uid: currentSession.userId, items: null, err: '', q: '', cat: '', dur: '', fav: false, manage: false });
        if (!ML.items && !ML.loading && !ML.err) setTimeout(load, 0);
        return `<section class="ml" id="ml">${html()}</section>`;
    };
    function paint() { const el = document.getElementById('ml'); if (el) el.innerHTML = html(); }
    function grid() { const el = document.getElementById('ml-grid'); if (el) el.innerHTML = gridHtml(); }
    function html() {
        if (ML.err) return `<div class="pr-empty">⚠️ ${esc(ML.err)} <button type="button" class="pr-btn" onclick="mlReload()">ลองอีกครั้ง</button></div>`;
        if (!ML.items) return '<div class="pr-empty" role="status">กำลังเปิดคลังสื่อ…</div>';
        if (ML.manage && admin()) return manageHtml();
        const w = ML.items.find(x => x.weekly && x.published), used = CATS.filter(c => ML.items.some(x => x.cat === c[0]));
        return `<div class="ml-top"><div><h2>คลังสื่อการปฏิบัติ</h2><p>เลือกสื่อที่เหมาะกับการปฏิบัติของท่าน · การเปิดสื่อไม่เพิ่มชั่วโมงปฏิบัติโดยอัตโนมัติ</p></div>${admin() ? '<button type="button" class="pr-btn" onclick="mlManage(true)">⚙️ จัดการสื่อ</button>' : ''}</div>
            ${w ? `<div class="ml-week">${coverHtml(w, true)}<div><span class="ml-tag">🌟 แนะนำประจำสัปดาห์</span><h3>${esc(w.title)}</h3><p>${[esc(w.teacher), minsText(w.mins)].filter(Boolean).join(' · ')}</p>${w.desc ? `<p class="ml-clamp">${esc(w.desc)}</p>` : ''}<button type="button" class="pr-btn pr-main" onclick="mlOpen('${w.id}')">▶ เปิดสื่อ</button></div></div>` : ''}
            <div class="ml-cats" role="group" aria-label="หมวดหมู่"><button type="button" class="${ML.cat ? '' : 'on'}" aria-pressed="${!ML.cat}" onclick="mlSet('cat','')">ทั้งหมด</button>${used.map(c => `<button type="button" class="${ML.cat === c[0] ? 'on' : ''}" aria-pressed="${ML.cat === c[0]}" onclick="mlSet('cat','${c[0]}')">${c[1]} ${c[2]}</button>`).join('')}</div>
            <div class="ml-find"><input class="pr-in" type="search" value="${esc(ML.q)}" placeholder="ค้นหาชื่อคลิป อาจารย์ หรือรายละเอียด" aria-label="ค้นหาสื่อ" oninput="mlFind(this.value)">
                <select class="pr-sel" aria-label="ความยาว" onchange="mlSet('dur',this.value)">${DURS.map(d => `<option value="${d[0]}" ${ML.dur === d[0] ? 'selected' : ''}>${d[1]}</option>`).join('')}</select>
                <button type="button" class="pr-btn ${ML.fav ? 'on' : ''}" aria-pressed="${ML.fav}" onclick="mlSet('fav',${!ML.fav})">${ML.fav ? '♥' : '♡'} รายการโปรด</button></div>
            <div id="ml-grid">${gridHtml()}</div>${histHtml()}`;
    }
    function hits() {
        const q = ML.q.trim().toLowerCase(), f = mine().fav, d = ML.dur;
        return ML.items.filter(x => (!ML.cat || x.cat === ML.cat) && (!ML.fav || f.indexOf(x.id) >= 0) && (!q || [x.title, x.teacher, x.desc, catOf(x.cat)[2]].join(' ').toLowerCase().indexOf(q) >= 0)
            && (!d || (x.mins > 0 && (d === 's' ? x.mins <= 10 : d === 'm' ? x.mins > 10 && x.mins <= 30 : d === 'l' ? x.mins > 30 && x.mins <= 60 : x.mins > 60))));
    }
    function gridHtml() {
        const L = hits(), f = mine().fav;
        if (!L.length) return `<div class="pr-empty">${ML.items.length ? 'ไม่พบสื่อตามที่เลือก' : 'ยังไม่มีสื่อในคลัง' + (admin() ? ' — กด “จัดการสื่อ” เพื่อเพิ่มรายการแรก' : '')}</div>`;
        return `<div class="ml-grid">${L.map(x => `<article class="ml-card">${coverHtml(x)}<div class="ml-body"><span class="ml-tag">${catOf(x.cat)[1]} ${catOf(x.cat)[2]}</span>
            <h3>${esc(x.title)}</h3><p>${[esc(x.teacher), srcName(x)].filter(Boolean).join(' · ')}</p>${x.published ? '' : '<span class="ml-off">ซ่อนอยู่</span>'}</div>
            <button type="button" class="ml-fav" aria-label="${f.indexOf(x.id) >= 0 ? 'นำออกจาก' : 'เพิ่มใน'}รายการโปรด: ${esc(x.title)}" aria-pressed="${f.indexOf(x.id) >= 0}" onclick="mlFav('${x.id}')">${f.indexOf(x.id) >= 0 ? '♥' : '♡'}</button></article>`).join('')}</div>`;
    }
    function coverHtml(x, big) {
        const c = coverOf(x);
        return `<button type="button" class="ml-cover ml-c-${esc(x.cat)}" onclick="mlOpen('${x.id}')" aria-label="เปิด ${esc(x.title)}"><span class="ml-ico" aria-hidden="true">${catOf(x.cat)[1]}</span>${c ? `<img src="${esc(c)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span class="ml-play" aria-hidden="true">▶</span>${x.mins ? `<span class="ml-dur">${minsText(x.mins)}</span>` : ''}</button>`;
    }
    function histHtml() {
        const h = mine().hist.map(e => ({ e, x: ML.items.find(y => y.id === e.id) })).filter(o => o.x);
        if (!h.length || currentSession.viewAs) return '';
        return `<details class="pr-card pr-fold ml-hist"><summary>🕘 ประวัติการรับชมของฉัน (${h.length})</summary><p class="pr-muted">เก็บในเครื่องนี้เท่านั้น อาจารย์และผู้ดูแลระบบไม่เห็น · ไม่ใช่ชั่วโมงปฏิบัติ</p>
            <ul>${h.slice(0, 20).map(o => `<li><button type="button" onclick="mlOpen('${o.x.id}')">${esc(o.x.title)}</button><small>${new Date(o.e.at).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${o.e.heard ? ' · ✓ ฟังแล้ว' : ''}</small></li>`).join('')}</ul>
            <button type="button" class="pr-btn pr-bs" onclick="mlHistClear()">ล้างประวัติ</button></details>`;
    }
    window.mlSet = function (k, v) { ML[k] = v; paint(); };
    window.mlFind = function (v) { ML.q = v; grid(); };
    window.mlFav = function (id) { const m = mine(), i = m.fav.indexOf(id); if (i >= 0) m.fav.splice(i, 1); else m.fav.push(id); keep(m); grid(); const b = document.getElementById('ml-pfav'); if (b) b.textContent = i >= 0 ? '♡ เพิ่มในรายการโปรด' : '♥ อยู่ในรายการโปรด'; };
    window.mlHistClear = function () { if (!confirm('ล้างประวัติการรับชมในเครื่องนี้?')) return; const m = mine(); m.hist = []; keep(m); paint(); };

    /* ── หน้าต่างของคลังสื่อ (แยกจากหน้าหลัก คลิปจึงไม่สะดุดเมื่อหน้าเว็บอัปเดตข้อมูล) ── */
    function dlg(html, cls) {
        let d = document.getElementById('ml-dlg'); if (d) d.remove();
        d = document.createElement('dialog'); d.id = 'ml-dlg'; d.className = 'pr-room ml-dlg ' + (cls || ''); d.innerHTML = html;
        d.addEventListener('close', () => { d.remove(); if (cls === 'ml-player') { play = null; paint(); } });
        document.body.appendChild(d); d.showModal(); return d;
    }
    window.mlClose = function () { const d = document.getElementById('ml-dlg'); if (d) d.close(); };
    function frameHtml(x) {
        if (x.kind === 'youtube') return `<iframe src="https://www.youtube-nocookie.com/embed/${esc(ytId(x.url))}?rel=0&playsinline=1" title="${esc(x.title)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
        if (x.kind === 'drive') return `<iframe src="https://drive.google.com/file/d/${esc(drId(x.url))}/preview" title="${esc(x.title)}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
        const bad = `onerror="document.getElementById('ml-bad').hidden=false"`;
        return x.type === 'audio' ? `<div class="ml-audio ml-c-${esc(x.cat)}"><span aria-hidden="true">${catOf(x.cat)[1]}</span><audio controls autoplay preload="metadata" src="${esc(x.url)}" ${bad}></audio></div>` : `<video controls autoplay playsinline preload="metadata" src="${esc(x.url)}" ${bad}></video>`;
    }
    window.mlOpen = function (id) { const x = ML.items.find(y => y.id === id); if (x) openItem(x); };
    function openItem(x, draft) {
        const at = Date.now(); play = { item: x, at, ref: 'MDA-' + at };
        if (!draft) { const m = mine(); m.hist = [{ id: x.id, at }].concat(m.hist.filter(e => e.id !== x.id)).slice(0, 100); keep(m); }
        const fav = mine().fav.indexOf(x.id) >= 0, fs = document.fullscreenEnabled;
        dlg(`<header><b>${esc(x.title)}</b><button type="button" class="pr-btn" onclick="mlClose()" aria-label="ปิด">✕ ปิด</button></header>
            <div class="ml-frame ${x.type === 'audio' && x.kind === 'url' ? 'is-audio' : ''}" id="ml-frame">${frameHtml(x)}</div>
            <p class="pr-warn" id="ml-bad" hidden>⚠️ เปิดไฟล์นี้ในระบบไม่ได้ ลองเปิดจากแหล่งที่มาแทน</p>
            <div class="ml-acts">${fs && !(x.type === 'audio' && x.kind === 'url') ? '<button type="button" class="pr-btn" onclick="mlFull()">⛶ เต็มจอ</button>' : ''}${draft ? '' : `<button type="button" class="pr-btn" id="ml-pfav" onclick="mlFav('${x.id}')">${fav ? '♥ อยู่ในรายการโปรด' : '♡ เพิ่มในรายการโปรด'}</button>`}<a class="pr-btn" href="${esc(openUrl(x))}" target="_blank" rel="noopener noreferrer">↗ เปิดที่แหล่งที่มา</a></div>
            <div class="ml-info"><p><span class="ml-tag">${catOf(x.cat)[1]} ${catOf(x.cat)[2]}</span> ${[esc(x.teacher), minsText(x.mins)].filter(Boolean).join(' · ')}</p>${x.desc ? `<p class="ml-desc">${esc(x.desc)}</p>` : ''}${x.source || x.rights ? `<p class="pr-muted">${[x.source ? 'แหล่งที่มา: ' + esc(x.source) : '', x.rights ? 'สิทธิ์การใช้: ' + esc(x.rights) : ''].filter(Boolean).join(' · ')}</p>` : ''}</div>
            ${draft ? '' : `<div class="ml-rec" id="ml-rec">${recHtml()}</div>`}`, 'ml-player');
    }
    window.mlFull = function () { const f = document.getElementById('ml-frame'); if (f && f.requestFullscreen) f.requestFullscreen().catch(() => { }); };
    const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    function recHtml(form) {
        const x = play.item;
        if (x.cat === 'dhamma') { const h = mine().hist.find(e => e.id === x.id); return `<p>การฟังธรรมแยกจากชั่วโมงปฏิบัติ จึงไม่ส่งไปที่แบบบันทึกการปฏิบัติ</p>${h && h.heard ? '<span class="pr-ok">✓ ฟังแล้ว</span>' : currentSession.viewAs ? '' : '<button type="button" class="pr-btn" onclick="mlHeard()">✓ ทำเครื่องหมายว่าฟังแล้ว</button>'}`; }
        if (!student()) return '<p class="pr-muted">นักศึกษาจะเห็นปุ่มบันทึกการปฏิบัติที่นี่ · การเปิดสื่อไม่เพิ่มชั่วโมงโดยอัตโนมัติ</p>';
        if (!form) return '<button type="button" class="pr-btn pr-main" onclick="mlRecForm()">📝 บันทึกการปฏิบัติ</button><p class="pr-muted">การเปิดสื่อไม่เพิ่มชั่วโมง — ชั่วโมงนับเมื่อท่านใส่เวลาจริงและกดบันทึกในแบบบันทึกการปฏิบัติเท่านั้น</p>';
        return `<form onsubmit="mlRecGo(event)"><b>เวลาที่ท่านปฏิบัติจริง</b><div class="ml-recg"><label>เริ่ม<input class="pr-in" type="time" name="start" required value="${hm(play.at)}"></label><label>ปฏิบัติจริง (นาที)<input class="pr-in" type="number" name="mins" min="1" max="720" required placeholder="ใส่จำนวนนาที" inputmode="numeric"></label></div>
            <p class="pr-warn" id="ml-recmsg" role="alert"></p><button type="submit" class="pr-btn pr-main">ไปที่แบบบันทึกการปฏิบัติ</button><p class="pr-muted">ระบบจะเติมข้อมูลให้ ท่านตรวจและกดบันทึกเพื่อยืนยันอีกครั้ง · ถ้าจับเวลาในห้องภาวนาช่วงเดียวกัน ให้บันทึกเพียงรายการเดียว</p></form>`;
    }
    window.mlRecForm = function () { const el = document.getElementById('ml-rec'); el.innerHTML = recHtml(true); el.querySelector('[name=mins]').focus(); el.scrollIntoView({ block: 'nearest' }); };
    window.mlHeard = function () { const m = mine(), h = m.hist.find(e => e.id === play.item.id); if (h) h.heard = true; keep(m); document.getElementById('ml-rec').innerHTML = recHtml(); };
    window.mlRecGo = function (e) {
        e.preventDefault(); const x = play.item, st = e.target.start.value, mins = Math.floor(Number(e.target.mins.value)), msg = document.getElementById('ml-recmsg');
        const s = Number(st.slice(0, 2)) * 60 + Number(st.slice(3)), now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
        if (!(mins >= 1)) return void (msg.textContent = 'ใส่จำนวนนาทีที่ปฏิบัติจริง');
        if (s + mins > nowM + 1) return void (msg.textContent = 'เวลาสิ้นสุดยังมาไม่ถึง กรุณาตรวจเวลาเริ่มและจำนวนนาที (ข้ามวันให้บันทึกในแบบบันทึกโดยตรง)');
        const clash = typeof prTimerClash === 'function' && prTimerClash(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, s).getTime(), mins * 60000);
        if (clash && !confirm('ช่วงเวลานี้ทับกับการจับเวลาในห้องภาวนา\nควรบันทึกเพียงรายการเดียว (ถ้าบันทึกทั้งสองรายการ ระบบนับเวลาที่ซ้ำเพียงครั้งเดียว)\n\nต้องการบันทึกจากสื่อนี้หรือไม่?')) return;
        const end = Math.min(1439, s + mins), act = { chant: 'chant', sit: 'sit', walk: 'walk', life: 'life' }[x.cat] || 'other', p2 = n => String(n).padStart(2, '0');
        const f = { date: getTodayISO(), place: '', start: st.slice(0, 5), end: p2(Math.floor(end / 60)) + ':' + p2(end % 60), medRef: play.ref, otherActivity: act === 'other' ? catOf(x.cat)[2] : '', before: '', after: '',
            during: 'ปฏิบัติพร้อมสื่อ: ' + x.title + (x.teacher ? ' (' + x.teacher + ')' : '') };
        ['chant', 'walk', 'sit', 'life', 'other'].forEach(k => { f['act_' + k] = k === act ? '1' : ''; });
        if (prSendDraft(f, play.ref, `เติมข้อมูลให้แล้ว (${end - s} นาที) — กรุณาเติมสถานที่ ตรวจข้อมูล แล้วกดบันทึกเพื่อยืนยัน`)) mlClose();
    };

    /* ── Admin: จัดการสื่อ ── */
    window.mlManage = function (v) { ML.manage = v; paint(); };
    function manageHtml() {
        const L = ML.items;
        return `<div class="ml-top"><div><h2>จัดการคลังสื่อ</h2><p>${L.length} รายการ · เผยแพร่ ${L.filter(x => x.published).length} · บันทึกแล้วผู้ใช้เห็นทันที</p></div><div class="ml-acts"><button type="button" class="pr-btn pr-main" onclick="mlEdit('')">＋ เพิ่มสื่อ</button><button type="button" class="pr-btn" onclick="mlManage(false)">← กลับคลังสื่อ</button></div></div>
            ${L.length ? `<ol class="ml-list">${L.map((x, i) => `<li class="${x.published ? '' : 'off'}"><div class="ml-li"><b>${esc(x.title)}</b><small>${[catOf(x.cat)[2], srcName(x), esc(x.teacher), minsText(x.mins), x.weekly ? '🌟 แนะนำประจำสัปดาห์' : '', x.published ? '' : 'ซ่อนอยู่'].filter(Boolean).join(' · ')}</small></div>
                <div class="ml-lb"><button type="button" class="pr-btn pr-bs" ${i ? '' : 'disabled'} onclick="mlMove(${i},-1)" aria-label="เลื่อนขึ้น">▲</button><button type="button" class="pr-btn pr-bs" ${i < L.length - 1 ? '' : 'disabled'} onclick="mlMove(${i},1)" aria-label="เลื่อนลง">▼</button><button type="button" class="pr-btn pr-bs" onclick="mlOpen('${x.id}')">▶ ดู</button><button type="button" class="pr-btn pr-bs" onclick="mlEdit('${x.id}')">แก้ไข</button><button type="button" class="pr-btn pr-bs" onclick="mlHide('${x.id}')">${x.published ? 'ซ่อน' : 'เผยแพร่'}</button><button type="button" class="pr-btn pr-bs pr-danger" onclick="mlDel('${x.id}')">ลบ</button></div></li>`).join('')}</ol>` : '<div class="pr-empty">ยังไม่มีสื่อ — กด “＋ เพิ่มสื่อ”</div>'}`;
    }
    async function act(name, body, done) {
        if (ML.busy) return false; ML.busy = true;
        try { const r = await lmsCall(name, body); ML.items = r.items; paint(); if (done) showToast(done); return true; }
        catch (e) { showToast('ไม่สำเร็จ: ' + e.message, 'error'); return false; }
        finally { ML.busy = false; }
    }
    window.mlMove = function (i, d) { const ids = ML.items.map(x => x.id), j = i + d; if (ML.busy || j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; act('lmsMediaOrder', { ids }); };
    window.mlHide = function (id) { const x = ML.items.find(y => y.id === id); act('lmsMediaSave', { item: Object.assign({}, x, { published: !x.published }) }, x.published ? 'ซ่อนแล้ว' : 'เผยแพร่แล้ว'); };
    window.mlDel = function (id) { const x = ML.items.find(y => y.id === id); if (confirm(`ลบ "${x.title}" ออกจากคลังสื่อ?${x.fileId ? '\n\nไฟล์ที่อัปโหลดจะย้ายไปถังขยะของ Google Drive (กู้คืนได้ภายใน 30 วัน)' : '\n\nคลิปหรือไฟล์ต้นทางไม่ถูกลบ'}`)) act('lmsMediaDelete', { id }, 'ลบแล้ว'); };
    window.mlEdit = function (id) {
        const x = ML.items.find(y => y.id === id) || { cat: ML.cat || 'sit', type: 'video', published: true };
        const T = (n, l, max, ph) => `<label>${l}<input class="pr-in" name="${n}" maxlength="${max}" value="${esc(x[n] || '')}" placeholder="${ph || ''}"></label>`;
        dlg(`<header><b>${id ? 'แก้ไขสื่อ' : 'เพิ่มสื่อ'}</b><button type="button" class="pr-btn" onclick="mlClose()">✕ ปิด</button></header>
            <form class="ml-form" data-id="${esc(id)}" onsubmit="mlSave(event)">
                <label>ชื่อคลิป *<input class="pr-in" name="title" required maxlength="160" value="${esc(x.title || '')}"></label>
                <div class="ml-2"><label>หมวดหมู่ *<select class="pr-sel" name="cat">${CATS.map(c => `<option value="${c[0]}" ${x.cat === c[0] ? 'selected' : ''}>${c[2]}</option>`).join('')}</select></label>
                    <label>ชนิดสื่อ<select class="pr-sel" name="type"><option value="video">วิดีโอ</option><option value="audio" ${x.type === 'audio' ? 'selected' : ''}>เสียง</option></select></label></div>
                <label>ลิงก์ YouTube, Google Drive หรือไฟล์เสียง/วิดีโอ (HTTPS)<input class="pr-in" type="url" name="url" value="${esc(x.url || '')}" placeholder="https://…"></label>
                <label>หรืออัปโหลดไฟล์เสียง/วิดีโอ (ไม่เกิน 15 MB · ไฟล์ใหญ่กว่านี้ให้ใช้ลิงก์ Google Drive ที่แชร์แบบ “ทุกคนที่มีลิงก์”)<input type="file" name="file" accept="audio/*,video/mp4,video/webm"></label>
                <div class="ml-2">${T('teacher', 'ชื่ออาจารย์ / ผู้สอน', 120)}<label>ความยาว (นาที)<input class="pr-in" type="number" name="mins" min="0" max="1440" value="${x.mins || ''}"></label></div>
                <label>คำอธิบาย<textarea class="pr-in" name="desc" rows="4" maxlength="1500">${esc(x.desc || '')}</textarea></label>
                ${T('cover', 'ภาพปก (ลิงก์ · ไม่ใส่ = ใช้ภาพจาก YouTube หรือภาพของหมวด)', 600, 'https://…')}<label>หรืออัปโหลดภาพปก<input type="file" name="coverFile" accept="image/jpeg,image/png,image/webp"></label>
                <div class="ml-2">${T('source', 'แหล่งที่มา', 200)}${T('rights', 'สิทธิ์การใช้', 200, 'เช่น ได้รับอนุญาตจากเจ้าของ')}</div>
                <label class="ml-chk"><input type="checkbox" name="published" ${x.published ? 'checked' : ''}> เผยแพร่ให้ผู้ใช้เห็น</label><label class="ml-chk"><input type="checkbox" name="weekly" ${x.weekly ? 'checked' : ''}> แนะนำประจำสัปดาห์ (ได้ครั้งละ 1 รายการ)</label>
                <p class="pr-warn" id="ml-msg" role="alert"></p><div class="ml-acts"><button type="submit" class="pr-btn pr-main">💾 บันทึก</button></div></form>`, 'ml-edit');
    };
    const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(new Error('อ่านไฟล์ไม่ได้')); r.readAsDataURL(b); });
    window.mlSave = async function (e) {
        e.preventDefault(); const f = e.target, el = f.elements, msg = document.getElementById('ml-msg'), btn = f.querySelector('[type=submit]'), old = ML.items.find(y => y.id === f.dataset.id) || {};
        const url = el.url.value.trim(), file = el.file.files[0], cf = el.coverFile.files[0], say = t => { msg.textContent = t; };
        if (!url && !file) return say('ใส่ลิงก์ หรือเลือกไฟล์อย่างใดอย่างหนึ่ง');
        if (file && file.size > 15 * 1048576) return say('ไฟล์ใหญ่เกิน 15 MB กรุณาใช้ลิงก์ Google Drive แทน');
        if (!file && !/^https:\/\/[^\s"'<>]+$/i.test(url)) return say('ใช้ลิงก์ HTTPS เท่านั้น');
        const it = { id: old.id || '', title: el.title.value, cat: el.cat.value, type: el.type.value, url, fileId: url === old.url ? old.fileId || '' : '', teacher: el.teacher.value, mins: Number(el.mins.value) || 0, desc: el.desc.value,
            cover: el.cover.value.trim(), coverFileId: el.cover.value.trim() === old.cover ? old.coverFileId || '' : '', source: el.source.value, rights: el.rights.value, published: el.published.checked, weekly: el.weekly.checked };
        if (it.weekly && !it.published) return say('รายการแนะนำประจำสัปดาห์ต้องเผยแพร่ด้วย');
        btn.disabled = true;
        try {
            if (file) { say('กำลังอัปโหลดไฟล์ไป Google Drive…'); const ext = (file.name.match(/\.(\w+)$/) || [])[1] || '', mt = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm' }[ext.toLowerCase()] || file.type;
                const r = await lmsCall('lmsPrayerUpload', { kind: 'media', fileName: file.name, mimeType: mt, dataBase64: await b64(file) }); it.url = r.url; it.fileId = r.fileId; it.type = /^audio/.test(mt) ? 'audio' : 'video'; }
            if (cf) { say('กำลังอัปโหลดภาพปก…'); const b = await prResizeImage(cf), r = await lmsCall('lmsPrayerUpload', { kind: 'cover', fileName: cf.name.replace(/\.\w+$/, '') + '.webp', mimeType: 'image/webp', dataBase64: await b64(b) }); it.cover = r.url; it.coverFileId = r.fileId; }
            say('กำลังบันทึก…'); const r = await lmsCall('lmsMediaSave', { item: it }); ML.items = r.items; mlClose(); paint(); showToast('บันทึกแล้ว');
        } catch (err) { btn.disabled = false; say('บันทึกไม่สำเร็จ: ' + err.message); }
    };
})();
