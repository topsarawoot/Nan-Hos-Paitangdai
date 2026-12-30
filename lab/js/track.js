// ตัวติดตามตำแหน่งกล้องในห้องจริง 2 แบบ ให้ผลหน้าตาเดียวกันต่อเฟรม:
// { pos, quat, P (projection 16 ค่า), floor (ความสูงพื้น), ok, why, grab() → ภาพกล้องสำหรับอ่าน QR }
import * as THREE from 'three';
const RAD = Math.PI / 180;

/* ---------- หาท่าทางของป้ายจากมุม QR ทั้งสี่ ---------- */
// c = มุม [บนซ้าย บนขวา ล่างขวา ล่างซ้าย] ในพิกัดจอ -1..1, P = projection matrix, size = ความกว้าง QR (เมตร)
// คืน { at, normal } ในพิกัดโลก (normal ชี้ออกจากผนังมาหาคน)
export function signPose(c, P, size, pos, quat) {
  const p = c.map(([x, y]) => [(x + P[8]) / P[0], (y + P[9]) / P[5]]); // รังสีที่ความลึก 1 เมตร (กล้องมองไปทาง -z)
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(D) < 1e-9) return null;
  const g = (sx * dy2 - dx2 * sy) / D, h = (dx1 * sy - sx * dy1) / D;
  // จุด (u,v) บนป้าย → a*u + b*v + o : u ไปทางขวา v ลงล่าง (0..1)
  const a = new THREE.Vector3(x1 - x0 + g * x1, y1 - y0 + g * y1, -g), b = new THREE.Vector3(x3 - x0 + h * x3, y3 - y0 + h * y3, -h), o = new THREE.Vector3(x0, y0, -1), k = size * 2 / (a.length() + b.length());
  const at = o.clone().addScaledVector(a, .5).addScaledVector(b, .5).multiplyScalar(k), normal = b.clone().cross(a).normalize();
  if (!isFinite(k) || at.z > 0) return null; if (normal.dot(at) > 0) normal.negate();
  return { at: at.applyQuaternion(quat).add(pos), normal: normal.applyQuaternion(quat), far: at.distanceTo(pos), skew: Math.abs(a.length() / b.length() - 1) };
}

// อ่าน QR จากภาพ RGBA คืนข้อความกับมุมในพิกัดจอ -1..1 (sx, sy = ภาพกล้องกว้าง/สูงเกินจอกี่เท่า)
export function readQr({ data, w, h, sx = 1, sy = 1 }) {
  const r = window.jsQR?.(data, w, h, { inversionAttempts: 'dontInvert' }), l = r?.location; if (!r?.data) return null;
  let c = [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner].map(p => [(p.x / w * 2 - 1) * sx, (1 - p.y / h * 2) * sy]);
  const cross = (c[1][0] - c[0][0]) * (c[3][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[3][0] - c[0][0]);
  if (cross > 0) c = c.map(([x, y]) => [x, -y]); // ภาพจากการ์ดจอกลับหัว
  return { text: r.data, corners: c };
}
export function luma(px, w, h, stride) { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0, j = 0; y < h; y++) for (let x = 0, i = y * stride; x < w; x++, i++, j += 4) { d[j] = d[j + 1] = d[j + 2] = px[i]; d[j + 3] = 255; } return d; }

/* ---------- แบบที่ 1: WebXR (Chrome บน Android ใช้ ARCore ในเครื่อง) ---------- */
export async function startXR({ scene, ui, tick, ended }) {
  const ses = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor'], optionalFeatures: ['dom-overlay', 'hit-test', 'camera-access'], domOverlay: { root: ui } });
  const ren = new THREE.WebGLRenderer({ antialias: true, alpha: true }), cam = new THREE.PerspectiveCamera(60, 1, .05, 60); ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.xr.enabled = true; ren.xr.setReferenceSpaceType('local-floor');
  let hit = null, floor = null, seen = 0; const has = f => ses.enabledFeatures ? ses.enabledFeatures.includes(f) : false;
  if (ses.requestHitTestSource) try { hit = await ses.requestHitTestSource({ space: await ses.requestReferenceSpace('viewer') }); } catch {}
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ toneMapped: false })), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); let rt = null, buf = null;
  const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), up = new THREE.Vector3();
  const grab = view => {
    const tex = has('camera-access') && view.camera && ren.xr.getCameraTexture(view.camera); if (!tex) return null;
    const k = Math.min(1, 1280 / Math.max(view.camera.width, view.camera.height)), w = Math.round(view.camera.width * k), h = Math.round(view.camera.height * k);
    if (!rt || rt.width !== w || rt.height !== h) { rt?.dispose(); rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); buf = new Uint8Array(w * h * 4); }
    quad.material.map = tex; quad.material.needsUpdate = !quad.userData.set; quad.userData.set = true;
    const old = ren.getRenderTarget(), auto = ren.xr.enabled; ren.xr.enabled = false; ren.setRenderTarget(rt); ren.render(quad, flat); ren.readRenderTargetPixels(rt, 0, 0, w, h, buf); ren.setRenderTarget(old); ren.xr.enabled = auto;
    const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) d.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); return { data: d, w, h };
  };
  ren.setAnimationLoop((t, frame) => { // ต้องตั้งก่อนเริ่ม session ไม่งั้นลูปของหน้าเว็บจะวิ่งซ้อนกับลูปของ AR
    if (!frame) return; const space = ren.xr.getReferenceSpace(), vp = frame.getViewerPose(space);
    if (vp) {
      const v = vp.views[0], q = v.transform; pos.set(q.position.x, q.position.y, q.position.z); quat.set(q.orientation.x, q.orientation.y, q.orientation.z, q.orientation.w);
      if (hit) { let r = null; try { r = frame.getHitTestResults(hit)[0]?.getPose(space)?.transform; } catch { hit = null; } if (r) { up.set(0, 1, 0).applyQuaternion(new THREE.Quaternion(r.orientation.x, r.orientation.y, r.orientation.z, r.orientation.w)); const y = r.position.y, dh = pos.y - y; if (up.y > .92 && dh > .6 && dh < 2.3) { if (floor == null || y < floor - .12) { floor = y; seen = 1; } else if (Math.abs(y - floor) < .12) { floor += (y - floor) * .08; seen++; } } } }
      tick({ t: t / 1000, pos, quat, P: v.projectionMatrix, floor: hit ? floor ?? 0 : 0, ok: (!hit || seen > 8) && !vp.emulatedPosition, why: vp.emulatedPosition ? 'move' : 'floor', grab: () => grab(v), auto: has('camera-access') });
    } else tick({ t: t / 1000, ok: false, why: 'move', pos, quat, floor: floor ?? 0, P: null, grab: () => null });
    ren.render(scene, cam);
  });
  ses.addEventListener('end', () => { ren.setAnimationLoop(null); hit?.cancel?.(); ren.dispose(); ended(); });
  await ren.xr.setSession(ses);
  return { stop: () => ses.end().catch(() => {}), name: 'webxr' };
}

/* ---------- แบบที่ 2: XR Engine ของ Niantic Spatial (8th Wall) สำหรับ iPhone ---------- */
const ENGINE = 'https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1.0.0/dist/xr.js';
let loading;
export const load8 = (src = ENGINE) => loading ||= new Promise((ok, no) => {
  if (window.XR8) return ok(); const s = document.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous'; s.dataset.preloadChunks = 'slam';
  s.onerror = () => { loading = null; no(new Error('โหลดตัวติดตามไม่สำเร็จ')); }; addEventListener('xrloaded', () => ok(), { once: true }); document.head.append(s);
}).then(() => window.XR8.loadChunk?.('slam'));
// tall = ความสูงของมือถือจากพื้นโดยประมาณ ใช้เป็นไม้บรรทัดให้ระยะเป็นเมตร จึงเริ่มได้ทันทีโดยไม่ต้องขยับเครื่องวัดห้องก่อน
export async function start8({ scene, canvas, tick, ended, failed, tall = 1.4, signs = false }) {
  const XR8 = window.XR8, cam = new THREE.PerspectiveCamera(60, 1, .05, 60); cam.matrixAutoUpdate = true;
  let ren, px = null, stopped = false, seen = 0, far = 0, was = null; const f = new THREE.Vector3(); const pos = new THREE.Vector3(0, tall, 0), quat = new THREE.Quaternion(), P = new Float32Array(16);
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * d; canvas.height = innerHeight * d; }; size();
  XR8.clearCameraPipelineModules(); XR8.XrController.configure({ scale: 'responsive' });
  const grab = () => { if (!px?.pixels) return null; const w = px.cols, h = px.rows, a = w / h, b = canvas.width / canvas.height; return { data: luma(px.pixels, w, h, px.rowBytes), w, h, sx: a > b ? a / b : 1, sy: a > b ? 1 : b / a }; };
  XR8.addCameraPipelineModules([XR8.GlTextureRenderer.pipelineModule(), XR8.XrController.pipelineModule(), ...(signs ? [XR8.CameraPixelArray.pipelineModule({ luminance: true, maxDimension: 1280 })] : []), {
    name: 'nan-guide',
    onStart: ({ GLctx }) => { ren = new THREE.WebGLRenderer({ canvas, context: GLctx, alpha: false, antialias: true }); ren.autoClear = false; ren.setSize(canvas.width, canvas.height, false); XR8.XrController.updateCameraProjectionMatrix({ origin: { x: 0, y: tall, z: 0 }, facing: { w: 1, x: 0, y: 0, z: 0 }, cam: { pixelRectWidth: canvas.width, pixelRectHeight: canvas.height, nearClipPlane: .05, farClipPlane: 60 } }); },
    onUpdate: ({ processGpuResult, processCpuResult }) => {
      px = processGpuResult?.camerapixelarray || px; const r = processCpuResult?.reality; if (!r?.rotation) return;
      quat.set(r.rotation.x, r.rotation.y, r.rotation.z, r.rotation.w); pos.set(r.position.x, r.position.y, r.position.z); if (r.intrinsics) { P.set(r.intrinsics); cam.projectionMatrix.fromArray(P); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
      cam.position.copy(pos); cam.quaternion.copy(quat); const good = r.trackingStatus === 'NORMAL';
      // ต้องเห็นพื้นและขยับเล็กน้อยก่อน ระบบจึงรู้ขนาดจริง ถ้าเริ่มจากผนังล้วน ๆ ระยะจะเพี้ยน
      if (good && seen < 1) { f.set(0, 0, -1).applyQuaternion(quat); if (was) far += Math.min(.05, was.distanceTo(pos)); (was ||= new THREE.Vector3()).copy(pos); if (f.y < -.34 && far > .12) seen = 1; }
      const ok = good && seen >= 1;
      tick({ t: performance.now() / 1000, pos, quat, P, floor: 0, ok, why: seen < 1 ? 'floor' : 'move', grab, auto: true });
    },
    onRender: () => { if (!ren) return; ren.resetState(); ren.clearDepth(); ren.render(scene, cam); ren.resetState(); },
    onDeviceOrientationChange: size, onException: e => { console.error(e); if (!stopped) { stopped = true; try { XR8.stop(); } catch {} failed(e); } },
    onCameraStatusChange: ({ status }) => { if (status === 'failed' && !stopped) { stopped = true; failed(new Error('camera')); } },
  }]);
  XR8.run({ canvas, allowedDevices: XR8.XrConfig.device().ANY });
  return { stop: () => { if (stopped) return; stopped = true; XR8.stop(); XR8.clearCameraPipelineModules(); ended(); }, name: 'slam' };
}
