// หาจุดที่ยืนด้วย GPS: ใช้บอก "แถวไหน" เท่านั้น GPS มือถือคลาดได้หลายเมตรและบอกชั้นไม่ได้ จึงให้ผู้ใช้แตะยืนยันจุดเองเสมอ
// พิกัดใช้ในเครื่องนี้ครั้งเดียว ไม่บันทึก ไม่ส่งออก ค่าแปลงพิกัดอยู่ใน map.json ช่อง geo (วัดจากหน้างาน draft/geo.json)
const Gps = (() => {
  const GOOD = 12, WAIT = 9000, FAR = 120; // เมตรที่ถือว่าแม่นพอ, รอได้นานสุด, ไกลกว่านี้ถือว่าอยู่นอกโรงพยาบาล
  const A = () => window.app, geo = () => A()?.map?.geo;
  let stop = null;
  const toMap = (g, lat, lon) => { const e = (lon - g.lon0) * g.kx, n = (lat - g.lat0) * g.ky, b = g.bearing * Math.PI / 180; return { x: e * Math.cos(b) - n * Math.sin(b), y: -e * Math.sin(b) - n * Math.cos(b) }; };
  // ลองเก็บหลายครั้งในเวลาไม่กี่วินาที ใช้ครั้งที่แม่นที่สุด
  function find(tell) {
    cancel(); return new Promise((ok, no) => {
      const g = geo(); if (!g || !isSecureContext || !navigator.geolocation) return no('none'); let best = null, id = null, done = false;
      const end = why => { if (done) return; done = true; clearTimeout(t); if (id != null) navigator.geolocation.clearWatch(id); stop = null; best ? ok(best) : no(why); }, t = setTimeout(() => end('slow'), WAIT); stop = () => { best = null; end('stop'); };
      try { id = navigator.geolocation.watchPosition(p => { const c = p.coords; if (done || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return; const acc = Math.max(3, c.accuracy || 99); if (!best || acc < best.acc) { best = { ...toMap(g, c.latitude, c.longitude), acc }; tell?.(best); } if (best.acc <= GOOD) end(); }, e => { if (e.code === 1) { best = null; end('denied'); } else if (e.code === 2 && !best) end('lost'); }, { enableHighAccuracy: true, maximumAge: 0, timeout: WAIT }); if (done) navigator.geolocation.clearWatch(id); } catch { end('none'); }
    });
  }
  const cancel = () => stop?.();
  // จุดชั้น 1 ที่ใกล้ที่สุด ประตูและจุดที่มีป้ายมาก่อน เพราะ GPS ใช้ได้ดีเฉพาะกลางแจ้ง
  function near(p, k = 3) {
    const M = A().map, seen = new Set(), all = M.nodes.filter(n => n.x != null && n.floor === 1 && !(n.up > 1) && !n.at && !n.gone && (n.type === 'entry' || n.type === 'poi' || n.qr) && !['lift', 'stairs'].includes(n.type)).map(n => ({ n, d: Math.hypot(n.x - p.x, n.y - p.y) })).sort((a, b) => a.d - (a.n.type === 'entry' ? 5 : a.n.qr ? 2 : 0) - b.d + (b.n.type === 'entry' ? 5 : b.n.qr ? 2 : 0));
    const list = all.filter(({ n }) => { const t = A().sh(n); return !seen.has(t) && seen.add(t); }).slice(0, k); return { list, far: Math.min(...all.map(q => q.d)), out: Math.min(...all.map(q => q.d)) > FAR };
  }
  return { find, cancel, near, toMap, get on() { return !!geo(); } };
})();
window.Gps = Gps;
