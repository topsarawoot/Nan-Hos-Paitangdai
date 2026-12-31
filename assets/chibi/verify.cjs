/* Run with Node.js in any working directory. No downloads or side effects. */
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(path.join(__dirname, name));
const people = JSON.parse(read('manifest.json'));
const hashes = read('SHA256SUMS').toString().trim().split('\n');
let totalBytes = 0;
for (const line of hashes) {
  const [digest, name] = line.split('  ');
  const buf = read(name);
  assert.equal(createHash('sha256').update(buf).digest('hex'), digest, name);
  totalBytes += buf.length;
}
assert.equal(people.length, 18);
const html = read('START.html').toString();
let count = 0;
for (const [idx, entry] of people.entries()) {
  const id = entry.id;
  assert.equal(id.slice(0,2), String(idx+1).padStart(2,'0'));
  assert.ok(html.includes('id="'+id+'"'));
  assert.equal(entry.palette_sRGB.length, 6);
  assert.equal(entry.files.length, 7);
  for (const f of entry.files) {
    assert.ok(f.startsWith(id+'/') && html.includes('"'+f+'"'), f);
    assert.ok(read(f).length > 0);
  }
  for (const face of ['Front','Side','Back','Pose','Turnaround']) {
    const image = read(id+'/'+face+'.png');
    assert.equal(image.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  }
  const glb = read(id+'/'+id+'_Blockout.glb');
  assert.equal(glb.subarray(0,4).toString(),'glTF');
  assert.equal(glb.readUInt32LE(4),2);
  assert.equal(glb.readUInt32LE(8),glb.length);
  assert.equal(glb.subarray(16,20).toString(),'JSON');
  const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
  assert.ok(doc.meshes.length > 0);
  assert.ok(!doc.buffers.some(b=>b.uri));
  count += doc.meshes.length;
}
console.log('OK | '+people.length+' characters | '+count+' GLB meshes | '+hashes.length+' SHA-256 checks | '+totalBytes+' bytes');
