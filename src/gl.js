// Small WebGL2 renderer: instanced meshes, one sprite batch, water and sky.
const GLR = (() => {
  let gl, cv, W = 0, H = 0, pr = 1, scale = 1;
  const FL = 16, SL = 18, MAXS = 3200;
  const batches = new Map(); let progM, progS, progW, progK, sprVao, sprBuf, sprN = 0, tex, wVao, wN, kVao;
  const spr = new Float32Array(MAXS * SL);
  const vp = new Float32Array(16), camR = [1, 0, 0], camU = [0, 1, 0], camP = [0, 0, 0];
  const env = { top: [0.2, 0.6, 0.95], hor: [0.8, 0.95, 1], sea: [0.1, 0.65, 0.75], sea2: [0.05, 0.45, 0.65], light: [1, 0.97, 0.9], amb: [0.62, 0.68, 0.8], fog: 0.55, curve: 0.0032, scroll: 0, time: 0 };
  const atlas = {}; let atlasW = 2048, atlasH = 1024;

  const CURVE = `uniform float uCurve;vec3 bend(vec3 w){float d=max(0.,-w.z-4.);w.y-=d*d*uCurve;return w;}`;
  const VM = `#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec2 aX;
layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;layout(location=6) in vec4 i2;layout(location=7) in vec4 i3;
uniform mat4 uVP;uniform vec3 uCam;${CURVE}out vec3 vN;out vec3 vC;out float vF;out float vE;out float vD;out vec3 vV;
void main(){vec3 p=aP,n=aN;float sw=aX.x;p.z+=sw*sin(i3.x)*i3.y;p.y+=max(0.,sw*cos(i3.x))*i3.y*.5;
p*=i1.xyz;n/=i1.xyz;float c=cos(i3.z),s=sin(i3.z);p.yz=mat2(c,s,-s,c)*p.yz;n.yz=mat2(c,s,-s,c)*n.yz;
c=cos(i1.w);s=sin(i1.w);p.xy=mat2(c,s,-s,c)*p.xy;n.xy=mat2(c,s,-s,c)*n.xy;
c=cos(i0.w);s=sin(i0.w);p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;
vec3 w=p+i0.xyz;vV=uCam-w;w=bend(w);vN=n;vC=aC*mix(vec3(1.),i2.rgb,1.);vF=i2.w;vE=aX.y;gl_Position=uVP*vec4(w,1.);vD=gl_Position.w;}`;
  const FM = `#version 300 es
precision highp float;in vec3 vN;in vec3 vC;in float vF;in float vE;in float vD;in vec3 vV;uniform vec3 uL;uniform vec3 uA;uniform vec3 uH;uniform float uFog;out vec4 o;
void main(){vec3 n=normalize(vN);float d=dot(n,normalize(vec3(.35,.85,.45)));d=smoothstep(-.35,.95,d);
vec3 amb=uA*mix(.72,1.12,n.y*.5+.5);vec3 c=vC*(amb*.62+uL*d*.68);float rim=pow(1.-max(0.,dot(n,normalize(vV))),3.);c+=rim*.22*uL*(vC*.5+.5);
c=mix(c,vC*1.25,vE);c=mix(c,vec3(1.,.98,.92),clamp(vF,0.,1.)*.75);float f=smoothstep(34.,84.,vD)*uFog;o=vec4(mix(c,uH,f),1.);}`;
  const VS = `#version 300 es
layout(location=0) in vec2 aQ;layout(location=1) in vec4 s0;layout(location=2) in vec4 s1;layout(location=3) in vec4 s2;layout(location=4) in vec4 s3;layout(location=5) in vec2 s4;
uniform mat4 uVP;uniform vec3 uR;uniform vec3 uU;${CURVE}out vec2 vT;out vec4 vC;out float vA;
void main(){vec2 q=aQ*s1.xy;float c=cos(s0.w),s=sin(s0.w);q=mat2(c,s,-s,c)*q;vec3 w=s0.xyz;
if(s4.x<.5)w=bend(w)+uR*q.x+uU*q.y;else if(s4.x<1.5)w=bend(w+vec3(q.x,0.,-q.y));else w=bend(w+vec3(q.x,q.y,0.));
vT=s2.xy+(aQ*vec2(1.,-1.)+.5)*s2.zw;vC=s3;vA=s4.y;gl_Position=uVP*vec4(w,1.);gl_Position.z-=s1.z*gl_Position.w;}`;
  const FS = `#version 300 es
precision highp float;in vec2 vT;in vec4 vC;in float vA;uniform sampler2D uT;out vec4 o;void main(){vec4 t=texture(uT,vT);o=vec4(t.rgb*vC.rgb*vC.a,t.a*vC.a*(1.-vA));if(t.a*vC.a<.004)discard;}`;
  const VW = `#version 300 es
layout(location=0) in vec2 aQ;uniform mat4 uVP;${CURVE}out vec2 vP;out float vD;void main(){vec3 w=vec3(aQ.x,-1.6,aQ.y);vP=w.xz;w=bend(w);gl_Position=uVP*vec4(w,1.);vD=gl_Position.w;}`;
  const FW = `#version 300 es
precision highp float;in vec2 vP;in float vD;uniform float uT;uniform float uS;uniform vec3 uA;uniform vec3 uB;uniform vec3 uH;uniform float uFog;out vec4 o;
void main(){vec2 p=vP*.62;p.y-=uS*.62;float a=sin(p.x*1.3+sin(p.y*.9+uT)*1.3)+sin(p.y*1.5-uT*.8+sin(p.x*1.1+uT*.3)*1.5);float b=sin(p.x*.35+uT*.2)*sin(p.y*.3);
vec3 c=mix(uB,uA,.5+.5*b);c+=smoothstep(1.25,1.42,a)*(1.-smoothstep(1.42,1.75,a))*.24*smoothstep(60.,18.,vD);c+=smoothstep(1.7,1.9,a)*.3*smoothstep(60.,18.,vD);
float e=smoothstep(1.1,0.,abs(abs(vP.x)-5.3)+.35*sin(p.y*2.+uT*2.));c+=e*.25;o=vec4(mix(c,uH,smoothstep(30.,80.,vD)*uFog),1.);}`;
  const VK = `#version 300 es
layout(location=0) in vec2 aQ;out float vY;void main(){vY=aQ.y+.5;gl_Position=vec4(aQ*2.,.9999,1.);}`;
  const FK = `#version 300 es
precision highp float;in float vY;uniform vec3 uA;uniform vec3 uB;out vec4 o;void main(){o=vec4(mix(uB,uA,smoothstep(.62,1.,vY)),1.);}`;

  function prog(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  const buf = (data, usage, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, data, usage); return b; };

  function upload(m) {
    m.vao = gl.createVertexArray(); gl.bindVertexArray(m.vao); buf(m.data, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 44, o); });
    m.ib = buf(m.inst.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, FL * 4, i * 16); gl.vertexAttribDivisor(4 + i, 1); }
    gl.bindVertexArray(null);
  }
  function mesh(name, data, max) { const m = { data, n: data.length / 11, inst: new Float32Array(max * FL), max, c: 0 }; batches.set(name, m); if (gl) upload(m); return m; }

  function setup() {
    progM = prog(VM, FM); progS = prog(VS, FS); progW = prog(VW, FW); progK = prog(VK, FK);
    const q = new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]);
    sprVao = gl.createVertexArray(); gl.bindVertexArray(sprVao); buf(q, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    sprBuf = buf(spr.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, i < 4 ? 4 : 2, gl.FLOAT, false, SL * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    kVao = gl.createVertexArray(); gl.bindVertexArray(kVao); buf(q, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const w = []; for (let i = 0; i < 40; i++) { const a = 22 - i * 3.4, b = a - 3.4, x = 60; w.push(-x, a, x, a, -x, b, x, a, x, b, -x, b); }
    wVao = gl.createVertexArray(); gl.bindVertexArray(wVao); buf(new Float32Array(w), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); wN = w.length / 2;
    gl.bindVertexArray(null);
    for (const m of batches.values()) upload(m);
    if (atlas.canvas) uploadAtlas();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  }
  function uploadAtlas() {
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function init(canvas) {
    cv = canvas; gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', setup);
    setup(); return true;
  }
  function resize() { if (!cv) return;
    pr = Math.min(window.devicePixelRatio || 1, 2.5) * scale; const w = cv.clientWidth, h = cv.clientHeight;
    W = Math.max(1, Math.round(w * pr)); H = Math.max(1, Math.round(h * pr)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  }
  function camera(px, py, pz, tx, ty, tz, fov, shx = 0, shy = 0) {
    let fx = tx - px, fy = ty - py, fz = tz - pz; let l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
    let rx = -fz, rz = fx; l = Math.hypot(rx, rz); rx /= l; rz /= l; const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
    camR[0] = rx; camR[1] = 0; camR[2] = rz; camU[0] = ux; camU[1] = uy; camU[2] = uz; camP[0] = px; camP[1] = py; camP[2] = pz;
    const f = 1 / Math.tan(fov / 2), a = W / H, n = 0.5, far = 160, A = f / a, C = (far + n) / (n - far), D = 2 * far * n / (n - far);
    const v = [rx, ux, -fx, 0, uy, -fy, rz, uz, -fz];
    const tX = -(rx * px + rz * pz), tY = -(ux * px + uy * py + uz * pz), tZ = fx * px + fy * py + fz * pz;
    const m = [[v[0], v[3], v[6], tX], [v[1], v[4], v[7], tY], [v[2], v[5], v[8], tZ]];
    for (let c = 0; c < 4; c++) { vp[c * 4] = A * m[0][c] - shx * m[2][c]; vp[c * 4 + 1] = f * m[1][c] - shy * m[2][c]; vp[c * 4 + 2] = C * m[2][c] + (c === 3 ? D : 0); vp[c * 4 + 3] = -m[2][c]; }
  }
  // world -> css pixels
  function project(x, y, z) { const d = Math.max(0, -z - 4); y -= d * d * env.curve; const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; return [((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w * .5 + .5) * cv.clientWidth, (.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w * .5) * cv.clientHeight]; }
  function begin() { for (const m of batches.values()) m.c = 0; sprN = 0; }
  function add(m, x, y, z, yaw, sx, sy, sz, roll, r, g, b, fl, ph, sw, pitch) {
    if (m.c >= m.max) return; const a = m.inst, o = m.c++ * FL;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw; a[o + 4] = sx; a[o + 5] = sy; a[o + 6] = sz; a[o + 7] = roll; a[o + 8] = r; a[o + 9] = g; a[o + 10] = b; a[o + 11] = fl; a[o + 12] = ph; a[o + 13] = sw; a[o + 14] = pitch; a[o + 15] = 1;
  }
  // mode: 0 faces camera, 1 flat on ground, 2 upright. addv: 1 = glowing
  function sprite(u, x, y, z, w, h, r, g, b, a, mode = 0, addv = 0, rot = 0, bias = 0) {
    if (sprN >= MAXS || !u) return; const o = sprN++ * SL;
    spr[o] = x; spr[o + 1] = y; spr[o + 2] = z; spr[o + 3] = rot; spr[o + 4] = w; spr[o + 5] = h; spr[o + 6] = bias; spr[o + 7] = 0; spr[o + 8] = u[0]; spr[o + 9] = u[1]; spr[o + 10] = u[2]; spr[o + 11] = u[3]; spr[o + 12] = r; spr[o + 13] = g; spr[o + 14] = b; spr[o + 15] = a; spr[o + 16] = mode; spr[o + 17] = addv;
  }
  function text(str, x, y, z, size, r, g, b, a = 1, mode = 0, bias = 0.02) {
    let w = 0; for (const c of str) { const q = atlas['g' + c]; w += (q ? q[4] : 0.3); } w *= size;
    let cx = -w / 2; const ax = mode === 0 ? camR : [1, 0, 0];
    for (const c of str) { const q = atlas['g' + c], adv = (q ? q[4] : 0.3) * size; if (q) { const k = cx + adv / 2; sprite(q, x + ax[0] * k, y + ax[1] * k, z + ax[2] * k, q[5] * size, size * 1.3, r, g, b, a, mode, 0, 0, bias); } cx += adv; }
    return w;
  }
  function draw() {
    gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.depthMask(false);
    gl.useProgram(progK.p); gl.uniform3fv(progK.u.uA, env.top); gl.uniform3fv(progK.u.uB, env.hor); gl.bindVertexArray(kVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true);
    gl.useProgram(progW.p); let u = progW.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1f(u.uCurve, env.curve); gl.uniform1f(u.uT, env.time % 628); gl.uniform1f(u.uS, env.scroll % 1000); gl.uniform3fv(u.uA, env.sea); gl.uniform3fv(u.uB, env.sea2); gl.uniform3fv(u.uH, env.hor); gl.uniform1f(u.uFog, 1); gl.bindVertexArray(wVao); gl.drawArrays(gl.TRIANGLES, 0, wN);
    gl.useProgram(progM.p); u = progM.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uCam, camP); gl.uniform1f(u.uCurve, env.curve); gl.uniform3fv(u.uL, env.light); gl.uniform3fv(u.uA, env.amb); gl.uniform3fv(u.uH, env.hor); gl.uniform1f(u.uFog, env.fog);
    for (const m of batches.values()) if (m.c) { gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, m.inst.subarray(0, m.c * FL), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.c); }
    if (sprN) {
      gl.useProgram(progS.p); u = progS.u; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1f(u.uCurve, env.curve); gl.uniform3fv(u.uR, camR); gl.uniform3fv(u.uU, camU); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.bindVertexArray(sprVao); gl.bindBuffer(gl.ARRAY_BUFFER, sprBuf); gl.bufferData(gl.ARRAY_BUFFER, spr.subarray(0, sprN * SL), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sprN); gl.depthMask(true);
    }
    gl.bindVertexArray(null);
  }
  return { init, resize, mesh, begin, add, sprite, text, draw, camera, project, env, atlas, uploadAtlas, camP, get aspect() { return W / H; }, get gl() { return gl; }, get scale() { return scale; }, set scale(v) { scale = v; resize(); }, stats: () => ({ inst: [...batches.values()].reduce((s, m) => s + m.c, 0), tris: [...batches.values()].reduce((s, m) => s + m.c * m.n / 3, 0), sprites: sprN, w: W, h: H }) };
})();
