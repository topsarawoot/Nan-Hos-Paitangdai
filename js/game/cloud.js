// ตารางคะแนนกลาง: ทุกเครื่องเห็นหอเกียรติยศเดียวกัน
// ส่งแค่ชื่อเล่น ตัวละคร และคะแนน ไม่ส่งรหัส 4 ตัว ไม่มีเน็ตก็เล่นได้ แล้วส่งให้เองทีหลัง
const GameCloud = (() => {
  // ที่อยู่ตารางกลางบน Google Sheet (วิธีตั้งอยู่ใน draft/scoreboard/README.md) เว้นว่างไว้ = เก็บในเครื่องอย่างเดียว ที่อยู่นี้ไม่ใช่รหัสลับ
  let URL_ = '';
  const KEY = 'game.board.v1', num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
  let rows = [], mode = 'none', state = 'none', store = null, hear = () => {}, busy = false, again = false, last = 0, started = null, list = () => [], keep = () => {};
  try { const c = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(c)) rows = c.map(tidy).filter(Boolean); } catch {}

  // ข้อมูลจากเครื่องอื่นเชื่อไม่ได้ ตรวจทุกช่องก่อนใช้
  function tidy(r) {
    if (!r || typeof r.id !== 'string' || typeof r.name !== 'string') return null; const scores = {}, name = [...r.name.replace(/\s+/g, ' ').trim()].slice(0, 12).join(''); if (!name) return null;
    for (const [k, a] of Object.entries(r.s || {})) if (/^\d{1,2}$/.test(k) && Array.isArray(a) && num(a[0], 0, 1000)) scores[k] = { score: Math.round(num(a[0], 0, 1000)), stars: Math.round(num(a[1], 0, 3)), t: num(a[2], 0, 1e5), think: num(a[3], 0, 1e6), at: num(a[4], 0, 1e14) };
    return Object.keys(scores).length ? { id: r.id.slice(0, 40), name, hero: String(r.hero || '').slice(0, 20), scores, s: r.s } : null;
  }
  const take = a => { rows = a.map(tidy).filter(Boolean); last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(rows.map(({ id, name, hero, s }) => ({ id, name, hero, s })))); } catch {} };
  const set = s => { state = s; hear(); };
  const pack = p => { const s = {}; for (const [k, r] of Object.entries(p.scores)) if (r.score) s[k] = [r.score, r.stars, Math.round(r.t * 10) / 10, Math.round(r.think * 10) / 10, r.at]; return { id: p.id, name: p.name, hero: p.hero, s }; };
  const mark = o => { let h = 5381; for (const c of JSON.stringify(o)) h = Math.imul(h, 33) ^ c.charCodeAt(0); return (h >>> 0).toString(36); };
  const waiting = () => list().filter(p => { const o = pack(p); return Object.keys(o.s).length && p.sent !== mark(o); });

  async function call(body) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000);
    try { const r = await fetch(URL_, body ? { method: 'POST', body: JSON.stringify(body), signal: stop.signal, credentials: 'omit' } : { signal: stop.signal, credentials: 'omit', cache: 'no-store' }), j = await r.json(); if (!j.ok) throw Object.assign(new Error(j.error || 'no'), { said: true }); return j.rows; } finally { clearTimeout(t); }
  }
  async function send(p) {
    const o = pack(p), m = mark(o);
    if (mode === 'web') { if (!p.key) { p.key = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); keep(); } take(await call({ ...o, key: p.key })); } else await store.doc('scores/' + p.id).set(o);
    p.sent = m; keep();
  }
  // ส่งคะแนนที่ค้าง แล้วดึงตารางล่าสุด
  async function sync(force) {
    if (mode === 'none') return; if (busy) { again = true; return; } busy = true;
    try {
      const q = waiting(); let refused = false, met = false;
      for (const p of q) try { await send(p); met = true; } catch (e) { if (e?.said || e?.code === 'invalid_argument') refused = true; else throw e; }
      if (mode === 'web' && !met && (force || refused || state !== 'ok' || Date.now() - last > 20000)) { take(await call()); met = true; }
      if (refused) set('read'); else if (met) set('ok');
    } catch { set('off'); }
    busy = false; if (again) { again = false; sync(); }
  }
  // เปิดเกม: หาว่าใช้ตารางกลางแบบไหนได้
  function start(o) {
    list = o.players; keep = o.save; hear = o.change; if (started) { sync(); return started; }
    return started = (async () => {
      if (window.claude?.use) { // ลิงก์ร่างใช้ที่เก็บของลิงก์เอง
        mode = 'wait'; state = 'wait'; store = await Promise.resolve(window.claude.use('db')).catch(() => null); if (!store) { mode = 'none'; return set('none'); } mode = 'link';
        const slow = setTimeout(() => state === 'wait' && set('off'), 10000);
        store.collection('scores').onSnapshot(q => { if (q.metadata.fromCache && q.empty) return; take(q.docs.map(d => ({ ...d.data(), id: d.id }))); if (!q.metadata.fromCache) { clearTimeout(slow); if (state !== 'read') state = 'ok'; } hear(); }, () => { clearTimeout(slow); set('off'); });
      } else if (URL_) { mode = 'web'; state = 'wait'; } else return;
      addEventListener('online', () => sync(true)); await sync(true);
    })();
  }
  return { start, sync, tidy, get rows() { return rows; }, get state() { return state; }, get on() { return mode !== 'none'; }, set url(u) { URL_ = u; } };
})();
