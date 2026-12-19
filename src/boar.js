// Close-range wild boar. The spine leans down from a high shoulder to a
// tapered snout. Each hoof is placed independently from its upper joint.
export function boar(part, shapes, step, clock, uid, growth) {
  const { round, point, limb, shaft } = shapes
  const { cos, sin, PI } = Math
  const phase = uid * 1.73 + clock * 2.7
  const lift = 0.034 * sin(phase) + 0.055 * Math.abs(step)
  const hide = 0x663e2e,
    mane = 0x382629,
    dark = 0x241d21,
    muzzle = 0x97644d
  const juvenile = growth < 0.56
  part(round, 0, 0.73 + lift, -0.21, 0.88, 0.84, 1.51, 0x714833, 0.18)
  part(round, 0, 0.88 + lift, 0.24, 0.98, 1.02, 1.24, hide, 0.05)
  part(round, 0, 0.94 + lift, 0.5, 0.89, 0.95, 0.97, mane, 0.38)
  part(round, 0, 1.1 + lift, 0.13, 0.61, 0.58, 1.32, 0x513429, 0.04)
  for (let i = 0; i < 13; i++) {
    const t = i / 12
    part(
      point,
      0.055 * sin(i * 2.3),
      1.22 + lift + 0.18 * sin(PI * t),
      0.78 - t * 1.41,
      0.138,
      0.26 + 0.076 * cos(i * 4),
      0.26,
      mane,
      -0.78,
    )
  }
  const bob = lift + 0.046 * sin(phase * 0.56)
  part(round, 0, 0.91 + bob, 0.83, 0.72, 0.69, 0.8, hide, 0.42)
  part(round, 0, 0.805 + bob, 1.038, 0.55, 0.49, 0.79, 0x835338, 0.45)
  part(round, 0, 0.616 + bob, 1.34, 0.42, 0.338, 0.41, muzzle, 0.35)
  part(shaft, 0, 0.593 + bob, 1.5, 0.378, 0.087, 0.257, 0x53302b, PI / 2 + 0.24)
  part(round, 0, 0.597 + bob, 1.209, 0.354, 0.24, 0.478, 0x39211d, 0.22)
  part(shaft, 0, 0.95 + lift, -1.03, 0.058, 0.35, 0.063, hide, -0.69)
  part(point, 0, 1.052 + lift, -1.16, 0.11, 0.21, 0.115, mane, -1.12)
  for (const j of [-1, 1]) {
    part(round, 0.082 * j, 0.59 + bob, 1.549, 0.071, 0.061, 0.043, dark)
    part(round, 0.276 * j, 0.967 + bob, 1.038, 0.12, 0.102, 0.127, 0x140e0c)
    part(round, 0.307 * j, 0.986 + bob, 1.087, 0.026, 0.031, 0.033, 0xffe6aa)
    part(limb, 0.237 * j, 1.057 + bob, 1.002, 0.154, 0.33, 0.13, mane, 1.99, 0.39 * j)
    part(
      point,
      j * 0.266,
      1.263 + bob,
      0.685,
      0.245,
      0.47,
      0.246,
      mane,
      -0.44,
      -0.38 * j + 0.1 * sin(phase),
    )
    part(point, j * 0.26, 1.274 + bob, 0.741, 0.175, 0.332, 0.194, muzzle, -0.39, -0.38 * j)
    if (!juvenile) {
      part(shaft, j * 0.21, 0.695 + bob, 1.285, 0.076, 0.187, 0.079, 0xcfac80, 0.14, -0.47 * j)
      part(point, j * 0.252, 0.827 + bob, 1.266, 0.071, 0.167, 0.074, 0xffebc6, -0.41, 0.18 * j)
    }
    for (let i = 0; i < 8; i++) {
      const along = i / 7
      part(
        limb,
        j * (0.429 - 0.067 * along),
        0.873 + 0.17 * sin(along * 4) + lift,
        0.44 - along * 1.12,
        0.071,
        0.26,
        0.115,
        juvenile ? 0xd4aa6e : i % 2 ? 0x593733 : 0x805038,
        0.77,
      )
    }
    for (const f of [-1, 1]) {
      const stride = step * j * f
      const x = j * 0.25,
        z = f * 0.492
      const knee = z + stride * 0.16 - f * 0.076,
        foot = z + stride * 0.29
      const heel = 0.098 + 0.11 * Math.max(0, stride)
      const leg = (Y, Z, y, v, w, c) =>
        part(
          limb,
          x,
          (Y + y) / 2,
          (Z + v) / 2,
          w,
          Math.hypot(Y - y, Z - v) + 0.065,
          w,
          c,
          Math.atan2(Z - v, Y - y),
        )
      leg(0.795 + lift, z, 0.35, knee, 0.288, hide)
      leg(0.399, knee, heel, foot, 0.156, mane)
      part(round, x, heel, foot + 0.027, 0.183, 0.16, 0.245, dark)
    }
  }
}
