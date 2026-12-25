// 마무리 붓질: 밝은 곳이 번지고, 가장자리가 가라앉고, 물속에서는 화면이 일렁인다. 느린 기기에서는 꺼진다.
import * as THREE from '../vendor/three.module.min.js';

export function createPost(gl, Q) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  const RT = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), full = RT({ depthBuffer: true, samples: Q.rich ? 4 : 2 }), A = RT(), B = RT(), C = RT(), D = RT(), E = RT(), vs = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader, depthTest: false, depthWrite: false });
  const pickM = mat({ t: { value: null }, px: { value: new THREE.Vector2() } }, 'varying vec2 u; uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0; c += min(texture2D(t, u + o * px).rgb, vec3(4.0)); } c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.86, 1.35, l), 1.0); }');
  const blurM = mat({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'varying vec2 u; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, u).rgb * 0.2270; c += (texture2D(t, u + d * 1.3846).rgb + texture2D(t, u - d * 1.3846).rgb) * 0.3162; c += (texture2D(t, u + d * 3.2308).rgb + texture2D(t, u - d * 3.2308).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }');
  const U = { t: { value: full.texture }, b: { value: A.texture }, w: { value: C.texture }, deep: { value: 0 }, time: { value: 0 }, dim: { value: 0 }, asp: { value: 1 }, r: { value: E.texture }, sh: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, ink: { value: 0 }, zoom: { value: 0 }, sunK: { value: 0 } };
  const rayM = mat({ t: { value: A.texture }, s: { value: new THREE.Vector2(0.5, 0.8) } }, 'varying vec2 u; uniform sampler2D t; uniform vec2 s; void main() { vec2 d = (s - u) / 14.0, q = u + d * fract(sin(dot(u, vec2(41.3, 289.1))) * 4375.5); vec3 c = vec3(0.0); float w = 1.0; for (int i = 0; i < 14; i++) { c += texture2D(t, q).rgb * w; q += d; w *= 0.93; } gl_FragColor = vec4(c / 14.0, 1.0); }');
  const endM = mat(U, `varying vec2 u; uniform sampler2D t, b, w, r; uniform float deep, time, dim, asp, ink, zoom, sunK; uniform vec4 sh[3]; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() { vec2 q = u + deep * 0.0035 * vec2(sin(u.y * 21.0 + time * 1.9), cos(u.x * 17.0 + time * 1.6)); float hot = 0.0; for (int i = 0; i < 3; i++) { vec2 d = (u - sh[i].xy) * vec2(asp, 1.0); float l = length(d) + 1e-4, e = (l - sh[i].z) * 13.0, k = exp(-e * e) * sh[i].w; q -= d / l * k * 0.034; hot += k; }
      vec3 c = texture2D(t, q).rgb; float ab = zoom * 0.012 + hot * 0.004; if (ab > 0.0002) { vec2 o = (u - 0.5) * ab; c.r = texture2D(t, q + o).r; c.b = texture2D(t, q - o).b; } if (zoom > 0.01) { vec2 o = (u - 0.5) * zoom * 0.05; vec3 z = c; for (int i = 1; i < 6; i++) z += texture2D(t, q - o * float(i)).rgb; c = mix(c, z / 6.0, smoothstep(0.12, 0.6, length(u - 0.5))); } c += texture2D(r, q).rgb * sunK + texture2D(b, q).rgb * 0.55 + texture2D(w, q).rgb * 0.6; float l = dot(c, vec3(0.25, 0.6, 0.15)); c = mix(vec3(l), c, 1.09); c = c * (1.0 + 0.10 * (smoothstep(0.02, 0.6, l) - 0.5)); vec2 e = (u - 0.5) * vec2(min(asp, 1.35), 1.0); c *= 1.0 - (0.42 + deep * 0.5) * smoothstep(0.38, 0.95, length(e)); c = mix(c * mix(vec3(0.97, 0.99, 1.06), vec3(1.03, 1.0, 0.95), smoothstep(0.1, 0.7, l)), vec3(0.02, 0.022, 0.035), ink * smoothstep(0.1, 0.72, length(e))); { float m = max(c.r, max(c.g, c.b)); if (m > 1.0) { float s = smoothstep(1.0, 4.5, m); c = mix(pow(max(c / m, 0.0), vec3(1.0 - 0.7 * s)), vec3(1.0), 0.3 * s); } } c = mix(c, vec3(0.02, 0.017, 0.015), dim); c += (h(u * 911.0 + fract(time)) - 0.5) * 0.006; gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`);
  // 느린 기기: 번짐 없이 빛깔만 다듬는다 (같은 판에 그려야 셰이더를 다시 만들지 않는다)
  const plainM = mat({ t: U.t }, `varying vec2 u; uniform sampler2D t; void main() { vec3 c = texture2D(t, u).rgb; float l = dot(c, vec3(0.25, 0.6, 0.15)); c = mix(vec3(l), c, 1.09) * (1.0 + 0.10 * (smoothstep(0.02, 0.6, l) - 0.5)); vec2 e = u - 0.5; c *= 1.0 - 1.1 * dot(e, e) * dot(e, e) * 1.6; gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`);
  let lit = 0; const pass = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(sc, cam); };
  const P = {
    on: true, U, full, /* 그림자를 몇 장 걸러 새로 그릴까 */ skip: 0, lean() { P.on = false; P.skip = 2; if (full.samples) { full.samples = 0; full.dispose(); } }, sun: rayM.uniforms.s.value,
    size(w, h) { full.setSize(w, h); for (const [k, r] of [[4, A], [4, B], [4, E], [12, C], [12, D]]) r.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))); pickM.uniforms.px.value.set(1 / w, 1 / h); U.asp.value = w / h; },
    render(scene, eye) {
      gl.shadowMap.autoUpdate = lit++ % (P.skip + 1) === 0; gl.setRenderTarget(full); gl.render(scene, eye); const info = { calls: gl.info.render.calls, triangles: gl.info.render.triangles }; P.info = info; P.after?.(eye); gl.shadowMap.autoUpdate = false; if (!P.on) { pass(plainM, null); gl.shadowMap.autoUpdate = true; return; } pickM.uniforms.t.value = full.texture; pass(pickM, A);
      const blur = (s, a, b) => { blurM.uniforms.t.value = s.texture; blurM.uniforms.d.value.set(1 / a.width, 0); pass(blurM, b); blurM.uniforms.t.value = b.texture; blurM.uniforms.d.value.set(0, 1 / a.height); pass(blurM, a); }; blur(A, A, B); blur(A, C, D); if (U.sunK.value > 0.01) pass(rayM, E); pass(endM, null); gl.shadowMap.autoUpdate = true;
    },
  };
  return P;
}
