// อ่านออกเสียงภาษาไทยด้วยเสียงของเครื่อง
let voice; const synth = window.speechSynthesis; const pick = () => { voice = synth?.getVoices().find(v => /^th/i.test(v.lang)) || voice; }; pick(); synth?.addEventListener?.('voiceschanged', pick);
export function speak(t) { if (!synth || !t) return; synth.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'th-TH'; if (voice) u.voice = voice; u.rate = .95; synth.speak(u); }
export const hush = () => synth?.cancel();
