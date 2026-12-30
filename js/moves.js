// การย้ายห้องตามวันที่: ป้าย QR ผูกกับ "จุดในตึก" ไม่ผูกกับคลินิก ป้ายจึงติดครั้งเดียว
// ใน map.json  events = วันย้าย (แก้วันเดียว ทุกห้องในรอบนั้นเลื่อนตาม)  when = ช่วงที่ห้องเปิดอยู่จุดนี้ [[ตั้งแต่, จนถึง]] อ้างชื่อรอบ
// svc = ชื่อบริการเดียวกันข้ามที่ตั้ง  at = ห้องนี้อยู่ที่จุดไหน  shut = ช่วงที่ทางเดินปิด  ok = ยืนยันแล้ว ถ้ายังไม่ยืนยัน แอปใช้ที่เดิมต่อ
const Moves = (() => {
  const iso = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d), today = () => iso(new Date()), SOON = 45, FRESH = 60;
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  let raw = null, sel = null; // sel = วันที่ที่ผู้ดูแลเลือกดูล่วงหน้า (null = วันนี้จริง)

  function apply(src, day, all) {
    const ev = Object.fromEntries((src.events || []).map(e => [e.id, e])), date = k => { const e = ev[k]; return e?.on && (all || e.ok) ? e.on : null; };
    // คืนช่วงที่ครอบวันนี้ ถ้าไม่มีคืน null
    const hit = w => w.find(([a, b]) => (a == null || date(a) && date(a) <= day) && (b == null || !date(b) || day < date(b)));
    const place = Object.fromEntries(src.nodes.filter(n => !n.at).map(n => [n.id, n])), full = n => n.at ? (p => ({ ...n, building: p.building, floor: p.floor, x: p.x, y: p.y, door_heading: p.door_heading, mark: p.mark, lobby: p.lobby, type: 'poi' }))(place[n.at]) : { ...n };
    const nodes = [], gone = [];
    for (const n of src.nodes) {
      const w = n.when ? hit(n.when) : [null, null], c = full(n);
      if (!w) { const past = n.when.map(x => date(x[1])).filter(d => d && d <= day).sort().pop(); if (past) gone.push({ ...c, since: past }); if (!n.at) nodes.push({ ...c, type: 'junction', gone: past || true, say: null, next: null, door_heading: undefined }); continue; }
      if (w[0] && gap(date(w[0]), day) <= FRESH) c.fresh = date(w[0]);
      const end = w[1] && date(w[1]); if (end && gap(day, end) <= SOON) { const to = src.nodes.find(m => m.svc === n.svc && m.id !== n.id && m.when?.some(x => x[0] === w[1])); c.soon = { on: end, to: to ? full(to) : null }; }
      nodes.push(c);
    }
    const live = nodes.filter(n => !n.gone), byId = Object.fromEntries(live.map(n => [n.id, n])), old = Object.fromEntries(src.nodes.map(n => [n.id, n]));
    const resolve = id => byId[id] ? id : old[id]?.svc ? live.find(m => m.svc === old[id].svc)?.id || null : null;
    for (const n of nodes) { if (n.gone) n.to = resolve(n.id); if (n.next) n.next = [...new Set(n.next.map(resolve).filter(Boolean))]; }
    const edges = src.edges.map(e => e.shut && hit(e.shut) ? { ...e, closed: true, leave: true } : e);
    return { ...src, nodes, edges, hot: [...new Set(src.hot.map(resolve).filter(Boolean))], ask: src.ask?.map(([w, ids]) => [w, [...new Set(ids.map(resolve).filter(Boolean))]]), resolve, day, preview: all, lost: Object.fromEntries(gone.filter(n => n.svc && !resolve(n.id)).map(n => [n.id, n])) };
  }
  const show = d => new Date(d + 'T12:00:00+07:00').toLocaleDateString(Lang.en ? 'en-GB' : 'th-TH-u-ca-buddhist', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric' });
  const view = () => sel ? apply(raw, sel, true) : apply(raw, today(), false);

  /* ---------- หน้าตารางย้ายสำหรับผู้ดูแล: แก้วัน ยืนยัน ดูล่วงหน้า บันทึกไฟล์ ---------- */
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const where = n => { const p = n.at ? raw.nodes.find(x => x.id === n.at) : n, b = raw.buildings.find(x => x.id === p.building); return `${L(b.short_th, b.short_en)} ${L('ชั้น', 'Floor')}\u00a0${n.up || p.floor}${n.room_th ? ` ${L(n.room_th, n.room_en || n.room_th)}` : ''}`; };
  function rows(e) { // ห้องที่ย้ายออกในรอบนี้ และที่ใหม่
    return raw.nodes.filter(n => n.when?.some(w => w[1] === e.id) && n.svc && !n.shut_only).map(n => ({ n, to: raw.nodes.find(m => m.svc === n.svc && m.id !== n.id && m.when?.some(w => w[0] === e.id)) }));
  }
  function draw() {
    const list = raw.events.filter(e => rows(e).length || e.on);
    const lack = list.filter(e => e.on).flatMap(e => rows(e).filter(x => !x.to).map(x => Lang.name(x.n))), wait = list.filter(e => e.on && !e.ok).length;
    $('mvList').innerHTML = `<article class="mv sum"><h3>${lack.length || wait ? L('ก่อนย้ายต้องเคาะ', 'To settle before the move') : L('พร้อมย้ายแล้ว', 'Ready to move')}</h3><ul>${wait ? `<li class="miss"><b>${L(`ยืนยันวัน ${wait} รอบ`, `Confirm ${wait} dates`)}</b></li>` : ''}${lack.length ? `<li class="miss"><b>${L('ระบุที่ใหม่ของ', 'Set a new place for ')}${esc(lack.join(L(' และ', ' and ')))}</b></li>` : ''}</ul></article>` + list.map(e => {
      const r = rows(e), miss = r.filter(x => !x.to), signs = new Set(r.filter(x => x.to).map(x => x.to.at || x.to.id)), shut = raw.edges.filter(x => x.shut?.some(w => w[0] === e.id)).length;
      return `<article class="mv" data-e="${e.id}"><h3>${esc(L(e.name_th, e.name_en))}</h3><label><span>${L('วันย้าย', 'Date')}<small>${e.on ? show(e.on) : L('ยังไม่กำหนด', 'Not set')}</small></span><input type="date" value="${e.on || ''}" data-date="${e.id}"></label>
        <ul>${r.map(({ n, to }) => `<li class="${to ? '' : 'miss'}"><b>${esc(Lang.name(n))}</b><span>${esc(where(n))}</span><span>${to ? `${L('ไป', 'to')} ${esc(where(to))}` : L('ยังไม่มีที่ใหม่ ต้องระบุก่อนย้าย', 'No new place yet')}</span></li>`).join('')}</ul>
        ${shut ? `<p>${L('ปิดทางเดินในสิริเวชรักษ์ ชั้น 1 วันเดียวกัน เหลือโถงลิฟต์ไว้', 'Floor 1 corridors close the same day. The lift lobby stays open.')}</p>` : ''}${signs.size ? `<p>${L(`ป้าย QR ที่ต้องพร้อมก่อนวันนี้ ${signs.size} จุด`, `${signs.size} QR signs must be up before this date`)}</p>` : ''}${e.note_th ? `<p class="warn">${esc(L(e.note_th, e.note_en || e.note_th))}</p>` : ''}
        <button class="sw" role="switch" aria-checked="${!!e.ok}" data-ok="${e.id}" ${e.on ? '' : 'disabled'}><span>${L('ยืนยันแล้ว', 'Confirmed')}<small>${e.ok ? L('ถึงวันนี้แอปเปลี่ยนเอง', 'The app switches by itself') : L('ยังไม่ยืนยัน แอปใช้ที่เดิม', 'Not confirmed. The app keeps the old place')}</small></span></button>
        ${e.on ? `<button class="alt" data-see="${e.on}">${L('ดูแผนที่ของวันนั้น', 'See the map on that day')}</button>` : ''}${miss.length && e.ok ? `<p class="warn">${L(`ยืนยันแล้ว แต่ยังขาดที่ใหม่ ${miss.length} จุด คนไข้จะเห็นข้อความให้โทรถาม`, `${miss.length} places still missing. Patients will be told to call.`)}</p>` : ''}</article>`;
    }).join('');
  }
  function open() { draw(); $('mvSay').textContent = L('แก้วันแล้วกดบันทึก ได้ไฟล์ map.json ไปวางแทนไฟล์เดิม ป้าย QR ใช้ของเดิมทั้งหมด', 'Change a date, save, then replace map.json. All QR signs stay the same.'); window.app.show('moves'); $('moves').scrollTop = 0; }
  async function save() {
    const data = JSON.stringify(raw, null, 1), name = 'map.json';
    try { const d = window.claude?.use ? await claude.use('downloads') : null; if (d) await d.save({ filename: name, data }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } $('mvSay').textContent = L('บันทึกแล้ว ส่งไฟล์นี้ให้ผู้ดูแลเว็บวางแทน map.json เดิม', 'Saved. Replace map.json on the site with this file.'); }
    catch { $('mvSay').textContent = L('ยังไม่ได้บันทึก ลองกดอีกครั้ง', 'Not saved. Try again.'); }
  }
  function start(src, use) {
    raw = src; api.use = use; const bar = $('dayBar'); if (!raw.events?.length) { bar.hidden = true; return; }
    const pick = d => { sel = d; use(); chips(); };
    function chips() { bar.hidden = !raw.draft; const days = [...new Set(raw.events.map(e => e.on).filter(Boolean))].sort(); $('dayPick').innerHTML = [`<button data-day="" aria-pressed="${!sel}">${L('วันนี้', 'Today')}</button>`, ...days.map(d => `<button data-day="${d}" aria-pressed="${sel === d}">${show(d).replace(/ \S+$/, '')}</button>`)].join(''); }
    api.chips = chips; chips(); $('dayPick').onclick = e => { const b = e.target.closest('[data-day]'); if (b) pick(b.dataset.day || null); };
    $('openMoves').onclick = open; $('mvBack').onclick = () => { use(); chips(); }; $('mvSave').onclick = save;
    $('mvList').addEventListener('change', e => { const k = e.target.dataset.date; if (!k) return; const v = raw.events.find(x => x.id === k); v.on = e.target.value || null; if (!v.on) v.ok = false; draw(); });
    $('mvList').addEventListener('click', e => { const ok = e.target.closest('[data-ok]'), see = e.target.closest('[data-see]'); if (ok) { const v = raw.events.find(x => x.id === ok.dataset.ok); v.ok = !v.ok; draw(); } else if (see) pick(see.dataset.see); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !sel && window.app.map.day !== today() && /^(home|desk|pass)$/.test(window.app.S.view)) use(); }); // เปิดค้างข้ามคืน
  }
  const api = { fresh() { if (raw && !sel && window.app.map.day && window.app.map.day !== today()) api.use?.(); }, apply, start, view, show, open, today, chips() {}, get day() { return sel; } };
  return api;
})();
if (typeof module !== 'undefined') module.exports = Moves;
