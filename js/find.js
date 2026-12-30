// ค้นหาห้อง: พิมพ์หรือพูด จับคู่ชื่อในเครื่อง ไม่เก็บและไม่ส่งข้อความไปที่ไหน
// เสียงถอดเป็นข้อความด้วยระบบของเบราว์เซอร์ ถ้าเครื่องถอดเองได้จะไม่ส่งออก
import { understand, WORDS, clean } from './words.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), Rec = window.SpeechRecognition || window.webkitSpeechRecognition, TEL = '054-719000';
const call = `<a class="alt" href="tel:${TEL.replace(/\D/g, '')}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/></svg>${L('โทรถามประชาสัมพันธ์', 'Call information')} <b>${TEL}</b></a>`;

// ห้องที่ตรงกับคำค้น: ห้องที่เข้าใจจากประโยคมาก่อน ตามด้วยชื่อหรือคำเรียกที่มีคำนั้นอยู่
function match(text) {
  const q = clean(text), r = understand(text), ids = [...r.ids]; if (r.kind === 'urgent' || !q) return { ...r, ids };
  // เรียงตามความตรง: 0 ชื่อห้อง, 1 ขึ้นต้นหรือลงท้ายคำเรียก, 2 อยู่กลางคำเรียก (คำสั้นไม่นับ กัน "ยา" ไปเจอ "พยาบาล")
  const rank = n => Math.min(...[n.name_th, n.short_th, n.name_en || ''].map(w => { const c = clean(w); return q.length < 2 || /^[a-z0-9]{2}$/.test(q) ? (c.startsWith(q) ? 0 : 9) : c.includes(q) ? 0 : 9; }), ...(WORDS[n.id] || []).map(w => { const c = clean(w); return c.startsWith(q) || q.length > 1 && c.endsWith(q) ? 1 : q.length > 2 && c.includes(q) ? 2 : 9; }));
  ids.push(...app.map.nodes.filter(n => ['poi', 'entry'].includes(n.type) && !ids.includes(n.id)).map(n => [rank(n), n.id]).filter(x => x[0] < 9).sort((x, y) => x[0] - y[0]).map(x => x[1]));
  return { ...r, ids };
}
function show(text, said) {
  const t = text.trim(), on = !!t; $('home').classList.toggle('finding', on); $('found').hidden = !on; $('qClear').hidden = !on; if (!on) { $('found').replaceChildren(); return null; }
  const r = match(t); if (r.wheel && said && !app.S.wheel) { app.S.wheel = true; for (const [id, v] of [['mWalk', false], ['mWheel', true]]) $(id).setAttribute('aria-pressed', v); }
  if (r.kind === 'urgent') $('found').innerHTML = `<div id="urgent" role="alert"><b>${L('บอกเจ้าหน้าที่ใกล้ที่สุดทันที', 'Tell the nearest staff member now')}</b><p>${L('เรียกคนข้าง ๆ ให้ช่วยได้เลย<br>ถ้าอยู่คนเดียว โทร', 'Ask anyone beside you for help.<br>If you are alone, call')} <a href="tel:1669">1669</a></p></div>`;
  else {
    const here = app.S.known && r.ids.includes(app.S.start), ids = r.ids.filter(id => !here || id !== app.S.start);
    $('found').innerHTML = (r.wheel && app.S.wheel && ids.length ? `<p class="say">${L('เลือกทางที่ไม่มีบันไดให้แล้ว', 'Showing routes with no stairs')}</p>` : '') + (here ? `<p class="say">${L('คุณอยู่ที่', 'You are already at ')}${esc(Lang.name(app.node(app.S.start)))}${L('แล้ว', '')}</p>` : '') + (ids.length ? ids.map(app.room).join('') : here ? '' : `<p class="say">${L('ไม่พบห้องนี้ ลองคำอื่น หรือโทรถาม', 'No room found. Try another word, or call us.')}</p>${call}`);
  }
  return r;
}
const q = $('q'); q.addEventListener('input', () => show(q.value));
q.addEventListener('focus', () => { $('home').scrollTo({ top: $('pick').offsetTop - 12, behavior: 'smooth' }); });
$('fFind').addEventListener('submit', e => { e.preventDefault(); q.blur(); show(q.value); });
$('qClear').addEventListener('click', () => { q.value = ''; show(''); q.focus(); });

/* ---------- พูดชื่อห้อง ---------- */
let on = null; $('bMic').hidden = !Rec;
const say = (t, note) => { $('micSay').textContent = t; if (note != null) $('micNote').textContent = note; };
const fail = t => { $('dMic').classList.remove('hear'); say(t, L('พิมพ์ชื่อห้องแทนได้', 'You can type the room name instead.')); $('micAgain').hidden = false; };
async function listen() {
  speechSynthesis?.cancel(); $('micAgain').hidden = true; if (!$('dMic').open) $('dMic').showModal(); $('dMic').classList.add('hear');
  const lang = L('th-TH', 'en-US'), r = new Rec(); let text = '', err = '', local = false; on = r;
  say(L('พูดชื่อห้องได้เลย', 'Say the room name'), L('เบราว์เซอร์อาจส่งเสียงให้ Google หรือ Apple ถอดเป็นข้อความ แอปนี้ไม่เก็บเสียง', 'Your browser may send the sound to Google or Apple to turn it into text. This app keeps no recording.'));
  r.lang = lang; r.interimResults = true; r.maxAlternatives = 1;
  try { local = await Promise.race([Rec.available?.({ langs: [lang], processLocally: true }), new Promise(k => setTimeout(k, 400))]) === 'available'; if (local) { r.processLocally = true; $('micNote').textContent = L('ถอดเสียงในเครื่องนี้ ไม่ส่งออก', 'Turned into text on this phone. Nothing is sent out.'); } } catch {}
  if (on !== r) return; // ปิดไปแล้วระหว่างรอ
  r.onresult = e => { text = [...e.results].map(x => x[0].transcript).join(''); say(text); }; r.onerror = e => { err = e.error; };
  r.onend = () => {
    if (on !== r) return; on = null;
    if (/not-allowed|service-not-allowed/.test(err)) return fail(L('ยังไม่ได้อนุญาตไมโครโฟน', 'The microphone is not allowed yet'));
    if (/network|language-not-supported/.test(err)) return fail(L('ฟังเสียงไม่ได้ตอนนี้ ต้องต่ออินเทอร์เน็ต', 'Voice needs the internet right now'));
    if (!text.trim()) return fail(L('ไม่ได้ยินเสียง ลองพูดอีกครั้ง', 'I did not hear anything. Try again.'));
    $('dMic').close(); q.value = text.trim(); const m = show(q.value, true); $('home').scrollTo({ top: $('pick').offsetTop - 12 });
    if (m?.kind === 'urgent') app.speak(L('บอกเจ้าหน้าที่ใกล้ที่สุดทันที หรือโทร 1 6 6 9', 'Tell the nearest staff member now, or call 1 6 6 9')); else if (m?.ids.length) app.speak(m.ids.length === 1 ? L(`${app.node(m.ids[0]).name_th} แตะเพื่อไปได้เลย`, `${Lang.name(app.node(m.ids[0]))}. Tap to go.`) : L('แตะเลือกห้องที่ต้องการไป', 'Tap the room you want'));
  };
  try { r.start(); } catch { fail(L('ฟังเสียงไม่ได้ตอนนี้', 'Voice is not available right now')); }
}
$('bMic').addEventListener('click', listen); $('micAgain').addEventListener('click', listen);
$('dMic').addEventListener('close', () => { const r = on; on = null; $('dMic').classList.remove('hear'); try { r?.abort(); } catch {} });
window.roomSearch = { reset() { q.value = ''; show(''); }, match };
