// คุยกับ Gemini Live ตรงจากเบราว์เซอร์ผ่าน WebSocket (ใช้คีย์ที่ผู้ทดลองพิมพ์เอง เก็บในหน่วยความจำของหน้าเท่านั้น)
const URL_ = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent', MODEL = 'models/gemini-live-1';
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
const WORKLET = `class M extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.p=0;this.o=[]}process(i){const c=i[0][0];if(!c)return true;let k=this.p;while(k<c.length){const a=Math.floor(k),b=Math.min(c.length-1,a+1);this.o.push(c[a]+(c[b]-c[a])*(k-a));k+=this.r}this.p=k-c.length;if(this.o.length>=1600){const n=new Int16Array(this.o.length);let m=0;for(let j=0;j<n.length;j++){const v=Math.max(-1,Math.min(1,this.o[j]));m=Math.max(m,Math.abs(v));n[j]=v*32767}this.o=[];this.port.postMessage({n,m},[n.buffer])}return true}}registerProcessor('mic16',M)`;
export async function talk({ key, rooms, onHeard, onSaid, onTool, onLevel, onState, onEnd, url = URL_ }) {
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }), ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
  const u = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })); await ctx.audioWorklet.addModule(u); URL.revokeObjectURL(u);
  const src = ctx.createMediaStreamSource(mic), node = new AudioWorkletNode(ctx, 'mic16'), mute = ctx.createGain(); mute.gain.value = 0; src.connect(node); node.connect(mute).connect(ctx.destination);
  const ws = new WebSocket(`${url}?key=${encodeURIComponent(key)}`); let ready = false, over = false, at = 0, playing = new Set(), heard = '', said = '';
  const end = why => { if (over) return; over = true; for (const p of playing) try { p.stop(); } catch {} mic.getTracks().forEach(t => t.stop()); try { ws.close(); } catch {} ctx.close().catch(() => {}); onEnd(why); };
  const hush = () => { for (const p of playing) try { p.stop(); } catch {} playing.clear(); at = 0; };
  const play = (data, mime) => { const s = atob(data), n = s.length >> 1, rate = +(/rate=(\d+)/.exec(mime || '')?.[1] || 24000), b = ctx.createBuffer(1, n, rate), c = b.getChannelData(0); for (let i = 0; i < n; i++) { let v = s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8; if (v > 32767) v -= 65536; c[i] = v / 32768; } const p = ctx.createBufferSource(); p.buffer = b; p.connect(ctx.destination); at = Math.max(at, ctx.currentTime + .05); p.start(at); at += b.duration; playing.add(p); p.onended = () => playing.delete(p); };
  ws.onopen = () => ws.send(JSON.stringify({ setup: { model: MODEL, generationConfig: { responseModalities: ['AUDIO'] }, inputAudioTranscription: {}, outputAudioTranscription: {},
    systemInstruction: { parts: [{ text: `คุณเป็นผู้ช่วยบอกทางในโรงพยาบาลน่าน พูดไทยสุภาพ สั้นไม่เกิน 2 ประโยค หน้าที่เดียวคือหาว่าผู้พูดจะไปห้องไหน แล้วเรียก show_room ห้องที่มีเท่านั้น: ${rooms.map(r => `${r.id} = ${r.name} ชั้น ${r.floor}`).join(', ')}. ถ้าไม่แน่ใจให้ถามกลับหนึ่งคำถาม ถ้าไม่มีห้องนั้นให้บอกตรง ๆ และแนะนำให้ถามเจ้าหน้าที่. ห้ามวินิจฉัย ห้ามแนะนำการรักษาหรือยา ห้ามถามชื่อหรือเลข HN. ถ้าผู้พูดบอกอาการฉุกเฉิน เช่น หายใจไม่ออก เจ็บหน้าอก หมดสติ ให้เรียก call_staff ทันทีและบอกให้แจ้งเจ้าหน้าที่ใกล้ที่สุด.` }] },
    tools: [{ functionDeclarations: [{ name: 'show_room', description: 'แสดงห้องปลายทางบนหน้าจอ', parameters: { type: 'OBJECT', properties: { room_id: { type: 'STRING', enum: rooms.map(r => r.id) }, wheelchair: { type: 'BOOLEAN', description: 'ผู้พูดใช้รถเข็นหรือขึ้นบันไดไม่ได้' } }, required: ['room_id'] } }, { name: 'call_staff', description: 'แสดงหน้าขอความช่วยเหลือฉุกเฉิน', parameters: { type: 'OBJECT', properties: {} } }] }] } }));
  ws.onmessage = async e => {
    let m; try { m = JSON.parse(typeof e.data === 'string' ? e.data : await e.data.text()); } catch { return; }
    if (m.setupComplete) { ready = true; onState('listening'); }
    const c = m.serverContent; if (c) {
      if (c.interrupted) hush();
      if (c.inputTranscription?.text) { heard += c.inputTranscription.text; onHeard(heard.trim()); }
      if (c.outputTranscription?.text) { said += c.outputTranscription.text; onSaid(said.trim()); }
      for (const p of c.modelTurn?.parts || []) if (p.inlineData?.data) play(p.inlineData.data, p.inlineData.mimeType);
      if (c.turnComplete) { heard = said = ''; }
    }
    if (m.toolCall) ws.send(JSON.stringify({ toolResponse: { functionResponses: (m.toolCall.functionCalls || []).map(f => ({ id: f.id, name: f.name, response: { result: onTool(f.name, f.args || {}) } })) } }));
  };
  ws.onerror = () => end('error'); ws.onclose = e => end(!ready || e.code === 1008 || e.code === 1007 ? 'key' : e.code === 1000 ? 'done' : 'closed');
  node.port.onmessage = e => { onLevel(e.data.m); if (ready && ws.readyState === 1) ws.send(JSON.stringify({ realtimeInput: { audio: { data: b64(new Uint8Array(e.data.n.buffer)), mimeType: 'audio/pcm;rate=16000' } } })); };
  return { stop: () => end('done') };
}
