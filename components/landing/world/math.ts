export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** 0 before a, 1 after b, a straight line between. */
export const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a))
export const smooth = (t: number) => t * t * (3 - 2 * t)
export const outCubic = (t: number) => 1 - (1 - t) ** 3
export const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
/** Arrives a little past the mark, then settles. */
export const outBack = (t: number, k = 1.5) => 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2
/** Frame-rate independent follow. */
export const follow = (from: number, to: number, speed: number, dt: number) => lerp(from, to, 1 - Math.exp(-speed * dt))
/** One hop: 0 at the ends, 1 at the top. */
export const hop = (t: number) => (t <= 0 || t >= 1 ? 0 : 4 * t * (1 - t))
