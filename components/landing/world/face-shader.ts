/**
 * Dormo's face, drawn by the graphics card from shapes instead of a picture. It is sharp at any size, and every
 * feature can move on its own: lids, gaze, brows, cheeks and mouth.
 *
 * Units are the model's own: x from -34 to 34, y from 42 to 84. scripts/landing-3d/face.mjs photographs the same code.
 */

/** Everything a face can do. 0 is at rest unless noted. */
export type Face = {
  /** 0 open, 1 closed. Left and right as the visitor sees them. */
  lidL: number; lidR: number
  /** What a closing eye looks like: 0 sleepy, 1 a happy arch. */
  joy: number
  /** Lower lids pushed up by a smile. */
  squint: number
  /** Upper lids slanted toward the nose. */
  cross: number
  lookX: number; lookY: number
  /** Pupil size, 1 at rest. */
  pupil: number
  /** Mouth: how open, how curled up at the ends (1 at rest), how wide (1 at rest), and a lopsided grin. */
  open: number; smile: number; wide: number; smirk: number
  browL: number; browR: number; browTilt: number
  blush: number
}

export const restingFace = (): Face => ({ lidL: 0, lidR: 0, joy: 0, squint: 0, cross: 0, lookX: 0, lookY: 0, pupil: 1, open: 0.86, smile: 1, wide: 1, smirk: 0, browL: 0, browR: 0, browTilt: 0, blush: 1 })

/** The same numbers, packed for the shader: four per uniform. */
export const packFace = (f: Face, into: number[] = []) => {
  into[0] = f.lidL; into[1] = f.lidR; into[2] = f.joy; into[3] = f.squint
  into[4] = f.lookX; into[5] = f.lookY; into[6] = f.pupil; into[7] = f.cross
  into[8] = f.open; into[9] = f.smile; into[10] = f.wide; into[11] = f.smirk
  into[12] = f.browL; into[13] = f.browR; into[14] = f.browTilt; into[15] = f.blush
  return into
}

/** Iris from rim to glow, and how heavy the brows are. */
export type FaceLook = { iris: [string, string, string, string]; brow: number; fangs: number }
export const DORMO_FACE: FaceLook = { iris: ['#143B1C', '#3F9A3A', '#A6E05A', '#E2FFA0'], brow: 0.46, fangs: 0 }
export const DOOM_FACE: FaceLook = { iris: ['#0E2E16', '#2F8F2E', '#A9EE4A', '#EDFFA6'], brow: 0.95, fangs: 1 }

export const FACE_GLSL = /* glsl */ `
uniform vec4 uFace[4];
uniform vec3 uIris[4];
uniform vec2 uKind;                                       // brow weight, fangs
const vec3 INK = vec3(.0086, .0331, .0273);

float ellipse(vec2 q, vec2 r) { float f = length(q / r); return f * (f - 1.) / (length(q / (r * r)) + 1e-5); }
float dash(vec2 q, vec2 a, vec2 b, float r) { vec2 u = q - a, v = b - a; return length(u - v * clamp(dot(u, v) / dot(v, v), 0., 1.)) - r; }
void lay(inout vec4 c, vec3 col, float a) { float k = a + c.a * (1. - a); c.rgb = k > 1e-4 ? (col * a + c.rgb * c.a * (1. - a)) / k : col; c.a = k; }

void eye(inout vec4 c, vec2 p, float side, float lid, float px) {
  float joy = uFace[0].z, squint = uFace[0].w, cross = uFace[1].w;
  vec2 q = p - vec2(15.2 * side, 63.4), R = vec2(7.85, 9.35);
  if (abs(q.x) > 11. || abs(q.y) > 12.5) return;
  float u = q.x / R.x, k = lid * lid * (3. - 2. * lid), rest = mix(-3.4, 1.9, joy), bend = mix(2.7, -4.6, joy), tilt = cross * (1. - k) * q.x * side * .42;
  // Both lids are curves. They meet when the eye is closed; above and below them the skin itself shows.
  float topY = mix(R.y + 3.2 - cross * 5.6, rest, k), topB = mix(-2.6, bend, k), low = max(k * k * k, 0.), lowY = mix(mix(-R.y - 3., -5.6, squint), rest, low), lowB = mix(mix(1.5, -2.2, squint), bend, low);
  float top = topY + topB * u * u + tilt, bottom = lowY + lowB * u * u + tilt * low;
  float slopeT = 2. * topB * q.x / (R.x * R.x) + cross * (1. - k) * side * .42, slopeB = 2. * lowB * q.x / (R.x * R.x);
  float up = (q.y - top) / sqrt(1. + slopeT * slopeT), dn = (bottom - q.y) / sqrt(1. + slopeB * slopeB);
  #define AA(d) clamp(.5 - (d) / px, 0., 1.)
  float ring = ellipse(q, R), lash = max(ellipse(q - vec2(0., .1), mix(vec2(8.6, 10.25), R - .3, smoothstep(.55, .95, lid))), 2.1 - q.y);
  lay(c, INK, AA(max(min(ring, lash), max(up - .5, dn - .55))));
  float white = max(ellipse(q - vec2(-side * .05, -.35), vec2(6.75, 8.15)), max(up + .55, dn + .1)), w = AA(white);
  if (w > 0.) {
    vec2 g = vec2(uFace[1].x, uFace[1].y), o = q - vec2(-side * .7 + g.x * 1.75, -.55 + g.y * 1.7);
    vec3 col = mix(vec3(1.), vec3(.42, .60, .60), smoothstep(-4.6, .2, up) * .75);
    float r = length(o / vec2(5.25, 6.85)), iris = ellipse(o, vec2(5.25, 6.85));
    float turn = atan(o.y, o.x), rays = .5 + .5 * sin(turn * 26. + sin(turn * 9.) * 2.), h = clamp((o.y + 6.85) / 13.7, 0., 1.);
    vec3 body = mix(uIris[2], uIris[1], smoothstep(.12, .52, h)); body = mix(body, uIris[0], smoothstep(.5, .95, h));
    body *= 1. + (rays - .5) * .26 * smoothstep(.45, .8, r); body = mix(body, uIris[0] * .8, smoothstep(.84, .98, r));
    body = mix(body, uIris[3], (1. - smoothstep(.5, 1.05, length((o + vec2(0., 4.55)) / vec2(3.3, 1.9)))) * .85);
    float black = ellipse(o - vec2(0., .5), vec2(3.05, 4.25) * uFace[1].z); body = mix(body, vec3(.003, .0075, .007), clamp(.5 - black / max(px, .22), 0., 1.));
    col = mix(col, body, AA(iris));
    vec2 s = o - g * vec2(-.55, -.5);                     // reflections stay nearer to where the light is
    col = mix(col, vec3(1.), AA(ellipse(s - vec2(-1.75, 3.3), vec2(1.95, 2.25)))); col = mix(col, vec3(1.), AA(length(s - vec2(2., -2.3)) - .86) * .95);
    lay(c, col, w);
  }
  float reach = R.x * sqrt(max(1. - topY * topY / (R.y * R.y), 0.));
  if (topY < R.y) lay(c, INK, AA(length(vec2(max(abs(q.x) - reach + .9, 0.), up)) - .86) * smoothstep(R.y, R.y - 2., topY));
}

/** A face at point p, with straight (not premultiplied) see-through edges. */
vec4 drawFace(vec2 p) {
  float px = max(length(dFdx(p)), length(dFdy(p))) * 1.05; vec4 c = vec4(0.);
  float rosy = max(uFace[3].w, 0.), s = p.x < 0. ? -1. : 1.;
  vec2 k = (p - vec2(26. * s, 54.4 + uFace[0].w * .5)) / vec2(4.7, 3.45); lay(c, vec3(1., .325, .235), .92 * min(rosy, 1.15) * pow(max(1. - dot(k, k), 0.), 1.15));
  eye(c, p, -1., uFace[0].x, px); eye(c, p, 1., uFace[0].y, px);
  lay(c, INK, AA(ellipse(p - vec2(3.6 * s, 60.3), vec2(.6, .46))));

  // brows
  float lift = s < 0. ? uFace[3].x : uFace[3].y, tilt = uFace[3].z; vec2 b = p - vec2(14.6 * s, 76.9 + lift * 1.6 - tilt * 2.2); float thick = uKind.x;
  float bu = b.x * s / mix(3., 6.6, uKind.y), by = b.y - tilt * bu * 2.6 + bu * bu * mix(1.5, .8, uKind.y); lay(c, INK, AA(length(vec2(max(abs(bu) - 1., 0.) * 3., by)) - thick * mix(1., 1.15 - .55 * bu, uKind.y)) * mix(.84, 1., uKind.y));

  // mouth
  float open = clamp(uFace[2].x, 0., 1.4), W = 9.7 * uFace[2].z, curl = uFace[2].y, x = p.x / W, bow = curl * mix(3.3, 1.7, min(open * 1.6, 1.)), dent = 55.9 - bow * .72 + uFace[2].w * x * 1.7;
  float lip = dent + bow * x * x, sl = (2. * bow * x + uFace[2].w * 1.7) / W, over = (p.y - lip) / sqrt(1. + sl * sl), D = clamp(10.6 * open, .02, dent - 43.);
  if (abs(p.x) < W + 3. && p.y > 38.) {
    vec2 m = vec2(p.x, lip - p.y); float jaw = ellipse(m, vec2(W, D)), hole = max(jaw, over), show = smoothstep(.03, .12, open);
    lay(c, INK, AA(max(jaw - .42, over)) * show);
    float in_ = AA(hole + .36) * show;
    if (in_ > 0.) {
      vec3 col = mix(vec3(.27, .0185, .037), vec3(.60, .056, .078), clamp(m.y / D, 0., 1.));
      vec2 t = vec2(p.x, m.y - D); float tongue = ellipse(t, vec2(W * .66, max(D * .42, .02))); col = mix(col, mix(vec3(.93, .255, .275), vec3(1., .42, .43), smoothstep(-.5, -3., tongue)), AA(tongue));
      col = mix(col, mix(vec3(.93, .255, .275), vec3(.62, .10, .13), .5), AA(abs(t.x) - .22) * AA(tongue + .6) * .55);
      float f1 = max(abs(p.x - W * .52 - .1 * m.y) - 1.12 * (1. - m.y / mix(3.1, 4.3, uKind.y)), -m.y), f2 = max(abs(p.x + W * .52 + .1 * m.y) - 1.05 * (1. - m.y / 3.6), -m.y);
      col = mix(col, vec3(1.), AA(f1 - .12)); col = mix(col, vec3(1.), AA(f2 - .12) * uKind.y);
      lay(c, col, in_);
    }
    lay(c, INK, AA(length(vec2(max(abs(p.x) - W - .7, 0.), over)) - .47));
  }
  return c;
}
`
