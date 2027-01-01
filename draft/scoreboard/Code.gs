/**
 * ตารางคะแนนกลางของเกม หมอเจ้า! อันนี้อยู่ตั๊ดใด เก็บใน Google Sheet แผ่นนี้แผ่นเดียว
 * เก็บชื่อเล่น ตัวละคร คะแนน ไม่เก็บรหัส 4 ตัว ไม่เก็บข้อมูลผู้ป่วย
 * @OnlyCurrentDoc
 */
var HEAD = ['id', 'กุญแจ (แปลงแล้ว)', 'ซ่อน', 'ชื่อ', 'ตัวละคร', 'คะแนนรวม', 'อัปเดต', 'คะแนนรายด่าน'], MAX = 3000, TOP = 10;

function doGet() { return say({ ok: true, rows: board_(read_()) }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var text = e && e.postData && e.postData.contents || ''; if (!text || text.length > 6000) throw new Error('size');
    var p = check_(JSON.parse(text)); lock.waitLock(12000);
    var all = read_(), hash = hash_(p.key), old = all.filter(function (r) { return r.id === p.id; })[0];
    if (old && old.hash !== hash) throw new Error('key'); // คนอื่นแก้คะแนนของเราไม่ได้
    if (!old && all.length >= MAX) throw new Error('full');
    if (all.some(function (r) { return r.id !== p.id && !r.hide && r.name.toLowerCase() === p.name.toLowerCase(); })) p.name = tail_(p.name, p.id);
    if (old) for (var k in old.s) { var st = Math.max(old.s[k][1], p.s[k] ? p.s[k][1] : 0); if (!p.s[k] || old.s[k][0] > p.s[k][0]) p.s[k] = old.s[k]; p.s[k][1] = st; } // เก็บคะแนนและดาวที่ดีกว่าเสมอ
    var r = { id: p.id, hash: hash, hide: old ? old.hide : false, name: p.name, hero: p.hero, s: p.s, row: old ? old.row : all.length + 2 };
    // เครื่องหมาย ' ทำให้ชีตเก็บเป็นข้อความเสมอ ไม่กลายเป็นสูตร
    sheet_().getRange(r.row, 1, 1, HEAD.length).setValues([["'" + r.id, "'" + r.hash, r.hide, "'" + r.name, "'" + r.hero, sum_(r), new Date(), "'" + JSON.stringify(r.s)]]);
    SpreadsheetApp.flush(); if (old) all[all.indexOf(old)] = r; else all.push(r);
    return say({ ok: true, rows: board_(all) });
  } catch (err) { return say({ ok: false, error: String(err && err.message || err).slice(0, 60) }); } finally { try { lock.releaseLock(); } catch (x) {} }
}

function check_(p) {
  if (!/^[a-z0-9]{6,40}$/.test(p.id) || !/^[0-9a-f]{32}$/.test(p.key)) throw new Error('id');
  var name = String(p.name || '').replace(/\s+/g, ' ').trim(), n = Array.from(name).length; if (n < 2 || n > 12 || /\d{6,}/.test(name)) throw new Error('name');
  var s = {}, now = Date.now() + 864e5; Object.keys(p.s || {}).forEach(function (k) {
    var a = p.s[k]; if (!/^([1-9]|[1-3]\d)$/.test(k) || !Array.isArray(a)) return; var v = a.slice(0, 5).map(Number);
    if (v.length === 5 && v.every(isFinite) && v[0] > 0 && v[0] <= 1000 && v[1] >= 0 && v[1] <= 5 && v[2] > 0 && v[3] >= 0 && v[4] > 0 && v[4] < now) s[k] = v;
  });
  if (!Object.keys(s).length) throw new Error('score');
  return { id: p.id, key: p.key, name: name, hero: String(p.hero || '').replace(/[^a-z]/g, '').slice(0, 20), s: s };
}
function tail_(name, id) { return Array.from(name).slice(0, 9).join('') + ' ' + id.slice(-2); } // ชื่อซ้ำ เติมท้ายให้ต่างกัน
function hash_(t) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function sum_(r) { return Object.keys(r.s).reduce(function (t, k) { return t + r.s[k][0]; }, 0); }
function sheet_() {
  var b = SpreadsheetApp.getActiveSpreadsheet(), s = b.getSheetByName('คะแนน'); if (s) return s;
  s = b.insertSheet('คะแนน'); s.getRange(1, 1, 1, HEAD.length).setValues([HEAD]); s.setFrozenRows(1); return s;
}
function read_() {
  var s = sheet_(), n = s.getLastRow() - 1; if (n < 1) return [];
  return s.getRange(2, 1, n, HEAD.length).getValues().map(function (v, i) { var o = {}; try { o = JSON.parse(v[7]); } catch (x) {} return { row: i + 2, id: String(v[0]), hash: String(v[1]), hide: v[2] === true || /^(true|x|1|ซ่อน)$/i.test(String(v[2]).trim()), name: String(v[3]), hero: String(v[4]), s: o }; });
}
// ส่งกลับเฉพาะคนที่ติด 10 อันดับ ของรวมหรือด่านใดด่านหนึ่ง
function board_(all) {
  var ok = all.filter(function (r) { return r.id && !r.hide; }), pick = {}, best = function (f) { ok.map(function (r) { return { r: r, v: f(r) }; }).filter(function (x) { return x.v; }).sort(function (a, b) { return b.v[0] - a.v[0] || a.v[3] - b.v[3] || a.v[4] - b.v[4]; }).slice(0, TOP).forEach(function (x) { pick[x.r.id] = x.r; }); }, lv = {};
  ok.forEach(function (r) { for (var k in r.s) lv[k] = 1; }); Object.keys(lv).forEach(function (k) { best(function (r) { return r.s[k]; }); });
  best(function (r) { var a = Object.keys(r.s).map(function (k) { return r.s[k]; }); return a.length && [sum_(r), 0, 0, a.reduce(function (t, x) { return t + x[3]; }, 0), Math.max.apply(null, a.map(function (x) { return x[4]; }))]; });
  return Object.keys(pick).map(function (k) { var r = pick[k]; return { id: r.id, name: r.name, hero: r.hero, s: r.s }; });
}
function say(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
