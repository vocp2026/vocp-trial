// เว็บทดลองใช้ — ต่อกับ Apps Script ของโปรเจ็กต์ทดลอง (ข้อมูลจำลอง ไม่ใช่ระบบจริง)
window.APP_CONFIG = { GAS_URL: 'https://script.google.com/macros/s/AKfycbxyh2A-7Rr3Y04GizRVZKKFzQBSVVpEej-DW9oBakvKTKzACUrwuoVUXj_DVZ18yg3z/exec', TRIAL: true };
document.addEventListener('DOMContentLoaded', function () {
  document.title = '[ทดลองใช้] ' + document.title;
  var b = document.createElement('div');
  b.textContent = '🧪 ระบบทดลองใช้ · ข้อมูลจำลอง';
  b.setAttribute('role', 'note');
  b.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:2147483000;pointer-events:none;background:#987536;color:#fff;font:600 12px/1.2 sans-serif;padding:6px 10px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.2);opacity:.92';
  b.id = 'vocp-trial-badge'; document.body.insertBefore(b, document.body.firstChild); // 18b8: แถบบางด้านบน ไม่ลอยทับเนื้อหา
});
