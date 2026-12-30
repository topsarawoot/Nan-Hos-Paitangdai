// ค้นหาห้อง: พิมพ์หรือพูด จับคู่ชื่อในเครื่อง ไม่เก็บและไม่ส่งข้อความไปที่ไหน
// เสียงถอดเป็นข้อความด้วยระบบของเบราว์เซอร์หรือของเครื่อง แอปนี้ไม่เก็บเสียง
import { understand, WORDS, clean, learn } from './words.js';
const $ = id => document.getElementById(id), Rec = window.SpeechRecognition || window.webkitSpeechRecognition, TEL = '054-719000';
const call = `<a class="alt" href="tel:${TEL.replace(/\D/g, '')}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/></svg>${L('โทรถามประชาสัมพันธ์', 'Call information')} <b>${TEL}</b></a>`;

// ห้องที่ตรงกับคำค้น: ห้องที่เข้าใจจากประโยคมาก่อน ตามด้วยชื่อหรือคำเรียกที่มีคำนั้นอยู่
function match(text, staff) { // staff = เจ้าหน้าที่ค้นแทนคนไข้ คำว่า ฉุกเฉิน คือชื่อสถานที่
  learn(app.map); const gone = app.map.lost || {}, split = l => ({ ids: l.filter(id => !gone[id]), lost: l.filter(id => gone[id]).map(id => gone[id]) }); // lost = ย้ายแล้วแต่ยังไม่มีที่ใหม่
  const q = clean(text), r = understand(text, staff), ids = [...r.ids]; if (r.kind === 'urgent' || !q) return { ...r, ...split(ids) };
  // เรียงตามความตรง: 0 ชื่อห้อง, 1 ขึ้นต้นหรือลงท้ายคำเรียก, 2 อยู่กลางคำเรียก (คำสั้นไม่นับ กัน "ยา" ไปเจอ "พยาบาล")
  const rank = n => Math.min(...[n.name_th, n.short_th, n.name_en || ''].map(w => { const c = clean(w); return q.length < 2 || /^[a-z0-9]{2}$/.test(q) ? (c.startsWith(q) ? 0 : 9) : c.includes(q) ? 0 : 9; }), ...(WORDS[n.id] || []).map(w => { const c = clean(w); return c.startsWith(q) || q.length > 1 && c.endsWith(q) ? 1 : q.length > 2 && c.includes(q) ? 2 : 9; }));
  ids.push(...[...app.map.nodes, ...Object.values(gone)].filter(n => ['poi', 'entry'].includes(n.type) && !n.hub && !ids.includes(n.id)).map(n => [rank(n), n.id]).filter(x => x[0] < 9).sort((x, y) => x[0] - y[0]).map(x => x[1]));
  return { ...r, ...split(ids) };
}
/* ---------- พูดชื่อห้อง ---------- */
// บน Android เสียงถูกถอดโดยบริการของเครื่อง (Google หรือยี่ห้อเครื่อง) ซึ่งบางเครื่องไม่ตอบ จึงต้อง
// เริ่มฟังทันทีที่แตะ ไม่ถามเรื่องถอดเสียงในเครื่องก่อน, จับเวลา, ลองใหม่ให้เองหนึ่งครั้ง และมีไมค์บนแป้นพิมพ์เป็นทางสำรอง
const UA = navigator.userAgent, inApp = /; wv\)|\bLine\/|FBAN|FBAV|Instagram/i.test(UA), phone = /Android|iPhone|iPad/i.test(UA);
let on = null, aim = null; document.body.classList.toggle('nomic', !Rec && !phone); // aim = ช่องที่รับเสียงอยู่ { ask: คำชวนพูด, done(ข้อความ) คืนผลค้นหา, type() เปิดช่องพิมพ์แทน }
const say = (t, note) => { $('micSay').textContent = t; if (note != null) $('micNote').textContent = note; };
// broken = ฟังไม่ได้จริง ให้ไมค์บนแป้นพิมพ์เป็นปุ่มหลัก ไม่ใช่ให้พูดซ้ำแล้วไม่ได้ผลอีก
function fail(t, note, { broken = true, code = '' } = {}) {
  $('dMic').classList.remove('hear'); say(t, note + (code ? ` (${L('รหัส', 'code')} ${code})` : ''));
  $('micType').hidden = false; $('micAgain').hidden = !Rec || inApp; $('micType').className = broken ? 'go' : 'alt'; $('micAgain').className = broken ? 'alt' : 'go'; $('micType').style.order = broken ? 0 : 1;
}
// Android บางรุ่นส่งประโยคเดิมซ้ำแบบยาวขึ้นเรื่อย ๆ ถ้าต่อกันตรง ๆ จะได้ "ห้องยาห้องยา"
const join = rs => [...rs].map(x => (x[0]?.transcript || '').trim()).reduce((s, x) => !x || clean(s).endsWith(clean(x)) ? s : clean(x).startsWith(clean(s)) ? x : `${s} ${x}`, '');
const KEYS = () => L('แตะปุ่มด้านล่าง แล้วกดรูปไมค์บนแป้นพิมพ์', 'Tap the button below, then the microphone on your keyboard');
function listen(to) {
  aim = to;
  if (window.speechSynthesis?.speaking) speechSynthesis.cancel();
  $('micAgain').hidden = $('micType').hidden = true; if (!$('dMic').open) $('dMic').showModal();
  if (!Rec || inApp) return fail(L('หน้านี้ฟังเสียงไม่ได้', 'Voice does not work here'), inApp ? L('เปิดลิงก์นี้ใน Chrome หรือ Safari หรือกดไมค์บนแป้นพิมพ์แทน', 'Open this link in Chrome or Safari, or use the microphone on your keyboard') : KEYS());
  attempt(1);
}
function attempt(n) {
  const r = new Rec(), t0 = Date.now(); let text = '', err = '', stage = 'wait', timer = 0, done = false; on = r;
  const wait = (ms, f) => { clearTimeout(timer); timer = setTimeout(f, ms); }, stuck = () => { err ||= 'timeout-' + stage; try { r.abort(); } catch {} finish(); };
  const ready = () => { if (on !== r || stage === 'hear') return; stage = 'hear'; $('dMic').classList.add('hear'); if (!text) say(aim.ask?.() || L('พูดชื่อห้องได้เลย', 'Say the room name')); wait(12000, () => { try { r.stop(); } catch {} wait(3000, stuck); }); };
  if (n === 1) say(L('รอสักครู่', 'One moment'), L('เบราว์เซอร์อาจส่งเสียงให้ Google หรือ Apple ถอดเป็นข้อความ แอปนี้ไม่เก็บเสียง', 'Your browser may send the sound to Google or Apple to turn it into text. This app keeps no recording.'));
  r.lang = L('th-TH', 'en-US'); r.interimResults = n === 1; r.continuous = false; r.maxAlternatives = 1;
  r.onstart = r.onaudiostart = ready;
  r.onresult = e => { ready(); text = join(e.results) || text; if (text) say(text); if (text && e.results[e.results.length - 1]?.isFinal) wait(1500, finish); };
  r.onerror = e => { err = e.error || 'unknown'; };
  r.onend = () => { clearTimeout(timer); text ? finish() : setTimeout(finish, 400); }; // บางเครื่องส่งข้อความมาหลังแจ้งว่าจบ
  function finish() {
    if (done || on !== r) return; done = true; clearTimeout(timer);
    if (!text.trim()) {
      if (n === 1 && err !== 'not-allowed' && !(err === 'no-speech' && Date.now() - t0 > 2500)) return attempt(2);
      on = null; try { r.abort(); } catch {}
      if (err === 'not-allowed') return fail(L('ยังไม่ได้อนุญาตไมโครโฟน', 'The microphone is not allowed yet'), L('แตะไอคอนหน้าชื่อเว็บด้านบน แล้วเปิดไมโครโฟน หรือกดไมค์บนแป้นพิมพ์แทน', 'Tap the icon beside the web address and turn on the microphone, or use the one on your keyboard'));
      if (err === 'no-speech' || !err && stage === 'hear') return fail(L('ไม่ได้ยินเสียง ลองพูดอีกครั้ง', 'I did not hear anything. Try again.'), L('พูดใกล้มือถืออีกนิด หรือกดไมค์บนแป้นพิมพ์แทน', 'Speak closer to the phone, or use the microphone on your keyboard'), { broken: false, code: err });
      return fail(navigator.onLine ? L('เครื่องนี้ฟังเสียงไม่ได้ตอนนี้', 'Voice is not available on this phone right now') : L('ฟังเสียงต้องต่ออินเทอร์เน็ต', 'Voice needs the internet'), KEYS(), { code: err || 'ended' });
    }
    on = null; try { r.abort(); } catch {} $('dMic').close(); const m = aim.done(text.trim());
    if (m?.kind === 'urgent') app.speak(L('บอกเจ้าหน้าที่ใกล้ที่สุดทันที หรือโทร 1 6 6 9', 'Tell the nearest staff member now, or call 1 6 6 9')); else if (m?.ids.length) app.speak(m.ids.length === 1 ? L(`${app.node(m.ids[0]).name_th} แตะเพื่อไปได้เลย`, `${Lang.name(app.node(m.ids[0]))}. Tap to go.`) : L('แตะเลือกห้องที่ต้องการไป', 'Tap the room you want'));
  }
  try { r.start(); } catch (e) { err = e.name; return finish(); }
  // ครั้งแรกต้องเผื่อเวลาให้กดอนุญาต ถ้าอนุญาตไว้แล้วแต่ไม่เริ่มใน 5 วินาที แปลว่าบริการของเครื่องไม่ตอบ
  wait(25000, stuck); navigator.permissions?.query({ name: 'microphone' }).then(p => { if (p.state === 'granted' && stage === 'wait' && !done && on === r) wait(5000, stuck); }).catch(() => {});
}

$('micAgain').addEventListener('click', () => aim && listen(aim));
$('micType').addEventListener('click', () => { $('dMic').close(); aim?.type(); });
$('dMic').addEventListener('close', () => { const r = on; on = null; $('dMic').classList.remove('hear'); try { r?.abort(); } catch {} });
window.roomSearch = { match, listen, call };
