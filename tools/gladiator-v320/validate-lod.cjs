/* Native V320 LOD contract: Node built-ins only; no generator, network or browser. */
'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');
const SOURCE = 'gladiator-male-muscle-v320.glb';
const OUTPUT = 'assets/naval/gladiator-lod-v320.bin';
const SOURCE_SHA = 'a1241e07d62782165b9e9645fcac6ddd40a909f1f134535df22f7ef2077627f2';
const POSITION_SHA = 'f550cde92fb57abfead996ae7ffbd782658b40fe157592f1a6f7a5f0234bef7e';
const INDEX_SHA = 'ccb69aa21069d0c4b237f0d079476fb02e3197c2a5835996a8491f866fd22622';
const NAMES = ['Thin', 'Heavy', 'Muscular', 'Soft', 'JawWide', 'JawNarrow', 'NoseLong', 'NoseShort', 'CheekFull', 'CheekLean'];
const BUDGETS = [14000, 8000];
const ERRORS = [.004, .009];
const WIDTHS = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16};
const COMPONENTS = {
  5121: [1, 'readUInt8', 'writeUInt8'],
  5123: [2, 'readUInt16LE', 'writeUInt16LE'],
  5125: [4, 'readUInt32LE', 'writeUInt32LE'],
  5126: [4, 'readFloatLE', 'writeFloatLE']
};
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function decodeGlb(bytes) {
  assert(bytes.length >= 28, 'GLB header');
  assert.equal(bytes.readUInt32LE(0), 0x46546c67, 'GLB magic');
  assert.equal(bytes.readUInt32LE(4), 2, 'GLB version');
  assert.equal(bytes.readUInt32LE(8), bytes.length, 'GLB declared length');
  const jsonLength = bytes.readUInt32LE(12);
  assert.equal(jsonLength % 4, 0, 'GLB JSON alignment');
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a, 'GLB JSON chunk');
  assert(28 + jsonLength <= bytes.length, 'GLB JSON bounds');
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  assert.equal(bytes.readUInt32LE(24 + jsonLength), 0x004e4942, 'GLB BIN chunk');
  const binLength = bytes.readUInt32LE(20 + jsonLength), binStart = 28 + jsonLength;
  assert.equal(binStart + binLength, bytes.length, 'GLB binary bounds');
  assert.equal(gltf.buffers.length, 1, 'Single embedded buffer');
  assert(!gltf.buffers[0].uri, 'No external source buffer');
  assert(gltf.buffers[0].byteLength <= binLength, 'GLB buffer length');
  const bin = bytes.subarray(binStart);

  function raw(viewId, offset, count, type, width) {
    const view = gltf.bufferViews[viewId], component = COMPONENTS[type];
    assert(view && component, 'Supported buffer view/component');
    assert.equal(view.buffer, 0, 'Embedded buffer view');
    assert(Number.isInteger(count) && count >= 0, 'Accessor count');
    const [size, reader] = component, stride = view.byteStride || size * width;
    assert(stride >= size * width && stride % size === 0, 'Accessor stride');
    assert(Number.isInteger(offset) && offset >= 0, 'Accessor offset');
    const needed = count ? (count - 1) * stride + size * width : 0;
    assert(offset + needed <= view.byteLength, 'Accessor exceeds its buffer view');
    const start = (view.byteOffset || 0) + offset;
    assert(start + needed <= gltf.buffers[0].byteLength, 'Accessor exceeds binary buffer');
    const values = new Array(count * width);
    for (let i = 0; i < count; i++) for (let j = 0; j < width; j++) {
      const value = bin[reader](start + i * stride + j * size);
      assert(Number.isFinite(value), 'Finite source attribute/morph');
      values[i * width + j] = value;
    }
    return values;
  }
  function accessor(id) {
    const a = gltf.accessors[id];
    assert(a && WIDTHS[a.type] && COMPONENTS[a.componentType], 'Supported accessor');
    assert(!a.normalized, 'Native attributes are not normalized integer encodings');
    const width = WIDTHS[a.type];
    const values = a.bufferView == null ? Array(a.count * width).fill(0) : raw(a.bufferView, a.byteOffset || 0, a.count, a.componentType, width);
    if (a.sparse) {
      const s = a.sparse;
      assert(s.count > 0 && s.count <= a.count, 'Sparse count');
      assert([5121, 5123, 5125].includes(s.indices.componentType), 'Sparse index component');
      const indices = raw(s.indices.bufferView, s.indices.byteOffset || 0, s.count, s.indices.componentType, 1);
      const sparse = raw(s.values.bufferView, s.values.byteOffset || 0, s.count, a.componentType, width);
      indices.forEach((index, i) => {
        assert(index < a.count && (i === 0 || index > indices[i - 1]), 'Sparse indices ordered and in range');
        for (let j = 0; j < width; j++) values[index * width + j] = sparse[i * width + j];
      });
    }
    return {values, count: a.count, type: a.type, componentType: a.componentType};
  }
  return {gltf, accessor, binStart};
}

function packed(values, type) {
  const [size, , writer] = COMPONENTS[type], bytes = Buffer.alloc(values.length * size);
  values.forEach((v, i) => bytes[writer](v, i * size));
  return bytes;
}

function validate(source, lod, manifest, buildReport) {
  // Pin the entire source, including every attribute, sparse morph, rig and image.
  // The LOD file contains only indices; it cannot carry substitute vertex data.
  assert.equal(source.length, 8191884, 'Frozen source byte length');
  assert.equal(sha(source), SOURCE_SHA, 'Frozen source GLB hash: attributes and morphs unchanged');
  assert.equal(buildReport.output, SOURCE);
  assert.equal(buildReport.sha256, SOURCE_SHA);
  assert.equal(buildReport.bytes, source.length);
  assert.equal(manifest.source, SOURCE);
  assert.equal(manifest.sourceSha256, SOURCE_SHA, 'LOD source SHA matches frozen GLB');
  assert.equal(manifest.sourceBytes, source.length);
  assert.equal(manifest.output, OUTPUT);
  assert.equal(manifest.sha256, sha(lod), 'LOD binary hash');
  assert.equal(manifest.bytes, lod.length);

  const decoded = decodeGlb(source), {gltf, accessor} = decoded;
  const nodes = gltf.nodes.filter(n => n.name === 'GladiatorSkin');
  assert.equal(nodes.length, 1, 'One source body');
  const mesh = gltf.meshes[nodes[0].mesh];
  assert.equal(mesh.primitives.length, 1, 'One body primitive');
  assert.deepEqual(mesh.extras.targetNames, NAMES, 'Source morph order');
  const primitive = mesh.primitives[0];
  assert.equal(primitive.mode ?? 4, 4, 'Triangle primitive');
  const position = accessor(primitive.attributes.POSITION), sourceIndex = accessor(primitive.indices);
  assert.equal(position.type, 'VEC3');
  assert.equal(position.componentType, 5126);
  assert.equal(position.count, 15804, 'Native body vertex count');
  assert.equal(sourceIndex.type, 'SCALAR');
  assert.equal(sourceIndex.count, 79728, 'Native source index count');
  assert(sourceIndex.values.every(v => Number.isInteger(v) && v >= 0 && v < position.count), 'Source index range');
  const positionHash = sha(packed(position.values, 5126)), indexHash = sha(packed(sourceIndex.values, 5125));
  assert.equal(positionHash, POSITION_SHA, 'Frozen source position fingerprint');
  assert.equal(indexHash, INDEX_SHA, 'Frozen source topology fingerprint');
  assert.equal(manifest.sourceGeometry.positionSha256, positionHash, 'LOD source position fingerprint');
  assert.equal(manifest.sourceGeometry.indicesSha256, indexHash, 'LOD source index fingerprint');
  assert.deepEqual(manifest.sourceGeometry.morphNames, NAMES, 'LOD morph order');
  assert.equal(manifest.vertices, position.count);
  assert.equal(manifest.sourceTriangles, sourceIndex.count / 3);

  const attributeHashes = {};
  for (const [name, id] of Object.entries(primitive.attributes)) {
    const a = accessor(id);
    assert.equal(a.count, position.count, `${name} source vertex layout`);
    attributeHashes[name] = sha(packed(a.values, a.componentType));
  }
  assert.deepEqual(Object.keys(attributeHashes).sort(), ['JOINTS_0', 'NORMAL', 'POSITION', 'TEXCOORD_0', 'WEIGHTS_0']);
  assert.equal(primitive.targets.length, NAMES.length);
  const locked = new Set(), morphHashes = {};
  for (let m = 0; m < NAMES.length; m++) {
    assert.deepEqual(Object.keys(primitive.targets[m]), ['POSITION'], 'Index-only LOD source target contract');
    const a = accessor(primitive.targets[m].POSITION);
    assert.equal(a.count, position.count, 'Morph vertex layout');
    assert.equal(a.type, 'VEC3');
    assert.equal(a.componentType, 5126);
    morphHashes[NAMES[m]] = sha(packed(a.values, 5126));
    if (m >= 4) for (let i = 0; i < position.count; i++) {
      if (Math.hypot(a.values[i * 3], a.values[i * 3 + 1], a.values[i * 3 + 2]) > 1e-7) locked.add(i);
    }
  }
  assert.equal(locked.size, 1069, 'All authored face-control vertices');
  assert.equal(manifest.sourceGeometry.lockedFaceVertices, locked.size);

  assert(lod.length >= 20 && lod.length % 4 === 0, 'LOD header/alignment');
  const header = Array.from({length: 5}, (_, i) => lod.readUInt32LE(i * 4));
  assert.equal(header[0], 0x10610d, 'LOD magic');
  assert.equal(header[1], 15804, 'LOD source vertex layout');
  assert.equal(header[2], 79728, 'LOD source index layout');
  assert.equal(lod.length, 20 + (header[3] + header[4]) * 4, 'Index-only exact payload length');
  assert.equal(manifest.levels.length, 2, 'Two LOD levels');
  const extents = [0, 1, 2].map(axis => {
    let min = Infinity, max = -Infinity;
    for (let i = axis; i < position.values.length; i += 3) { min = Math.min(min, position.values[i]); max = Math.max(max, position.values[i]); }
    return max - min;
  });
  const scale = Math.max(...extents), levels = [];
  let offset = 20;
  for (let level = 0; level < 2; level++) {
    const count = header[3 + level], record = manifest.levels[level];
    assert(count > 0 && count % 3 === 0, 'LOD triangle index count');
    assert.equal(record.targetTriangles, BUDGETS[level], 'LOD target triangle budget');
    assert(count / 3 <= BUDGETS[level], 'LOD triangle budget');
    assert.equal(record.triangles, count / 3, 'Reported LOD triangle count');
    assert(Number.isFinite(record.relativeError) && record.relativeError >= 0 && record.relativeError <= ERRORS[level], 'Generator error limit');
    assert(Math.abs(record.positionScaleMeters - scale) < 1e-6, 'Generator scale matches source bounds');
    assert(Math.abs(record.reportedErrorMeters - record.relativeError * record.positionScaleMeters) < 1e-10, 'Reported error units');
    const used = new Set();
    for (let i = 0; i < count; i++) {
      const index = lod.readUInt32LE(offset + i * 4);
      assert(index < position.count, 'LOD index range');
      used.add(index);
    }
    for (const index of locked) assert(used.has(index), `LOD ${level + 1} dropped active face-control vertex ${index}`);
    levels.push({triangles: count / 3, activeFaceVertices: locked.size, usedVertices: used.size});
    offset += count * 4;
  }
  assert(header[4] < header[3] && header[3] < header[2], 'LOD levels strictly reduce indices');
  return {ok: true, source: SOURCE, sourceSha256: SOURCE_SHA, asset: OUTPUT, bytes: lod.length, sha256: sha(lod), vertices: position.count, sourceIndices: sourceIndex.count, levels, attributeHashes, morphHashes};
}

function selfTest(source, lod, manifest, buildReport) {
  const clone = value => JSON.parse(JSON.stringify(value));
  let rejected = 0;
  function rejects(fn, pattern) { assert.throws(fn, pattern); rejected++; }
  for (const field of ['positionSha256', 'indicesSha256']) {
    const bad = clone(manifest); bad.sourceGeometry[field] = '0'.repeat(64);
    rejects(() => validate(source, lod, bad, buildReport), /source (position|index) fingerprint/);
  }
  const stale = clone(manifest); stale.sourceSha256 = '0'.repeat(64);
  rejects(() => validate(source, lod, stale, buildReport), /source SHA/);
  const {gltf, binStart, accessor} = decodeGlb(source);
  const p = gltf.meshes[gltf.nodes.find(n => n.name === 'GladiatorSkin').mesh].primitives[0];
  for (const id of [p.attributes.WEIGHTS_0, p.targets[4].POSITION]) {
    const a = gltf.accessors[id], value = a.sparse ? a.sparse.values : a;
    const changed = Buffer.from(source);
    changed[binStart + (gltf.bufferViews[value.bufferView].byteOffset || 0) + (value.byteOffset || 0)] ^= 1;
    rejects(() => validate(changed, lod, manifest, buildReport), /Frozen source GLB hash/);
  }
  function changedLod(mutator, pattern) {
    const bad = Buffer.from(lod), record = clone(manifest); mutator(bad);
    record.sha256 = sha(bad);
    rejects(() => validate(source, bad, record, buildReport), pattern);
  }
  changedLod(b => b.writeUInt32LE(15803, 4), /source vertex layout/);
  changedLod(b => b.writeUInt32LE(15804, 20), /index range/);
  const face = p.targets.slice(4).map(t => accessor(t.POSITION).values);
  const active = i => face.some(d => Math.hypot(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]) > 1e-7);
  let locked = 0, replacement = 0;
  while (!active(locked)) locked++;
  while (active(replacement)) replacement++;
  for (let level = 0; level < 2; level++) changedLod(b => {
    const start = 20 + (level ? b.readUInt32LE(12) * 4 : 0), count = b.readUInt32LE(12 + level * 4);
    for (let i = 0; i < count; i++) if (b.readUInt32LE(start + i * 4) === locked) b.writeUInt32LE(replacement, start + i * 4);
  }, /dropped active face-control vertex/);
  const budget = clone(manifest); budget.levels[0].targetTriangles = 15000;
  rejects(() => validate(source, lod, budget, buildReport), /target triangle budget/);
  return rejected;
}

if (require.main === module) {
  const source = fs.readFileSync(path.join(ROOT, SOURCE)), lod = fs.readFileSync(path.join(ROOT, OUTPUT));
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/naval/gladiator-lod-v320.json')));
  const buildReport = JSON.parse(fs.readFileSync(path.join(__dirname, 'build-report.json')));
  const report = validate(source, lod, manifest, buildReport);
  if (process.argv.includes('--self-test')) report.rejectedInvalidContracts = selfTest(source, lod, manifest, buildReport);
  console.log(JSON.stringify(report, null, 2));
}

module.exports = {validate, selfTest};
