var $=`struct Params { C: vec4f, touch: vec4f, bpos: vec4f, pal0: vec4f, pal1: vec4f, pal2: vec4f, pal3: vec4f,
  a: vec4f, b: vec4f, c: vec4f, d: vec4f, e: vec4f, f: vec4f, g: vec4f, h: vec4f, i: vec4f, l1p: vec4f, l2p: vec4f, l1c: vec4f, l2c: vec4f, };`;var K=`
fn hashu(x: u32) -> f32 { let s = x * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return f32((w >> 22u) ^ w) / 4294967295.0; }
const PI2: f32 = 6.2831853;
fn ramp(t: f32) -> vec3f { let x = clamp(t, 0.0, 1.0) * 3.0; let i = floor(x); let f = smoothstep(0.0, 1.0, fract(x));
  var a = U.pal0.xyz; var b = U.pal1.xyz; if (i >= 0.5) { a = U.pal1.xyz; b = U.pal2.xyz; } if (i >= 1.5) { a = U.pal2.xyz; b = U.pal3.xyz; } if (i >= 2.5) { a = U.pal3.xyz; b = U.pal3.xyz; }
  return mix(a, b, f); }
`,ie=`
fn rnd(ii: u32, k: u32) -> f32 { return hashu(ii + u32(U.f.z) * 7919u + k); }
fn rnd0(ii: u32, k: u32) -> f32 { return hashu(ii + k); }
fn unitv(a: f32, b: f32) -> vec3f { let z = a * 2.0 - 1.0; let r = sqrt(max(0.0, 1.0 - z * z)); let ph = b * PI2; return vec3f(r * cos(ph), z, r * sin(ph)); }
// ruido de gradiente 3D (tipo Perlin) y su versi\xF3n vectorial
fn g3(p: vec3i) -> vec3f { let h = (u32(p.x) * 73856093u) ^ (u32(p.y) * 19349663u) ^ (u32(p.z) * 83492791u); return unitv(hashu(h), hashu(h ^ 0x9e3779b9u)); }
fn gn(p: vec3f) -> f32 { let i = vec3i(floor(p)); let f = fract(p); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  let n000 = dot(g3(i), f); let n100 = dot(g3(i + vec3i(1, 0, 0)), f - vec3f(1, 0, 0)); let n010 = dot(g3(i + vec3i(0, 1, 0)), f - vec3f(0, 1, 0)); let n110 = dot(g3(i + vec3i(1, 1, 0)), f - vec3f(1, 1, 0));
  let n001 = dot(g3(i + vec3i(0, 0, 1)), f - vec3f(0, 0, 1)); let n101 = dot(g3(i + vec3i(1, 0, 1)), f - vec3f(1, 0, 1)); let n011 = dot(g3(i + vec3i(0, 1, 1)), f - vec3f(0, 1, 1)); let n111 = dot(g3(i + vec3i(1, 1, 1)), f - vec3f(1, 1, 1));
  return 1.4 * mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y), mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z); }
fn nz3(p: vec3f) -> vec3f { return vec3f(gn(p), gn(p + vec3f(31.4, 17.1, 5.9)), gn(p + vec3f(-11.7, 41.3, 23.9))); }
fn curl(p: vec3f) -> vec3f { let e = 0.08; let n0 = nz3(p); let nx = nz3(p + vec3f(e, 0, 0)); let ny = nz3(p + vec3f(0, e, 0)); let nz = nz3(p + vec3f(0, 0, e));
  return vec3f((ny.z - n0.z) - (nz.y - n0.y), (nz.x - n0.x) - (nx.z - n0.z), (nx.y - n0.y) - (ny.x - n0.x)) / e; }
fn shapeOf(ii: u32, sh: f32) -> vec3f {
  let u = hashu(ii + 11u); let v = hashu(ii + 23u); let w = hashu(ii + 37u);
  if (sh < 0.5) { return unitv(u, v); }
  let a = u * PI2; let b = v * PI2;
  if (sh < 1.5) { return vec3f(cos(a) * (1.0 + cos(b) * 0.38), sin(b) * 0.38, sin(a) * (1.0 + cos(b) * 0.38)); }
  if (sh < 2.5) { let q = vec3f(u, v, w) * 2.0 - 1.0; return q / max(abs(q.x), max(abs(q.y), abs(q.z))) * 0.8; }
  if (sh < 3.5) { let ha = u * 18.849556 + step(0.5, w) * 3.1415927; return vec3f(cos(ha) * 0.55, u * 2.4 - 1.2, sin(ha) * 0.55); }
  let k = floor(w * 3.0); let rr = 0.7 + k * 0.28; let ra = vec3f(cos(a) * rr, 0.0, sin(a) * rr); let tl = k * 1.05;
  return vec3f(ra.x, ra.y * cos(tl) - ra.z * sin(tl), ra.y * sin(tl) + ra.z * cos(tl)); }
fn spawn(ii: u32, first: bool) {
  let m = U.a.z; var age = 0.0; if (first) { age = rnd(ii, 5u); }
  col[ii] = vec4f(rnd(ii, 31u), rnd(ii, 32u), rnd(ii, 33u), 0.0);
  if (m < 0.5) { pos[ii] = vec4f(unitv(rnd(ii, 1u), rnd(ii, 2u)) * pow(rnd(ii, 3u), 0.33) * U.d.z, age); vel[ii] = vec4f(unitv(rnd(ii, 6u), rnd(ii, 7u)) * 0.2, rnd0(ii, 9u)); }
  else if (m < 4.5) { let sc = 1.0 / U.C.w; pos[ii] = vec4f(U.C.xyz + (vec3f(rnd(ii, 1u), rnd(ii, 2u), rnd(ii, 3u)) - 0.5) * sc * 2.2, age); vel[ii] = vec4f(0, 0, 0, rnd0(ii, 9u)); }
  else if (m < 5.5) { let r = pow(rnd(ii, 1u), 0.6) * 3.2 + 0.15; let arm = floor(rnd(ii, 2u) * 3.0) * (PI2 / 3.0); let a = arm + r * 1.3 + (rnd(ii, 3u) - 0.5) * 0.9;
    pos[ii] = vec4f(cos(a) * r, (rnd(ii, 4u) - 0.5) * 0.12 / (r + 0.4), sin(a) * r, age); let vo = sqrt(1.4 / (r + 0.1)) * U.c.y; vel[ii] = vec4f(-sin(a) * vo, 0.0, cos(a) * vo, rnd0(ii, 9u)); }
  else if (m < 6.5) { pos[ii] = vec4f(shapeOf(ii, U.c.z) * U.d.y, age); vel[ii] = vec4f(0, 0, 0, rnd0(ii, 9u)); }
  else if (m < 7.5) { var a2 = 1.5; if (first) { a2 = rnd(ii, 5u) + 1.0; } pos[ii] = vec4f(0.0, -50.0, 0.0, a2); vel[ii] = vec4f(0, 0, 0, rnd0(ii, 9u)); }
  else if (m < 8.5) { let a = rnd(ii, 1u) * PI2; let r = mix(1.1, 4.5, pow(rnd(ii, 2u), 0.7)); var z = rnd(ii, 3u) * -6.0 - 42.0; if (first) { z = rnd(ii, 3u) * -48.0 + 6.0; }
    pos[ii] = vec4f(cos(a) * r, sin(a) * r, z, 0.0); vel[ii] = vec4f(0, 0, 0, rnd0(ii, 9u)); }
  else { let q = vec2f(rnd(ii, 1u), rnd(ii, 2u)); let dd = vec2f(textureDimensions(depTex)); let cd = vec2f(textureDimensions(camTex));
    let d = textureLoad(depTex, vec2i(min(q * dd, dd - 1.0)), 0).r; let im = textureLoad(camTex, vec2i(min(vec2f(q.x, 1.0 - q.y) * cd, cd - 1.0)), 0);
    let ok = d > 0.06 && U.h.w > 0.5; var a3 = 1.5; if (ok) { a3 = age * 0.2; }
    pos[ii] = vec4f((q.x - 0.5) * U.i.x * 3.2, (q.y - 0.5) * 3.2, d * U.h.z - U.h.z * 0.5, a3); vel[ii] = vec4f(unitv(rnd(ii, 6u), rnd(ii, 7u)) * 0.05, rnd0(ii, 9u)); col[ii] = vec4f(im.rgb, 1.0); }
}
fn lor(Q: vec3f, m: f32) -> vec3f { let x = Q.x; let y = Q.y; let z = Q.z;
  if (m < 1.5) { return vec3f((y - x) * 10.0, x * (28.0 - z) - y, x * y - z * (8.0 / 3.0)); }
  if (m < 2.5) { return vec3f((z - 0.7) * x - y * 3.5, x * 3.5 + (z - 0.7) * y, 0.6 + z * 0.95 - z * z * z / 3.0 - (x * x + y * y) * (1.0 + z * 0.25) + z * x * x * x * 0.1); }
  if (m < 3.5) { return vec3f(sin(y) - x * 0.208186, sin(z) - y * 0.208186, sin(x) - z * 0.208186); }
  return vec3f(-1.89 * x - 4.0 * y - 4.0 * z - y * y, -1.89 * y - 4.0 * z - 4.0 * x - z * z, -1.89 * z - 4.0 * x - 4.0 * y - x * x); }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let ii = gid.x; if (ii >= u32(U.i.z)) { return; }
  if (U.i.w > 0.5) { spawn(ii, true); return; }
  // cada part\xEDcula con su propio reloj (0,35 a 2,2 veces): unas pocas corren y la mayor\xEDa pasea
  let own = 0.35 + 1.5 * hashu(ii + 91u) * hashu(ii + 92u) + 0.35 * hashu(ii + 93u);
  let m = U.a.z; let dt = U.a.y * U.a.w * own;
  let isAtt = m > 0.5 && m < 4.5; let ages = m < 0.5 || isAtt || (m > 6.5 && m < 7.5) || m > 8.5;
  var lifeK = 0.0; if (ages) { lifeK = 1.0; if (isAtt) { lifeK = 0.35; } }
  var p = pos[ii]; var v = vel[ii];
  let age = p.w + U.a.y / (U.b.z * (0.6 + v.w * 0.8)) * lifeK; p.w = age; pos[ii].w = age;
  if (age >= 1.0 && (m < 0.5 || isAtt || m > 8.5)) { spawn(ii, false); p = pos[ii]; v = vel[ii]; }
  var P3 = p.xyz; var V3 = v.xyz; let mus = 1.0 + U.d.w * 0.5;
  if (m < 0.5) {
    V3 += curl(P3 * U.b.y + vec3f(0.0, U.a.x * 0.07, 0.0)) * U.b.x * mus * dt * 0.9; V3.y += U.c.x * dt; V3 -= P3 * dt * 0.05;
    V3 *= max(0.0, 1.0 - U.b.w * dt * 6.0); P3 += V3 * dt;
  } else if (m < 4.5) {
    let h = min(U.f.w * U.a.w * min(U.a.y * 60.0, 2.0) * own, U.f.w * 3.0);
    let k1 = lor(P3, m); let k2 = lor(P3 + k1 * h * 0.5, m);
    V3 = k2 * h / U.a.y; P3 += k2 * h; P3 += nz3(P3 * 3.0 + U.a.x) * U.b.x * 0.0015 / U.C.w;
    if (!(length(P3 - U.C.xyz) * U.C.w < 3.0)) { spawn(ii, false); P3 = pos[ii].xyz; V3 = vel[ii].xyz; }
  } else if (m < 5.5) {
    let r2 = dot(P3, P3) + 0.08; V3 += -P3 * (1.4 / (r2 * sqrt(r2))) * dt; V3.y += -P3.y * 2.5 * dt;
    V3 += curl(P3 * U.b.y * 0.8 + U.a.x * 0.05) * U.b.x * 0.25 * mus * dt; V3 *= 1.0 - U.b.w * dt * 0.5; P3 += V3 * dt;
  } else if (m < 6.5) {
    let tgt = mix(shapeOf(ii, U.c.z), shapeOf(ii, U.c.w), smoothstep(0.0, 1.0, U.d.x)) * U.d.y * (1.0 + U.d.w * 0.06);
    V3 += (tgt - P3) * dt * 9.0; V3 += curl(P3 * U.b.y * 1.6 + U.a.x * 0.2) * U.b.x * mus * dt * 0.6;
    V3 *= max(0.0, 1.0 - (U.b.w + 0.15) * dt * 10.0); P3 += V3 * dt;
  } else if (m < 7.5) {
    if (U.e.z > 0.5 && hashu(ii + 17u + u32(U.f.z)) < U.e.w) {
      P3 = U.bpos.xyz; V3 = unitv(rnd(ii, 41u), rnd(ii, 42u)) * (1.3 + rnd(ii, 43u) * 1.6) * U.f.x; pos[ii].w = 0.0; col[ii] = vec4f(fract(U.bpos.w * 0.618), rnd(ii, 44u), 0.0, 0.0); }
    V3.y += (U.c.x - 0.9) * dt; V3 *= 1.0 - (U.b.w + 0.5) * dt; P3 += V3 * dt;
  } else if (m < 8.5) {
    let sp = dt * 14.0 * mus; let an = U.c.y * dt * 0.25; let ca = cos(an); let sa = sin(an);
    P3 = vec3f(P3.x * ca - P3.y * sa, P3.x * sa + P3.y * ca, P3.z + sp); V3 = vec3f(0.0, 0.0, sp / max(dt, 0.0001));
    P3 += curl(P3 * U.b.y * 0.3) * U.b.x * dt * 0.3; if (P3.z > 7.0) { P3.z -= 48.0; }
  } else {
    V3 += curl(P3 * U.b.y * 1.5 + U.a.x * 0.15) * U.b.x * mus * dt * 0.5; V3.y += U.c.x * dt * 0.5; V3 *= max(0.0, 1.0 - U.b.w * dt * 4.0); P3 += V3 * dt;
  }
  if (U.touch.w > 0.5) { let d = U.touch.xyz - P3; let r2 = max((dot(d, d) + 0.05) / (U.C.w * U.C.w), 0.05);
    V3 += normalize(d) * U.f.y * dt * 3.0 / r2 / U.C.w; if (m < 0.5 || m > 4.5) { P3 += normalize(d) * U.f.y * dt * 0.6 / r2; } }
  if (U.e.z > 0.5 && (m < 0.5 || (m > 5.5 && m < 6.5) || m > 8.5)) { V3 += normalize(P3 + vec3f(0.0001)) * U.f.x * (rnd(ii, 45u) * 1.5 + 0.5); }
  pos[ii] = vec4f(P3, pos[ii].w); vel[ii] = vec4f(V3, vel[ii].w);
}`,Z=`
fn look(ii: u32, wpos: vec3f, vz: f32) -> vec4f {   // rgb = color, a = tama\xF1o
  let p = pos[ii]; let v = vel[ii]; let c = col[ii]; let ageA = p.w; let m = U.a.z;
  let speed = length(v.xyz) * U.C.w; let pr = hashu(ii + 77u); let cby = U.g.w;
  var tc = pr; if (cby < 0.5) { tc = speed / 2.5; } else if (cby < 1.5) { tc = ageA; } else if (cby < 2.5) { tc = wpos.y * 0.25 + 0.5; }
  var base = ramp(tc); if (m > 6.5 && m < 7.5) { base = ramp(fract(c.x + c.y * 0.25)); } if (m > 8.5) { base = c.rgb * 1.4; }
  let fades = m < 4.5 || (m > 6.5 && m < 7.5) || m > 8.5;
  var lf = 1.0; if (fades) { lf = smoothstep(0.0, 0.08, ageA) * (1.0 - smoothstep(0.65, 1.0, ageA)) * step(ageA, 0.999); }
  let coc = abs(vz - U.h.x) * U.h.y * 0.35; let bok = 1.0 + coc;
  // pocas grandes y pocas encendidas; un frente de luz sale del centro y las va encendiendo al pasar
  let hb = hashu(ii + 78u); let fw = length(wpos) - fract(U.a.x * 0.11 + hb * 0.07) * 3.4; base *= 0.5 + 2.0 * hb * hb * hb * hb + 1.1 * exp(-fw * fw * 26.0);
  let pr2 = pr * pr; let sz = U.g.x * (0.42 + 0.3 * pr + 1.5 * pr2 * pr2 * pr2) * (1.0 + U.e.y * 0.15) * pow(max(lf, 0.0001), 0.3);
  return vec4f(base * lf / (bok * bok), sz * bok); }
`,ee=[16,32,64,128,256,512,1024].map(s=>s*1024),te=[{c:[0,0,0],s:1,dt:1},{c:[0,0,25],s:.07,dt:.005},{c:[0,0,.6],s:1.2,dt:.008},{c:[0,0,0],s:.42,dt:.06},{c:[-2.2,-2.2,-2.2],s:.16,dt:.0045},{c:[0,0,0],s:1,dt:1},{c:[0,0,0],s:1,dt:1},{c:[0,0,0],s:1,dt:1},{c:[0,0,0],s:1,dt:1},{c:[0,0,0],s:1,dt:1}],S=s=>{let e=String(s||"#ffffff").replace("#",""),t=parseInt(e.length===3?e.split("").map(i=>i+i).join(""):e,16)||0;return[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]},_=s=>s.map(e=>e<=.04045?e/12.92:Math.pow((e+.055)/1.055,2.4));function H(s){let e=ee[Math.max(0,Math.min(ee.length-1,Math.round(s.p3Count??4)))],t=Math.round(s.p3Render||0);return{N:t>=2?Math.min(e,65536):e,rk:t,mode:Math.round(s.p3Mode||0)}}function se(s,e,t,i,r,a,n,c,o){let{rk:x,mode:u}=H(e),l=te[u]||te[0];u!==s.modeNow&&(s.modeNow=u,s.needInit=!0);let b=e.lv||[0,0,0,0],f=e.p3Music??1;s.frameN=(s.frameN||0)+1>>>0;let U=b[3]||0,h=U>.5&&(s.kickPrev||0)<=.5;s.kickPrev=U;let k=u===7&&r-(s.lastBurst||0)>1.4,O=h&&(e.p3Kick??1)>0||k?1:0;if(O&&(s.lastBurst=r,s.bseed=((s.bseed||0)+1)%997,s.bpos=[(Math.random()-.5)*3.2,Math.random()*1.4-.1,(Math.random()-.5)*2]),s.sA??=0,s.sB??=1,s.morphT??=0,s.shapeIdx??=0,u===6){let w=e.p3MorphT??8;s.morphT+=a/Math.max(.5,w),(h&&e.p3MorphKick||s.morphT>=1.6)&&(s.morphT=0,s.sA=s.sB,s.shapeIdx=(s.shapeIdx+1+Math.floor(Math.random()*3))%5,s.sB=e.p3Auto?s.shapeIdx:Math.round(e.p3Shape||0)),e.p3Auto||(s.sA=s.sB=Math.round(e.p3Shape||0),s.morphT=0)}s.yaw=(s.yaw||0)+a*(e.p3Orbit??.15);let z=e.p3Dist??7,y=e.p3Elev??.15,M,V;if(u===8)M=[Math.sin(r*.3)*.3,Math.cos(r*.23)*.3,8],V=[0,0,-20];else{let w=s.yaw+(e.p3Yaw||0)*Math.PI/180;M=[Math.sin(w)*Math.cos(y)*z,Math.sin(y)*z,Math.cos(w)*Math.cos(y)*z],V=[0,u===7?.6:0,0]}let q=e.p3Fov??45,E=n&&n.touch,T=[0,0,0,0];if(E&&E.on){let w=(v,m)=>v.map((J,de)=>J-m[de]),G=v=>{let m=Math.hypot(...v)||1;return v.map(J=>J/m)},C=(v,m)=>[v[1]*m[2]-v[2]*m[1],v[2]*m[0]-v[0]*m[2],v[0]*m[1]-v[1]*m[0]],p=(v,m)=>v[0]*m[0]+v[1]*m[1]+v[2]*m[2],g=G(w(V,M)),D=G(C(g,[0,1,0])),Q=C(D,g),L=Math.tan(q*Math.PI/360),W=G(g.map((v,m)=>v+D[m]*(E.x*2-1)*L*t/i+Q[m]*(1-E.y*2)*L)),he=-p(M,g)/Math.max(1e-4,p(W,g)),X=M.map((v,m)=>v+W[m]*he);T=[X[0]/l.s+l.c[0],X[1]/l.s+l.c[1],X[2]/l.s+l.c[2],1]}let d=e.palette||["#00f0ff","#2f74ff","#ff3df0","#ffffff"],I=S(d[3%d.length]).map(w=>w+(1-w)*.35),A=[S(d[1%d.length]),S(d[2%d.length]),S(d[3%d.length]),I].map(_),F=14*(1+b[0]*f*.35)*.08,N=_(S(d[1%d.length])),P=_(S(d[2%d.length])),j=(e.p3Bright??1)*(x>=2?1:Math.min(1.6,Math.max(.22,Math.sqrt(32768/Math.max(1,s.N||1)))));return c.set([...l.c,l.s,...T,...s.bpos||[0,0,0],s.bseed||0,...A[0],0,...A[1],0,...A[2],0,...A[3],0,r,Math.min(1/20,Math.max(1/240,a)),u,e.p3Speed??1,e.p3Turb??1,e.p3NScale??.6,e.p3Life??6,e.p3Damp??.08,e.p3Grav??0,e.p3Spin??1,s.sA,s.sB,Math.min(1,s.morphT),e.p3Radius??2,e.p3Emit??1.5,b[0]*f,x,b[2]*f,O,.12,(e.p3Kick??1)*(u===7?1.6:.6),e.p3Touch??1,s.frameN%16777216,l.dt,(e.p3Size??1)*.02,j,e.p3Stretch??2,Math.round(e.p3ColorBy||0),e.p3Focus??6,e.p3Dof??0,1.4,s.camOn||0,s.camAsp||16/9,e.master??1,s.N||0,0,Math.cos(r*.7)*4,2,Math.sin(r*.7)*4,F,Math.cos(r*.5+3)*4,-1.5,Math.sin(r*.5+3)*4,F,...N,o||4,...P,0]),{pos:M,target:V,fov:q,lv:b,mu:f,bg:_(S(e.p3Bg||"#000000"))}}function re(s){if(s===2){let a=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]],n=[];for(let[c,o,x]of a){let u=(l,b)=>[0,1,2].map(f=>c[f]*.5+o[f]*l*.5+x[f]*b*.5);for(let[l,b]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])n.push(...u(l,b),0,...c,0)}return new Float32Array(n)}let e=(1+Math.sqrt(5))/2,t=[[-1,e,0],[1,e,0],[-1,-e,0],[1,-e,0],[0,-1,e],[0,1,e],[0,-1,-e],[0,1,-e],[e,0,-1],[e,0,1],[-e,0,-1],[-e,0,1]].map(a=>{let n=Math.hypot(...a);return a.map(c=>c/n*.6)}),i=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]],r=[];for(let a of i)for(let n of a){let c=t[n],o=Math.hypot(...c);r.push(...c,0,...c.map(x=>x/o),0)}return new Float32Array(r)}function ae(s,e){let t=[s[0]-e[0],s[1]-e[1],s[2]-e[2]],i=Math.hypot(...t)||1;t.forEach((o,x)=>t[x]=o/i);let r=[t[2],0,-t[0]],a=Math.hypot(...r)||1;r=r.map(o=>o/a);let n=[t[1]*r[2]-t[2]*r[1],t[2]*r[0]-t[0]*r[2],t[0]*r[1]-t[1]*r[0]],c=o=>-(o[0]*s[0]+o[1]*s[1]+o[2]*s[2]);return new Float32Array([r[0],n[0],t[0],0,r[1],n[1],t[1],0,r[2],n[2],t[2],0,c(r),c(n),c(t),1])}function ne(s,e,t,i,r){let a=1/Math.tan(s*Math.PI/360);return r?new Float32Array([a/e,0,0,0,0,a,0,0,0,0,i/(t-i),-1,0,0,t*i/(t-i),0]):new Float32Array([a/e,0,0,0,0,a,0,0,0,0,(i+t)/(t-i),-1,0,0,2*i*t/(t-i),0])}var le=`@group(0) @binding(0) var<storage, read> U: Params;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read> col: array<vec4f>;
struct Cam { view: mat4x4f, proj: mat4x4f, eye: vec4f };
@group(0) @binding(4) var<uniform> cam: Cam;
`,ve=`${$}
@group(0) @binding(0) var<storage, read> U: Params;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> col: array<vec4f>;
@group(0) @binding(4) var camTex: texture_2d<f32>;
@group(0) @binding(5) var depTex: texture_2d<f32>;
${K}${ie}`,me=`${$}
${le}
struct VO { @builtin(position) p: vec4f, @location(0) uv: vec2f, @location(1) c: vec4f };
${K}${Z}
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VO {
  var cs = array<vec2f, 6>(vec2f(-0.5, -0.5), vec2f(0.5, -0.5), vec2f(-0.5, 0.5), vec2f(0.5, -0.5), vec2f(0.5, 0.5), vec2f(-0.5, 0.5));
  let corner = cs[vi];
  let wpos = (pos[ii].xyz - U.C.xyz) * U.C.w;
  let vp = cam.view * vec4f(wpos, 1.0);
  let L = look(ii, wpos, -vp.z);
  var q = corner;
  if (U.e.x > 0.5 && U.e.x < 1.5) { let v3 = (cam.view * vec4f(vel[ii].xyz, 0.0)).xyz; let vv = vec2f(vp.x * v3.z - v3.x * vp.z, vp.y * v3.z - v3.y * vp.z); let ang = atan2(vv.y, vv.x);
    let k = 1.0 + length(vel[ii].xyz) * U.C.w * U.g.z * 0.6; q = vec2f(q.x * k, q.y); q = vec2f(q.x * cos(ang) - q.y * sin(ang), q.x * sin(ang) + q.y * cos(ang)); }
  var o: VO; o.p = cam.proj * vec4f(vp.xyz + vec3f(q * L.a, 0.0), 1.0); o.uv = corner + 0.5;
  var sharp = 1.8; if (U.e.x > 0.5) { sharp = 1.2; }
  o.c = vec4f(L.rgb * U.g.y * U.i.y, sharp); return o;
}
@fragment fn fs(i: VO) -> @location(0) vec4f {
  let d = length(i.uv - 0.5) * 2.0; let soft = pow(clamp(1.0 - d, 0.0, 1.0), i.c.a); return vec4f(i.c.rgb * soft, 1.0);
}`,ge=`${$}
${le}@group(0) @binding(5) var<storage, read> shape: array<vec4f>;
struct VO { @builtin(position) p: vec4f, @location(0) n: vec3f, @location(1) w: vec3f, @location(2) c: vec3f };
${K}${Z}
fn rot(p: vec3f, e: vec3f) -> vec3f { let cx = cos(e.x); let sx = sin(e.x); let cy = cos(e.y); let sy = sin(e.y);
  let a = vec3f(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx); return vec3f(a.x * cy + a.z * sy, a.y, -a.x * sy + a.z * cy); }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VO {
  let pr = hashu(ii + 77u); let wpos = (pos[ii].xyz - U.C.xyz) * U.C.w; let vp = cam.view * vec4f(wpos, 1.0); let L = look(ii, wpos, -vp.z);
  let e = vec3f(pr * 6.28 + U.a.x * (pr - 0.5), hashu(ii + 78u) * 6.28 + U.a.x * 0.7, 0.0);
  var s = L.a * 1.3; if (U.e.x > 2.5) { s = L.a * 1.1; }
  let w = rot(shape[vi * 2u].xyz, e) * s + wpos;
  var o: VO; o.p = cam.proj * cam.view * vec4f(w, 1.0); o.n = rot(shape[vi * 2u + 1u].xyz, e); o.w = w; o.c = L.rgb; return o;
}
@fragment fn fs(i: VO) -> @location(0) vec4f {
  let n = normalize(i.n); let vdir = normalize(cam.eye.xyz - i.w); let base = i.c * 0.8; var c = base * 0.12;
  let kd = normalize(vec3f(3.0, 5.0, 4.0)); c += base * max(dot(n, kd), 0.0) * 0.9 + pow(max(dot(n, normalize(kd + vdir)), 0.0), 40.0) * 0.5;
  for (var k = 0; k < 2; k++) { var lp = U.l1p; var lc = U.l1c; if (k == 1) { lp = U.l2p; lc = U.l2c; }
    let ld = lp.xyz - i.w; let dd = length(ld); let l = ld / dd; let att = lp.w / (1.0 + dd * dd * 0.35);
    c += (base * max(dot(n, l), 0.0) + pow(max(dot(n, normalize(l + vdir)), 0.0), 60.0) * 0.8) * lc.rgb * att; }
  return vec4f(c + i.c * U.g.y * 0.18 * U.i.y, 1.0);
}`,R=`struct FO { @builtin(position) p: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> FO { var P = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0)); var o: FO; o.p = vec4f(P[i], 0.0, 1.0); o.uv = vec2f(P[i].x * 0.5 + 0.5, 0.5 - P[i].y * 0.5); return o; }
`,Y=`struct PP { a: vec4f, b: vec4f, c: vec4f, d: vec4f };   // a: res.xy, texel del origen .zw \xB7 b: bloom, umbral, t, exposici\xF3n \xB7 c: anam\xF3rfico, halaci\xF3n, dispersi\xF3n, fugas \xB7 d: grano, vi\xF1eta, paso, fondo
@group(0) @binding(0) var<uniform> pp: PP;
@group(0) @binding(1) var smp: sampler;
@group(0) @binding(2) var src: texture_2d<f32>;
`,xe=`${R}
@group(0) @binding(0) var<uniform> fade: vec4f;
@fragment fn fs(i: FO) -> @location(0) vec4f { return fade; }`,be=`${R}${Y}
fn tap(uv: vec2f) -> vec3f { return textureSampleLevel(src, smp, uv, 0.0).rgb; }
@fragment fn fs(i: FO) -> @location(0) vec4f {
  let t = pp.a.zw; let u = i.uv;
  let a = tap(u + t * vec2f(-2.0, -2.0)); let b = tap(u + t * vec2f(0.0, -2.0)); let c = tap(u + t * vec2f(2.0, -2.0));
  let d = tap(u + t * vec2f(-1.0, -1.0)); let e = tap(u + t * vec2f(1.0, -1.0)); let f = tap(u + t * vec2f(-2.0, 0.0)); let g = tap(u);
  let h = tap(u + t * vec2f(2.0, 0.0)); let j = tap(u + t * vec2f(-1.0, 1.0)); let k = tap(u + t * vec2f(1.0, 1.0));
  let l = tap(u + t * vec2f(-2.0, 2.0)); let m = tap(u + t * vec2f(0.0, 2.0)); let n = tap(u + t * vec2f(2.0, 2.0));
  var o = g * 0.125 + (d + e + j + k) * 0.125 + (a + c + l + n) * 0.03125 + (b + f + h + m) * 0.0625;
  if (pp.d.z > 0.5) { let br = max(o.r, max(o.g, o.b)); let th = pp.b.y; o = o * clamp((br - th) / max(br, 1e-4), 0.0, 1.0); o = min(o, vec3f(20.0)); }
  return vec4f(o, 1.0);
}`,fe=`${R}${Y}
@fragment fn fs(i: FO) -> @location(0) vec4f {
  let t = pp.a.zw; let u = i.uv; var o = vec3f(0.0);
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let w = (2.0 - f32(abs(x))) * (2.0 - f32(abs(y))); o += textureSampleLevel(src, smp, u + t * vec2f(f32(x), f32(y)), 0.0).rgb * w; } }
  return vec4f(o / 16.0, 1.0);
}`,ye=`${R}${Y}
@fragment fn fs(i: FO) -> @location(0) vec4f {
  let s = pp.d.z; var o = vec3f(0.0); var wsum = 0.0;
  for (var k = -6; k <= 6; k++) { let w = exp(-f32(k * k) / 18.0); o += textureSampleLevel(src, smp, i.uv + vec2f(f32(k) * s * pp.a.z, 0.0), 0.0).rgb * w; wsum += w; }
  return vec4f(o / wsum, 1.0);
}`,pe=`${R}${Y}
@group(0) @binding(3) var bloomT: texture_2d<f32>;
@group(0) @binding(4) var streakT: texture_2d<f32>;
@group(0) @binding(5) var haloT: texture_2d<f32>;
fn aces(x: vec3f) -> vec3f { let a = x * (x * 2.51 + 0.03); let b = x * (x * 2.43 + 0.59) + 0.14; return clamp(a / b, vec3f(0.0), vec3f(1.0)); }
fn h21(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(12.9898, 78.233))) * 43758.5453); }
@fragment fn fs(i: FO) -> @location(0) vec4f {
  let uv = i.uv; let cc = uv - 0.5; let asp = pp.a.x / pp.a.y; let r2 = dot(cc * vec2f(asp, 1.0), cc * vec2f(asp, 1.0));
  let disp = pp.c.z; let bar = 1.0 + disp * 0.06 * r2;
  let uR = 0.5 + cc * bar * (1.0 + disp * 0.012); let uG = 0.5 + cc * bar; let uB = 0.5 + cc * bar * (1.0 - disp * 0.012);
  var col = vec3f(textureSampleLevel(src, smp, uR, 0.0).r, textureSampleLevel(src, smp, uG, 0.0).g, textureSampleLevel(src, smp, uB, 0.0).b);
  col += textureSampleLevel(bloomT, smp, uG, 0.0).rgb * pp.b.x;
  col += textureSampleLevel(streakT, smp, uG, 0.0).rgb * vec3f(0.35, 0.6, 1.4) * pp.c.x * 0.18;
  let hal = textureSampleLevel(haloT, smp, uG, 0.0).rgb; col += vec3f(dot(hal, vec3f(0.5, 0.35, 0.15))) * vec3f(1.0, 0.32, 0.12) * pp.c.y * 0.08;
  // fugas de luz: dos manchas c\xE1lidas que entran por los bordes y se mueven despacio
  let t = pp.b.z; let l1 = vec2f(-0.1 + 0.25 * sin(t * 0.13), 0.2 + 0.3 * sin(t * 0.21)); let l2 = vec2f(1.1 - 0.2 * sin(t * 0.17 + 1.0), 0.8 + 0.25 * cos(t * 0.11));
  let lk = exp(-dot((uv - l1) * vec2f(asp, 1.0), (uv - l1) * vec2f(asp, 1.0)) * 3.0) * vec3f(1.0, 0.45, 0.15) + exp(-dot((uv - l2) * vec2f(asp, 1.0), (uv - l2) * vec2f(asp, 1.0)) * 4.0) * vec3f(1.0, 0.2, 0.5);
  col += lk * pp.c.w * 0.16 * (0.2 + min(dot(col, vec3f(0.3, 0.59, 0.11)), 1.5));   // sobre todo donde ya hay luz: el negro sigue negro
  col = aces(col * pp.b.w);
  col *= 1.0 - pp.d.y * smoothstep(0.25, 1.1, r2 * 1.6);
  let g = h21(uv * pp.a.xy + vec2f(t * 61.0, t * 37.0)) - 0.5; let L = dot(col, vec3f(0.3, 0.59, 0.11)); col += g * pp.d.x * 0.16 * smoothstep(0.0, 0.12, L) * (1.15 - L);   // grano de pel\xEDcula: en los medios tonos, nada en el negro
  return vec4f(pow(clamp(col, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2)), 1.0);
}`,B="rgba16float",ue=class s{static async create(e={}){let t=new s;return await t.init(e),t}async init(e={}){if(!navigator.gpu)throw new Error("Este navegador no tiene WebGPU");let t=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!t)throw new Error("Sin adaptador WebGPU");let i=this.dev=await t.requestDevice({requiredLimits:{maxStorageBufferBindingSize:Math.min(t.limits.maxStorageBufferBindingSize,1<<28)}});this.canvas=document.createElement("canvas"),this.canvas.width=640,this.canvas.height=360,this.ctx=this.canvas.getContext("webgpu"),this.fmt=navigator.gpu.getPreferredCanvasFormat(),this.ctx.configure({device:i,format:this.fmt,alphaMode:"opaque",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.gpu=!0,this.name="WebGPU directo",this.readback=!!e.readback,this.st={},this.N=0,this.rkind=-1;let r=f=>i.createShaderModule({code:f});this.cs=i.createComputePipeline({layout:"auto",compute:{module:r(ve),entryPoint:"main"}});let a={color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one",operation:"add"}},n={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}},c=f=>({format:"depth24plus",depthWriteEnabled:f,depthCompare:f?"less":"always"}),o=r(me),x=r(ge),u=r(xe);this.pPT=i.createRenderPipeline({layout:"auto",vertex:{module:o,entryPoint:"vs"},fragment:{module:o,entryPoint:"fs",targets:[{format:B,blend:a}]},primitive:{topology:"triangle-list"},depthStencil:c(!1)}),this.pMESH=i.createRenderPipeline({layout:"auto",vertex:{module:x,entryPoint:"vs"},fragment:{module:x,entryPoint:"fs",targets:[{format:B}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:c(!0)}),this.pFADE=i.createRenderPipeline({layout:"auto",vertex:{module:u,entryPoint:"vs"},fragment:{module:u,entryPoint:"fs",targets:[{format:B,blend:n}]},depthStencil:c(!1)});let l=(f,U)=>{let h=r(f);return i.createRenderPipeline({layout:"auto",vertex:{module:h,entryPoint:"vs"},fragment:{module:h,entryPoint:"fs",targets:[{format:U,blend:U===B&&f===fe?a:void 0}]}})};this.pDOWN=l(be,B),this.pUP=l(fe,B),this.pSTREAK=l(ye,B),this.pFINAL={[this.fmt]:l(pe,this.fmt)},this.postF=l,this.smp=i.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.U=new Float32Array(80),this.ub=i.createBuffer({size:320,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.camB=i.createBuffer({size:144,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.fadeB=i.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.ppBufs=[],this.ppN=0;let b=(f,U,h)=>{let k=i.createTexture({size:[f,U],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});return h&&i.queue.writeTexture({texture:k},h,{bytesPerRow:f*4},[f,U]),k};this.tex2=b,this.camTex=b(2,2,new Uint8Array(16).fill(255)),this.depTex=b(96,96,new Uint8Array(9216*4)),this.depData=new Uint8Array(9216*4)}ppBuf(e){let t=this.dev;this.ppN>=this.ppBufs.length&&this.ppBufs.push(t.createBuffer({size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));let i=this.ppBufs[this.ppN++];return t.queue.writeBuffer(i,0,new Float32Array(e)),i}build(e,t){let i=this.dev;for(let a of[this.pos,this.vel,this.col])a&&a.destroy();let r=()=>i.createBuffer({size:e*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});if(this.pos=r(),this.vel=r(),this.col=r(),this.N=e,this.rkind=t,this.st.N=e,this.st.needInit=!0,t>=2){let a=re(t);this.shapeB&&this.shapeB.destroy(),this.shapeB=i.createBuffer({size:a.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),i.queue.writeBuffer(this.shapeB,0,a),this.V=a.length/8}else this.V=4;this.bindAll()}bindAll(){let e=this.dev,t=(r,a)=>e.createBindGroup({layout:r.getBindGroupLayout(0),entries:a});this.bgCS=t(this.cs,[{binding:0,resource:{buffer:this.ub}},{binding:1,resource:{buffer:this.pos}},{binding:2,resource:{buffer:this.vel}},{binding:3,resource:{buffer:this.col}},{binding:4,resource:this.camTex.createView()},{binding:5,resource:this.depTex.createView()}]);let i=[{binding:0,resource:{buffer:this.ub}},{binding:1,resource:{buffer:this.pos}},{binding:2,resource:{buffer:this.vel}},{binding:3,resource:{buffer:this.col}},{binding:4,resource:{buffer:this.camB}}];this.bgPT=this.rkind<2?t(this.pPT,i):null,this.bgMESH=this.rkind>=2?t(this.pMESH,[...i,{binding:5,resource:{buffer:this.shapeB}}]):null,this.bgFADE=t(this.pFADE,[{binding:0,resource:{buffer:this.fadeB}}])}targets(e,t){if(this.tw===e&&this.th===t)return;this.tw=e,this.th=t;let i=this.dev;for(let a of[this.scene,this.depth,...this.mips||[],...this.ups||[],...this.stk||[],this.outT])a&&a.destroy();let r=(a,n,c=B)=>i.createTexture({size:[Math.max(1,a),Math.max(1,n)],format:c,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC});this.scene=r(e,t),this.depth=i.createTexture({size:[e,t],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.mips=[1,2,3,4,5].map(a=>r(e>>a,t>>a)),this.ups=[1,2,3,4].map(a=>r(e>>a,t>>a)),this.stk=[r(e>>1,t>>3),r(e>>1,t>>3)],this.outT=this.readback?r(e,t,"rgba8unorm"):null,this.sceneFresh=!0}pass(e,t,i,r,a){let n=this.dev.createBindGroup({layout:t.getBindGroupLayout(0),entries:r}),c=e.beginRenderPass({colorAttachments:[{view:i.createView?i.createView():i,loadOp:a===!1?"load":"clear",clearValue:{r:0,g:0,b:0,a:1},storeOp:"store"}]});c.setPipeline(t),c.setBindGroup(0,n),c.draw(3),c.end()}frame(e,t,i,r,a,n){let c=this.dev,o=this.U,x=H(e);(x.N!==this.N||x.rk!==this.rkind)&&this.build(x.N,x.rk),(this.canvas.width!==t||this.canvas.height!==i)&&(this.canvas.width=t,this.canvas.height=i),this.targets(t,i),x.mode===9?this.feedCam(n):this.st.camOn=0;let u=se(this.st,e,t,i,r,a,n,o,this.V),l=ae(u.pos,u.target),b=ne(u.fov,t/i,.05,300,!0),f=new Float32Array(36);f.set(l,0),f.set(b,16),f.set([...u.pos,1],32),c.queue.writeBuffer(this.camB,0,f);let U=!!this.st.needInit;U&&(o[63]=1,this.st.needInit=!1),c.queue.writeBuffer(this.ub,0,o);let h=c.createCommandEncoder();this.ppN=0;{let p=h.beginComputePass();p.setPipeline(this.cs),p.setBindGroup(0,this.bgCS),p.dispatchWorkgroups(Math.ceil(this.N/64)),p.end()}let k=Math.min(.985,e.p3Trail??0),O=k>.01&&!U&&!this.sceneFresh,z=u.bg;O&&c.queue.writeBuffer(this.fadeB,0,new Float32Array([z[0],z[1],z[2],Math.pow(1-k,Math.min(3,a*60))]));let y=h.beginRenderPass({colorAttachments:[{view:this.scene.createView(),loadOp:O?"load":"clear",clearValue:{r:z[0],g:z[1],b:z[2],a:1},storeOp:"store"}],depthStencilAttachment:{view:this.depth.createView(),depthLoadOp:"clear",depthClearValue:1,depthStoreOp:"discard"}});O&&(y.setPipeline(this.pFADE),y.setBindGroup(0,this.bgFADE),y.draw(3)),U||(this.rkind<2?(y.setPipeline(this.pPT),y.setBindGroup(0,this.bgPT),y.draw(6,this.N)):(y.setPipeline(this.pMESH),y.setBindGroup(0,this.bgMESH),y.draw(this.V,this.N))),y.end(),this.sceneFresh=!1;let M=u.lv,V=u.mu,q=(e.p3wAna??.8)*(1+M[0]*V*.6),E=e.p3wHal??.5,T=(p,g,D,Q,L)=>[p,g,1/D,1/Q,(e.p3Bloom??.8)*.06,1,r,e.p3Exp??1,q,E,e.p3wDisp??.6,e.p3wLeak??.2,e.p3wGrain??.25,e.p3wVign??.6,L,0],d=(p,g)=>[{binding:0,resource:{buffer:p}},{binding:1,resource:this.smp},{binding:2,resource:g.createView()}],I=this.scene,A=t,F=i;this.mips.forEach((p,g)=>{this.pass(h,this.pDOWN,p,d(this.ppBuf(T(t,i,A,F,g===0?1:0)),I)),I=p,A=p.width,F=p.height});let N=this.mips[4];for(let p=3;p>=0;p--){let g=this.ups[p];this.pass(h,this.pUP,g,d(this.ppBuf(T(t,i,this.mips[p].width,this.mips[p].height,0)),this.mips[p])),this.pass(h,this.pUP,g,d(this.ppBuf(T(t,i,N.width,N.height,0)),N),!1),N=g}let P=this.stk;this.pass(h,this.pSTREAK,P[0],d(this.ppBuf(T(t,i,P[0].width,P[0].height,1)),this.mips[0])),[4,16,48].forEach((p,g)=>this.pass(h,this.pSTREAK,P[g+1&1],d(this.ppBuf(T(t,i,P[0].width,P[0].height,p)),P[g&1])));let j=P[1],w=this.readback?"rgba8unorm":this.fmt;this.pFINAL[w]||(this.pFINAL[w]=this.postF(pe,w));let G=this.readback?this.outT.createView():this.ctx.getCurrentTexture().createView();this.pass(h,this.pFINAL[w],{createView:()=>G},[...d(this.ppBuf(T(t,i,t,i,0)),this.scene),{binding:3,resource:this.ups[0].createView()},{binding:4,resource:j.createView()},{binding:5,resource:this.ups[2].createView()}]);let C=null;return this.readback&&(C=this.queueRead(h,t,i)),c.queue.submit([h.finish()]),U&&(o[63]=0),C&&this.finishRead(C,t,i),this.readback?this.imgOK&&this.img&&this.img.width===t&&this.img.height===i?this.img:null:this.canvas}queueRead(e,t,i){let r=this.dev,a=Math.ceil(t*4/256)*256,n=a*i;(!this.rbB||this.rbSize!==n)&&((this.rbB||[]).forEach(o=>{try{o.buf.destroy()}catch{}}),this.rbSize=n,this.rbB=[0,1].map(()=>({buf:r.createBuffer({size:n,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),busy:!1})));let c=this.rbB.find(o=>!o.busy);return c?(e.copyTextureToBuffer({texture:this.outT},{buffer:c.buf,bytesPerRow:a},[t,i]),c.busy=!0,c.bpr=a,c.size=n,c):null}finishRead(e,t,i){e.buf.mapAsync(GPUMapMode.READ).then(()=>{if(this.rbSize===e.size){(!this.img||this.img.width!==t||this.img.height!==i)&&(this.img=new ImageData(t,i));let r=new Uint8Array(e.buf.getMappedRange()),a=this.img.data;for(let n=0;n<i;n++)a.set(r.subarray(n*e.bpr,n*e.bpr+t*4),n*t*4);this.imgOK=!0,this.imgN=(this.imgN||0)+1}e.buf.unmap(),e.busy=!1}).catch(()=>{e.busy=!1})}feedCam(e){let t=this.st;t.camOn=0;let i=e&&e.srcEl;if(!i)return;let r=i.videoWidth||i.naturalWidth,a=i.videoHeight||i.naturalHeight;if(!r||!a)return;(this.camW!==r||this.camH!==a)&&(this.camW=r,this.camH=a,this.camTex.destroy(),this.camTex=this.tex2(r,a),this.bindAll());try{this.dev.queue.copyExternalImageToTexture({source:i},{texture:this.camTex},[r,a])}catch{}let n=e.depth&&e.depth();n&&n.w===96&&(this.depData.set(n.data),this.dev.queue.writeTexture({texture:this.depTex},this.depData,{bytesPerRow:384},[96,96])),t.camAsp=r/a,t.camOn=1}probe(e,t){this.canvas.width=e,this.canvas.height=t;let i=this.dev.createCommandEncoder();return i.beginRenderPass({colorAttachments:[{view:this.ctx.getCurrentTexture().createView(),loadOp:"clear",clearValue:{r:1,g:0,b:0,a:1},storeOp:"store"}]}).end(),this.dev.queue.submit([i.finish()]),this.canvas}dispose(){try{this.dev.destroy()}catch{}}get modeNow(){return this.st.modeNow}set modeNow(e){this.st.modeNow=e}};export{ue as P3DW};
