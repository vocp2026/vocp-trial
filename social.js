// =========================================================================
// โปรไฟล์ของฉัน · ของขวัญแห่งกัลยาณมิตร · กล่องข้อความแห่งการเกื้อกูล (เอกสาร 15/12/2569)
// เซิร์ฟเวอร์ส่งเฉพาะ: โปรไฟล์ของตนเอง · ผู้ที่เกิดวันนี้และเปิดให้แสดง · คำอวยพรที่ตนได้รับ
// ไม่เก็บใน appData จึงไม่ติดไปกับไฟล์สำรองข้อมูลของ Admin
// =========================================================================
const SF_EMOJI = [['🎁', 'ส่งความสุข'], ['💐', 'ส่งความปรารถนาดี'], ['🪷', 'ส่งความสงบงาม'], ['🎂', 'สุขสันต์วันเกิด'], ['💛', 'ส่งกำลังใจ'], ['🙏', 'ขอบคุณ ร่วมอนุโมทนา และอวยพร'], ['🎉', 'ร่วมฉลอง'], ['☕', 'พักผ่อนให้สบาย'], ['🍹', 'เติมความสดชื่น']];
const SF_REPLY = [['🙏', 'ขอบคุณ'], ['💛', 'ส่งใจ'], ['🥰', 'ซาบซึ้งใจ'], ['🪷', 'อนุโมทนา'], ['😊', 'ยิ้มรับ'], ['🤗', 'กอดอุ่น ๆ'], ['💐', 'ส่งดอกไม้ตอบ'], ['🎉', 'ดีใจมาก']]; // 18b8
const SF_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const SF_PHOTO_MAX = 40000; // ตัวอักษร base64 ต่อรูป (เก็บในช่องเดียวของ Google Sheet)
let sfData = null, sfPhotos = {}, sfWant = [], sfTimer = null, sfDraft = null, sfPick = [], sfBusy = false;

function sfSet(d) { sfData = d || null; }
function sfReset() { sfData = null; sfPhotos = {}; sfWant = []; sfDraft = null; sfPick = []; }
function sfDate(d, m) { return d && m ? `${d} ${SF_MONTHS[m - 1]}` : ''; }
function sfName(x) { return x.nickname ? `${x.name} (${x.nickname})` : x.name; }

// ---------- รูป: โหลดเฉพาะรูปที่ต้องแสดง แล้วจำไว้จนออกจากระบบ ----------
function sfImg(src) { return `<img src="${src}" alt="">`; }
function sfPhoto(id, at, cls) {
    const key = id + '|' + (at || ''), src = at && sfPhotos[key];
    if (at && src === undefined) { sfPhotos[key] = ''; sfWant.push([id, at]); clearTimeout(sfTimer); sfTimer = setTimeout(sfLoadPhotos, 30); }
    return `<i class="sf-ph ${cls || ''}" data-sfph="${escapeHTML(key)}">${src ? sfImg(src) : vpIcon('user')}</i>`;
}
async function sfLoadPhotos() {
    const want = sfWant; sfWant = [];
    if (!want.length || !currentSession) return;
    try {
        const r = await lmsCall('lmsPhotos', { ids: [...new Set(want.map(w => w[0]))] });
        want.forEach(([id, at]) => {
            const src = r.photos[id];
            if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(src || '')) return;
            sfPhotos[id + '|' + at] = src;
            document.querySelectorAll('[data-sfph]').forEach(e => { if (e.dataset.sfph === id + '|' + at) e.innerHTML = sfImg(src); });
        });
    } catch (e) { want.forEach(([id, at]) => { delete sfPhotos[id + '|' + at]; }); if (e.auth) handleAuthExpired(e.message); }
}
// วงกลมมุมขวาบน
function sfAvatar() { return sfData && sfData.me.photoAt ? sfPhoto(sfData.me.id, sfData.me.photoAt, 'vp-ava') : `<i class="vp-ava">${vpIcon('user')}</i>`; }
function sfMenu() {
    if (!sfData) return '';
    return `<button type="button" class="vp-drop-row" onclick="toggleProfileMenu(false); sfOpenProfile()">${vpIcon('user')}<span>โปรไฟล์ของฉัน</span></button>
        <button type="button" class="vp-drop-row" onclick="toggleProfileMenu(false); sfOpenInbox()">${vpIcon('bubble')}<span>กล่องข้อความแห่งการเกื้อกูล</span>${sfHasNew() ? '<em>ใหม่</em>' : ''}</button>${sfData.teachers ? `
        <button type="button" class="vp-drop-row" onclick="toggleProfileMenu(false); sfOpenTeachers()">${vpIcon('teach')}<span>คณาจารย์ผู้สอน</span></button>` : ''}`;
}
async function sfSend(action, params) {
    if (sfBusy) return null;
    sfBusy = true;
    try { const r = await lmsCall(action, params); sfSet(r.social); return r; }
    catch (e) { if (e.auth) handleAuthExpired(e.message); else showToast(e.message || 'บันทึกไม่สำเร็จ', 'error'); return null; }
    finally { sfBusy = false; }
}

// ---------- 1. โปรไฟล์ของฉัน ----------
function sfOpenProfile() {
    if (!sfData) return;
    const me = sfData.me, st = currentSession.role === 'student' ? (appData.students || []).find(s => s.id === currentSession.userId) : null;
    let d = me.birthDay, m = me.birthMonth;
    // ครั้งแรก: เติมวันและเดือนจากใบสมัครของตนเองให้ตรวจ ยังไม่บันทึกจนกว่าจะกดบันทึก
    const b = !me.saved && String(((st || {}).application || {}).birthday || '').match(/^\d{4}-(\d{2})-(\d{2})$/);
    if (b) { m = Number(b[1]); d = Number(b[2]); }
    sfDraft = { photo: undefined };
    const opt = (v, t, on) => `<option value="${v}" ${on ? 'selected' : ''}>${t}</option>`;
    openModal('โปรไฟล์ของฉัน', `<form class="sf" onsubmit="sfSaveProfile(event)">
        <div class="sf-top"><span id="sf-prev">${sfPhoto(me.id, me.photoAt, 'big')}</span><div><b>${escapeHTML(sfName(me))}</b><span class="sf-note">${VP_ROLE[currentSession.role]}</span>
            <div><label class="sf-o"><input type="file" accept="image/*" onchange="sfPickPhoto(this)"><span id="sf-up">${me.photoAt ? 'เปลี่ยนรูป' : 'เพิ่มรูป'}</span></label><button type="button" id="sf-del" class="sf-o del" ${me.photoAt ? '' : 'hidden'} onclick="sfDropPhoto()">ลบรูป</button></div></div></div>
        <div><label class="t" for="sf-nick">ชื่อเล่น</label><input id="sf-nick" type="text" maxlength="40" value="${escapeHTML(me.nickname || '')}"></div>
        <div><span class="sf-note" style="float:right">ไม่เก็บและไม่แสดงปีเกิด</span><label class="t" for="sf-d">วันเกิด</label><div class="grid grid-cols-2 gap-3">
            <select id="sf-d" aria-label="วันที่เกิด" onchange="sfSync()">${opt('', 'วันที่', !d)}${Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1, d === i + 1)).join('')}</select>
            <select id="sf-m" aria-label="เดือนเกิด" onchange="sfSync()">${opt('', 'เดือน', !m)}${SF_MONTHS.map((t, i) => opt(i + 1, t, m === i + 1)).join('')}</select></div></div>
        <label class="sf-sw"><span>แสดงวันและเดือนเกิดในรุ่น<small>เมื่อถึงวันเกิด ทุกคนในระบบจะเห็นรูป ชื่อ และวันเกิดของท่านที่หน้า Dashboard</small></span><input id="sf-show" type="checkbox" role="switch" ${me.showBirthday ? 'checked' : ''} onchange="sfSync()"></label>
        <label class="sf-sw"><span>รับคำอวยพรวันเกิด<small>ใช้ได้เมื่อเปิดแสดงวันเกิด</small></span><input id="sf-acc" type="checkbox" role="switch" ${me.acceptWishes ? 'checked' : ''}></label>
        ${sfTeacherFields(me)}
        <p class="sf-note">รูปจะแสดงที่มุมขวาบนของท่าน${sfIsTeacher() ? ' ในหน้าคณาจารย์ผู้สอน (ถ้าเปิดแสดง)' : ''} ในการ์ดวันเกิด (ถ้าเปิดแสดง) และข้างคำอวยพรที่ท่านส่งให้ผู้อื่น</p>
        <button type="submit" id="sf-save" class="vp-btn wide">บันทึก</button></form>`);
    sfSync();
}
// อาจารย์: ข้อมูลแนะนำตัวที่เลือกแสดงให้นักศึกษาเห็นได้ (ค่าเริ่มต้นไม่แสดง)
function sfIsTeacher() { return !!(currentSession && currentSession.role === 'teacher' && sfData && sfData.teachers); }
function sfTeacherFields(me) {
    if (!sfIsTeacher()) return '';
    return `<fieldset class="sf-teach"><legend>ข้อมูลอาจารย์สำหรับนักศึกษา</legend>
        <label class="sf-sw"><span>แสดงโปรไฟล์ให้นักศึกษาเห็น<small>แสดงรูป ชื่อ รายวิชา และข้อมูลด้านล่าง ในหน้า "คณาจารย์ผู้สอน" ที่ทุกคนในระบบเปิดดูได้</small></span><input id="sf-tshow" type="checkbox" role="switch" ${me.showTeacher ? 'checked' : ''}></label>
        <div><label class="t" for="sf-pos">ตำแหน่ง / สังกัด (ถ้ามี)</label><input id="sf-pos" type="text" maxlength="200" value="${escapeHTML(me.position || '')}"></div>
        <div><label class="t" for="sf-exp">ความเชี่ยวชาญ (ถ้ามี)</label><input id="sf-exp" type="text" maxlength="300" value="${escapeHTML(me.expertise || '')}"></div>
        <div><label class="t" for="sf-bio">แนะนำตัวถึงนักศึกษา (ถ้ามี)</label><textarea id="sf-bio" rows="4" maxlength="1000">${escapeHTML(me.bio || '')}</textarea></div></fieldset>`;
}
// หน้าคณาจารย์ผู้สอน: เฉพาะท่านที่เลือกแสดง
function sfOpenTeachers() {
    const list = (sfData && sfData.teachers) || [];
    openModal('คณาจารย์ผู้สอน', `<div class="sf">${list.length ? list.map(t => `<article class="sf-msg">${sfPhoto(t.id, t.photoAt, 'mid')}<div><b>${escapeHTML(t.name)}</b>${t.subjects.map(c => `<div class="sf-note">${escapeHTML(c)} ${escapeHTML(subjectName(c))}</div>`).join('')}
        ${t.position ? `<div>${escapeHTML(t.position)}</div>` : ''}${t.expertise ? `<div><strong>ความเชี่ยวชาญ:</strong> ${escapeHTML(t.expertise)}</div>` : ''}${t.bio ? `<p>${escapeHTML(t.bio)}</p>` : ''}</div></article>`).join('') : '<div class="vp-empty">ยังไม่มีอาจารย์ที่เปิดแสดงโปรไฟล์</div>'}</div>`);
}
function sfTeacherCard() {
    const n = ((sfData && sfData.teachers) || []).length;
    return n ? `<section class="sf-bday teach"><i class="sf-ph">${vpIcon('teach')}</i><div><b>คณาจารย์ผู้สอน</b><small>ทำความรู้จักอาจารย์ของท่าน ${n} ท่าน</small></div><button type="button" class="vp-btn" onclick="sfOpenTeachers()">ดูโปรไฟล์อาจารย์</button></section>` : '';
}
function sfSync() {
    const v = id => document.getElementById(id), show = v('sf-show'), acc = v('sf-acc'), has = v('sf-d').value && v('sf-m').value;
    show.disabled = !has; if (!has) show.checked = false;
    acc.disabled = !show.checked; if (!show.checked) acc.checked = false;
}
async function sfPickPhoto(input) {
    const f = input.files && input.files[0]; input.value = '';
    if (!f) return;
    try {
        const src = await sfShrink(f);
        if (!document.getElementById('sf-prev')) return;
        sfDraft.photo = src;
        document.getElementById('sf-prev').innerHTML = `<i class="sf-ph big">${sfImg(src)}</i>`;
        document.getElementById('sf-up').textContent = 'เปลี่ยนรูป'; document.getElementById('sf-del').hidden = false;
    } catch (e) { showToast('เปิดรูปนี้ไม่ได้ กรุณาใช้ไฟล์ JPG หรือ PNG', 'error'); }
}
function sfDropPhoto() {
    sfDraft.photo = '';
    document.getElementById('sf-prev').innerHTML = `<i class="sf-ph big">${vpIcon('user')}</i>`;
    document.getElementById('sf-up').textContent = 'เพิ่มรูป'; document.getElementById('sf-del').hidden = true;
}
// ย่อและครอบตรงกลางเป็นสี่เหลี่ยมจัตุรัสในเครื่องผู้ใช้ก่อนส่ง (ข้อมูลตำแหน่งในไฟล์ภาพเดิมไม่ถูกส่งไป)
function sfShrink(file) {
    return new Promise((ok, fail) => {
        const url = URL.createObjectURL(file), img = new Image();
        img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('image')); };
        img.onload = () => {
            URL.revokeObjectURL(url);
            const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h);
            if (!s) return fail(new Error('image'));
            for (const [size, q] of [[288, .85], [288, .7], [240, .7], [192, .65], [144, .6]]) {
                const c = document.createElement('canvas'); c.width = c.height = size;
                const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.imageSmoothingQuality = 'high';
                g.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size);
                const out = c.toDataURL('image/jpeg', q);
                if (out.length <= SF_PHOTO_MAX) return ok(out);
            }
            fail(new Error('image'));
        };
        img.src = url;
    });
}
async function sfSaveProfile(ev) {
    ev.preventDefault();
    const v = id => document.getElementById(id), d = Number(v('sf-d').value) || 0, m = Number(v('sf-m').value) || 0;
    if (!d !== !m) return showToast('กรุณาเลือกทั้งวันที่และเดือนเกิด', 'error');
    if (m && d > [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]) return showToast(`เดือน${SF_MONTHS[m - 1]}ไม่มีวันที่ ${d}`, 'error');
    const btn = v('sf-save'); btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    const photo = sfDraft.photo, p = { nickname: v('sf-nick').value.trim(), birthDay: d, birthMonth: m, showBirthday: v('sf-show').checked, acceptWishes: v('sf-acc').checked };
    if (photo !== undefined) p.photo = photo;
    if (sfIsTeacher()) Object.assign(p, { showTeacher: v('sf-tshow').checked, position: v('sf-pos').value.trim(), expertise: v('sf-exp').value.trim(), bio: v('sf-bio').value.trim() });
    const r = await sfSend('lmsProfileSave', p);
    if (!r) { btn.disabled = false; btn.textContent = 'บันทึก'; return; }
    if (photo && sfData.me.photoAt) sfPhotos[sfData.me.id + '|' + sfData.me.photoAt] = photo;
    closeModal(); showToast('บันทึกโปรไฟล์แล้ว'); renderApp();
}

// ---------- 2. ของขวัญแห่งกัลยาณมิตร ----------
function sfBirthdayCards() {
    // 18b7: แถบแจ้งเตือนกะทัดรัด (ไม่แสดงรูป/ชื่อบน Dashboard) · กดแล้วเปิดการ์ดวันเกิด · ซ่อนเมื่อไม่มีวันเกิด
    if (!sfData) return '';
    const n = (sfData.birthdays || []).length, me = sfData.me.birthdayToday;
    if (!n && !me) return '';
    const mine = me ? `<span><span class="bd-ic" aria-hidden="true">🎂</span><b>สุขสันต์วันเกิด ${escapeHTML(sfData.me.nickname || sfData.me.name)}</b> — ขอให้เป็นวันที่สงบงามและเปี่ยมด้วยความสุข</span><button type="button" onclick="sfOpenInbox()">เปิดอ่านคำอวยพรจากเพื่อน</button>` : '';
    const others = n ? `<span><span class="bd-ic" aria-hidden="true">🎉</span>วันนี้เป็นวันพิเศษของเพื่อนร่วมรุ่น <b>${n} คน</b></span><button type="button" onclick="sfOpenBirthdays()">ร่วมส่งความสุข</button>` : '';
    return (me ? `<div class="bd-bar" role="status">${mine}</div>` : '') + (n ? `<div class="bd-bar" role="status">${others}</div>` : '');
}
function sfOpenBirthdays() {
    const list = (sfData && sfData.birthdays) || [];
    if (!list.length) return;
    openModal('วันเกิดเพื่อนร่วมรุ่นวันนี้', `<div class="bd-pop">${list.map((x, i) => `<div class="bd-card"><div class="bd-ph">${x.photoAt ? sfPhoto(x.id, x.photoAt) : '🎂'}</div>
        <div class="bd-info"><b>${escapeHTML(x.name)}</b><span>${x.nickname ? 'ชื่อเล่น ' + escapeHTML(x.nickname) + ' • ' : ''}${VP_ROLE[x.role] || ''} • วันเกิด ${sfDate(x.day, x.month)}</span></div>
        ${x.accept ? `<button type="button" class="vp-btn" onclick="closeModal(); sfOpenWish(${i})">${x.sent ? 'แก้ไขคำอวยพรของฉัน' : '🎁 ส่งความสุข'}</button>` : ''}
        ${x.sent && x.sent.reply ? `<div class="sf-reply bd-rp"><span class="sf-note">💌 คำตอบกลับ</span>${sfEm(x.sent.reply.emojis || [], SF_REPLY)}${x.sent.reply.message ? `<p>${escapeHTML(x.sent.reply.message)}</p>` : ''}</div>` : ''}</div>`).join('')}
        <p class="sf-note">แสดงเฉพาะวันและเดือนเกิด ไม่แสดงปีเกิดและอายุ · เฉพาะผู้รับเท่านั้นที่เห็นคำอวยพรของท่าน</p></div>`);
    if (typeof sfWantPhotos === 'function') sfWantPhotos(list.map(x => x.id));
}
function sfOpenWish(i) {
    const x = sfData && sfData.birthdays[i];
    if (!x) return;
    sfPick = x.sent ? x.sent.emojis.slice() : [];
    openModal('ส่งความสุขวันเกิด', `<form class="sf" onsubmit="sfSubmitWish(event, '${escapeHTML(x.id)}')">
        <div class="sf-top">${sfPhoto(x.id, x.photoAt)}<div><b>${escapeHTML(sfName(x))}</b><span class="sf-note">${sfDate(x.day, x.month)}</span></div></div>
        <div><b>เลือกของขวัญ (เลือกได้มากกว่าหนึ่ง)</b><div class="sf-em" style="margin-top:.5rem">${SF_EMOJI.map(([e, t], k) => `<button type="button" aria-pressed="${sfPick.includes(e)}" onclick="sfToggle(this, ${k})"><i>${e}</i>${t}</button>`).join('')}</div></div>
        <div><label class="t" for="sf-text">ข้อความส่วนตัว</label><textarea id="sf-text" rows="3" maxlength="500" placeholder="ขอให้ทุกวันเต็มไปด้วยรอยยิ้มและความสุข">${escapeHTML((x.sent || {}).message || '')}</textarea></div>
        <p class="sf-note">🔒 ในระบบนี้ เฉพาะผู้รับเท่านั้นที่เห็นคำอวยพรและชื่อของท่าน</p>
        <button type="submit" id="sf-go" class="vp-btn wide">ส่งคำอวยพร</button></form>`);
}
function sfToggle(btn, k) {
    const e = SF_EMOJI[k][0], on = !sfPick.includes(e);
    sfPick = on ? sfPick.concat(e) : sfPick.filter(v => v !== e);
    btn.setAttribute('aria-pressed', String(on));
}
async function sfSubmitWish(ev, to) {
    ev.preventDefault();
    const message = document.getElementById('sf-text').value.trim();
    if (!sfPick.length && !message) return showToast('กรุณาเลือกของขวัญหรือพิมพ์ข้อความ', 'error');
    const btn = document.getElementById('sf-go'); btn.disabled = true; btn.textContent = 'กำลังส่ง…';
    if (!await sfSend('lmsWishSend', { to, emojis: sfPick, message })) { btn.disabled = false; btn.textContent = 'ส่งคำอวยพร'; return; }
    closeModal(); showToast('ส่งคำอวยพรแล้ว'); renderApp();
}

// ---------- 3. กล่องข้อความแห่งการเกื้อกูล ----------
// 18b8: เจ้าของวันเกิดตอบกลับผู้อวยพรด้วย Emoji และ/หรือข้อความ · ผู้อวยพรเห็นคำตอบในกล่องข้อความของตน
const sfReplySeenKey = () => 'sfReplySeen_' + ((sfData && sfData.me && sfData.me.id) || '');
function sfHasNew() {
    if (!sfData) return false;
    const r = (sfData.replies || [])[0];
    let seen = ''; try { seen = localStorage.getItem(sfReplySeenKey()) || ''; } catch (e) { /* ไม่มี */ }
    return !!sfData.hasNew || !!(r && String(r.at) > seen);
}
const sfEm = (list, ems) => list.length ? `<div class="e" role="img" aria-label="${list.map(e => (ems.find(v => v[0] === e) || [e, ''])[1]).join(', ')}">${list.map(escapeHTML).join('')}</div>` : '';
let sfRpPick = {};
function sfReplyBox(w) {
    const r = w.reply, ro = !!(currentSession && currentSession.viewAs);
    const shown = r ? `<div class="sf-reply"><span class="sf-note">คำตอบกลับของท่าน • ${escapeHTML(new Date(r.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }))}</span>${sfEm(r.emojis || [], SF_REPLY)}${r.message ? `<p>${escapeHTML(r.message)}</p>` : ''}</div>` : '';
    if (ro) return shown;
    return `${shown}<details class="sf-rp" ${r ? '' : ''}><summary>${r ? '✏️ แก้ไขคำตอบกลับ' : '💌 ตอบกลับและส่ง Emoji'}</summary>
        <div class="sf-em sf-em-sm">${SF_REPLY.map(([e, t], k) => `<button type="button" aria-pressed="${!!(r && (r.emojis || []).includes(e))}" onclick="sfRpToggle(this, '${escapeHTML(w.id)}', ${k})"><i>${e}</i>${t}</button>`).join('')}</div>
        <textarea rows="2" maxlength="300" id="sf-rp-${escapeHTML(w.id)}" placeholder="ขอบคุณสำหรับคำอวยพรนะคะ/ครับ">${escapeHTML((r && r.message) || '')}</textarea>
        <div class="sf-rp-act"><button type="button" class="vp-btn" onclick="sfSendReply('${escapeHTML(w.id)}', this)">ส่งคำตอบกลับ</button>${r ? `<button type="button" onclick="sfSendReply('${escapeHTML(w.id)}', this, true)">ยกเลิกคำตอบกลับ</button>` : ''}</div>
        <p class="sf-note">🔒 เฉพาะ ${escapeHTML(w.fromName)} เท่านั้นที่เห็นคำตอบนี้</p></details>`;
}
function sfRpToggle(btn, id, k) {
    const e = SF_REPLY[k][0], w = (sfData.wishes || []).find(x => x.id === id);
    if (!sfRpPick[id]) sfRpPick[id] = (w && w.reply && w.reply.emojis || []).slice();
    const on = !sfRpPick[id].includes(e);
    sfRpPick[id] = on ? sfRpPick[id].concat(e) : sfRpPick[id].filter(v => v !== e);
    btn.setAttribute('aria-pressed', String(on));
}
async function sfSendReply(id, btn, clear) {
    const w = (sfData.wishes || []).find(x => x.id === id); if (!w) return;
    const emojis = clear ? [] : (sfRpPick[id] || (w.reply && w.reply.emojis) || []).slice();
    const message = clear ? '' : ((document.getElementById('sf-rp-' + id) || {}).value || '').trim();
    if (!clear && !emojis.length && !message) return showToast('กรุณาเลือก Emoji หรือพิมพ์ข้อความ', 'error');
    if (clear && !confirm('ยกเลิกคำตอบกลับนี้?')) return;
    btn.disabled = true;
    if (!await sfSend('lmsWishReply', { id, emojis, message })) { btn.disabled = false; return; }
    delete sfRpPick[id]; showToast(clear ? 'ยกเลิกคำตอบกลับแล้ว' : 'ส่งคำตอบกลับแล้ว 💌'); sfOpenInbox();
}
function sfOpenInbox() {
    if (!sfData) return;
    const list = sfData.wishes || [], replies = sfData.replies || [];
    const repliesHtml = replies.length ? `<h3 class="sf-h">💌 คำตอบกลับจากเจ้าของวันเกิด</h3>${replies.map(r => `<article class="sf-msg sf-msg-rp">${sfPhoto(r.toId, r.photoAt)}<div><b>${escapeHTML(r.toNickname ? r.toName + ' (' + r.toNickname + ')' : r.toName)}</b> <span class="sf-note">ตอบคำอวยพรวันเกิด ${formatThaiDate(r.date)}</span>
        ${sfEm(r.emojis, SF_REPLY)}${r.message ? `<p>${escapeHTML(r.message)}</p>` : ''}</div></article>`).join('')}<h3 class="sf-h">🎁 คำอวยพรที่ท่านได้รับ</h3>` : '';
    openModal('กล่องข้อความแห่งการเกื้อกูล', `<div class="sf"><p class="sf-note">🔒 ในระบบนี้ เฉพาะท่านเท่านั้นที่เห็นข้อความเหล่านี้</p>${repliesHtml}${list.length ? list.map(w => `<article class="sf-msg">${sfPhoto(w.fromId, w.photoAt)}<div><b>${escapeHTML(w.fromName)}</b> <span class="sf-note">${formatThaiDate(w.date)}</span>
        ${sfEm(w.emojis, SF_EMOJI)}${w.message ? `<p>${escapeHTML(w.message)}</p>` : ''}${sfReplyBox(w)}<button type="button" onclick="sfDeleteWish('${escapeHTML(w.id)}')">ลบข้อความนี้</button></div></article>`).join('') : '<div class="vp-empty">ยังไม่มีคำอวยพร</div>'}</div>`);
    if (replies[0]) { try { localStorage.setItem(sfReplySeenKey(), String(replies[0].at)); } catch (e) { /* ไม่มี */ } }
    if (sfData.hasNew && !(currentSession && currentSession.viewAs)) sfSend('lmsWishesSeen', {}).then(r => { if (r) renderApp(); });
    else renderApp();
}
async function sfDeleteWish(id) {
    if (!confirm('ลบคำอวยพรนี้? ลบแล้วเรียกคืนไม่ได้')) return;
    if (await sfSend('lmsWishDelete', { id })) { showToast('ลบข้อความแล้ว'); renderApp(); sfOpenInbox(); }
}
