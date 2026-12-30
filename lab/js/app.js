// ผู้ที่เคยเปิดรุ่นเก่า: ตัวเก็บออฟไลน์เดิมจะตอบทุกหน้าด้วยหน้าหลัก ทำให้หน้าทดลองเปิดไม่ขึ้นในครั้งแรก
// หน้าหลักที่หลงมาจะเรียกไฟล์นี้แทน app.js เราจึงอัปเดตตัวเก็บแล้วเปิดหน้าเดิมใหม่ให้
if ('serviceWorker' in navigator) {
  document.body.innerHTML = '<p style="padding:40px 24px;font:600 20px/1.5 sans-serif;text-align:center">กำลังอัปเดตเป็นรุ่นใหม่</p>';
  const again = () => location.reload(); navigator.serviceWorker.addEventListener('controllerchange', again);
  navigator.serviceWorker.getRegistration('../').then(r => r?.update()).catch(() => {}); setTimeout(again, 9000);
}
