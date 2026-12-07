/* Bánh Mì của Mẹ: ổ bánh mì 3D (WebGL thuần, không thư viện) và các nút tương tác. */
(function () {
  'use strict';

  // Dựng cảnh 3D trên <canvas>. Trả về null nếu máy không hỗ trợ WebGL.
  function makeEngine(canvas, getOpen, onLost) {
  let gl = null;
  try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); } catch (e) { gl = null; }
  if (!gl) return null;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- math (column-major 4x4) ----------
  const id = () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const tr = (x, y, z) => { const m = id(); m[12] = x; m[13] = y; m[14] = z; return m; };
  const sc = (x, y, z) => { const m = id(); m[0] = x; m[5] = y; m[10] = z; return m; };
  const rx = (a) => { const m = id(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
  const ry = (a) => { const m = id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
  const rz = (a) => { const m = id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
  const trs = (x, y, z, ax, ay, az, sx, sy, sz) => mul(tr(x, y, z), mul(ry(ay), mul(rx(ax), mul(rz(az), sc(sx, sy, sz)))));
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; };
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const look = (e, t, u) => {
    const z = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = norm(cross(u, z)), y = cross(z, x), m = id();
    m[0] = x[0]; m[1] = y[0]; m[2] = z[0]; m[4] = x[1]; m[5] = y[1]; m[6] = z[1]; m[8] = x[2]; m[9] = y[2]; m[10] = z[2];
    m[12] = -dot(x, e); m[13] = -dot(y, e); m[14] = -dot(z, e); return m;
  };
  const inv = (a) => {
    const o = new Float32Array(16);
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return id();
    det = 1 / det;
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return o;
  };
  const nmat = (m) => { const i = inv(m), t = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) t[c * 4 + r] = i[r * 4 + c]; return t; };

  // ---------- shaders ----------
  const VS = 'attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;uniform mat4 uM,uV,uP,uNM;varying vec3 vN,vC,vW;' +
    'void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz;vN=(uNM*vec4(aN,0.0)).xyz;vC=aC;gl_Position=uP*uV*w;}';
  const FS = 'precision mediump float;varying vec3 vN,vC,vW;uniform vec3 uL,uCam,uEm;uniform float uSp,uSh;' +
    'void main(){vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);if(dot(N,V)<0.0)N=-N;vec3 L=normalize(uL);' +
    'float d=max(dot(N,L),0.0);vec3 H=normalize(L+V);float s=pow(max(dot(N,H),0.0),uSh)*uSp;' +
    'float h=0.5+0.5*N.y;vec3 amb=mix(vec3(0.40,0.26,0.17),vec3(1.0,0.94,0.84),h)*0.52;' +
    'vec3 f2=max(dot(N,normalize(vec3(-0.7,0.25,-0.6))),0.0)*vec3(1.0,0.72,0.45)*0.26;' +
    'float r=pow(1.0-max(dot(N,V),0.0),2.5)*0.32;' +
    'vec3 c=vC*(amb+d*vec3(1.0,0.95,0.86)*0.84+f2)+vec3(s)+r*vec3(1.0,0.78,0.45)+uEm;gl_FragColor=vec4(c,1.0);}';
  const SVS = 'attribute vec2 aQ;uniform mat4 uV,uP;uniform vec3 uC;uniform vec2 uS;varying vec2 vQ;' +
    'void main(){vQ=aQ;gl_Position=uP*uV*vec4(uC.x+aQ.x*uS.x,uC.y,uC.z+aQ.y*uS.y,1.0);}';
  const SFS = 'precision mediump float;varying vec2 vQ;uniform float uA;' +
    'void main(){float a=(1.0-smoothstep(0.0,1.0,length(vQ)))*uA;gl_FragColor=vec4(vec3(0.36,0.19,0.09)*a,a);}';
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = (vs, fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return p;
  };
  const prog = program(VS, FS), sprog = program(SVS, SFS);
  if (!prog || !sprog) return null;
  const U = {}, A = {};
  ['uM', 'uV', 'uP', 'uNM', 'uL', 'uCam', 'uEm', 'uSp', 'uSh'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
  ['aP', 'aN', 'aC'].forEach((n) => { A[n] = gl.getAttribLocation(prog, n); });
  const SU = {}; ['uV', 'uP', 'uC', 'uS', 'uA'].forEach((n) => { SU[n] = gl.getUniformLocation(sprog, n); });
  const SA = gl.getAttribLocation(sprog, 'aQ');

  // ---------- geometry ----------
  let seed = 20261207;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const newG = () => ({ p: [], c: [], i: [] });
  const grid = (G, nu, nv, f) => {
    const o = G.p.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const r = f(i / nu, j / nv); G.p.push(r[0], r[1], r[2]); G.c.push(r[3], r[4], r[5]); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, b = a + nv + 1; G.i.push(a, b, a + 1, b, b + 1, a + 1); }
  };
  const bake = (G, P, m) => {
    const o = G.p.length / 3;
    for (let k = 0; k < P.p.length; k += 3) {
      const x = P.p[k], y = P.p[k + 1], z = P.p[k + 2];
      G.p.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
    }
    for (let k = 0; k < P.c.length; k++) G.c.push(P.c[k]);
    for (let k = 0; k < P.i.length; k++) G.i.push(P.i[k] + o);
  };
  const ellipsoid = (a, b, c, col, nz) => { const G = newG(); grid(G, 20, 12, (u, v) => {
    const th = u * Math.PI * 2, ph = v * Math.PI, x = a * Math.sin(ph) * Math.cos(th), y = b * Math.cos(ph), z = c * Math.sin(ph) * Math.sin(th);
    const n = 1 + (hash(x * 9, y * 9, z * 9) - 0.5) * (nz || 0); return [x, y, z, col[0] * n, col[1] * n, col[2] * n]; }); return G; };
  const torus = (R, r, col) => { const G = newG(); grid(G, 28, 10, (u, v) => {
    const a = u * Math.PI * 2, b = v * Math.PI * 2;
    return [(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a), col[0], col[1], col[2]]; }); return G; };
  const cyl = (r, h, side, capFn) => {
    const G = newG();
    grid(G, 40, 1, (u, v) => { const a = u * Math.PI * 2; return [r * Math.cos(a), (v - 0.5) * h, r * Math.sin(a), side[0], side[1], side[2]]; });
    [-h / 2, h / 2].forEach((yy) => grid(G, 40, 5, (u, v) => {
      const a = u * Math.PI * 2, rr = 1 - v, c = capFn(rr, a);
      return [r * rr * Math.cos(a), yy, r * rr * Math.sin(a), c[0], c[1], c[2]];
    }));
    return G;
  };
  const box = (w, h, d, col) => {
    const G = newG(), F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    F.forEach((n) => {
      const o = G.p.length / 3, u = n[1] ? [1, 0, 0] : [0, 1, 0], v = cross(n, u);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((q) => {
        G.p.push((n[0] + u[0] * q[0] + v[0] * q[1]) * w / 2, (n[1] + u[1] * q[0] + v[1] * q[1]) * h / 2, (n[2] + u[2] * q[0] + v[2] * q[1]) * d / 2);
        G.c.push(col[0], col[1], col[2]);
      });
      G.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    return G;
  };
  const bread = (top) => {
    const G = newG(), L = 3.1, W = 1.08, H = top ? 0.92 : 0.58, cuts = [-2.0, -0.68, 0.68, 2.0];
    const sh = (u) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.45);
    grid(G, 150, 40, (iu, jv) => {
      const u = iu * 2 - 1, a = jv * Math.PI, s = sh(u), x = u * L, sa = Math.sin(a);
      let z = W * s * Math.cos(a), y = H * s * sa, g = 0;
      if (top && sa > 0.35) cuts.forEach((xc) => { const d = Math.abs((x - xc) - 0.6 * z); if (d < 0.14) g = Math.max(g, 1 - (d / 0.14) * (d / 0.14)); });
      y *= 1 - 0.07 * g; z *= 1 - 0.03 * g;
      const t = Math.pow(sa, 0.8);
      let col = top ? mix3([0.70, 0.38, 0.12], [0.95, 0.66, 0.27], t) : mix3([0.55, 0.28, 0.08], [0.84, 0.52, 0.18], t);
      if (top) col = mix3(col, [1.0, 0.86, 0.56], Math.max(0, (t - 0.8) / 0.2) * 0.45);
      col = mix3(col, [0.52, 0.26, 0.08], Math.pow(Math.abs(u), 4) * 0.6);
      if (g > 0) col = mix3(col, [1.0, 0.9, 0.66], g * 0.8);
      const n = 1 + (hash(x * 7, y * 7, z * 7) - 0.5) * 0.1;
      return [x, top ? y : -y, z, col[0] * n, col[1] * n, col[2] * n];
    });
    grid(G, 150, 10, (iu, jv) => {
      const u = iu * 2 - 1, s = sh(u), zf = jv * 2 - 1, x = u * L, z = W * s * zf * 0.995, r = Math.abs(zf);
      let col = hash(x * 13, z * 13, 1.7) > 0.86 ? [0.88, 0.76, 0.55] : [0.97, 0.89, 0.72];
      if (r > 0.8) col = mix3(col, [0.82, 0.5, 0.17], (r - 0.8) / 0.2);
      return [x, 0, z, col[0], col[1], col[2]];
    });
    return G;
  };

  const upload = (G, spec, shine) => {
    const n = new Float32Array(G.p.length);
    for (let k = 0; k < G.i.length; k += 3) {
      const a = G.i[k] * 3, b = G.i[k + 1] * 3, c = G.i[k + 2] * 3;
      const e1 = [G.p[b] - G.p[a], G.p[b + 1] - G.p[a + 1], G.p[b + 2] - G.p[a + 2]];
      const e2 = [G.p[c] - G.p[a], G.p[c + 1] - G.p[a + 1], G.p[c + 2] - G.p[a + 2]];
      const f = cross(e1, e2);
      [a, b, c].forEach((q) => { n[q] += f[0]; n[q + 1] += f[1]; n[q + 2] += f[2]; });
    }
    for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; }
    const mk = (data, T) => { const b = gl.createBuffer(); gl.bindBuffer(T, b); gl.bufferData(T, data, gl.STATIC_DRAW); return b; };
    return {
      p: mk(new Float32Array(G.p), gl.ARRAY_BUFFER), n: mk(n, gl.ARRAY_BUFFER), c: mk(new Float32Array(G.c), gl.ARRAY_BUFFER),
      i: mk(new Uint16Array(G.i), gl.ELEMENT_ARRAY_BUFFER), count: G.i.length, spec: spec, shine: shine
    };
  };

  // ---------- the bánh mì, layer by layer ----------
  const layers = [];
  layers.push(upload(bread(false), 0.08, 12));
  { const G = newG();
    bake(G, cyl(1, 0.07, [0.42, 0.24, 0.12], (rr) => mix3([0.66, 0.42, 0.25], [0.5, 0.3, 0.17], rr)), trs(0, 0.035, 0, 0, 0, 0, 2.5, 1, 0.8));
    layers.push(upload(G, 0.25, 30)); }
  { const G = newG();
    for (let k = 0; k < 5; k++) bake(G, cyl(0.6, 0.09, [0.70, 0.50, 0.30], (rr) => rr > 0.9 ? [0.76, 0.56, 0.34] : mix3([0.98, 0.92, 0.8], [0.9, 0.8, 0.62], rr)),
      trs(-2 + k + (rnd() - 0.5) * 0.15, 0.045 + k * 0.012, (rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.12, rnd() * 6, (rnd() - 0.5) * 0.12, 1, 1, 1));
    layers.push(upload(G, 0.18, 25)); }
  { const G = newG();
    for (let k = 0; k < 5; k++) bake(G, cyl(0.52, 0.06, [0.75, 0.28, 0.24], (rr) => rr > 0.86 ? [0.99, 0.92, 0.88] : mix3([0.97, 0.62, 0.58], [0.9, 0.48, 0.44], rr)),
      trs(-1.7 + k * 0.85, 0.035 + (k % 2) * 0.02, (k % 2 ? 0.2 : -0.2), (rnd() - 0.5) * 0.14, rnd() * 6, (rnd() - 0.5) * 0.14, 1, 1, 1));
    layers.push(upload(G, 0.35, 40)); }
  { const G = newG();
    [-0.42, 0, 0.42].forEach((z) => bake(G, cyl(0.1, 4.4, [0.2, 0.42, 0.14], (rr) => rr > 0.75 ? [0.36, 0.62, 0.22] : [0.84, 0.93, 0.64]),
      trs(0, 0.1, z, 0, (rnd() - 0.5) * 0.08, Math.PI / 2, 1, 1, 1)));
    layers.push(upload(G, 0.5, 60)); }
  { const G = newG();
    for (let k = 0; k < 34; k++) bake(G, box(1.25, 0.055, 0.055, k % 2 ? [0.97, 0.94, 0.86] : [0.96, 0.52, 0.16]),
      trs(-1.9 + rnd() * 3.8, 0.03 + rnd() * 0.07, -0.6 + rnd() * 1.2, 0, (rnd() - 0.5) * 0.9, 0, 1, 1, 1));
    layers.push(upload(G, 0.4, 50)); }
  { const G = newG();
    for (let k = 0; k < 26; k++) bake(G, ellipsoid(0.2, 0.022, 0.13, k % 3 ? [0.24, 0.56, 0.2] : [0.36, 0.68, 0.27], 0.15),
      trs(-2.2 + rnd() * 4.4, 0.05 + rnd() * 0.07, -0.7 + rnd() * 1.4, (rnd() - 0.5) * 0.5, rnd() * 6.28, (rnd() - 0.5) * 0.5, 1, 1, 1));
    for (let k = 0; k < 10; k++) {
      const x = -2 + rnd() * 4, z = -0.55 + rnd() * 1.1, ax = (rnd() - 0.5) * 0.4, az = (rnd() - 0.5) * 0.4;
      bake(G, torus(0.12, 0.042, [0.88, 0.14, 0.08]), trs(x, 0.11, z, ax, 0, az, 1, 1, 1));
      bake(G, ellipsoid(0.07, 0.018, 0.07, [0.99, 0.86, 0.52], 0), trs(x, 0.11, z, ax, 0, az, 1, 1, 1));
    }
    layers.push(upload(G, 0.3, 35)); }
  layers.push(upload(bread(true), 0.1, 14));
  const base = [0, 0, 0.12, 0.2, 0.3, 0.42, 0.5, 0.58];

  const pMesh = [
    upload(ellipsoid(0.24, 0.03, 0.15, [0.3, 0.62, 0.24], 0.15), 0.3, 30),
    upload(torus(0.15, 0.05, [0.88, 0.14, 0.08]), 0.45, 50),
    upload(ellipsoid(0.11, 0.07, 0.09, [0.95, 0.68, 0.3], 0.25), 0.1, 12),
    upload(cyl(0.2, 0.05, [0.22, 0.45, 0.15], (rr) => rr > 0.82 ? [0.36, 0.62, 0.22] : [0.86, 0.94, 0.66]), 0.5, 60)
  ];
  const parts = [];
  for (let k = 0; k < 18; k++) parts.push({ m: k % 4, r: 3.6 + rnd() * 1.8, a: rnd() * 6.28, s: (0.12 + rnd() * 0.2) * (k % 2 ? 1 : -1), y: -0.4 + rnd() * 4.2, b: rnd() * 6.28, spin: 0.4 + rnd() });

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);

  // ---------- state & input ----------
  const st = { az: 0.55, el: 0.36, vaz: 0, drag: false, lx: 0, ly: 0, E: 0, target: 0, hi: -1, lift: new Array(8).fill(0), visible: true };
  const kick = setTimeout(() => { st.target = getOpen() ? 1 : 0; }, reduce ? 0 : 900);
  if (reduce) st.E = 1;
  const down = (e) => { st.drag = true; st.lx = e.clientX; st.ly = e.clientY; if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; };
  const move = (e) => {
    if (!st.drag) return;
    const dx = e.clientX - st.lx, dy = e.clientY - st.ly; st.lx = e.clientX; st.ly = e.clientY;
    st.az -= dx * 0.009; st.vaz = Math.max(-3, Math.min(3, -dx * 0.12));
    st.el = Math.max(0.05, Math.min(1.25, st.el + dy * 0.006));
  };
  const up = () => { st.drag = false; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  const lost = (e) => { e.preventDefault(); dead = true; cancelAnimationFrame(raf); onLost(); };
  canvas.addEventListener('webglcontextlost', lost);
  let io = null;
  if (window.IntersectionObserver) { io = new IntersectionObserver((en) => { st.visible = en[0].isIntersecting; }); io.observe(canvas); }

  // ---------- render ----------
  const bindMesh = (m) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.p); gl.enableVertexAttribArray(A.aP); gl.vertexAttribPointer(A.aP, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.n); gl.enableVertexAttribArray(A.aN); gl.vertexAttribPointer(A.aN, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.c); gl.enableVertexAttribArray(A.aC); gl.vertexAttribPointer(A.aC, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
  };
  const drawMesh = (m, model, em) => {
    bindMesh(m);
    gl.uniformMatrix4fv(U.uM, false, model); gl.uniformMatrix4fv(U.uNM, false, nmat(model));
    gl.uniform1f(U.uSp, m.spec); gl.uniform1f(U.uSh, m.shine); gl.uniform3fv(U.uEm, em);
    gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
  };
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let dead = false, raf = 0, last = performance.now();
  const frame = (now) => {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!st.visible) return;
    const dpr = Math.min(canvas.clientWidth < 560 ? 1.5 : 2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const t = now / 1000;

    st.E += (st.target - st.E) * (1 - Math.exp(-dt * 2.2));
    if (!st.drag && !reduce) { st.az += (0.2 + st.vaz) * dt; st.vaz *= Math.exp(-dt * 2.5); }
    const ys = [];
    for (let i = 0; i < 8; i++) {
      st.lift[i] += ((st.hi === i ? 1 : 0) - st.lift[i]) * (1 - Math.exp(-dt * 8));
      const e = ease(st.E * 1.5 - i * 0.07);
      ys.push(base[i] + e * i * 0.8 + st.lift[i] * 0.5 + (reduce ? 0 : Math.sin(t * 1.4 + i * 0.7) * 0.035 * e));
    }
    const asp = w / h;
    const tgt = [0, ys[7] * 0.45 + 0.15, 0];
    const d = (8.4 + st.E * 3.4) * Math.max(1, 1.2 / asp);
    const eye = [tgt[0] + d * Math.cos(st.el) * Math.sin(st.az), tgt[1] + d * Math.sin(st.el), tgt[2] + d * Math.cos(st.el) * Math.cos(st.az)];
    const V = look(eye, tgt, [0, 1, 0]), P = persp(0.56, asp, 0.1, 100);
    const f = norm([tgt[0] - eye[0], tgt[1] - eye[1], tgt[2] - eye[2]]), rgt = norm(cross(f, [0, 1, 0]));
    const Ld = norm([-f[0] * 0.5 + rgt[0] * 0.45, -f[1] * 0.5 + 0.9, -f[2] * 0.5 + rgt[2] * 0.45]);

    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(sprog);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(SA); gl.vertexAttribPointer(SA, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(SU.uV, false, V); gl.uniformMatrix4fv(SU.uP, false, P);
    gl.uniform3fv(SU.uC, [0, -0.66, 0]); gl.uniform2fv(SU.uS, [3.9 + st.E * 0.4, 1.45]); gl.uniform1f(SU.uA, 0.5 - st.E * 0.12);
    gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
    gl.disableVertexAttribArray(SA);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);

    gl.useProgram(prog);
    gl.uniformMatrix4fv(U.uV, false, V); gl.uniformMatrix4fv(U.uP, false, P);
    gl.uniform3fv(U.uL, Ld); gl.uniform3fv(U.uCam, eye);
    for (let i = 0; i < 8; i++) {
      const glow = st.lift[i] * (0.1 + 0.04 * Math.sin(t * 6));
      drawMesh(layers[i], trs(0, ys[i], 0, 0, 0, Math.sin(t * 0.9 + i) * 0.015 * st.E, 1, 1, 1), [glow, glow * 0.5, 0]);
    }
    const pe = ease(st.E * 1.2 - 0.1);
    if (pe > 0.01) parts.forEach((q) => {
      const a = q.a + t * q.s, s = pe * 1.0;
      drawMesh(pMesh[q.m], trs(Math.cos(a) * q.r, q.y + Math.sin(t * 0.8 + q.b) * 0.25, Math.sin(a) * q.r, t * q.spin, t * q.spin * 0.7, q.b, s, s, s), [0, 0, 0]);
    });
    [A.aP, A.aN, A.aC].forEach((l) => gl.disableVertexAttribArray(l));
  };
  raf = requestAnimationFrame(frame);

  return {
    setOpen: (b) => { st.target = b ? 1 : 0; },
    setHi: (i) => { st.hi = i; },
    dispose: () => {
      dead = true; cancelAnimationFrame(raf); clearTimeout(kick);
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('webglcontextlost', lost);
      if (io) io.disconnect();
    }
  };
  }

  var open = true;
  var canvas = document.getElementById('bm3d');
  var fallback = document.getElementById('glFallback');
  var showFallback = function () {
    if (fallback) fallback.hidden = false;
    if (canvas) canvas.style.display = 'none';
  };
  var eng = canvas ? makeEngine(canvas, function () { return open; }, showFallback) : null;
  if (!eng) showFallback();

  // Nút "Gộp bánh lại / Tách từng lớp"
  var btn = document.getElementById('toggleBtn');
  if (btn) btn.addEventListener('click', function () {
    open = !open;
    btn.textContent = open ? 'Gộp bánh lại' : 'Tách từng lớp';
    btn.setAttribute('aria-pressed', String(open));
    if (eng) eng.setOpen(open);
  });

  // Các nút lớp nhân: rê chuột / chạm để nhấc lớp đó lên
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  chips.forEach(function (chip) {
    var i = Number(chip.getAttribute('data-i'));
    var on = function () {
      chips.forEach(function (c) { c.classList.toggle('on', c === chip); });
      if (eng) eng.setHi(i);
    };
    var off = function () {
      chip.classList.remove('on');
      if (eng) eng.setHi(-1);
    };
    chip.addEventListener('mouseenter', on);
    chip.addEventListener('focus', on);
    chip.addEventListener('click', on);
    chip.addEventListener('mouseleave', off);
    chip.addEventListener('blur', off);
  });

  // Nút Zalo nổi: ẩn đi khi khách đã cuộn tới khung liên hệ (ở đó đã có nút Zalo)
  var fab = document.querySelector('.zfab');
  var contact = document.getElementById('dat-banh');
  if (fab && contact && window.IntersectionObserver) {
    new IntersectionObserver(function (entries) {
      fab.classList.toggle('away', entries[0].isIntersecting);
    }, { threshold: 0.25 }).observe(contact);
  }
})();
