import * as THREE from "../node_modules/three/build/three.module.js";

const TAU = Math.PI * 2;

/*
  Glass-blower-style Klein bottle.

  This is the earlier closest/best working version:
  - vase/body is large and smooth
  - handle/loop comes over the top
  - tube re-enters the body
  - transparent pale-glass rendering is controlled from main.js
*/

const centerlineData = [
  // x,    y,    z,    radius

  // large rounded lower vase/body
  [0.00, 0.10, 0.00, 1.18],
  [0.00, 0.48, 0.00, 1.50],
  [0.00, 1.05, 0.00, 1.66],
  [0.00, 1.82, 0.00, 1.58],
  [0.00, 2.55, 0.00, 1.22],
  [0.00, 3.15, 0.00, 0.82],
  [0.16, 3.58, 0.00, 0.50],

  // top neck smoothly narrowing into handle
  [0.58, 3.98, 0.00, 0.34],
  [1.20, 4.22, 0.00, 0.27],
  [1.90, 4.12, 0.00, 0.24],
  [2.35, 3.58, 0.00, 0.23],

  // handle coming down
  [2.42, 2.80, 0.00, 0.23],
  [2.20, 2.05, 0.00, 0.23],
  [1.72, 1.43, 0.00, 0.23],

  // re-entry / inner descending tube
  [1.10, 0.92, 0.00, 0.24],
  [0.58, 0.48, 0.00, 0.27],
  [0.24, 0.22, 0.00, 0.42],
  [0.06, 0.10, 0.00, 0.78]
];

const points = centerlineData.map(([x, y, z]) => new THREE.Vector3(x, y, z));
const radiusValues = centerlineData.map((row) => row[3]);

const centerCurve = new THREE.CatmullRomCurve3(points, true, "centripetal", 0.5);

function smoothstep(x) {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}

function periodicIndex(i, n) {
  return ((i % n) + n) % n;
}

function radiusAt(s) {
  const n = radiusValues.length;
  const x = ((s % 1) + 1) % 1;
  const raw = x * n;
  const i0 = Math.floor(raw);
  const f = raw - i0;

  const r0 = radiusValues[periodicIndex(i0 - 1, n)];
  const r1 = radiusValues[periodicIndex(i0, n)];
  const r2 = radiusValues[periodicIndex(i0 + 1, n)];
  const r3 = radiusValues[periodicIndex(i0 + 2, n)];

  const f2 = f * f;
  const f3 = f2 * f;

  const r =
    0.5 *
    (
      2 * r1 +
      (-r0 + r2) * f +
      (2 * r0 - 5 * r1 + 4 * r2 - r3) * f2 +
      (-r0 + 3 * r1 - 3 * r2 + r3) * f3
    );

  return Math.max(0.12, r);
}

function tubeFrameAt(s) {
  const tangent = centerCurve.getTangentAt(s).normalize();

  // Out-of-plane direction for circular tube section.
  const n1 = new THREE.Vector3(0, 0, 1);

  // In-plane normal direction.
  const n2 = new THREE.Vector3()
    .crossVectors(tangent, n1)
    .normalize();

  if (n2.lengthSq() < 1e-8) {
    n2.set(1, 0, 0);
  }

  return { tangent, n1, n2 };
}

export const kleinGlassDef = {
  label: "Klein bottle glass",
  closedU: true,
  closedV: true,
  isVisualOnly: true,
  uSegOverride: 144,
  vSegOverride: 52,

  sample(s, t, state) {
    const ss = ((s % 1) + 1) % 1;
    const vv = ((t % 1) + 1) % 1;

    const center = centerCurve.getPointAt(ss);
    const { n1, n2 } = tubeFrameAt(ss);

    const angle = vv * TAU;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);

    let r = radiusAt(ss);

    // Slight body fullness controlled by the curvature/height slider.
    const bodyMask = smoothstep((0.52 - ss) / 0.52);
    r *= 0.92 + 0.10 * state.amp * bodyMask;

    const p = center
      .clone()
      .addScaledVector(n2, ca * r)
      .addScaledVector(n1, sa * r);

    // Overall size. Keep this near 0.58 so it fits the frame.
    const SCALE = 0.58;

    const out = new THREE.Vector3(
      (p.x - 0.48) * SCALE * state.stretchU,
      (p.y - 2.05) * SCALE,
      p.z * SCALE * state.stretchV
    );

    return twistYLocal(out, state.twist * 0.04 * out.y);
  }
};

function twistYLocal(p, amount) {
  const c = Math.cos(amount);
  const s = Math.sin(amount);
  return new THREE.Vector3(
    c * p.x - s * p.z,
    p.y,
    s * p.x + c * p.z
  );
}
