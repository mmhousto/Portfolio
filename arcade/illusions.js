// Free illusions from the Kaleidoscopic Illusions app, converted from Unity
// shaders (github.com/mmhousto/Kaleidoscopic-Illusions) to WebGL.
// p is centred with [-1, 1] across the shorter side; t is seconds.

export const FRAGMENT_COMMON = `
float modp(float x, float y) { return x - y * floor(x / y); }
vec3 hue(float h) { return 0.5 + 0.5 * cos(6.28318 * (h + vec3(0.0, 0.33, 0.67))); }
float aas(float d, float w) { return smoothstep(-w, w, d); }
vec2 kaleido(vec2 p, float n, float spin) {
  float a = atan(p.y, p.x) + spin;
  float s = 6.28318 / n;
  a = abs(modp(a + s * 0.5, s) - s * 0.5);
  return length(p) * vec2(cos(a), sin(a));
}`;

export const ILLUSIONS = [
  {
    name: 'Mirror Bloom',
    hint: 'One pattern, reflected twelve times.',
    source: `vec3 illusion(vec2 p, float t) {
      vec2 q = kaleido(p, 6.0, t * 0.08);
      q += vec2(0.35 * sin(t * 0.21), 0.3 * cos(t * 0.17));
      float v = sin(q.x * 9.0 + t * 0.6) + sin(q.y * 11.0 - t * 0.5) + sin(length(q) * 14.0 - t);
      return hue(v * 0.13 + t * 0.03) * (0.55 + 0.45 * sin(v * 2.2));
    }`,
  },
  {
    name: 'Expanding Rings',
    hint: 'Stare at the centre, then look at your hand.',
    source: `vec3 illusion(vec2 p, float t) {
      float r = length(p);
      float a = atan(p.y, p.x);
      float x = r * 7.0 - t * 0.7 + 0.35 * sin(a * 6.0 + t * 0.4) * smoothstep(0.0, 0.6, r);
      return mix(vec3(0.04, 0.03, 0.12), hue(r * 0.35 - t * 0.04), aas(sin(x * 6.28318), 0.35));
    }`,
  },
  {
    name: 'Hypno Spiral',
    hint: 'Watch the middle for 20 seconds, then look away.',
    source: `vec3 illusion(vec2 p, float t) {
      float r = length(p);
      float a = atan(p.y, p.x);
      float s = sin(a * 3.0 + log(r + 0.02) * 9.0 - t * 1.6);
      vec3 c = mix(vec3(0.02, 0.02, 0.05), vec3(0.98, 0.95, 0.88), aas(s, 0.06 + 0.02 / (r + 0.05)));
      return c * smoothstep(0.0, 0.12, r);
    }`,
  },
  {
    name: 'Cafe Wall',
    hint: 'The grey lines are perfectly level.',
    source: `vec3 illusion(vec2 p, float t) {
      vec2 q = p * 5.0;
      float row = floor(q.y);
      float fy = fract(q.y);
      q.x += (modp(row, 2.0) - 0.5) * (0.5 + 0.5 * sin(t * 0.35));
      float tile = step(0.5, fract(q.x * 0.5));
      vec3 c = mix(vec3(0.05, 0.05, 0.08), vec3(0.96, 0.94, 0.9), tile);
      return mix(vec3(0.5, 0.5, 0.52), c, step(0.045, fy) * step(fy, 0.955));
    }`,
  },
  {
    name: 'Pulse Grid',
    hint: 'The dots never move. They only change size.',
    source: `vec3 illusion(vec2 p, float t) {
      vec2 g = p * 7.0;
      vec2 f = fract(g) - 0.5;
      float d = length(floor(g));
      float s = 0.27 + 0.17 * sin(d * 0.75 - t * 1.5);
      return mix(vec3(0.05, 0.02, 0.12), hue(d * 0.045 - t * 0.05), 1.0 - smoothstep(-0.03, 0.03, length(f) - s));
    }`,
  },
  {
    name: 'Color Tunnel',
    hint: 'You are not falling. Probably.',
    source: `vec3 illusion(vec2 p, float t) {
      float r = max(length(p), 0.001);
      float a = atan(p.y, p.x) / 6.28318;
      float z = 0.6 / r + t * 0.45;
      float tw = a * 12.0 + sin(z * 0.6);
      float ck = aas(sin(z * 6.28318) * sin(tw * 6.28318 * 0.5), 0.12);
      return mix(hue(z * 0.08), hue(z * 0.08 + 0.45) * 0.25, ck) * smoothstep(0.03, 0.55, r);
    }`,
  },
];
