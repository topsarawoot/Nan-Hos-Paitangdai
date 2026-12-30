// โหมดเจ้าหน้าที่: เลือกที่ที่คนไข้จะไป แล้วโชว์ QR ให้คนไข้สแกนด้วยมือถือของตัวเอง ไม่ต้องเข้าสู่ระบบ
// ใน QR มีแค่รหัสปลายทางกับวิธีเดินทาง ไม่มีและไม่มีช่องให้ใส่ข้อมูลคนไข้ คนไข้บอกจุดเริ่มเองหลังสแกน รายการที่โชว์ล่าสุดเก็บในเครื่องนี้เท่านั้น
const Desk = (() => {
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), A = () => window.app, KEY = 'desk';
  const SITE = 'https://topsarawoot.github.io/Nan-Hos-WhichWay/'; // ใช้เมื่อเปิดในหน้าทดลองที่ลิงก์ของตัวเองเปิดจากเครื่องอื่นไม่ได้
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let D = load(), dest = null, wheel = false, tab = '', lock = null;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} };
  const map = () => A().map, node = id => id && A().node(id), ok = id => { const k = id && map().resolve(id); return node(k) && !node(k).gone ? k : null; };
  const places = () => map().nodes.filter(n => ['poi', 'entry'].includes(n.type) && !n.hub && !n.gone);

  /* ---------- หน้าเลือกปลายทาง ---------- */
  const row = n => `<button data-qr="${n.id}">${A().ic(n.icon || n.type)}<b>${esc(A().tie(A().nm(n)))}</b><small>${esc(A().tie(A().full(n)))}</small></button>`;
  function list() {
    const q = $('dkQ').value.trim(); let l;
    $('dkClear').hidden = !q; $('dkTabs').hidden = !!q;
    if (q) l = (window.roomSearch?.match(q, true).ids || []).map(node).filter(n => n && !n.gone);
    else if (tab) l = places().filter(n => n.building === tab).sort((a, b) => (a.up || a.floor) - (b.up || b.floor));
    else l = [...new Set([...(D.last || []).map(ok), ...map().hot])].map(node).filter(n => n && !n.gone).slice(0, 12);
    $('dkList').innerHTML = l.length ? l.map(row).join('') : `<p class="say">${L('ไม่พบสถานที่นี้ ลองพิมพ์คำอื่น', 'Nothing found. Try another word.')}</p>`;
  }
  function tabs() {
    const B = map().buildings.filter(b => !b.hidden && !b.future && places().some(n => n.building === b.id)); if (tab && !B.some(b => b.id === tab)) tab = '';
    $('dkTabs').innerHTML = `<button data-tab="" aria-pressed="${!tab}">${L('ใช้บ่อย', 'Common')}</button>` + B.map(b => `<button data-tab="${b.id}" aria-pressed="${tab === b.id}">${esc(A().sh(b))}</button>`).join('');
  }
  function open() {
    Moves.fresh(); D = load(); D.on = true; delete D.at; save();
    $('dkQ').value = ''; tabs(); list(); free(); A().show('desk'); $('dkBody').scrollTop = 0;
  }
  function leave() { D.on = false; save(); free(); A().home(); }

  /* ---------- หน้า QR ---------- */
  function link() {
    const base = map().site_url || (window.claude || !/^https?:/.test(location.protocol) ? SITE : location.href.split(/[?#]/)[0]);
    return `${base}?openExternalBrowser=1#/${dest}${wheel ? '/w' : ''}`; // openExternalBrowser ให้ LINE เปิดในเบราว์เซอร์จริง กล้องจะได้ใช้ได้
  }
  function code(text) {
    const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), m = 4; let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n + m * 2} ${n + m * 2}" role="img" aria-label="${L('QR ไป', 'QR to ')}${esc(A().nm(node(dest)))}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + m * 2}v${n + m * 2}H0z"/><path d="${d}" fill="#1d0c24"/></svg>`;
  }
  function draw() {
    const n = node(dest);
    $('psName').textContent = A().tie(A().nm(n)); $('psPlace').textContent = A().full(n) + (n.room_th ? ` ${L(n.room_th, n.room_en || n.room_th)}` : '').replace(/ น\./g, '\u00a0น.');
    $('psCode').innerHTML = code(link());
    const why = [A().shutNow(n), n.soon ? L(`ตั้งแต่ ${Moves.show(n.soon.on)} ย้ายที่ เช็กวันนัดก่อน`, `Moves on ${Moves.show(n.soon.on)}. Check the appointment date.`) : '', map().draft ? L('ฉบับร่าง สแกนได้จริงเมื่อแผนที่นี้ขึ้นเว็บแล้ว', 'Draft. The QR works once this map is on the website.') : ''].filter(Boolean);
    $('psNote').hidden = !why.length; $('psNote').innerHTML = why.map(t => `<span>${esc(t)}</span>`).join('');
    $('psWalk').innerHTML = A().ic('walk') + L('เดินปกติ', 'Walking'); $('psWheel').innerHTML = A().ic('wheel') + L('รถเข็น', 'Wheelchair'); $('psWalk').setAttribute('aria-pressed', !wheel); $('psWheel').setAttribute('aria-pressed', wheel);
  }
  function pass(id) { dest = id; wheel = false; D.last = [id, ...(D.last || []).filter(x => x !== id)].slice(0, 6); save(); draw(); A().show('pass'); $('pass').scrollTop = 0; stay(); }
  // จอไม่ดับระหว่างคนไข้กำลังสแกน
  async function stay() { free(); try { const l = await navigator.wakeLock?.request('screen'); if (A().S.view === 'pass') lock = l; else l?.release(); } catch {} }
  function free() { lock?.release?.().catch(() => {}); lock = null; }

  $('openDesk').onclick = open; $('dkExit').onclick = leave; $('psBack').onclick = $('psNext').onclick = () => { free(); $('dkQ').value = ''; list(); A().show('desk'); };
  $('dkTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; tabs(); list(); $('dkBody').scrollTop = 0; $('dkTabs').querySelector('[aria-pressed=true]').scrollIntoView({ inline: 'center', block: 'nearest' }); };
  $('dkList').onclick = e => { const b = e.target.closest('[data-qr]'); if (b) pass(b.dataset.qr); };
  $('dkQ').addEventListener('input', list); $('dkFind').onsubmit = e => { e.preventDefault(); $('dkQ').blur(); }; $('dkClear').onclick = () => { $('dkQ').value = ''; list(); $('dkQ').focus(); };
  $('psWalk').onclick = () => { wheel = false; draw(); }; $('psWheel').onclick = () => { wheel = true; draw(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && A().S.view === 'pass') stay(); });
  return { open, get on() { return !!load().on; }, get link() { return link(); } };
})();
