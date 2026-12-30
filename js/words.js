// เข้าใจคำพูดในเครื่อง: จับคู่คำที่คนพูดจริงกับห้องในแผนที่ ไม่ส่งข้อความไปที่ไหน
// เพิ่มห้องหรือคำเรียกใหม่ได้ที่นี่ คำยาวกว่าชนะคำสั้นกว่า
export const WORDS = {
  'F2-LAB': ['เจาะเลือด', 'ตรวจเลือด', 'เอาเลือด', 'ห้องเลือด', 'ห้องแล็บ', 'ห้องแลบ', 'แล็บ', 'แลบ', 'lab', 'ห้องปฏิบัติการ', 'ส่งเลือด', 'blood test', 'blood', 'laboratory'],
  'F2-XRAY': ['เอกซเรย์', 'เอ็กซเรย์', 'เอกซ์เรย์', 'เอ็กซ์เรย์', 'xray', 'x-ray', 'ฉายแสง', 'ฉายเอกซ', 'ถ่ายฟิล์ม', 'ฟิล์มปอด', 'รังสี', 'radiology', 'x ray'],
  'F1-FIN': ['การเงิน', 'จ่ายเงิน', 'ชำระเงิน', 'จ่ายตังค์', 'จ่ายตัง', 'จ่ายสตางค์', 'จ่ายค่ายา', 'ค่ารักษา', 'ใบเสร็จ', 'แคชเชียร์', 'cashier', 'payment', 'pay', 'billing', 'receipt'],
  'F1-PHARM': ['ห้องยา', 'รับยา', 'เอายา', 'จ่ายยา', 'ห้องจ่ายยา', 'เภสัช', 'ซื้อยา', 'pharmacy', 'medicine', 'medication', 'drugstore'],
  'F2-URO': ['คลินิกระบบปัสสาวะ', 'คลินิกปัสสาวะ', 'ทางเดินปัสสาวะ', 'ระบบปัสสาวะ', 'ศัลยกรรมทางเดินปัสสาวะ', 'ศัลย์ยูโร', 'ยูโร', 'uro', 'หมอนิ่ว', 'หมอไต', 'ต่อมลูกหมาก', 'urology', 'prostate', 'kidney stone'],
  'F1-WC': ['ห้องน้ำ', 'ห้องสุขา', 'สุขา', 'ส้วม', 'เข้าห้องน้ำ', 'ปวดฉี่', 'ปวดเยี่ยว', 'ปวดท้องฉี่', 'ฉี่', 'เยี่ยว', 'toilet', 'restroom', 'bathroom', 'washroom'],
  'F1-OPD': ['จุดคัดกรอง', 'คัดกรอง', 'โอพีดี', 'opd', 'ผู้ป่วยนอก', 'ซักประวัติ', 'วัดความดัน', 'screening', 'outpatient'],
  'B1-ADMIT': ['รับผู้ป่วยใน', 'แอดมิด', 'แอดมิท', 'นอนโรงพยาบาล', 'admission', 'admit'], 'B1-VISIT': ['เยี่ยมไข้', 'เยี่ยมผู้ป่วย', 'รอเยี่ยม', 'visitor', 'visiting'],
  'B2-MED': ['อายุรกรรม', 'medical ward'], 'B2-SURG': ['ศัลยกรรม', 'surgical ward'], 'B3-PED': ['ผู้ป่วยเด็ก', 'children ward'], 'B3-OB': ['หลังคลอด', 'maternity'], 'B4-VIP': ['ห้องพิเศษ', 'private room'], 'B4-MEET': ['ห้องประชุม', 'ประชุม', 'meeting'],
  'C1-DENT': ['ทันตกรรม', 'หมอฟัน', 'ทำฟัน', 'ปวดฟัน', 'ถอนฟัน', 'dental', 'dentist', 'tooth'], 'C1-PT': ['กายภาพ', 'กายภาพบำบัด', 'physiotherapy', 'physical therapy', 'rehab'], 'C2-EYE': ['คลินิกตา', 'หมอตา', 'ตรวจตา', 'จักษุ', 'eye'], 'C2-ENT': ['หูคอจมูก', 'หมอหู', 'ear', 'nose', 'throat'], 'C3-KID': ['คลินิกเด็ก', 'หมอเด็ก', 'กุมาร', 'pediatric', 'children clinic'], 'C3-SKIN': ['ผิวหนัง', 'หมอผิวหนัง', 'skin', 'dermatology'],
  'D1-FOOD': ['ศูนย์อาหาร', 'โรงอาหาร', 'กินข้าว', 'ร้านอาหาร', 'หิวข้าว', 'food', 'canteen', 'restaurant'], 'D1-REC': ['เวชระเบียน', 'ประวัติผู้ป่วย', 'ทำบัตร', 'medical records', 'records'], 'D1-WC': ['ห้องน้ำอาคาร d'], 'W-PARK': ['ที่จอดรถ', 'จอดรถ', 'ลานจอดรถ', 'parking', 'car park'],
  'F1-ENTRY': ['ทางเข้า', 'ทางออก', 'ประตูหน้า', 'กลับบ้าน', 'หน้าโรงพยาบาล', 'entrance', 'exit', 'way out'],
};
// คำที่ชี้ได้หลายที่ ให้คนเลือกเอง ระบบไม่เดาแทน
const ASK = [[['ตรวจปัสสาวะ', 'ตรวจฉี่', 'เก็บปัสสาวะ', 'เก็บฉี่', 'ส่งปัสสาวะ', 'ส่งฉี่', 'urine'], ['F2-LAB', 'F1-WC', 'F2-URO']], [['ปัสสาวะ'], ['F2-URO', 'F1-WC', 'F2-LAB']]];
// อาการฉุกเฉิน: ไม่นำทาง ให้เรียกคนทันที
const URGENT = ['หายใจไม่ออก', 'หายใจไม่ทัน', 'หายใจลำบาก', 'เจ็บหน้าอก', 'เจ็บอก', 'แน่นหน้าอก', 'หมดสติ', 'เป็นลม', 'จะเป็นลม', 'ชักเกร็ง', 'กำลังชัก', 'เลือดไหลไม่หยุด', 'ปากเบี้ยว', 'หน้าเบี้ยว', 'แขนขาอ่อนแรง', 'แขนอ่อนแรง', 'ฉุกเฉิน', 'ช่วยด้วย', 'เจ็บท้องคลอด', 'จะคลอด', 'น้ำเดิน', 'emergency', 'chest pain', 'cannot breathe', "can't breathe", 'short of breath', 'stroke', 'unconscious', 'fainted', 'bleeding', 'help me'];
// คำเรียกในแผนที่จริง: ใส่ say ที่จุด และ ask ระดับบนใน map.json ห้องที่ไม่มีในแผนที่จะไม่ถูกพูดถึง
let known = null; const BASE = JSON.stringify([WORDS, ASK]);
export function learn(map) {
  if (known === map) return; known = map; const [W, A] = JSON.parse(BASE), lost = Object.values(map.lost || {}), ids = new Set([...map.nodes.filter(n => !n.gone), ...lost].map(n => n.id));
  for (const id of Object.keys(WORDS)) delete WORDS[id];
  for (const id of Object.keys(W)) if (ids.has(id)) WORDS[id] = W[id];
  for (const n of [...map.nodes, ...lost]) if (n.say) WORDS[n.id] = [...new Set([...(WORDS[n.id] || []), ...n.say, ...(n.up ? [n.name_th] : [])])]; // ชื่อเต็มของหอผู้ป่วยต้องชนะคำสั้นข้างใน เช่น หอผู้ป่วยเด็ก กับ เด็ก
  ASK.splice(0, ASK.length, ...(map.ask || A).map(([w, l]) => [w, l.filter(id => ids.has(id))]));
}
const WHEEL = ['รถเข็น', 'วีลแชร์', 'วิลแชร์', 'เดินไม่ไหว', 'เดินไม่ได้', 'ขึ้นบันไดไม่ไหว', 'ขึ้นบันไดไม่ได้', 'wheelchair', 'cannot walk', "can't walk"];
export const clean = t => t.toLowerCase().normalize('NFC').replace(/\u0e4d([\u0e48-\u0e4b]?)\u0e32/g, '$1\u0e33').replace(/[\s"'“”‘’.,!?ๆฯ\u200b\u2060]/g, '');
// ระยะแก้คำแบบเลื่อนหน้าต่าง: ทนคำที่ระบบถอดเสียงฟังเพี้ยนหนึ่งตัวอักษร
function near(text, w) { if (w.length < 6) return false; let p = new Array(text.length + 1).fill(0); for (let i = 1; i <= w.length; i++) { const q = [i]; for (let j = 1; j <= text.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (w[i - 1] !== text[j - 1])); p = q; } return Math.min(...p) <= (w.length > 9 ? 2 : 1); }

// คืน { kind: 'go' | 'ask' | 'urgent' | 'none', ids, wheel }
export function understand(said, staff) {
  const t = clean(said), has = l => l.some(w => t.includes(clean(w))), wheel = has(WHEEL); if (!t) return { kind: 'none', ids: [], wheel };
  if (!staff && has(URGENT)) return { kind: 'urgent', ids: [], wheel };
  for (const [w, ids] of ASK.slice(0, -1)) if (ids.length && (has(w) || w.includes('=' + t))) return { kind: 'ask', ids, wheel }; // คำที่ขึ้นต้นด้วย = ต้องตรงทั้งประโยค
  const hit = {}; let rest = t; const all = Object.entries(WORDS).flatMap(([id, l]) => l.map(w => [id, clean(w)])).sort((a, b) => b[1].length - a[1].length);
  for (const [id, w] of all) { const at = rest.indexOf(w); if (at < 0) continue; hit[id] ??= t.indexOf(w); rest = rest.replace(w, '|'); } // ตัดคำที่จับได้แล้ว คำสั้นข้างในจะไม่ถูกนับซ้ำ
  let ids = Object.keys(hit).sort((a, b) => hit[a] - hit[b]);
  const last = ASK[ASK.length - 1]; if (!ids.length && last?.[1].length && has(last[0])) return { kind: 'ask', ids: last[1], wheel }; // ข้อสุดท้ายเป็นคำกว้าง ใช้เมื่อไม่ตรงห้องไหนเลย
  if (!ids.length) ids = [...new Set(all.filter(([, w]) => near(t, w)).map(([id]) => id))];
  return { kind: !ids.length ? 'none' : ids.length === 1 ? 'go' : 'ask', ids: ids.slice(0, 3), wheel };
}
