/* ข้อมูลเวอร์ชันของหน้าเว็บ (แหล่งกลาง) — อัปเดตทุกครั้งที่เผยแพร่ระบบ · ไม่มีข้อมูลลับหรือรหัส Deployment
 * - Footer ทุกหน้า: ระบบจริง/ระบบทดลอง · Version · Updated
 * - Admin: เมนู "ข้อมูลระบบ" (Frontend/Backend/ความเข้ากันได้/Version History)
 * - ตรวจไฟล์เก่าใน Cache: เทียบกับ version.json (ขอครั้งเดียวต่อการเปิดหน้า · ไม่เรียก Apps Script)
 */
window.VOCP_BUILD = { version: '18b15', date: '2026-12-25', time: '23:55', backend: '2026-12-25b15' };

/* ประวัติเวอร์ชัน (ล่าสุด → เก่าสุด) · env: real = ระบบจริง, trial = ระบบทดลอง
 * หลักฐาน: git commit ใน repo vocp-groups / รายการ Deploy ของ Apps Script · รายการที่ไม่มีหลักฐานชัดระบุไว้ใน note */
window.VOCP_HISTORY = [
    { v: '18b15', env: 'trial', at: '2026-12-25 23:55', by: 'Claude Code ตามคำขอผู้ดูแล (คลังสื่อการปฏิบัติ)', backend: '2026-12-25b15', deploy: 'Apps Script ระบบทดลอง deployment v22 (URL เดิม)',
      backup: 'git tag backup-18b14-before-18b15', rollback: '18b13 (Apps Script deployment v21) · Code แต่ละรุ่นอยู่ใน git tag',
      added: ['คลังสื่อในห้องสวดมนต์และภาวนา: YouTube, Google Drive, เสียง, วิดีโอ แยกหมวด ค้นหา รายการโปรด และประวัติส่วนตัว', 'Admin เพิ่ม แก้ไข จัดลำดับ ซ่อน ลบ และเลือกสื่อแนะนำประจำสัปดาห์', 'ส่งเวลาที่ปฏิบัติจริงไปแบบบันทึกเดิมโดยผู้เรียนยืนยันเอง'],
      changed: ['การเปิดสื่อไม่เพิ่มชั่วโมง · การฟังธรรมแยกจากชั่วโมงปฏิบัติ · เก็บในแท็บเดิม ไม่เพิ่มแท็บหรือคอลัมน์'] },
    { v: '18b14', env: 'trial', at: '2026-12-25 23:45', by: 'Claude Code ตามคำขอผู้ดูแล (คลังเสียงขันทิเบต)', backend: '2026-12-25b15', deploy: 'พัฒนาและทดสอบในเครื่อง · ขึ้นระบบทดลองพร้อม 18b15',
      backup: 'git tag backup-18b13.1-before-18b14', rollback: '18b13.1',
      added: ['คลังเสียงขันทิเบต: Admin เพิ่ม MP3/WAV หรือลิงก์ Google Drive แก้ชื่อ ลบ และทดลองฟัง', 'เลือกเสียงเริ่มต้นและสิ้นสุดแยกกัน จำนวนครั้ง และระดับเสียง (จำรายบุคคลในเครื่อง)', 'ห้องภาวนาและ Live Classroom ใช้คลังเสียงเดียวกัน'],
      changed: ['เสียงขันทิเบตเดิมคงอยู่ และใช้แทนอัตโนมัติเมื่อไฟล์เล่นไม่ได้ · ตัวจับเวลาเดิมไม่เปลี่ยน'] },
    { v: '18b13.1', env: 'trial', at: '2026-12-25 23:00', by: 'Claude Code ตามคำขอผู้ดูแล (ผลสะท้อนการเรียนรู้)', backend: '2026-12-25b15', deploy: 'พัฒนาและทดสอบในเครื่อง · ขึ้นระบบทดลองพร้อม 18b15',
      backup: 'git tag backup-18b13-before-18b13.1', rollback: '18b13 (Apps Script deployment v21)',
      added: ['เมนูผลสะท้อนการเรียนรู้: Admin เห็นสรุปทุกวิชา ผู้อำนวยการเห็นภาพรวมไม่ระบุตัวตน', 'กรองตามวิชา อาจารย์ วันที่ และคาบ · ส่งออก Excel และ PDF'],
      changed: ['ไม่รวมบันทึกภาวนาส่วนตัวและข้อมูลการให้คำปรึกษา · ไม่มีแท็บหรือคอลัมน์ใหม่ใน Google Sheets'] },
    { v: '18b13', env: 'trial', at: '2026-12-25 15:20', by: 'Claude Code ตามคำขอผู้ดูแล (ผู้อำนวยการหลักสูตร)', backend: '2026-12-25b13', deploy: 'Apps Script ระบบทดลอง (URL เดิม)',
      backup: 'git tag backup-18b12.1-before-18b13', rollback: '18b12.1 (Apps Script deployment v19)',
      added: ['สิทธิ์ผู้อำนวยการหลักสูตร: Admin แต่งตั้ง/ยกเลิกได้จากหน้าจัดการบัญชี', 'เมนูภาพรวมหลักสูตร: การเข้าเรียน การบ้าน คะแนน ปฏิบัติธรรม รายบุคคล และส่งออก Excel', 'ความเห็นผู้อำนวยการต่อการบ้านทุกวิชา แยกจากอาจารย์ประจำวิชา พร้อมชื่อและเวลา'],
      changed: ['ไม่มีแท็บหรือคอลัมน์ใหม่ใน Google Sheets · สิทธิ์ของบทบาทอื่นคงเดิม'] },
    { v: '18b12.1', env: 'trial', at: '2026-12-25 10:40', by: 'Claude Code ตามคำขอผู้ดูแล (ห้องภาวนา: ปุ่มบันทึก นาฬิกา และทุกขนาดจอ)', backend: '2026-12-21b12', deploy: 'เฉพาะหน้าเว็บทดลอง · Backend และฐานข้อมูลไม่เปลี่ยน',
      backup: 'git tag backup-18b12-before-18b12.1', rollback: '18b12', added: ['หลังภาวนา: ปุ่มบันทึกปฏิบัติธรรมในชีวิตประจำวันเห็นเสมอ หากยังบันทึกไม่ได้จะบอกเหตุผล'],
      changed: ['นาฬิกาภาวนาและจับเวลากิจกรรม: ตัวเลขอยู่กึ่งกลาง ขนาดปรับตามวงกลม รองรับ 01:00:00', 'ห้องภาวนา โหมดเต็มจอ และจอนำเสนอ Live Classroom รองรับจอ 320–2560px แนวตั้ง/แนวนอน/จอพับ'], removed: [] },
    { v: '18b12', env: 'trial', at: '2026-12-21 00:06', by: 'Claude Code ตามคำขอผู้ดูแล (เพื่อนร่วมภาวนา)', backend: '2026-12-21b12',
      backup: 'git tag v18b11 + สำรอง18b11 (bundle/ZIP)', added: ['เพื่อนร่วมภาวนา (Meditation Presence) ในห้องสวดมนต์และภาวนา และจอนำเสนอ Live Classroom: จำนวนผู้ร่วมภาวนา รูปและชื่อเล่น แยกออนไลน์/กำลังภาวนา', 'เข้าร่วมแบบไม่เปิดเผยตัวตน (นับรวม ไม่แสดงชื่อ/รูป)', 'Zen Mode: ปุ่มซ่อน/แสดง ปุ่มเต็มจอ ซ่อนแถบรูปอัตโนมัติหลังเริ่มจับเวลา 15 วินาที', 'นักศึกษาเข้าร่วมภาวนาในห้องเรียนจากการ์ดหน้าภาพรวม'],
      changed: ['เก็บสถานะใน Cache เท่านั้น ไม่เขียน Google Sheets · ไม่นำไปคำนวณเวลาเรียน/ชั่วโมงปฏิบัติ'], rollback: '18b11 (Apps Script deployment v18)', deploy: 'Apps Script ระบบทดลอง deployment v19 (URL เดิม)' },
    { v: '18b11', env: 'trial', at: '2026-12-20 21:31', by: 'Claude Code ตามคำขอผู้ดูแล (ห้องเรียนสดแยกตามรายวิชา)', backend: '2026-12-20b11', deploy: 'Apps Script ระบบทดลอง (URL เดิม)',
      backup: 'git tag backup-18b10-trial-final', added: ['ห้องเรียนสดแยกตามรายวิชา: เลือกวิชาก่อน แล้วเลือกคาบของวิชานั้น', 'อาจารย์เห็นวิชาของตนก่อน (ป้าย วิชาของฉัน)', 'โหมดสลับมุมมอง (อาจารย์/TA) เห็นห้องเรียนสดแบบดูอย่างเดียว'], changed: ['ป้ายหัวห้องเรียนสดเป็น อาจารย์ / TA / Admin', 'แก้หน้าจัดการห้องสวดมนต์ค้าง (ป้ายติ๊ก เผยแพร่/ค่าเริ่มต้น บังทั้งหน้าจอ)', 'ปุ่มนำเข้าเวลา Zoom อยู่ในหน้าเช็กชื่อและสรุปรายวิชา และในห้องเรียนสด (Admin)', 'เปลี่ยนชื่อเป็น Live Classroom · เครื่องมืออยู่ด้านบน ข้อมูลนักศึกษา/ส่งออก Excel อยู่ด้านล่าง', 'จอนำเสนออัปเดตจำนวนเช็กอินทุก 5 วินาที แม้แท็บควบคุมถูกบัง · คำขอค้างเกิน 20 วินาทีลองใหม่อัตโนมัติ', 'ปุ่ม 🔄 อัปเดต ในแผงเครื่องมือ Live', 'นำภาวนา: เปลี่ยนหน้า/บทแล้วจอนำเสนอเปลี่ยนตามทันที · พิมพ์เลขหน้าได้', 'โหมดนำสวดมนต์เต็มจอ: เลือกบทสวดและพิมพ์เลขหน้าได้ในแถบควบคุม', 'นำภาวนาใน Live Classroom: ปุ่มฟังเสียงนำปฏิบัติ (ไฟล์ Drive/ลิงก์ เล่นในหน้า · YouTube เล่นในกรอบลอยมุมจอ) พร้อมพัก/หยุด/ระดับเสียง'], rollback: '18b10' },
    { v: '18b10', env: 'trial', at: '2026-12-20 20:11', by: 'Claude Code ตามคำสั่งพัฒนาระบบชุดที่ 3 (Login · Version · การแจ้งเตือน)', backend: '2026-12-20b10', deploy: 'Apps Script ระบบทดลอง (URL เดิม)',
      backup: 'git tag backup-18b9-trial-final', added: ['หน้า Login: Version และวันที่อัปเดตในกรอบสีเขียว · ไม่มี Footer/ป้ายลอย', 'เมนูข่าวสารและการอัปเดตระบบ · เกี่ยวกับระบบ', 'จัดการเวอร์ชันและประกาศระบบ (Admin)', 'Popup มีอะไรใหม่ + กดรับทราบรายบุคคล', 'Dashboard การรับทราบประกาศ', 'เสนอแนะการใช้งานระบบ (แนบภาพหน้าจอได้)'], rollback: '18b9' },
    { v: '18b9', env: 'trial', at: '2026-12-20 13:30', by: 'Claude Code ตามคำสั่งพัฒนาระบบชุดที่ 2 (ห้องสวดมนต์และภาวนา)', backend: '2026-12-20b9', deploy: 'Apps Script ระบบทดลอง (URL เดิม)',
      backup: 'git tag backup-18b8-trial-final', added: ['หนังสือสวดมนต์หน้าคู่/หน้าเดียว + ซูม 100–300% + Pinch/Trackpad', 'โหมดนำสวดมนต์สำหรับแชร์ Zoom', 'หน้าภาวนา 2 คอลัมน์ (65/35)', 'นาฬิกาโปร่งแสง เลือกขนาด/ตำแหน่ง/ซ่อนได้', 'แก้เสียงนำปฏิบัติจาก Google Drive (เล่นผ่าน Apps Script) + ทดลองฟัง/ความยาว/สถานะ', 'ใช้เวลาตามความยาวเสียงนำ', 'เสียงบรรยากาศวนแบบ Crossfade ไม่สะดุด', 'ประเภทการปฏิบัติ 5 แบบ', 'เช็กใจก่อน/หลังภาวนา', 'ส่งข้อมูลเข้าแบบบันทึกปฏิบัติธรรมประจำวัน (ส่วนที่ 3)'], rollback: '18b8' },
    { v: '18b8', env: 'trial', at: '2026-12-20 02:00', by: 'Claude Code ตามคำสั่งเพิ่มเติมชุดที่ 1 (Live Classroom Interactive)', backend: '2026-12-20b8', deploy: 'Apps Script ระบบทดลอง (URL เดิม)',
      backup: 'git tag backup-18b7-trial', added: ['แถบเครื่องมือห้องเรียนสด 10 อย่าง + จอนำเสนอแยกหน้าต่างเดียว', 'Live Poll 6 รูปแบบ (กราฟแท่ง/วงกลม)', 'Word Cloud 4 รูปทรง + ซ่อนคำ + PNG', 'สุ่มกลุ่มนำเสนอ', 'จับเวลากิจกรรม', 'Q&A', 'Live Reflection (ต้องยินยอม)', 'นำภาวนาร่วมกัน (ใช้ห้องสวดมนต์เดิม)', 'สรุปผลหลังเรียน Excel/PDF/PNG', 'การ์ดกิจกรรมสดของนักศึกษา'], rollback: '18b7' },
    { v: '18b7', env: 'trial', at: '2026-12-20 03:00', by: 'Claude Code ตามคำสั่งพัฒนาระบบชุดที่ 1 (20.12.2569)', backend: '2026-12-20b7', deploy: 'Apps Script ระบบทดลอง (URL เดิม)',
      backup: 'git tag backup-18b6-trial + โฟลเดอร์ สำรอง18b6-20261220-0058', added: ['เมนูนักศึกษา 1–8', 'Quick Access เช็กอิน/เช็กใจ', 'พลังชีวิต 1–10', 'ห้องเรียนสด + จอนำเสนอแยก', 'สถานะการอ่าน Reflection', 'สิทธิ์ตรวจงาน', 'สลับมุมมอง 5 บทบาท', 'แถบวันเกิด', 'ฝากเรื่องฝากใจ'], rollback: '18b6' },
    { v: '18b6', env: 'trial', at: '2026-12-19 15:00', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-19b6', deploy: 'Apps Script ระบบทดลอง (URL เดิม)',
      backup: 'git tag backup-18b5-before-18b6 + โฟลเดอร์ สำรองก่อน18b6 (เว็บจริง 18b4 · เว็บทดลอง 18b5 · Apps Script ทั้งสอง)', rollback: '18b5',
      added: ['ห้องสวดมนต์และภาวนา ทุกบทบาท: หนังสือสวดมนต์ 144 หน้าแบบพลิกหน้า · ปุ่มลัด · จดจำหน้าล่าสุด', 'ห้องภาวนา: วงกลมจับเวลาสีทอง ระฆังขันทิเบต 3 ครั้งพร้อมข้อความ เสียงนำ/บรรยากาศ ภาพบรรยากาศ 6 แบบ โหมดเต็มจอ',
        'หน้าจัดการห้องสวดมนต์ (Admin): อัปโหลดลง Google Drive โฟลเดอร์เฉพาะ · ลิงก์ URL/YouTube/Drive · เผยแพร่/ค่าเริ่มต้น/จัดลำดับ/Preview',
        'หลังภาวนา: เติมแบบบันทึกปฏิบัติธรรมประจำวันให้อัตโนมัติ (นักศึกษายืนยันเอง · กันบันทึกซ้ำ)'],
      changed: ['คงฟังก์ชัน Zoom/ชั่วโมงกรณีพิเศษของ 18b5 ทั้งหมด'] },
    { v: '18b5', env: 'trial', at: '2026-12-18 23:50', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-18b5', deploy: 'Apps Script ระบบทดลอง (URL เดิม)',
      backup: 'git commit 18b4 + ไฟล์ระบบจริง 18b4', rollback: '18b4',
      added: ['ชั่วโมงส่วนที่ 2 กรณีพิเศษรายคาบ (Admin ตั้ง · ต้องมีเวลา Zoom เป็นหลักฐาน · เลือกผู้ไม่ได้รับ · บันทึก Audit Log)'],
      changed: ['อ่านรายงาน Zoom แบบใหม่ที่มีคอลัมน์ Host name/Host email ได้ถูกต้อง (เดิมอ่านชื่อโฮสต์แทนผู้เข้าร่วม)'], removed: [] },
    { v: '18b4', env: 'real', at: '2026-12-18 19:26', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-18b4', deploy: 'Apps Script เวอร์ชัน 14 (URL เดิม) · GitHub Pages main e85696e',
      backup: 'สำเนา Google Sheet 18.12.69 19.05 + JSON 18:48 + โค้ดเดิม 15c', rollback: '15c (Apps Script เวอร์ชัน 13)', current: true,
      added: ['เปิดบัญชีด้วย Welcome Email · รหัสผ่านแฮช · ยกเลิกรหัสกลาง', 'Mindful Check-in/out ใจ', 'นำเข้าเวลา Zoom', 'ข้อมูลเวอร์ชันและ Audit Log'], changed: [], removed: ['รหัสเริ่มต้นกลาง 1234/P123'] },
    { v: '18b4', env: 'trial', at: '2026-12-18 13:25', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-18b4', deploy: 'Apps Script เวอร์ชัน 9 (URL เดิม)',
      backup: 'ไฟล์หน้าเว็บ/โค้ด 18b3 + git tag backup-before-18b4', rollback: '18b3 (Apps Script เวอร์ชัน 8)',
      added: ['นำเข้าเวลาเรียนจาก Zoom (Participants Report CSV) อ่านไฟล์ในเครื่อง ไม่อัปโหลดไฟล์', 'จับคู่นักศึกษาจากอีเมล/รหัสในชื่อ/ชื่อ-นามสกุล · จับคู่ไม่ได้ให้ Admin เลือกและจำไว้',
        'หน้าเทียบเวลา Check-in/out กับ Zoom พร้อมข้อสังเกต (ไม่พบใน Zoom/ไม่ได้เช็กชื่อ/ลืมเช็กออก/สาย/ออกก่อน/ต่างเกิน 10 นาที) และส่งออก CSV'],
      changed: ['ชั่วโมงปฏิบัติธรรมส่วนที่ 2: คาบที่มีข้อมูล Zoom ใช้เวลา Zoom (รวมหลายอุปกรณ์ครั้งเดียว · ช่วงหลุดไม่นับ) · ไม่มีใช้เวลาเช็กชื่อ', 'นำเข้าไฟล์เดิมซ้ำไม่บันทึกซ้ำ · ไฟล์ใหม่ต้องยืนยันแทนที่ทั้งคาบ',
        'Mindful: กดเลือกแล้วหน้าไม่เด้งขึ้นบน · จอแคบมากแสดงครบ (ขึ้นระบบทดลอง 13:18 ในชื่อ 18b3)'], removed: [] },
    { v: '18b3', env: 'trial', at: '2026-12-18 12:52', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-18b3', deploy: 'Apps Script เวอร์ชัน 8 (URL เดิม · เวอร์ชัน 7 = Welcome Email อย่างเดียว)',
      backup: 'สำเนา Sheet ทดลอง + ไฟล์หน้าเว็บ/โค้ด 18b2 + git tag backup-before-18b3', rollback: '18b2 (Apps Script เวอร์ชัน 6)',
      added: ['Welcome Email พร้อมลิงก์เปิดใช้งานบัญชีรายบุคคล 24 ชม. ใช้ครั้งเดียว', 'หน้า Admin ติดตามสถานะ: ยังไม่ส่ง/ส่งแล้ว/ส่งไม่สำเร็จ/เปิดบัญชีแล้ว · ส่งใหม่ · ยกเลิกลิงก์',
        'Mindful Check-in/out ใจ และระดับพลังชีวิต 5 ระดับ (ตอบตามสมัครใจ)', 'Footer แสดงเวอร์ชัน ป้ายระบบจริง/ทดลอง และเมนูข้อมูลระบบ'],
      changed: ['กันส่งอีเมลซ้ำ (เว้น 2 นาที · ข้ามคนที่มีลิงก์ใช้ได้/เปิดบัญชีแล้ว)', 'เปิดบัญชีครั้งแรกไม่ส่งอีเมลแจ้งเปลี่ยนรหัสซ้ำ (ประหยัดโควตา)'], removed: [] },
    { v: '18b2', env: 'trial', at: '2026-12-18 11:16', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-18b2', deploy: 'Apps Script เวอร์ชัน 6',
      backup: 'ไฟล์หน้าเว็บ 18b (สำรองระบบทดลอง-ก่อน18b2)', rollback: '18b (เวอร์ชัน 5)',
      added: ['ประวัติการแก้ไขเวลาเช็กชื่อ พร้อมผู้แก้และเหตุผล'], changed: ['คาบที่เวลาซ้ำกันในวันเดียวนับครั้งเดียว', 'เช็กออกซ้ำไม่ทับเวลาเดิม', 'แก้/ล้างเวลาเดิมต้องระบุเหตุผล'], removed: [] },
    { v: '18b', env: 'trial', at: '2026-12-18 03:48', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-18b', deploy: 'Apps Script เวอร์ชัน 5',
      backup: 'มี (ก่อนขึ้น 18b)', rollback: '18a',
      added: ['รองรับผู้ใช้เข้าพร้อมกันจำนวนมาก (Login ไม่รอคิวบันทึก)', 'หน้าเช็กชื่อเปิดคาบของวันนี้อัตโนมัติ'], changed: ['แจ้ง "เรียบร้อย" เมื่อบันทึกลงเซิร์ฟเวอร์แล้วเท่านั้น', 'ไม่รับรหัสกลาง 1234 อีกต่อไป'], removed: ['รหัสผ่านกลาง'] },
    { v: '18a', env: 'trial', at: '2026-12-18 02:47', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-18a', deploy: 'Apps Script เวอร์ชัน 4 (อนุมานจากลำดับ)',
      backup: 'มี', rollback: '17e',
      added: ['ศูนย์ตรวจงาน Super Admin · Quick Review · สลับมุมมองผู้ใช้ (ดูอย่างเดียว)'], changed: ['อ่านข้อมูลเร็วขึ้นด้วย cache รายคำขอ'], removed: [] },
    { v: '17e', env: 'trial', at: '2026-12-17 10:12', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-17e', deploy: 'Apps Script เวอร์ชัน 3 (ย้ายเป็นของ vocp2026)',
      backup: 'มี', rollback: 'ทดลองใช้ 16.12.69',
      added: ['ปฏิบัติธรรม 4 ส่วน · หลักฐานก่อนอนุมัติ · ประวัติการอนุมัติ', 'ผู้ใช้ออนไลน์ทุกบทบาท', 'ส่งอีเมลผ่าน Gmail API'], changed: ['สิทธิ์ความเป็นส่วนตัวของบันทึกภาวนาตรวจที่เซิร์ฟเวอร์'], removed: [] },
    { v: '16.12.69', env: 'trial', at: '2026-12-16 02:40', by: 'Claude Code ตามคำสั่งผู้ดูแลระบบ', backend: '2026-12-16', deploy: 'Apps Script เวอร์ชัน 1–2',
      backup: '—', rollback: '—',
      added: ['เปิดระบบทดลองครั้งแรก · บัญชีปลอดภัย (รหัสผ่านแฮช) · ตั้งรหัสครั้งแรก · ลืมรหัสผ่านทางอีเมล · View as Student'], changed: [], removed: [] },
    { v: '15c', env: 'real', at: '2026-12-15 01:43', by: 'ผู้ดูแลระบบ (บัญชี vocp2026)', backend: '2026-12-15c', deploy: 'GitHub Pages (main f11fa8c) · Apps Script ของบัญชีเจ้าของระบบจริง',
      backup: 'ไม่มีบันทึก', rollback: '14 (git d7aea63)',
      added: ['โปรไฟล์อาจารย์ · โปรไฟล์และคำอวยพรวันเกิด · ลงชื่อเข้าสอนพร้อมอาจารย์พิเศษ'], changed: ['หน้า Login ใหม่ · ชั่วโมงปฏิบัติในคาบ 50%'], removed: [] },
    { v: '14', env: 'real', at: '2026-12-14 02:33', by: 'ผู้ดูแลระบบ (บัญชี vocp2026)', backend: '2026-12-14', deploy: 'GitHub Pages', backup: 'ไม่มีบันทึก', rollback: '13',
      added: ['Dashboard ทุกบทบาท · ธีม VOCP Learning Space · ฝึกให้การปรึกษา'], changed: ['รองรับมือถือ'], removed: [] },
    { v: '13', env: 'real', at: '2026-12-13 23:54', by: 'ผู้ดูแลระบบ (บัญชี vocp2026)', backend: '2026-12-13', deploy: 'GitHub Pages', backup: 'ไม่มีบันทึก', rollback: '11d',
      added: ['เช็กชื่อแทนพร้อมเวลา (หลายคน/รายคน)'], changed: [], removed: [] },
    { v: '11d', env: 'real', at: '2026-12-11 11:29', by: 'ผู้ดูแลระบบ (บัญชี vocp2026)', backend: '2026-12-11d', deploy: 'GitHub Pages', backup: 'ไม่มีบันทึก', rollback: '—',
      added: ['สิทธิ์ทะเบียนตามบทบาท · Zoom · สังฆมิตตาใส่คลิปย้อนหลัง'], changed: [], removed: [], note: 'ก่อนหน้านี้มีหลักฐานใน git แต่ไม่ได้ระบุเลขเวอร์ชัน' }
];

(function () {
    const B = window.VOCP_BUILD;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const isTrial = () => !!(window.APP_CONFIG && window.APP_CONFIG.TRIAL);
    const thDate = iso => { const [y, m, d] = String(iso).split('-'); return `${Number(d)}.${m}.${Number(y) + 543}`; };
    let newer = null; // เวอร์ชันบนเว็บไซต์ที่ใหม่กว่าไฟล์ที่เบราว์เซอร์ใช้อยู่

    function footerHTML() {
        const trial = isTrial();
        const admin = typeof currentSession !== 'undefined' && currentSession && currentSession.role === 'admin' && !currentSession.viewAs;
        return `<div class="vv-foot-in">
            <div class="vv-name">VOCP Learning Space</div>
            <div class="vv-env ${trial ? 'is-trial' : 'is-real'}">${trial ? '🟠 ระบบทดลองใช้ • ข้อมูลจำลอง' : '🟢 ระบบใช้งานจริง'}</div>
            <div class="vv-ver">Version ${esc(B.version)} | Updated ${thDate(B.date)}${admin ? ` · <button type="button" class="vv-link" onclick="vvOpenInfo()">ข้อมูลระบบ</button>` : ''}</div>
            ${newer ? `<div class="vv-new">มีเวอร์ชันใหม่ (${esc(newer)}) · <button type="button" class="vv-link" onclick="vvReload()">โหลดเวอร์ชันล่าสุด</button></div>` : ''}
        </div>`;
    }
    window.vvRenderFooter = function () {
        let f = document.getElementById('vv-footer');
        if (!f) { f = document.createElement('footer'); f.id = 'vv-footer'; f.className = 'vv-footer'; f.setAttribute('aria-label', 'ข้อมูลเวอร์ชันระบบ'); document.body.appendChild(f); }
        f.innerHTML = footerHTML();
    };
    function unsaved() {
        try { return !!(typeof syncSnapshot !== 'undefined' && syncSnapshot && (syncInFlight || syncDiff(syncSnapshot, syncCollections(appData)))); } catch (e) { return false; }
    }
    window.vvReload = function () {
        if (unsaved() && !confirm('ยังมีข้อมูลที่กำลังบันทึกหรือยังไม่ได้บันทึก หากโหลดใหม่ตอนนี้อาจสูญหาย\nต้องการโหลดเวอร์ชันล่าสุดเลยหรือไม่?')) return;
        const u = new URL(location.href); u.searchParams.set('v', Date.now()); u.hash = ''; location.replace(u.toString());
    };
    function checkCache() {
        fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
            if (j && j.version && j.version !== B.version) { newer = j.version; vvRenderFooter(); }
        }).catch(() => {});
    }

    /* ── Admin: ข้อมูลระบบ ── */
    window.vvOpenInfo = async function () {
        if (typeof openModal !== 'function' && typeof vaModal !== 'function') return;
        const show = html => (typeof vaModal === 'function' ? vaModal('ข้อมูลระบบ', html) : openModal('ข้อมูลระบบ', html));
        show('<div class="vv-info">กำลังตรวจสอบการเชื่อมต่อ…</div>');
        let pub = null, ms = 0, err = '';
        try { const t0 = Date.now(); pub = await lmsCall('lmsPublic'); ms = Date.now() - t0; } catch (e) { err = e.message; }
        const be = pub && pub.version ? pub.version : '', req = typeof REQUIRED_SERVER_VERSION !== 'undefined' ? REQUIRED_SERVER_VERSION : B.backend;
        const comp = !be ? ['vv-bad', '⚠️ ยังไม่สามารถตรวจสอบได้'] : be === req ? ['vv-ok', '✅ เข้ากันได้'] : be < req ? ['vv-bad', '⛔ Backend เก่ากว่าที่หน้าเว็บต้องการ — กรุณาอัปเดต Apps Script'] : ['vv-warn', '⚠️ Backend ใหม่กว่า — หน้าเว็บอาจเป็นไฟล์เก่าใน Cache'];
        const env = isTrial() ? 'trial' : 'real';
        const fmt = a => a && a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<span class="vv-muted">—</span>';
        const hist = (window.VOCP_HISTORY || []).filter(h => h.env === env);
        const cur = isTrial() ? B.version : ((hist.find(h => h.current) || {}).v || B.version);
        const rows = [
            ['ชื่อระบบ', 'VOCP Learning Space'], ['สถานะระบบ', isTrial() ? '🟠 ระบบทดลองใช้ • ข้อมูลจำลอง' : '🟢 ระบบใช้งานจริง'],
            ['Frontend Version', `${esc(B.version)} (อัปเดต ${thDate(B.date)} ${esc(B.time)} น.)`],
            ['Backend Version', be ? esc(be) : 'ยังไม่สามารถตรวจสอบได้' + (err ? ` (${esc(err)})` : '')],
            ['Backend ที่หน้าเว็บต้องการ', esc(req)],
            ['Apps Script Deployment Version', 'ยังไม่สามารถตรวจสอบได้จากหน้าเว็บ (ดูได้ใน Apps Script → จัดการการทำให้ใช้งานได้)'],
            ['การเชื่อมต่อฐานข้อมูล', pub ? `✅ เชื่อมต่อได้ (ตอบกลับ ${(ms / 1000).toFixed(1)} วินาที)` : '⛔ เชื่อมต่อไม่ได้'],
            ['ความเข้ากันได้ของเวอร์ชัน', `<span class="${comp[0]}">${comp[1]}</span>`],
            ['ไฟล์ในเบราว์เซอร์', newer ? `<span class="vv-warn">⚠️ ใช้ไฟล์เก่าใน Cache (บนเว็บเป็น ${esc(newer)})</span>` : '✅ ไม่พบไฟล์เก่าใน Cache'],
            ['เวลาที่ตรวจ', new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }) + ' (Asia/Bangkok)']
        ];
        show(`<div class="vv-info">
            <table class="vv-table">${rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>
            <div class="vv-actions"><button type="button" class="va-chip" onclick="vvReload()">↻ โหลดเวอร์ชันล่าสุด</button></div>
            <h4 class="vv-h">ประวัติเวอร์ชัน (${isTrial() ? 'ระบบทดลอง' : 'ระบบจริง'}) · ล่าสุด → เก่าสุด</h4>
            <div class="vv-hist">${hist.map(h => `<details class="vv-item" ${h.v === cur ? 'open' : ''}>
                <summary><b>${esc(h.v)}</b>${h.v === cur ? ' <span class="vv-cur">ใช้งานอยู่</span>' : ''} · ${esc(h.at)} น. · ${esc(h.by)}</summary>
                <div class="vv-grid"><div><i>Backend</i> ${esc(h.backend)}</div><div><i>Deploy</i> ${esc(h.deploy)}</div>
                <div><i>สำรองก่อน Deploy</i> ${esc(h.backup)}</div><div><i>Rollback ได้ไปที่</i> ${esc(h.rollback)}</div></div>
                <div class="vv-ch"><b>เพิ่ม</b>${fmt(h.added)}<b>แก้ไข</b>${fmt(h.changed)}<b>ยกเลิก</b>${fmt(h.removed)}</div>
                ${h.note ? `<p class="vv-muted">${esc(h.note)}</p>` : ''}</details>`).join('')}</div>
            <p class="vv-muted">ประวัติจัดทำจากหลักฐานใน git และรายการ Deploy ของ Apps Script · บันทึกเพิ่มทุกครั้งที่ Deploy · ไม่แสดงรหัส Deployment</p>
        </div>`);
    };

    document.addEventListener('DOMContentLoaded', () => { vvRenderFooter(); checkCache(); });
})();
