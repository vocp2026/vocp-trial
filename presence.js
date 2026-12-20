/* 18b12 · เพื่อนร่วมภาวนา (Meditation Presence)
 * ใช้ร่วมกัน: ห้องสวดมนต์และภาวนา (ฉากในหน้า + โหมดเต็มจอ) และจอนำเสนอ Live Classroom (ภาวนา)
 * - heartbeat ทุก 20 วินาที (แท็บถูกซ่อน 45 วินาที) · อัปเดตเฉพาะรูปที่เปลี่ยน · ไม่ render ทั้งหน้า
 * - รูปย่อ ~72px ย่อในเบราว์เซอร์ก่อนส่ง (ครั้งเดียวต่อการเข้าห้อง) · จำรูปของผู้อื่นไว้ในหน่วยความจำ
 * - ถ้าเชื่อมต่อไม่ได้ ไม่กระทบ Timer เสียง หรือการภาวนา (เงียบและลองใหม่รอบถัดไป)
 * - ไม่เกี่ยวกับการลงเวลาเรียนหรือชั่วโมงปฏิบัติ
 */
(function () {
    const LOTUS = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#EAF3EA"/><g fill="#F3B6C2" stroke="#D98AA0" stroke-width="1"><path d="M32 14c5 7 6 15 0 26-6-11-5-19 0-26z"/><path d="M18 24c8 2 13 8 14 16-9-1-14-7-14-16z"/><path d="M46 24c-8 2-13 8-14 16 9-1 14-7 14-16z"/></g><path d="M14 42c10 6 26 6 36 0" stroke="#5E9A6B" stroke-width="3" fill="none" stroke-linecap="round"/></svg>');
    const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
    const FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
    const CSS = `.vp-pres{position:absolute;inset:0;pointer-events:none;z-index:4;font-family:inherit}
.vpp-pill{position:absolute;left:clamp(10px,2.4%,40px);top:clamp(10px,3.2%,40px);display:flex;align-items:center;gap:.55em;padding:.45em 1.15em .45em .85em;border-radius:999px;background:rgba(52,98,64,.55);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;font-weight:700;font-size:clamp(13px,1.5vw,22px);line-height:1.2;border:1px solid rgba(255,255,255,.28);box-shadow:0 4px 18px rgba(0,0,0,.14);pointer-events:auto;cursor:pointer;text-shadow:0 1px 4px rgba(0,0,0,.25);max-width:calc(100% - 20px)}
.vpp-pill>i{flex:none;width:.78em;height:.78em;border-radius:50%;background:#5FE07F;box-shadow:0 0 0 3px rgba(95,224,127,.25)}
.vpp-pill small{font-weight:500;opacity:.9;font-size:.72em;white-space:nowrap}
.vpp-bar{position:absolute;left:50%;bottom:clamp(10px,4%,44px);transform:translateX(-50%);display:flex;align-items:flex-start;justify-content:center;gap:var(--g,14px);padding:14px 22px 10px;border-radius:24px;background:rgba(78,124,86,.36);-webkit-backdrop-filter:blur(14px) saturate(1.15);backdrop-filter:blur(14px) saturate(1.15);border:1px solid rgba(255,255,255,.3);box-shadow:0 8px 32px rgba(20,40,25,.16);transition:opacity 2s ease;pointer-events:auto;max-width:calc(100% - 20px);box-sizing:border-box}
.vpp-bar.off{opacity:0;pointer-events:none}.vpp-bar:empty{display:none}
.vpp-a{flex:none;width:var(--s,60px);display:flex;flex-direction:column;align-items:center;gap:5px;transition:opacity 1s ease,transform 1s ease}
.vpp-a.pre,.vpp-a.out{opacity:0;transform:translateY(6px)}
.vpp-img{position:relative;display:block;width:var(--s,60px);height:var(--s,60px);border-radius:50%;border:3px solid #FFF8EC;overflow:hidden;background:#F2EEDF;box-shadow:0 2px 10px rgba(0,0,0,.18);box-sizing:border-box}
.vpp-img img{width:100%;height:100%;object-fit:cover;display:block}
.vpp-a.on .vpp-img{opacity:.7;border-color:rgba(255,248,236,.7)}
.vpp-a.on .vpp-img::after{content:"";position:absolute;right:6%;bottom:6%;width:22%;height:22%;border-radius:50%;background:#5FE07F;border:2px solid #fff}
.vpp-a b{color:#fff;font-size:clamp(12px,1.2vw,17px);font-weight:600;text-shadow:0 1px 6px rgba(0,0,0,.5);max-width:calc(var(--s,60px) + 16px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vpp-more{flex:none;width:var(--s,60px);height:var(--s,60px);border-radius:50%;border:2px solid rgba(255,255,255,.85);color:#fff;font-weight:700;font-size:calc(var(--s,60px)*.34);display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.08);cursor:pointer;font-family:inherit;padding:0}
.vpp-btns{position:absolute;right:clamp(10px,2%,30px);bottom:clamp(10px,4%,44px);display:flex;gap:10px;pointer-events:auto}
.vpp-btns button{width:var(--b,54px);height:var(--b,54px);border-radius:14px;background:rgba(78,124,86,.36);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.4);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.vpp-btns button:hover,.vpp-more:hover{background:rgba(78,124,86,.55)}.vpp-btns button:focus-visible,.vpp-more:focus-visible,.vpp-pill:focus-visible{outline:3px solid #E8C766;outline-offset:2px}
.vpp-btns svg{width:52%;height:52%}
.vp-pres.md .vpp-btns,.vp-pres.sm .vpp-btns{top:clamp(10px,3.2%,40px);bottom:auto}
.vp-pres.sm .vpp-bar{padding:10px 12px 8px;border-radius:20px}
.vp-pres.sm .vpp-pill,.vp-pres.md .vpp-pill{max-width:calc(100% - 140px);flex-wrap:wrap;row-gap:0}.vp-pres.sm .vpp-pill small{flex-basis:100%;padding-left:1.35em}
.vp-pres.mini{position:static;display:inline-flex}.vp-pres.mini .vpp-pill{position:static;font-size:14px;background:rgba(52,98,64,.85)}
.vpp-modal{position:fixed;inset:0;z-index:10000;background:rgba(20,32,24,.45);display:flex;align-items:center;justify-content:center;padding:16px;pointer-events:auto}
.vpp-mbox{width:min(640px,100%);max-height:min(80vh,720px);display:flex;flex-direction:column;border-radius:24px;background:rgba(250,247,238,.97);box-shadow:0 18px 60px rgba(0,0,0,.3);overflow:hidden;color:#1E3B2C}
.vpp-mh{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;border-bottom:1px solid #E6DDC4}.vpp-mh h3{margin:0;font-size:18px}
.vpp-mh button{border:0;background:#EFE9D6;border-radius:10px;padding:6px 12px;cursor:pointer;font-family:inherit;font-size:15px}
.vpp-grid{overflow:auto;padding:16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:14px 10px}
.vpp-grid .vpp-a{width:auto;--s:60px}.vpp-grid .vpp-a b{color:#1E3B2C;text-shadow:none;max-width:84px}
.vpp-mf{padding:10px 18px 14px;border-top:1px solid #E6DDC4;font-size:14px;color:#4D6455;display:grid;gap:6px}
.vpp-mf label{display:flex;gap:8px;align-items:center;cursor:pointer}
@media (prefers-reduced-motion:reduce){.vpp-a,.vpp-bar{transition:none}}`;

    const P = window.vpPres = { room: '', opts: {}, data: null, pics: {}, want: {}, hosts: [], last: 0, busy: false, lastSt: '', lastAnon: null,
        tab: Math.random().toString(36).slice(2, 10), myPic: undefined, picSent: false, noHostSince: 0, fails: 0 };
    let userHidden = false; try { userHidden = localStorage.getItem('vpPresHide') === '1'; } catch (e) { }
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const myName = () => { const me = typeof sfData !== 'undefined' && sfData && sfData.me; return (me && (me.nickname || me.name)) || (currentSession && currentSession.displayName) || 'ฉัน'; };

    /* ───── รูปของตนเอง: ย่อเป็น 72px ก่อนส่ง ───── */
    async function prepMyPic() {
        if (P.myPic !== undefined) return;
        P.myPic = null;
        try {
            const me = typeof sfData !== 'undefined' && sfData && sfData.me;
            if (!me || !me.photoAt) { P.myPic = ''; return; }
            let src = typeof sfPhotos !== 'undefined' ? sfPhotos[me.id + '|' + me.photoAt] : '';
            if (!src) { const r = await lmsCall('lmsPhotos', { ids: [me.id] }); src = r.photos && r.photos[me.id]; }
            if (!/^data:image\/jpeg;base64,/.test(src || '')) { P.myPic = ''; return; }
            const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
            const cv = document.createElement('canvas'); cv.width = cv.height = 72;
            const s = Math.min(img.width, img.height), cx = cv.getContext('2d');
            cx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 72, 72);
            P.myPic = cv.toDataURL('image/jpeg', 0.72);
        } catch (e) { P.myPic = ''; }
    }

    /* ───── เข้า/ออกห้อง ───── */
    window.vpPresJoin = function (room, opts) {
        if (!currentSession || currentSession.viewAs || typeof lmsCall !== 'function') return;
        if (P.room && P.room !== room) vpPresLeave();
        const fresh = P.room !== room;
        P.opts = opts || {};
        if (fresh) { P.room = room; P.data = null; P.picSent = false; P.last = 0; prepMyPic().then(() => { if (P.room === room) beat(true); }); }
    };
    window.vpPresLeave = function () {
        const room = P.room; if (!room) return;
        P.room = ''; P.data = null; paintAll();
        try { if (typeof SERVER_URL !== 'undefined' && SERVER_URL && typeof serverToken !== 'undefined') fetch(SERVER_URL, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'lmsPresence', op: 'leave', room: room, token: serverToken }) }).catch(() => { }); else lmsCall('lmsPresence', { op: 'leave', room: room }).catch(() => { }); } catch (e) { }
    };
    window.vpPresClose = function (room) { lmsCall('lmsPresence', { op: 'close', room: room }).catch(() => { }); if (P.room === room) { P.room = ''; P.data = null; paintAll(); } };
    window.vpPresData = () => P.data;
    const st = () => { try { return P.opts.getSt ? P.opts.getSt(P.data) : 'online'; } catch (e) { return 'online'; } };
    const anon = () => { try { return !!(P.opts.getAnon && P.opts.getAnon()); } catch (e) { return false; } };
    async function beat(force) {
        if (!P.room || P.busy || !currentSession) return;
        P.busy = true; P.last = Date.now();
        const room = P.room, body = { op: 'beat', room, st: st(), anon: anon(), tab: P.tab, running: !!(P.opts.running && P.opts.running()) };
        P.lastSt = body.st; P.lastAnon = body.anon;
        if (!P.picSent && P.myPic !== undefined && P.myPic !== null) body.pic = P.myPic;
        try {
            const r = await lmsCall('lmsPresence', body);
            if (P.room !== room) return;
            if (body.pic !== undefined) P.picSent = true;
            P.fails = 0;
            if (r.disabled) { P.room = ''; return; }
            if (r.closed) { P.room = ''; P.data = null; paintAll(); if (P.opts.onClosed) P.opts.onClosed(); return; }
            P.data = r; paintAll(); loadPics();
        } catch (e) { P.fails++; if (e && e.auth) P.room = ''; }
        finally { P.busy = false; }
    }
    async function loadPics() {
        const d = P.data; if (!d || P.picBusy) return;
        const ks = d.people.filter(p => !p.me && p.pv && P.pics[p.k + p.pv] === undefined && !P.want[p.k + p.pv]).map(p => p.k);
        if (!ks.length) return;
        P.picBusy = true; const map = {}; d.people.forEach(p => { map[p.k] = p.k + p.pv; }); ks.forEach(k => { P.want[map[k]] = 1; });
        try { const r = await lmsCall('lmsPresence', { op: 'pics', room: P.room, ks: ks.slice(0, 60) }); ks.forEach(k => { const v = (r.pics || {})[k]; P.pics[map[k]] = /^data:image\/jpeg;base64,/.test(v || '') ? v : ''; }); paintAll(); }
        catch (e) { ks.forEach(k => { delete P.want[map[k]]; }); }
        finally { P.picBusy = false; }
    }

    /* ───── จังหวะ: heartbeat + Zen auto-hide (เรียกจากจอนำเสนอทุก 1 วินาทีด้วย) ───── */
    window.vpPresTick = function () {
        const now = Date.now();
        P.hosts = P.hosts.filter(h => h.el.isConnected);
        if (P.room) {
            if (!P.hosts.length) { if (!P.noHostSince) P.noHostSince = now; else if (now - P.noHostSince > 6000) { vpPresLeave(); P.noHostSince = 0; } }
            else P.noHostSince = 0;
            const gap = document.visibilityState === 'hidden' && !P.hosts.some(h => h.el.ownerDocument !== document) ? 45000 : 20000;
            if (P.room && (now - P.last >= gap + Math.min(P.fails, 4) * 10000 || st() !== P.lastSt || anon() !== P.lastAnon)) beat();
        }
        P.hosts.forEach(zen); bodyCls();
    };
    setInterval(vpPresTick, 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && P.room && Date.now() - P.last > 5000) beat(); });
    window.addEventListener('pagehide', () => { if (P.room) vpPresLeave(); });

    /* ───── แสดงผล ───── */
    function ensureCss(doc) {
        if (doc.getElementById('vp-pres-css')) return;
        const s = doc.createElement('style'); s.id = 'vp-pres-css'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s);
    }
    function watch(doc) {
        if (doc.__vppWatch) return; doc.__vppWatch = true;
        const act = () => { doc.__vppAct = Date.now(); };
        ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(ev => doc.addEventListener(ev, act, { passive: true }));
        doc.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = doc.getElementById('vpp-modal'); if (m) m.remove(); } });
        if (doc !== document && doc.defaultView) doc.defaultView.addEventListener('resize', () => P.hosts.forEach(paint));
    }
    window.vpPresMount = function (el, hopts) {
        if (!el) return;
        let h = P.hosts.find(x => x.el === el);
        if (!h) { h = { el, o: hopts || {}, run: false, runAt: 0 }; P.hosts.push(h); } else h.o = hopts || h.o;
        const doc = el.ownerDocument; ensureCss(doc); watch(doc); docs.add(doc);
        paint(h); bodyCls();
    };
    const docs = new Set();
    function bodyCls() { docs.forEach(d => { if (d.body) d.body.classList.toggle('vp-has-pres', P.hosts.some(h => h.el.isConnected && h.el.ownerDocument === d && !h.o.mini && h.el.querySelector(':scope > .vp-pres'))); }); }
    function paintAll() { P.hosts = P.hosts.filter(h => h.el.isConnected); P.hosts.forEach(paint); bodyCls(); }
    function people() {
        const d = P.data; if (!d) return [];
        return d.people.map(p => p.me ? Object.assign({}, p, { n: myName(), src: P.myPic || '' }) : Object.assign({}, p, { src: P.pics[p.k + p.pv] || '' }))
            .sort((a, b) => (b.me || 0) - (a.me || 0));
    }
    const ava = p => `<span class="vpp-img"><img alt="" src="${esc(p.src || LOTUS)}" draggable="false"></span><b>${esc(p.n || 'ผู้ร่วมภาวนา')}${p.me && p.anon ? ' 🙈' : ''}</b>`;
    function pillHtml(d) {
        if (!d) return P.room ? '<i></i><span>กำลังเข้าห้องภาวนา…</span>' : '<i style="background:#BFC9C1"></i><span>ภาวนาด้วยตนเอง</span>';
        const on = d.count - d.med;
        return `<i></i><span>ร่วมภาวนา ${d.count} ท่าน</span>${d.count > 1 || on ? `<small>${d.med ? `กำลังภาวนา ${d.med}` : ''}${d.med && on ? ' · ' : ''}${on ? `ออนไลน์ ${on}` : ''}</small>` : ''}`;
    }
    function layout(h) {
        const w = h.el.clientWidth || 800, ht = h.el.clientHeight || 600;
        const cls = w >= 1000 ? 'lg' : w >= 600 ? 'md' : 'sm';
        const s = cls === 'lg' ? (ht < 560 ? 56 : 62) : cls === 'md' ? 52 : 44, g = cls === 'sm' ? 10 : 14;
        const [lo, hi] = cls === 'lg' ? [8, 12] : cls === 'md' ? [6, 8] : [4, 5];
        const avail = Math.min(w - (cls === 'lg' ? 260 : 24) - (h.o.reserve || 0), 1180) - (cls === 'sm' ? 24 : 44);
        const fit = Math.floor((avail + g) / (s + g));
        return { cls, s, g, cap: Math.max(Math.min(lo, fit), Math.min(hi, fit)), b: cls === 'lg' ? 56 : cls === 'md' ? 46 : 40 };
    }
    function paint(h) {
        const el = h.el; if (!el.isConnected) return;
        const doc = el.ownerDocument;
        let box = el.querySelector(':scope > .vp-pres');
        if (!P.room && !P.data) { if (box) box.remove(); el.classList.remove('vp-pres-host'); return; }
        if (!box) {
            box = doc.createElement('div'); box.className = 'vp-pres';
            box.innerHTML = h.o.mini ? '<div class="vpp-pill" role="status"></div>' : `<div class="vpp-pill" role="button" tabindex="0" title="ดูรายชื่อผู้ร่วมภาวนา"></div><div class="vpp-bar" role="list" aria-label="เพื่อนร่วมภาวนา"></div>
                <div class="vpp-btns"><button type="button" data-vpp="eye"></button><button type="button" data-vpp="full" title="เต็มหน้าจอ" aria-label="เปิด/ปิดเต็มหน้าจอ">${FULL}</button></div>`;
            el.appendChild(box); el.classList.add('vp-pres-host');
            if (!h.o.mini) {
                box.querySelector('.vpp-pill').addEventListener('click', () => modal(doc));
                box.querySelector('.vpp-pill').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); modal(doc); } });
                box.querySelector('[data-vpp=eye]').addEventListener('click', () => { userHidden = !userHidden; try { localStorage.setItem('vpPresHide', userHidden ? '1' : '0'); } catch (e) { } P.hosts.forEach(paint); P.hosts.forEach(zen); });
                box.querySelector('[data-vpp=full]').addEventListener('click', () => { if (h.o.onFull) return h.o.onFull(); const d = doc; if (d.fullscreenElement) d.exitFullscreen().catch(() => { }); else d.documentElement.requestFullscreen().catch(() => { }); });
                box.querySelector('.vpp-bar').addEventListener('click', e => { if (e.target.closest('.vpp-more')) modal(doc); });
            }
        }
        const pill = box.querySelector('.vpp-pill'), ph = pillHtml(P.data); if (pill.__h !== ph) { pill.innerHTML = ph; pill.__h = ph; }
        if (h.o.mini) return;
        const L = layout(h); box.className = 'vp-pres ' + L.cls; box.style.setProperty('--s', L.s + 'px'); box.style.setProperty('--g', L.g + 'px'); box.style.setProperty('--b', L.b + 'px');
        const eye = box.querySelector('[data-vpp=eye]'); const eh = userHidden ? EYE_OFF : EYE;
        if (eye.__h !== eh) { eye.innerHTML = eh; eye.__h = eh; eye.title = userHidden ? 'แสดงเพื่อนร่วมภาวนา' : 'ซ่อนเพื่อนร่วมภาวนา'; eye.setAttribute('aria-label', eye.title); eye.setAttribute('aria-pressed', String(userHidden)); }
        // แถบรูป: เพิ่ม/ลบเฉพาะคนที่เปลี่ยน (ค่อย ๆ ปรากฏ/จางหาย)
        const all = people(), extraAnon = P.data ? P.data.anon : 0, total = all.length + extraAnon;
        const show = total > L.cap ? all.slice(0, L.cap - 1) : all, more = total - show.length;
        const bar = box.querySelector('.vpp-bar'), cur = {};
        bar.querySelectorAll(':scope > .vpp-a').forEach(a => { cur[a.dataset.k] = a; });
        const keep = {};
        show.forEach(p => {
            keep[p.k] = 1;
            const html = ava(p), cls = 'vpp-a' + (p.st === 'med' ? '' : ' on');
            let a = cur[p.k];
            if (!a || a.classList.contains('out')) { a = doc.createElement('div'); a.dataset.k = p.k; a.setAttribute('role', 'listitem'); a.className = cls + ' pre'; a.innerHTML = html; a.__h = html; setTimeout(() => a.classList.remove('pre'), 40); }
            else { if (a.__h !== html) { a.innerHTML = html; a.__h = html; } a.className = cls; }
            a.title = (p.n || 'ผู้ร่วมภาวนา') + (p.st === 'med' ? ' · กำลังภาวนา' : ' · ออนไลน์');
            bar.appendChild(a);
        });
        Object.keys(cur).forEach(k => { if (!keep[k] && !cur[k].classList.contains('out')) { const a = cur[k]; a.classList.add('out'); setTimeout(() => a.remove(), 1000); } });
        let m = bar.querySelector(':scope > .vpp-more');
        if (more > 0) { if (!m) { m = doc.createElement('button'); m.type = 'button'; m.className = 'vpp-more'; } m.textContent = '+' + more; m.setAttribute('aria-label', `ดูผู้ร่วมภาวนาอีก ${more} ท่าน`); bar.appendChild(m); }
        else if (m) m.remove();
    }
    function zen(h) {
        if (h.o.mini) return;
        const bar = h.el.querySelector(':scope > .vp-pres .vpp-bar'); if (!bar) return;
        const run = !!(h.o.isRunning && h.o.isRunning()), now = Date.now();
        if (run && !h.run) h.runAt = now;
        h.run = run;
        const act = Math.max(h.runAt, h.el.ownerDocument.__vppAct || 0);
        const off = userHidden || (run && now - act > 15000);
        if (bar.classList.contains('off') !== off) bar.classList.toggle('off', off);
    }
    function modal(doc) {
        let m = doc.getElementById('vpp-modal'); if (m) m.remove();
        const all = people(), d = P.data || { count: 0, med: 0, anon: 0 };
        m = doc.createElement('div'); m.id = 'vpp-modal'; m.className = 'vpp-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'ผู้ร่วมภาวนา');
        m.innerHTML = `<div class="vpp-mbox"><div class="vpp-mh"><h3>🪷 ผู้ร่วมภาวนา ${d.count} ท่าน</h3><button type="button" data-x>✕ ปิด</button></div>
            <div class="vpp-grid">${all.map(p => `<div class="vpp-a${p.st === 'med' ? '' : ' on'}" title="${p.st === 'med' ? 'กำลังภาวนา' : 'ออนไลน์'}">${ava(p)}</div>`).join('') || '<p>ยังไม่มีผู้ร่วมภาวนา</p>'}</div>
            <div class="vpp-mf"><span>กำลังภาวนา ${d.med} · ออนไลน์ ${d.count - d.med}${d.anon ? ` · ไม่เปิดเผยตัวตน ${d.anon} ท่าน (นับรวมแล้ว)` : ''}</span>
            ${P.opts.setAnon ? `<label><input type="checkbox" data-anon ${anon() ? 'checked' : ''}> 🙈 ร่วมภาวนาแบบไม่เปิดเผยตัวตน (นับจำนวน แต่ไม่แสดงชื่อและรูปให้ผู้อื่น)</label>` : ''}
            <span>แสดงเฉพาะชื่อเล่นและรูปโปรไฟล์ · ไม่ใช้กล้องหรือไมโครโฟน · ไม่นำไปคำนวณเวลาเรียน</span></div></div>`;
        m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) m.remove(); });
        const cb = m.querySelector('[data-anon]'); if (cb) cb.addEventListener('change', () => { P.opts.setAnon(cb.checked); beat(true); });
        doc.body.appendChild(m); const x = m.querySelector('[data-x]'); if (x) x.focus();
    }
    window.addEventListener('resize', () => P.hosts.forEach(paint));
})();
