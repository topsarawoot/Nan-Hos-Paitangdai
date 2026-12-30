// ภาษาของหน้าจอ: ไทยเป็นค่าเริ่มต้น กดปุ่ม EN เพื่อสลับ จำไว้ในเครื่อง
// ข้อความในโค้ดเขียนคู่กันเป็น L('ไทย', 'English') ข้อความใน HTML ใส่อังกฤษไว้ที่ data-en
const Lang = {
  get en() { return document.documentElement.lang === 'en'; },
  set(v) { document.documentElement.lang = v; try { localStorage.setItem('ui.lang', v); } catch {} Lang.apply(); },
  name: n => (Lang.en && n.name_en) || n.name_th, short: n => (Lang.en && n.short_en) || n.short_th,
  apply() {
    document.title = Lang.en ? 'Nan-Hos WhichWay' : 'รพ.น่าน ไปตางใด';
    for (const [key, attr] of [['en', ''], ['enLabel', 'aria-label'], ['enHint', 'placeholder']])
      for (const e of document.querySelectorAll(`[data-${key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}]`)) {
        const th = key.replace('en', 'th'); e.dataset[th] ??= attr ? e.getAttribute(attr) : e.textContent; const v = e.dataset[Lang.en ? key : th]; if (attr) e.setAttribute(attr, v); else e.textContent = v;
      }
  },
};
const L = (th, en) => Lang.en ? en : th;
Lang.apply();
