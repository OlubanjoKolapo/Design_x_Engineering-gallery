/**
 * Block World: the vertex shader that moves every block.
 *
 * Each block reads its place in every formation from one float texture and
 * travels between two formations here, on the GPU. A single number (the stage)
 * drives all of it: 2.4 means "40% of the way from formation 2 to formation 3".
 * Every block has its own random seed, so blocks leave at slightly different
 * times: that is what makes shapes build and fold instead of sliding as one piece.
 */
export const BLOCK_GLSL = /* glsl */ `
uniform highp sampler2D uForms;
uniform int uW, uR;
uniform float uStage, uLast, uStagger, uArc, uSpan, uTime, uIntro, uWave, uTouch;
uniform float uPress, uRadius, uShockAge;
uniform vec3 uRayO, uRayD, uShockAt, uView;
attribute vec4 aSeed;
varying vec3 vBlock;
varying float vGlow;

vec4 bwCell(int f, int c) {
  int id = gl_InstanceID;
  return texelFetch(uForms, ivec2(id % uW, (f * 3 + c) * uR + id / uW), 0);
}
mat3 bwSpin(vec3 a, float t) {
  float s = sin(t), c = cos(t), o = 1.0 - c;
  return mat3(o*a.x*a.x+c,     o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s,
              o*a.x*a.y-a.z*s, o*a.y*a.y+c,     o*a.y*a.z+a.x*s,
              o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c);
}
void placeBlock(in vec3 v, in vec3 n, out vec3 outP, out vec3 outN) {
  float base = clamp(floor(uStage), 0.0, max(0.0, uLast - 1.0));
  int a = int(base);
  int b = int(min(base + 1.0, uLast));
  float f = clamp(uStage - base, 0.0, 1.0);

  vec4 A = bwCell(a, 0), B = bwCell(b, 0);
  vec4 cA = bwCell(a, 1), cB = bwCell(b, 1);
  float tallA = bwCell(a, 2).x, tallB = bwCell(b, 2).x;

  // Each block sets off at its own moment, then eases in and out.
  float t = clamp(f * (1.0 + uStagger) - aSeed.x * uStagger, 0.0, 1.0);
  t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);

  float size = mix(A.w, B.w, t);
  vec3 p = mix(A.xyz, B.xyz, t);
  vec3 dims = vec3(size, size * mix(tallA, tallB, t), size);

  // On the way, blocks lift and drift a little: a flight, not a slide.
  float arc = sin(t * 3.14159265) * uArc * uSpan;
  vec3 drift = aSeed.yzw * 2.0 - 1.0;
  p += drift * vec3(1.1, 0.5, 1.1) * arc;
  p.y += arc * (0.5 + aSeed.y * 1.5);

  // First load: blocks arrive one by one and assemble.
  float k = clamp(uIntro * 1.6 - aSeed.z * 0.6, 0.0, 1.0);
  k = 1.0 - pow(1.0 - k, 4.0);
  p += (1.0 - k) * uSpan * vec3(drift.x * 5.0, 1.5 + aSeed.y * 5.0, drift.z * 4.0);

  // Idle ripple, toward and away from the viewer.
  p += uView * sin(p.x * 1.3 / uSpan + uTime * 0.7) * sin(p.y * 1.7 / uSpan - uTime * 0.5) * uWave;

  // Holding down presses a dent around the pointer's ray.
  vec3 rel = p - uRayO;
  float d = length(rel - uRayD * dot(rel, uRayD)) / uRadius;
  p += uRayD * exp(-d * d * 1.6) * uPress * uTouch * uRadius * 0.55;

  // A click sends a ring outwards across the shape.
  vec3 q = p - uShockAt;
  q -= uView * dot(q, uView);
  float ring = (length(q) - uShockAge * uRadius * 4.0) / uRadius;
  p += uView * exp(-ring * ring * 2.5) * exp(-uShockAge * 1.6) * uTouch * uRadius * 0.7;

  // Offset from the corners, so bevels stay even on tall blocks.
  float bev = min(min(dims.x, dims.y), dims.z);
  vec3 local = sign(v) * (dims * 0.5 - (0.5 - abs(v)) * bev) * mix(0.2, 1.0, k);
  mat3 R = bwSpin(normalize(drift + vec3(0.001)), (t + 1.0 - k) * 6.2831853);
  outP = size > 0.0 ? R * local + p : vec3(0.0);
  outN = R * n;
  vBlock = mix(cA.rgb, cB.rgb, t);
  vGlow = mix(cA.a, cB.a, t);
}
`; // Keep the line break before this backtick: three.js adds lines that start with # straight after it.
