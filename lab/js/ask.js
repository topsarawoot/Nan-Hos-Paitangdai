import { understand } from './words.js';
import { speak, hush } from './speak.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), val = () => document.querySelector('input[name=e]:checked').value;
let map, g, start, wheel = false, on = null; const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
const info = id => { const n = g.nodes[id], path = Route.find(g, start, id, { wheel }), st = path && Route.steps(g, path); return { n, m: st ? Route.minutes(st, wheel ? map.wheel_mps : map.walk_mps) : null }; };
const rooms = () => map.nodes.filter(n => ['poi', 'entry'].includes(n.type) && n.id !== start).map(n => ({ id: n.id, name: n.name_th, floor: n.floor }));
const link = id => `../#${start}/${id}${wheel ? '/w' : ''}`;

function room(id, talk = true) {
  if (id === start) { $('ans').innerHTML = `<div class="room"><b>คุณอยู่ที่${esc(g.nodes[id].name_th)}แล้ว</b></div>`; if (talk) speak(`คุณอยู่ที่${g.nodes[id].name_th}แล้ว`); return; }
  const { n, m } = info(id), t = `ชั้น ${n.floor}${m ? ` เดินราว ${m} นาที` : ''}`; $('ans').innerHTML = `<div class="room"><div><b>${esc(n.name_th)}</b><span class="soft">${t}${wheel ? ' ทางที่ไม่มีบันได' : ''}</span></div><a class="go" href="${link(id)}">นำทางไปห้องนี้</a><button class="alt" data-more>ไม่ใช่ห้องนี้</button></div>`; if (talk) speak(`${n.name_th} อยู่${t} แตะนำทางได้เลย`);
}
function choose(ids, q) { const short = s => s.replace(/ ชั้น \d+$/, ''); $('ans').innerHTML = `<h2>${esc(q)}</h2>` + ids.map(id => { const { n, m } = info(id); return `<button class="pick" data-id="${id}">${esc(short(n.name_th))}<small>ชั้น ${n.floor}${m ? ` · ${m} นาที` : ''}</small></button>`; }).join(''); }
function urgent() { $('ans').innerHTML = '<div id="urgent" role="alert"><b>บอกเจ้าหน้าที่ใกล้ที่สุดทันที</b><p>เรียกคนข้าง ๆ ให้ช่วยได้เลย<br>ถ้าอยู่คนเดียว โทร <a href="tel:1669" style="color:inherit;font-weight:700">1669</a></p></div>'; speak('บอกเจ้าหน้าที่ใกล้ที่สุดทันที หรือโทร 1 6 6 9'); }
function answer(t) {
  const r = understand(t); wheel = r.wheel; $('heard').textContent = t ? `“${t}”` : 'ไม่ได้ยินเสียง ลองอีกครั้ง'; $('hint').hidden = true;
  if (r.kind === 'urgent') urgent(); else if (r.kind === 'go') room(r.ids[0]); else if (r.kind === 'ask') { choose(r.ids, 'หมายถึงที่ไหน'); speak('แตะเลือกที่ต้องการไป'); } else { choose(map.hot.filter(id => id !== start), 'ยังไม่รู้จักที่นี่ เลือกจากรายการได้'); if (t) speak('ยังไม่รู้จักที่นี่ เลือกจากรายการ หรือถามเจ้าหน้าที่ได้'); }
}

/* ---------- ฟังด้วยเบราว์เซอร์ ---------- */
let local = false; // true = เครื่องนี้ถอดเสียงไทยในเครื่องได้
async function check() { if (/Android/i.test(navigator.userAgent)) return priv(); /* บน Android คำสั่งถามนี้ทำให้การฟังเสียงล้มได้ */ try { local = await Rec?.available?.({ langs: ['th-TH'], processLocally: true }) === 'available'; } catch {} priv(); }
function listen() {
  if (!Rec) { $('hint').hidden = false; $('hint').textContent = 'เบราว์เซอร์นี้ฟังเสียงไม่ได้ พิมพ์ชื่อห้องด้านล่างแทนได้'; $('q').focus(); return; }
  const r = new Rec(); let txt = '', err = ''; r.lang = 'th-TH'; r.interimResults = true; r.maxAlternatives = 1; if (local) try { r.processLocally = true; } catch {}
  r.onresult = e => { txt = [...e.results].map(x => x[0].transcript).join(''); $('heard').textContent = txt; }; r.onerror = e => { err = e.error; };
  r.onend = () => { mic(false); on = null; if (err === 'not-allowed' || err === 'service-not-allowed') { $('heard').textContent = 'ยังไม่ได้อนุญาตไมโครโฟน'; $('hint').hidden = false; $('hint').textContent = 'อนุญาตไมโครโฟนให้เว็บนี้ หรือพิมพ์ชื่อห้องด้านล่าง'; } else if (err === 'network' || err === 'language-not-supported') { $('heard').textContent = 'ฟังเสียงไม่ได้ตอนนี้'; $('hint').hidden = false; $('hint').textContent = 'ต้องต่ออินเทอร์เน็ต หรือพิมพ์ชื่อห้องด้านล่าง'; } else answer(txt.trim()); };
  r.start(); on = { stop: () => r.stop() }; mic(true); $('heard').textContent = 'กำลังฟัง'; $('ans').replaceChildren();
}
/* ---------- คุยกับ Gemini Live ---------- */
async function live() {
  const key = $('key').value.trim(); if (!key) { $('opt').open = true; $('key').focus(); $('heard').textContent = 'ใส่คีย์ Gemini API ก่อน'; return; }
  mic(true); $('heard').textContent = 'กำลังเชื่อมต่อ'; $('ans').replaceChildren(); $('hint').hidden = true;
  try {
    const { talk } = await import('./live.js'), dev = location.hostname === 'localhost' && new URLSearchParams(location.search).get('ws');
    on = await talk({ key, rooms: rooms(), ...(dev ? { url: dev } : {}), onLevel: v => $('mic').style.setProperty('--v', v), onState: () => { $('heard').textContent = 'พูดได้เลย'; }, onHeard: t => { $('heard').textContent = `“${t}”`; if (understand(t).kind === 'urgent') urgent(); }, onSaid: t => { $('hint').hidden = false; $('hint').textContent = t; },
      onTool: (name, a) => { if (name === 'call_staff') { urgent(); return 'แสดงหน้าฉุกเฉินแล้ว'; } if (name === 'show_room' && g.nodes[a.room_id]) { wheel = !!a.wheelchair; room(a.room_id, false); return `แสดง${g.nodes[a.room_id].name_th}แล้ว ให้บอกผู้ใช้แตะนำทาง`; } return 'ไม่มีห้องนี้'; },
      onEnd: why => { mic(false); on = null; if (why === 'key') $('heard').textContent = 'เชื่อมต่อไม่ได้ ตรวจคีย์ Gemini API'; else if (why !== 'done') $('heard').textContent = 'การเชื่อมต่อหลุด แตะเพื่อเริ่มใหม่'; } });
  } catch (e) { mic(false); on = null; $('heard').textContent = e?.name === 'NotAllowedError' ? 'ยังไม่ได้อนุญาตไมโครโฟน' : 'เปิดไมโครโฟนไม่สำเร็จ'; }
}
const mic = v => { $('mic').setAttribute('aria-pressed', v); $('mic').setAttribute('aria-label', v ? 'แตะเพื่อหยุดฟัง' : 'แตะแล้วพูด'); };
function priv() { const e = val(); $('keyRow').hidden = e !== 'live'; $('webNote').textContent = local ? 'ถอดเสียงในเครื่องนี้ ไม่ส่งออก' : 'ฟรี ไม่ต้องตั้งค่า'; $('priv').textContent = e === 'live' ? 'เสียงที่พูดถูกส่งไปประมวลผลที่ Google' : local ? 'เสียงถอดเป็นข้อความในเครื่องนี้ และจับคู่ห้องในเครื่อง' : 'เบราว์เซอร์อาจส่งเสียงไปถอดข้อความที่ Google หรือ Apple ส่วนการจับคู่ห้องทำในเครื่อง ถ้าพิมพ์แทน จะไม่มีข้อมูลออกจากเครื่อง'; }
$('mic').onclick = () => { hush(); if (on) return on.stop(); val() === 'live' ? live() : listen(); };
$('f').onsubmit = e => { e.preventDefault(); hush(); $('q').blur(); answer($('q').value.trim()); };
$('ans').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) room(b.dataset.id); else choose(map.hot.filter(id => id !== start), 'เลือกที่จะไป'); };
document.querySelectorAll('input[name=e]').forEach(r => { r.onchange = () => { on?.stop(); priv(); }; }); addEventListener('pagehide', () => { on?.stop(); hush(); });
(async () => { map = await (await fetch('demo-map.json')).json(); g = Route.index(map); const h = decodeURIComponent(location.hash.slice(1)).split('/')[0]; start = g.nodes[h] ? h : map.default_start; await check(); })().catch(() => { $('heard').textContent = 'โหลดแผนที่ไม่สำเร็จ ลองเปิดหน้าใหม่'; });
window.lab = { answer, info };
