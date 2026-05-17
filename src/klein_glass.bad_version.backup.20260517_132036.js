import * as THREE from "../node_modules/three/build/three.module.js";

const TAU = Math.PI * 2;

/*
  Glass-blower-style Klein bottle.

  This is NOT the original textbook Stewart parametrization.
  This is a visual swept-tube model:

      p(s,v) = c(s) + r(s)[cos(v)n2(s) + sin(v)n1(s)]

  where:
  - c(s) is a closed smooth centerline
  - r(s) is a variable tube radius
  - r(s) is large along the vase/body
  - r(s) is small along the handle
  - the handle starts from the top neck, loops over, and re-enters the body

  This is meant to look like the glass reference Klein bottle.
*/

const centerlineData = [
  // x,    y,    z,    radius
  [0.00, 0.10, 0.00, 1.18],
  [0.00, 0.48, 0.00, 1.50],
  [0.00, 1.05, 0.00, 1.66],
  [0.00, 1.82, 0.00, 1.58],
  [0.00, 2.55, 0.00, 1.22],
  [0.00, 3.15, 0.00, 0.82],
  [0.16, 3.58, 0.00, 0.50],

  // top neck to handle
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

  // Catmull-Rom interpolation for radius only.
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

  // The centerline is intentionally planar in x-y.
  // n1 is the out-of-plane cross-section direction.
  const n1 = new THREE.Vector3(0, 0, 1);

  // n2 lies in the x-y plane and is perpendicular to the tangent.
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

    /*
      Sliders:
      - amp makes the body slightly fuller/thinner
      - stretchU changes horizontal width
      - stretchV changes depth
      - twist gives a mild display twist
    */
    const bodyMask = smoothstep((0.52 - ss) / 0.52);
    r *= 0.92 + 0.10 * state.amp * bodyMask;

    const p = center
      .clone()
      .addScaledVector(n2, ca * r)
      .addScaledVector(n1, sa * r);

    /*
      Center and scale to match the other app surfaces.
      Increase SCALE if too small.
      Decrease SCALE if too large.
    */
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
