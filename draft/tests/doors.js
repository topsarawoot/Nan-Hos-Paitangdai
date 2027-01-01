// ทุกประตู ลิฟต์ และบันไดในแผนที่ต้องมองเห็น ไม่จมหลังผนัง: node draft/tests/doors.js 8140
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  await p.goto(`http://localhost:${process.argv[2] || 8140}/`); await p.waitForFunction(() => window.app?.map && app.Scene.ok); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const v = app.Scene.preview(), bad = []; let n = 0;
    for (const k of app.map.nodes) {
      if (k.at || k.gone || k.door_heading == null) continue; n++;
      const g = v.build(k); g.visible = true; v.stage.updateMatrixWorld(true);
      const r = k.door_heading * Math.PI / 180, hit = new THREE.Raycaster(new THREE.Vector3(k.x, 1.2, k.y), new THREE.Vector3(Math.sin(r), 0, -Math.cos(r)), .01, 4).intersectObjects(g.children, true).find(h => h.object.visible);
      if (hit?.object.userData.door !== k.id) bad.push(`${k.id} ${hit ? hit.object.name || '?' : 'ไม่มี'} ${hit?.distance.toFixed(2)}`); v.dispose(g);
    }
    v.release(); return { n, bad };
  });
  console.log(r.bad.length ? 'FAIL' : 'ok', `มองเห็นประตู ${r.n - r.bad.length}/${r.n}`, r.bad.slice(0, 20)); await b.close(); process.exit(r.bad.length ? 1 : 0);
})();
