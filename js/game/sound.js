// เสียงของโหมดเกม แต่งและสังเคราะห์ในเครื่องทั้งหมด ไม่มีไฟล์เสียง ใช้ออฟไลน์ได้
const GameSound = (() => {
  let ac = null, out, music, fx, echo, on = { bgm: true, sfx: true }, tune = null, next = 0, step = 0, timer = 0, drums = false, rush = 1;
  const hz = m => 440 * 2 ** ((m - 69) / 12), N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = s => N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12 * (+s.at(-1) + 1);
  const line = s => s.trim().split(/\s+/).filter(x => x !== '|').map(x => x === '.' ? 0 : x === '-' ? -1 : midi(x));

  // ทำนอง 16 ช่องต่อห้อง . = เงียบ - = ลากเสียงเดิม
  const TUNES = {
    // หน้าเมนู: กล่องดนตรีเดินเล่นสบายๆ
    menu: { bpm: 104, lead: 'box', chords: 'F D- Bb C F D- G- C', mel: line(`
      A5 . . C6 . . A5 . G5 . F5 . G5 . A5 . | F5 . . A5 . . F5 . D5 . . . F5 . G5 . | F5 . . D5 . . F5 . G5 . A5 . Bb5 . A5 . | G5 - . . E5 . G5 . C6 - - . . . . . |
      C6 . . A5 . . C6 . D6 . C6 . A5 . G5 . | F5 . . A5 . . D6 . C6 . . . A5 . F5 . | G5 . . Bb5 . . A5 . G5 . F5 . D5 . E5 . | F5 - . . G5 . E5 . C5 - - . . . . .`) },
    // ตอนเล่น: เด้งๆ เสียงระนาดไม้ ใช้บันไดเสียงห้าเสียงแบบเพลงพื้นบ้าน
    play: { bpm: 126, lead: 'wood', chords: 'C A- F G C A- F G A- E- F C D- G C C', mel: line(`
      E5 . G5 . A5 . G5 . E5 . D5 . C5 . D5 . | E5 . E5 . G5 . E5 . D5 . C5 . A4 . . . | A4 . C5 . D5 . E5 . D5 . C5 . D5 . . . | D5 . E5 . G5 . A5 . G5 . . . D5 . . . |
      E5 . G5 . A5 . C6 . A5 . G5 . E5 . G5 . | A5 . A5 . C6 . A5 . G5 . E5 . D5 . . . | C5 . D5 . E5 . G5 . E5 . D5 . C5 . D5 . | G5 . . . E5 . D5 . C5 . . . . . . . |
      C6 . . A5 . . C6 . A5 . G5 . E5 . . . | G5 . . E5 . . G5 . A5 . . . G5 . . . | A5 . . F5 . . A5 . C6 . A5 . G5 . F5 . | E5 . G5 . C6 . G5 . E5 . . . . . . . |
      D5 . F5 . A5 . F5 . D5 . E5 . F5 . . . | G5 . D5 . G5 . A5 . B5 . . . D6 . . . | C6 . . G5 . . E5 . G5 . A5 . G5 . E5 . | C5 . E5 . G5 . C6 . . . . . . . . .`) },
  };
  const CH = { C: [48, 52, 55], 'A-': [45, 52, 60], F: [41, 57, 60], G: [43, 55, 59], 'D-': [50, 53, 57], 'E-': [40, 55, 59], Bb: [46, 53, 58], 'G-': [43, 55, 58] };

  function init() {
    if (ac) { ac.resume?.(); return true; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A();
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination); music = ac.createGain(); fx = ac.createGain(); music.gain.value = on.bgm ? .34 : 0; fx.gain.value = on.sfx ? .7 : 0; music.connect(out); fx.connect(out);
    echo = ac.createDelay(.6); echo.delayTime.value = .24; const back = ac.createGain(), wet = ac.createGain(); back.gain.value = .26; wet.gain.value = .3; echo.connect(back).connect(echo); echo.connect(wet).connect(music); return true;
  }
  function note(type, f, at, len, vol, to = fx, slide = 0) { // เสียงหนึ่งตัว จางเอง
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(g); g.connect(to); o.start(at); o.stop(at + len + .03); return g;
  }
  let hiss = null; const noise = (at, len, vol, freq, to = music) => { if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; f.type = freq > 3000 ? 'highpass' : 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0008, at + len); s.connect(f).connect(g).connect(to); s.start(at); s.stop(at + len + .02); };
  const VOICE = {
    box(m, at, len) { note('sine', hz(m), at, .9 + len, .3, music).connect(echo); note('sine', hz(m) * 2.01, at, .5, .1, music); note('triangle', hz(m) * 4, at, .12, .05, music); },
    wood(m, at) { note('sine', hz(m), at, .34, .36, music).connect(echo); note('sine', hz(m) * 3.93, at, .07, .13, music); note('triangle', hz(m) * 2, at, .12, .06, music); },
  };
  function tick() { // วางโน้ตล่วงหน้าเล็กน้อย จังหวะจึงไม่สะดุดเวลาภาพหนัก
    if (!tune) return; const T = TUNES[tune], len = 60 / (T.bpm * rush) / 4, chords = T.ch ||= T.chords.split(' ');
    while (next < ac.currentTime + .18) {
      const i = step % T.mel.length, s = i % 16, at = next + (s % 2 ? len * .12 : 0), m = T.mel[i], c = CH[chords[i >> 4]];
      if (m > 0) { let hold = 0; while (T.mel[(i + hold + 1) % T.mel.length] === -1) hold++; VOICE[T.lead](m, at, hold * len); }
      if (s === 0 || s === 8 || tune === 'play' && (s === 6 || s === 14)) note('triangle', hz(c[0] - (c[0] > 47 ? 12 : 0) + (s === 8 ? 7 : 0)), at, .3, .34, music);
      if (s % 8 === 4 || tune === 'play' && s % 4 === 2) c.slice(1).forEach((n, k) => note('triangle', hz(n), at + k * .012, .16, .1, music));
      if (tune === 'play') { if (s % 4 === 2) noise(at, .04, .06, 7000); if (drums) { if (s % 8 === 0) note('sine', 130, at, .16, .5, music, .35); if (s % 8 === 4) noise(at, .11, .14, 1800); if (s % 2) noise(at, .03, .05, 8000); } }
      next += len; step++;
    }
  }
  const S = { // เสียงประกอบ
    tap: t => note('sine', 620, t, .09, .3, fx, 1.5), dot: (t, k = 0) => { const n = [72, 74, 76, 79, 81, 84, 86, 88][k % 8]; note('sine', hz(n), t, .2, .35); note('triangle', hz(n + 12), t, .08, .1); }, undo: t => note('sine', 520, t, .14, .28, fx, .6),
    key: (t, k = 0) => note('triangle', hz(72 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][k]), t, .14, .3), no: t => { note('square', 210, t, .12, .1); note('square', 160, t + .13, .2, .1); },
    ding: t => { note('sine', 1318, t, .7, .3); note('sine', 1047, t + .16, .9, .3); }, hop: t => note('sine', 330, t, .12, .22, fx, 1.9), get: t => [76, 79, 83, 88].forEach((n, i) => note('triangle', hz(n), t + i * .06, .3, .26)), chat: (t, k = 60) => { for (let i = 0; i < 6; i++) note('square', hz(k + [0, 4, 2, 7, 3, 5][i] + Math.random() * 3), t + i * .075, .06, .07); },
    bump: t => { note('sine', 190, t, .26, .6, fx, .4); noise(t, .12, .3, 900, fx); [0, .12, .24].forEach((d, i) => note('triangle', 880 - i * 120, t + .12 + d, .12, .14)); }, sad: t => [67, 66, 65, 63].forEach((n, i) => note('triangle', hz(n), t + i * .2, i === 3 ? .7 : .22, .3)), win: t => { [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => { note('triangle', hz(n), t + i * .1, .34, .3); note('sine', hz(n + 12), t + i * .1, .2, .1); }); [72, 76, 79, 84].forEach(n => note('sine', hz(n), t + .75, 1, .14)); },
    star: (t, k = 0) => { [84, 88, 91][k] && [0, 7, 12].forEach((d, i) => note('sine', hz([84, 88, 91][k] + d), t + i * .05, .5, .22)); }, count: t => note('square', 1200, t, .025, .05), fast: t => note('sawtooth', 300, t, .24, .1, fx, 3), pop: t => { note('sine', 140, t, .5, .4, fx, .5); noise(t + .02, .3, .2, 2500, fx); }, drip: t => note('sine', 900, t, .12, .2, fx, .4),
  };
  return {
    init, play(name, arg) { if (on.sfx && init()) try { S[name](ac.currentTime + .005, arg); } catch {} },
    bgm(name, d = false) { drums = d; if (!init()) return; if (tune !== name) { tune = name; step = 0; next = ac.currentTime + .08; } clearInterval(timer); timer = setInterval(tick, 50); },
    rush(k) { rush = k; }, stop() { clearInterval(timer); tune = null; }, hush(q) { if (ac) q ? ac.suspend() : ac.resume(); },
    set(k, v) { on[k] = v; if (ac) (k === 'bgm' ? music : fx).gain.setTargetAtTime(v ? k === 'bgm' ? .34 : .7 : 0, ac.currentTime, .05); }, get on() { return on; }, TUNES, CH,
    // เรนเดอร์เป็นไฟล์สำหรับตรวจ (ใช้ในชุดทดสอบ)
    async render(name, sec) { const A = new OfflineAudioContext(1, 44100 * sec, 44100), keep = [ac, out, music, fx, echo, tune, next, step, drums, hiss]; ac = A; hiss = null; music = A.createGain(); music.gain.value = .5; music.connect(A.destination); fx = music; echo = A.createDelay(.6); echo.delayTime.value = .24; const w = A.createGain(); w.gain.value = .3; echo.connect(w).connect(music); tune = name; next = 0; step = 0; drums = true; const T = TUNES[name], len = 60 / T.bpm / 4; while (next < sec - .3) { const lim = next + len; const fake = ac; ac = new Proxy(fake, { get: (o, k) => k === 'currentTime' ? lim - .19 : typeof o[k] === 'function' ? o[k].bind(o) : o[k] }); tick(); ac = fake; } const b = await A.startRendering(); [ac, out, music, fx, echo, tune, next, step, drums, hiss] = keep; return b.getChannelData(0); },
  };
})();
