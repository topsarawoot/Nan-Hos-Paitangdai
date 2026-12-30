// ชั้นแก้วของหน้าจอ: แสงตามนิ้ว หยดแก้วเลื่อนแบบสปริง การ์ดขยาย และวัดพื้นที่ให้ของไม่ทับกัน
// ไม่ยุ่งกับเส้นทาง กล้อง หรือฉาก 3 มิติ ลบไฟล์นี้ออกแอปก็ยังใช้ได้ครบ
{
const $ = id => document.getElementById(id), root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const css = getComputedStyle(root), SPRING = { duration: parseFloat(css.getPropertyValue('--t')) * 1000 || 420, easing: css.getPropertyValue('--spring').trim() || 'ease-out' };
const play = (el, frames) => { if (still.matches) return; try { el.animate(frames, SPRING); } catch { el.animate(frames, { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' }); } };

/* แสงสะท้อนวิ่งตามนิ้วหรือเมาส์ */
let lit = null;
const shine = e => {
  const el = e.target.closest?.('.go,.glass'); if (lit && lit !== el) lit.classList.remove('lit'); lit = el; if (!el) return;
  const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`); el.classList.add('lit');
};
const dim = () => { lit?.classList.remove('lit'); lit = null; };
for (const k of ['pointermove', 'pointerdown']) document.addEventListener(k, shine, { passive: true });
document.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(dim, 180); }); document.addEventListener('pointercancel', dim); document.documentElement.addEventListener('pointerleave', dim);

/* หยดแก้ว: ขอบหน้าพุ่งก่อน ขอบหลังตามมา จึงยืดแล้วหดเข้าที่ */
function drop(seg) {
  const d = seg.querySelector('.drop'), e = [{ x: 0, v: 0 }, { x: 0, v: 0 }]; let raf = 0, t0 = 0, ready = false;
  const goal = () => { const b = seg.querySelector('[aria-pressed=true]'); return b && b.offsetWidth ? [b.offsetLeft, b.offsetLeft + b.offsetWidth] : null; };
  const paint = () => { const fast = Math.min(.14, Math.abs(e[0].v + e[1].v) / 16000); d.style.width = `${Math.max(20, e[1].x - e[0].x)}px`; d.style.transform = `translateX(${e[0].x}px) scaleY(${1 - fast})`; };
  const tick = t => {
    const g = goal(); if (!g) { raf = 0; return; } const right = g[0] > e[0].x; let dt = Math.min(.032, (t - t0) / 1000 || .016), busy = false; t0 = t;
    for (; dt > 0; dt -= .004) e.forEach((p, i) => { const lead = (i === 1) === right, k = lead ? 380 : 210, c = lead ? 30 : 25; p.v += (-(p.x - g[i]) * k - p.v * c) / .8 * .004; p.x += p.v * .004; });
    e.forEach((p, i) => { if (Math.abs(p.x - g[i]) > .2 || Math.abs(p.v) > 4) busy = true; });
    if (!busy) e.forEach((p, i) => { p.x = g[i]; p.v = 0; }); paint(); raf = busy ? requestAnimationFrame(tick) : 0;
  };
  const move = () => { const g = goal(); if (!g) return; if (!ready || still.matches) { e.forEach((p, i) => { p.x = g[i]; p.v = 0; }); ready = true; return paint(); } if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(tick); } };
  new MutationObserver(move).observe(seg, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  new ResizeObserver(() => { if (raf) return; ready = false; move(); }).observe(seg);
}
document.querySelectorAll('.seg').forEach(drop);

/* การ์ดขยาย: รูปจุดที่ต้องมองหา โตจากรูปเล็กในแถบคำสั่ง */
function openShot(on) {
  const top = $('top'), shot = $('shot'), img = $('shotImg'); if (top.classList.contains('open') === on) return;
  const h0 = top.offsetHeight, a = shot.getBoundingClientRect(); top.classList.toggle('open', on); shot.setAttribute('aria-expanded', on); shot.setAttribute('aria-label', on ? L('ย่อรูป', 'Shrink the picture') : L('ขยายรูปจุดที่ต้องมองหา', 'Enlarge the landmark picture'));
  const h1 = top.offsetHeight, b = shot.getBoundingClientRect(); play(top, [{ height: `${h0}px` }, { height: `${h1}px` }]);
  play(img, [{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` }, { transformOrigin: '0 0', transform: 'none' }]);
}
$('shot').addEventListener('click', () => openShot(!$('top').classList.contains('open')));
$('shot').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('shot').click(); } });
$('more').addEventListener('click', () => { const on = $('more').getAttribute('aria-expanded') !== 'true'; $('more').setAttribute('aria-expanded', on); if (on) setTimeout(() => $('sheet').scrollTo({ top: $('more').offsetTop - $('sheet').offsetTop - 4, behavior: still.matches ? 'auto' : 'smooth' }), SPRING.duration + 40); });

/* พื้นที่จริงของแผ่นแก้วบนล่าง ใช้จัดแผนที่กับข้อความไม่ให้ซ้อน */
const fit = new ResizeObserver(() => { for (const k of ['top', 'foot']) if ($(k).offsetHeight) root.style.setProperty(`--${k}`, `${$(k).offsetHeight}px`); }); fit.observe($('top')); fit.observe($('foot'));
new MutationObserver(() => { const all = $('prog').children.length, on = $('prog').querySelectorAll('.on').length; if (all) $('prog').dataset.n = `${on}/${all}`; openShot(false); }).observe($('prog'), { childList: true });
new MutationObserver(() => { $('more').setAttribute('aria-expanded', 'false'); $('sheet').scrollTop = 0; }).observe($('planTo'), { childList: true });
new MutationObserver(() => { const m = $('liftTitle').textContent.match(/(?:ชั้น|Floor)\s*(\d+)/); $('floorTo').innerHTML = m ? `<svg class="i" viewBox="0 0 24 24"><path d="${/^ลง| down /.test($('liftTitle').textContent) ? 'M12 3v17M5.500 13.500L12 20l6.500-6.500' : 'M12 21V4M5.500 10.500L12 4l6.500 6.500'}"/></svg><span>${m[1]}</span>` : ''; }).observe($('liftTitle'), { childList: true });
// หมุดเลขจุดไม่ลอยไปใต้แถบคำสั่ง
const hook = setInterval(() => { if (!window.app) return; const f = Scene.onWay; if (!f) return; clearInterval(hook); Scene.onWay = p => f(p && { ...p, y: Math.max(p.y, $('top').offsetTop + $('top').offsetHeight + 66) }); }, 120);

/* พักฉากหลังตอนนำทาง และปิดเบลอถ้าเครื่องช้ากว่า 25 ภาพต่อวินาที */
let probe = 0;
const watch = () => { const on = !$('nav').hidden; document.body.classList.toggle('walking', on); if (!on || probe || window.keepGlass) return; probe = 1; let n = 0, t0 = 0; setTimeout(() => requestAnimationFrame(function f(t) { if ($('nav').hidden) { probe = 0; return; } if (!n) t0 = t; if (n++ < 60) return requestAnimationFrame(f); if ((t - t0) / 60 > 40) root.dataset.lite = ''; }), 1500); };
new MutationObserver(watch).observe($('nav'), { attributes: true, attributeFilter: ['hidden'] });

/* สลับแนวทาง ก แก้วใส / ข แก้วอ่านชัด (มีเฉพาะส่วนผู้สาธิต) */
$('look').addEventListener('click', e => { const b = e.target.closest('[data-look]'); if (!b) return; for (const x of $('look').querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); if (b.dataset.look === 'clear') root.dataset.glass = 'clear'; else delete root.dataset.glass; });
$('homeTools').addEventListener('toggle', () => { if ($('homeTools').open) $('homeTools').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); });
}
