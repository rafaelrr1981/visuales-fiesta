// MATERIA · PASEO: profundidad de cada fotograma clave comparándolo con sus vecinos (planos que se propagan de píxel a píxel, como PatchMatch).
// Trabaja en su propio contexto WebGL2 dentro del Worker. Estado de cada píxel: normal (x, y; z hacia la cámara), profundidad y coste.
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
const NV = 5, COMUN = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;
uniform sampler2DArray im,D;uniform sampler2D E;uniform vec2 tam;uniform vec3 cam;uniform int ref,nv;uniform int sv[${NV}];uniform mat3 R[${NV}];uniform vec3 T[${NV}];uniform vec2 rz;uniform int it;uniform float geo;uniform float amp;
out vec4 o;
#define F cam.x
// tam: tamaño de la imagen; cam: focal, distorsión, escala (píxeles de imagen por píxel de mapa)
vec3 rayo(vec2 u){vec2 a=(u-.5*tam)/F,x=a;for(int i=0;i<3;i++)x=a/(1.+cam.y*dot(x,x));return vec3(x,1.);}
vec2 pinta(vec3 X){vec2 x=X.xy/X.z;return F*x*(1.+cam.y*dot(x,x))+.5*tam;}
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 azar(int s){return vec3(pcg(uvec3(gl_FragCoord.xy,it*37+s)))/4294967296.;}
vec3 nor(vec2 n){return vec3(n,-sqrt(max(.012,1.-dot(n,n))));}
vec2 tope(vec2 n){float l=length(n);return l>.985?n*(.985/l):n;}`;
const FS_IT = COMUN + `
uniform int modo;uniform int paso;
const int M=25;float w[M],g[M];float sw,mr,vr,es,lo;vec3 r0;vec2 p0;
void trozo1(){float c=textureLod(im,vec3(p0/tam,float(ref)),lo).r;sw=0.;float s=0.,q=0.;for(int k=0;k<M;k++){vec2 d=vec2(float(k%5-2),float(k/5-2))*es;float v=textureLod(im,vec3((p0+d)/tam,float(ref)),lo).r;float e=v-c;w[k]=exp(-e*e*70.-dot(d,d)/(10.*es*es));g[k]=v;sw+=w[k];s+=w[k]*v;q+=w[k]*v*v;}mr=s/sw;vr=q/sw-mr*mr;}
// la ventana crece donde hay poco dibujo
void trozo(){for(int z=0;z<3;z++){es=cam.z*(z==0?1.6:z==1?3.:5.2);lo=float(z)*.9;trozo1();if(vr>4.e-4)break;}}
const float EP=1.2e-4;
float coste(vec3 h){vec3 n=nor(h.xy);float nr=dot(n,r0);if(nr>-.08*length(r0)||h.z<rz.x*.7||h.z>rz.y*1.5)return 3.;float dl=nr*h.z,a1=9.,a2=9.,a3=9.;float e=es/F;
 for(int v=0;v<nv;v++){vec3 a=R[v]*r0+T[v]*nr/dl,bx=R[v][0]*e+T[v]*n.x*e/dl,by=R[v][1]*e+T[v]*n.y*e/dl;float c=2.;vec2 u=pinta(a);if(a.z>0.&&u.x>3.&&u.y>3.&&u.x<tam.x-3.&&u.y<tam.y-3.){float s=0.,q=0.,m=0.;for(int k=0;k<M;k++){vec3 X=a+bx*float(k%5-2)+by*float(k/5-2);float t=textureLod(im,vec3(pinta(X)/tam,float(sv[v])),lo).r,z=w[k]*t;s+=z;q+=z*t;m+=z*g[k];}s/=sw;q=q/sw-s*s;m=m/sw-s*mr;c=1.-m/sqrt((vr+EP)*(q+EP));
   if(geo>0.){vec3 Xs=a*h.z;vec4 d=texelFetch(D,ivec3(clamp(u/cam.z,vec2(0),tam/cam.z-1.),sv[v]),0);float er=3.;if(d.z>0.){vec3 Y=rayo(u)*d.z-T[v];Y=Y*R[v];if(Y.z>0.)er=min(3.,distance(pinta(Y),p0));}c+=geo*er;}}
  if(c<a1){a3=a2;a2=a1;a1=c;}else if(c<a2){a3=a2;a2=c;}else if(c<a3)a3=c;}
 return nv>3?(a1+a2+.5*min(a3,1.2))/2.5:nv>1?(a1+a2)*.5:a1;}
void main(){ivec2 P=ivec2(gl_FragCoord.xy);vec4 s=texelFetch(E,P,0);p0=gl_FragCoord.xy*cam.z;r0=rayo(p0);trozo();if(modo==2){s.w=coste(s.xyz);o=s;return;}
 vec3 H[4];ivec2 m=textureSize(E,0);if(modo==0){for(int k=0;k<4;k++){ivec2 d=k==0?ivec2(1,0):k==1?ivec2(-1,0):k==2?ivec2(0,1):ivec2(0,-1);if((it&1)==1)d=ivec2(d.x-d.y,d.x+d.y);int l=max(1,int(float(paso)*(.6+.8*azar(k).x)));ivec2 Q=P+d*l;Q=clamp(Q,ivec2(0),m-1);vec4 q=texelFetch(E,Q,0);vec3 n=nor(q.xy);float dl=dot(n,rayo((vec2(Q)+.5)*cam.z))*q.z,nr=dot(n,r0);H[k]=vec3(q.xy,nr<-.02?dl/nr:q.z);}}
 else{vec3 a=azar(11),b=azar(12)*2.-1.,c=azar(13)*2.-1.;float iz=1./s.z,ri=1./rz.x-1./rz.y;H[0]=vec3(s.xy,1./max(iz+ri*.12*amp*b.x,.4/rz.y));H[1]=vec3(tope(s.xy+b.yz*.9*amp),s.z);H[2]=vec3(tope(s.xy+c.xy*.35*amp),1./max(iz+ri*.02*amp*c.z,.4/rz.y));H[3]=a.x<.5?vec3(tope(b.yz*.8),1./mix(1./rz.y,1./rz.x,a.y)):vec3(s.xy*.5,s.z);}
 for(int k=0;k<4;k++){float c=coste(H[k]);if(c<s.w)s=vec4(H[k],c);}o=s;}`;
// arranque: profundidad aproximada (puntos conocidos o la red) con un poco de azar
const FS_INI = COMUN + `
uniform sampler2D guia;
void main(){vec2 u=gl_FragCoord.xy*cam.z/tam;vec3 a=azar(1),b=azar(2)*2.-1.;float q=texture(guia,u).r;float iz=q>0.?q*(1.+.12*(a.x-.5)):mix(1./rz.y,1./rz.x,a.x);if(a.y<.12)iz=mix(1./rz.y,1./rz.x,a.z);o=vec4(b.xy*.45,1./max(iz,1e-6),9.);}`;
// final: cuántas vecinas están de acuerdo y la profundidad media de las que lo están
const FS_FIN = COMUN + `
void main(){ivec2 P=ivec2(gl_FragCoord.xy);vec4 s=texelFetch(D,ivec3(P,ref),0);vec2 p0=gl_FragCoord.xy*cam.z;vec3 r0=rayo(p0);float c=0.,z=s.z,w=1.;if(s.z>0.&&s.w<.85)for(int v=0;v<nv;v++){vec3 X=R[v]*(r0*s.z)+T[v];if(X.z<=0.)continue;vec2 u=pinta(X);if(u.x<1.||u.y<1.||u.x>tam.x-1.||u.y>tam.y-1.)continue;vec2 q=u/cam.z-.5;ivec2 Q=ivec2(floor(q));vec4 d=texelFetch(D,ivec3(ivec2(u/cam.z),sv[v]),0);if(d.z<=0.||abs(d.z-X.z)>.035*X.z)continue;
  // la profundidad de la vecina, llevada por su plano al punto exacto
  vec3 n=nor(d.xy),ru=rayo(u);float dz=dot(n,rayo((floor(u/cam.z)+.5)*cam.z))*d.z/min(-.02,dot(n,ru));vec3 Y=(ru*dz-T[v])*R[v];if(Y.z<=0.)continue;if(distance(pinta(Y),p0)<1.5&&d.w<1.2){c+=1.;z+=Y.z;w+=1.;}}
 o=vec4(s.xy,z/w,s.w>=.85?0.:c);}`;

export class Estereo {
  constructor(W, H, n, esc = 4 / 3) {
    this.W = W; this.H = H; this.n = n; this.z = esc; this.w = Math.round(W / esc); this.h = Math.round(H / esc); this.cv = new OffscreenCanvas(4, 4); const gl = this.gl = this.cv.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('Esta gráfica no puede medir la profundidad'); gl.getExtension('OES_texture_float_linear');
    const pr = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < k; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    this.pi = pr(FS_INI); this.pt = pr(FS_IT); this.pf = pr(FS_FIN); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); this.va = gl.createVertexArray(); gl.bindVertexArray(this.va);
    const arr = (f, w, h, niv, lin) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, niv, f, w, h, n); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, niv > 1 ? gl.LINEAR_MIPMAP_LINEAR : lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    this.im = arr(gl.R8, W, H, 3, true); this.D = arr(gl.RGBA16F, this.w, this.h, 1, false); this.fb = gl.createFramebuffer(); this.fd = gl.createFramebuffer(); const tx = (f, w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    this.E = [0, 1].map(() => tx(gl.RGBA32F, this.w, this.h)); this.fe = this.E.map(t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }); this.tx = tx; this.filas = 24; this.G = null;
  }
  imagen(i, g) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.im); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, this.W, this.H, 1, gl.RED, gl.UNSIGNED_BYTE, g); }
  lista() { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.im); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
  camaras(f, k1, C) { this.f = f; this.k1 = k1; this.C = C; }   // C[i] = {R:9 (filas), t:3}
  // valores comunes de un programa para la clave i con vecinas vs
  pon(P, i, vs, rz) { const gl = this.gl, u = P.u, A = this.C[i], nv = Math.min(vs.length, NV), R = new Float32Array(9 * NV), T = new Float32Array(3 * NV), S = new Int32Array(NV); gl.useProgram(P.p);
    for (let v = 0; v < nv; v++) { const B = this.C[vs[v]]; S[v] = vs[v]; for (let r = 0; r < 3; r++) { let s = 0; for (let c = 0; c < 3; c++) { let q = 0; for (let k = 0; k < 3; k++) q += B.R[r * 3 + k] * A.R[c * 3 + k]; R[v * 9 + c * 3 + r] = q; s += q * A.t[c]; } T[v * 3 + r] = B.t[r] - s; } }
    gl.uniform2f(u.tam, this.W, this.H); gl.uniform3f(u.cam, this.f, this.k1, this.z); gl.uniform1i(u.ref, i); gl.uniform1i(u.nv, nv); gl.uniform1iv(u.sv, S); gl.uniformMatrix3fv(u.R, false, R); gl.uniform3fv(u.T, T); if (rz) gl.uniform2f(u.rz, rz[0], rz[1]); gl.uniform1i(u.im, 0); gl.uniform1i(u.D, 1); gl.uniform1i(u.E, 2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.im); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.D); gl.activeTexture(gl.TEXTURE2); }
  // dibuja por franjas para no parar el teléfono: cada una dura unos 10 ms
  async franjas(fb, ligera) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, this.w, this.h); if (ligera) { gl.drawArrays(gl.TRIANGLES, 0, 3); return; } gl.enable(gl.SCISSOR_TEST); for (let y = 0; y < this.h;) { const n = Math.min(this.h - y, this.filas), t = performance.now(); gl.scissor(0, y, this.w, n); gl.drawArrays(gl.TRIANGLES, 0, 3); await this.espera(); const ms = performance.now() - t; this.filas = Math.max(6, Math.min(this.h, Math.round(this.filas * Math.min(2, Math.max(0.5, 11 / ms))))); y += n; if (this.para?.()) break; } gl.disable(gl.SCISSOR_TEST); }
  async espera() { const gl = this.gl, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; ; i++) { const r = gl.clientWaitSync(s, 0, 0); if (r === gl.ALREADY_SIGNALED || r === gl.CONDITION_SATISFIED || r === gl.WAIT_FAILED) break; await new Promise(q => { const c = this.mc ||= new MessageChannel(); c.port1.onmessage = q; c.port2.postMessage(0); }); if (i > 40) await new Promise(q => setTimeout(q, 1)); } gl.deleteSync(s); }
  // guia: profundidad inversa aproximada (Float32Array gw×gh, 0 = no se sabe)
  async mide(i, vs, rz, guia, gw, gh, vueltas = 7) { const gl = this.gl, P = this.pi; if (this.G) gl.deleteTexture(this.G); this.G = this.tx(gl.R32F, gw, gh); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.RED, gl.FLOAT, guia); this.pon(P, i, vs, rz); gl.uniform1i(P.u.it, 0); gl.uniform1i(P.u.guia, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.G); let a = 0; await this.franjas(this.fe[0], true);
    a = await this.vueltas(i, vs, rz, a, vueltas, 0, [11, 5, 3, 7, 2, 1, 4, 1, 2]); this.guarda(i, a); }
  // segunda ronda: además del aspecto, cuenta que las profundidades de las vecinas digan lo mismo
  async afina(i, vs, rz, vueltas = 2) { const gl = this.gl; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fd); gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.D, 0, i); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.E[0]); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, this.w, this.h); const a = await this.vueltas(i, vs, rz, 0, vueltas, 0.18, [3, 1, 2]); this.guarda(i, a); }
  async vueltas(i, vs, rz, a, n, geo, pasos) { const gl = this.gl, P = this.pt; this.pon(P, i, vs, rz); gl.uniform1f(P.u.geo, geo); const va = async (m, k) => { this.pon(P, i, vs, rz); gl.uniform1f(P.u.geo, geo); gl.uniform1i(P.u.modo, m); gl.uniform1i(P.u.it, k * 3 + m + (geo ? 100 : 0)); gl.uniform1i(P.u.paso, pasos[k % pasos.length]); gl.uniform1f(P.u.amp, (geo ? 0.12 : 1) * 0.55 ** k); gl.bindTexture(gl.TEXTURE_2D, this.E[a]); await this.franjas(this.fe[1 - a]); a = 1 - a; }; await va(2, 0); for (let k = 0; k < n; k++) { await va(0, k); await va(1, k); if (this.para?.()) break; } return a; }
  guarda(i, a) { const gl = this.gl; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fe[a]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.D); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fd); gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.D, 0, i); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (gl.getError()) { gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 0, 0, this.w, this.h); gl.getError(); } }
  // normal x, y · profundidad · cuántas vecinas lo confirman
  async acuerdo(i, vs) { const gl = this.gl; this.pon(this.pf, i, vs); await this.franjas(this.fe[0], true); const o = new Float32Array(this.w * this.h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fe[0]); await this.espera(); gl.readPixels(0, 0, this.w, this.h, gl.RGBA, gl.FLOAT, o); return o; }
  siembra(i, d) { const gl = this.gl; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.D); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, this.w, this.h, 1, gl.RGBA, gl.FLOAT, d); }
  cierra() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
