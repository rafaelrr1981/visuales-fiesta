// LECTOR DE .GLB: lo usa Vector 3D para los modelos del usuario
// lector mínimo de glTF binario (.glb): mallas sin comprimir con su transformación, UV, colores de vértice y la textura base
export async function parseGLB(buf) {
  const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('No es un archivo .glb');
  let off = 12, json = null, bin = null;
  while (off < buf.byteLength) { const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len))); else if (type === 0x004E4942) bin = new Uint8Array(buf, off + 8, len); off += 8 + len; }
  if (!json) throw new Error('GLB sin descripción');
  const ext = json.extensionsUsed || []; if (ext.includes('KHR_draco_mesh_compression') || ext.includes('EXT_meshopt_compression')) throw new Error('Este .glb está comprimido (Draco/Meshopt). Expórtalo sin compresión.');
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const acc = i => { const a = json.accessors[i], bv = json.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type], cnt = a.count;
    const stride = bv.byteStride || n * T.BYTES_PER_ELEMENT, start = bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0), out = new Float32Array(cnt * n), d = new DataView(bin.buffer);
    const rd = { 5120: (o) => d.getInt8(o), 5121: o => d.getUint8(o), 5122: o => d.getInt16(o, true), 5123: o => d.getUint16(o, true), 5125: o => d.getUint32(o, true), 5126: o => d.getFloat32(o, true) }[a.componentType];
    const norm = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] || 1 : 1;
    for (let k = 0; k < cnt; k++) for (let c = 0; c < n; c++) out[k * n + c] = rd(start + k * stride + c * T.BYTES_PER_ELEMENT) / norm;
    return { v: out, n }; };
  const mat4 = nd => { if (nd.matrix) return nd.matrix.slice(); const t = nd.translation || [0, 0, 0], r = nd.rotation || [0, 0, 0, 1], s = nd.scale || [1, 1, 1], [x, y, z, w] = r;
    return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
      2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
  const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return r; };
  const P = [], N = [], U = [], C = [], I = []; let base = 0, image = null, hasN = true, hasU = false, hasC = false;
  const visit = (ni, parent) => { const nd = json.nodes[ni], M = mul(parent, mat4(nd));
    if (nd.mesh != null) for (const pr of json.meshes[nd.mesh].primitives) { if (pr.mode != null && pr.mode !== 4) continue;
      const pa = acc(pr.attributes.POSITION).v, cnt = pa.length / 3;
      for (let k = 0; k < cnt; k++) { const x = pa[k * 3], y = pa[k * 3 + 1], z = pa[k * 3 + 2]; P.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]); }
      if (pr.attributes.NORMAL != null) { const na = acc(pr.attributes.NORMAL).v; for (let k = 0; k < cnt; k++) { const x = na[k * 3], y = na[k * 3 + 1], z = na[k * 3 + 2]; N.push(M[0] * x + M[4] * y + M[8] * z, M[1] * x + M[5] * y + M[9] * z, M[2] * x + M[6] * y + M[10] * z); } } else hasN = false;
      if (pr.attributes.TEXCOORD_0 != null) { hasU = true; const ua = acc(pr.attributes.TEXCOORD_0).v; for (let k = 0; k < ua.length; k++) U.push(ua[k]); } else for (let k = 0; k < cnt * 2; k++) U.push(0);
      if (pr.attributes.COLOR_0 != null) { hasC = true; const ca = acc(pr.attributes.COLOR_0); for (let k = 0; k < cnt; k++) C.push(ca.v[k * ca.n], ca.v[k * ca.n + 1], ca.v[k * ca.n + 2], 1); } else for (let k = 0; k < cnt; k++) C.push(1, 1, 1, 1);
      if (pr.indices != null) { const ia = acc(pr.indices).v; for (let k = 0; k < ia.length; k++) I.push(ia[k] + base); } else for (let k = 0; k < cnt; k++) I.push(k + base);
      if (!image && pr.material != null) { const mt = json.materials[pr.material], ti = mt && mt.pbrMetallicRoughness && mt.pbrMetallicRoughness.baseColorTexture;
        if (ti) { const tx = json.textures[ti.index], im = json.images[tx.source]; if (im.bufferView != null) { const bv = json.bufferViews[im.bufferView]; image = new Blob([bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength)], { type: im.mimeType || 'image/png' }); } } }
      base += cnt; }
    for (const ch of nd.children || []) visit(ch, M); };
  const scene = json.scenes ? json.scenes[json.scene || 0] : { nodes: json.nodes.map((_, i) => i) };
  for (const ni of scene.nodes) visit(ni, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  if (!P.length) throw new Error('El .glb no tiene mallas');
  return { pos: new Float32Array(P), nrm: hasN ? new Float32Array(N) : null, uv: hasU ? new Float32Array(U) : null, col: hasC && !image ? new Float32Array(C) : null, idx: new Uint32Array(I), image };
}
