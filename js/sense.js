// อ่านเซนเซอร์และกล้องเพื่อรู้ว่าเดินถึงไหน: นับก้าว / อ่าน QR บนป้ายเลขจุด (ทั้งหมดทำในเครื่อง ไม่ส่งภาพออก)
const Sense = (() => {
  // นับก้าวจากแรงสั่นของเครื่อง ก้าวเดียวโดด ๆ (เช่น ขยับมือ) ไม่นับ ต้องมีจังหวะต่อเนื่อง
  function stepper(cb) {
    let g = 9.8, s = 0, peak = 0, last = -9e9, held = false;
    return (x, y, z, t) => {
      const m = Math.hypot(x, y, z); g += (m - g) * .03; s += (m - g - s) * .3;
      if (s > peak) peak = s;
      if (s < 0) {
        if (peak > .8 && t - last > 280) { const run = t - last < 1500; if (run) { cb(held ? 2 : 1); held = false; } else held = true; last = t; }
        peak = 0;
      }
    };
  }

  // ระยะตามทางเดินหนึ่งช่วง ประเมินหลายความยาวก้าวพร้อมกัน
  // น้ำหนักและขอบเขตเป็นค่าตั้งต้นสำหรับทดสอบ ไม่ใช่ความแม่นยำที่วัดหน้างาน
  function progress(length, pace, start = 0) {
    const samples = [-2, -1, 0, 1, 2].map((i, k) => ({
      stride: pace * (1 + .1 * i), weight: [1, 4, 6, 4, 1][k] / 16
    }));
    let count = 0, turning = 0;
    function estimate() {
      let position = 0, near = 0, spread = 0, turnStride = 0;
      for (const { stride, weight } of samples) {
        const x = start + count * stride;
        position += weight * x;
        spread += weight * Math.abs(x - start - count * pace);
        // ทางเลี้ยวเป็นหลักฐานได้เฉพาะเมื่อระยะที่เดินมาสอดคล้องกับแยก
        if (Math.abs(length - x) <= Math.min(4, length * .25)) {
          near += weight;
          turnStride += weight * stride;
        }
      }
      return { position, near, turnStride, uncertain: spread > 2 || position > length + 1 };
    }
    return {
      forward(n) { count += n; turning = 0; return estimate(); },
      turn(n) {
        const { near, turnStride, uncertain } = estimate();
        if (count < 3 || near < .65 || uncertain) return null;
        turning += n;
        // ให้น้ำหนักเฉพาะระยะก้าวที่เข้าได้กับแยก ใช้เพียงช่วงถัดไป ไม่บันทึก
        return turning >= 3 ? { count: turning, pace: turnStride / near } : null;
      },
      interrupt() { turning = 0; }
    };
  }

  // QR บนผนังเป็นสี่เหลี่ยมจัตุรัส: ดูความเอียงของมุมทั้งสี่แล้วคำนวณว่าผนังหันไปทางไหนเทียบกับกล้อง
  // c = มุม [บนซ้าย บนขวา ล่างขวา ล่างซ้าย] เป็นสัดส่วน 0..1 ของภาพ, q = ทิศกล้อง; คืนทิศที่คนยืนหันเมื่อมองป้ายตรง ๆ
  function wall(c, fov, aspect, q) {
    const ty = Math.tan(fov * Math.PI / 360), tx = ty * aspect, p = c.map(([x, y]) => [(2 * x - 1) * tx, (1 - 2 * y) * ty]);
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1; if (Math.abs(D) < 1e-9) return null;
    const g = (sx * dy2 - dx2 * sy) / D, a = x1 - x0 + g * x1, b = y1 - y0 + g * y1; // แกนขวาของป้ายในพิกัดกล้อง (ลึก = -z)
    let v = [a, b, -g]; const n = Math.hypot(...v); if (!n) return null; v = v.map(k => k / n);
    const [x, y, z] = v, ix = q.w * x + q.y * z - q.z * y, iy = q.w * y + q.z * x - q.x * z, iz = q.w * z + q.x * y - q.y * x, iw = -q.x * x - q.y * y - q.z * z;
    const X = ix * q.w - iw * q.x - iy * q.z + iz * q.y, Zz = iz * q.w - iw * q.z - ix * q.y + iy * q.x;
    return (Math.atan2(X, -Zz) * 180 / Math.PI + 270) % 360;
  }
  let det, loading;
  async function readQr(video, cv) {
    if (det === undefined) { det = null; try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch {} }
    if (det) { try { const r = (await det.detect(video))[0]; return r ? { text: r.rawValue, at: r.cornerPoints.map(p => [p.x / video.videoWidth, p.y / video.videoHeight]) } : null; } catch { det = null; } }
    if (!window.jsQR) { loading ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsQR.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); try { await loading; } catch { loading = null; return null; } }
    const k = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight)); if (!video.videoWidth) return null; // QR บนป้ายละเอียด ย่อเล็กกว่านี้แล้วอ่านไม่ออก
    cv.width = video.videoWidth * k; cv.height = video.videoHeight * k; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(video, 0, 0, cv.width, cv.height);
    const r = jsQR(x.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' }), l = r?.location;
    return r?.data ? { text: r.data, at: [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner].map(p => [p.x / cv.width, p.y / cv.height]) } : null;
  }
  return { stepper, progress, readQr, wall };
})();
if (typeof module !== 'undefined') module.exports = Sense;
