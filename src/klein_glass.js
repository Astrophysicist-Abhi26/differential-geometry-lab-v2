// klein_glass.js  (v8 — Franzoni's classical-shape Klein bottle)
// ---------------------------------------------------------------------------
// This is the canonical mathematical parametrization of the Klein bottle in
// its classical "glass-blower" shape, from:
//
//   G. Franzoni, "The Klein bottle in its classical shape: a further step
//   towards a good parametrization", arXiv:0909.5354 [math.DG] (2009).
//
// The construction (Franzoni §3): build the surface as a tube of varying
// radius around a directrix curve (a piriform, re-parametrized to start
// and end at the cusp).
//
//   Directrix (piriform):
//     gamma_x(t) = b * sin(t) * (1 - cos(t))      [in-plane horizontal]
//     gamma_y(t) = a * (1 - cos(t))               [vertical, height]
//     t in (0, 2*pi)
//
//   Tube radius:
//     r(t) = c - d * (t - pi) * sqrt(t * (2*pi - t))
//   This satisfies the gluing conditions r(0) = r(2*pi) and r'(0) = r'(2*pi) = +/-inf,
//   which make the tube close up smoothly at the cusp.
//
//   Tube surface, for theta in [0, 2*pi):
//     T = gamma'/|gamma'|     (unit tangent to directrix)
//     J(T) = (-Ty, Tx)        (in-plane normal, perp to T)
//     k = (0, 0, 1)           (out-of-plane axis)
//     P(t, theta) = gamma(t) + r(t) * [cos(theta) * J(T) + sin(theta) * k]
//
// In code:
//   s in [0, 1]  maps to  t in (eps, 2*pi - eps)   (the long parameter)
//   v in [0, 1]  maps to  theta in [0, 2*pi)       (cross-section angle)
//
// Parameters: Franzoni's defaults (a, b, c, d) = (20, 8, 11/2, 2/5).
// Output is then centered and scaled to fit the viewport (similar magnitudes
// to other surfaces in this app).
//
// This is a SINGLE connected, smooth, immersed Klein bottle surface — exactly
// the "classical shape" that Felix Klein described in 1882 and that glass
// blowers produce today.
//
// Slider semantics:
//   state.stretchU : horizontal (x and z) scale
//   state.stretchV : vertical (y) scale
//   state.amp, state.twist : ignored
// ---------------------------------------------------------------------------

import * as THREE from "../node_modules/three/build/three.module.js";

const TAU = Math.PI * 2;

// ============================================================
// Franzoni parameters (a, b, c, d)
// ============================================================
const PAR_A = 20.0;
const PAR_B = 8.0;
const PAR_C = 11.0 / 2.0;
const PAR_D = 2.0 / 5.0;

// Endpoint clipping: avoid the exact singular points where gamma' = 0.
// At t = 0 and t = 2*pi, the directrix has a cusp; the tube formula is well
// defined in the limit but numerically unstable. Use a tiny epsilon offset.
const T_EPS = 5e-3;

// Sample range and scaling: empirically chosen so the final bottle fits the
// app's viewport ([-1.5, 1.5] roughly in each axis).
const MODEL_SCALE = 0.062;
const MODEL_CENTER_Y_RAW = 22.0;  // approximate midpoint of raw y range

// ============================================================
// Directrix and its derivative
// ============================================================
function gammaX(t) { return PAR_B * Math.sin(t) * (1 - Math.cos(t)); }
function gammaY(t) { return PAR_A * (1 - Math.cos(t)); }

function gammaPrimeX(t) {
  return PAR_B * (Math.cos(t) * (1 - Math.cos(t)) + Math.sin(t) * Math.sin(t));
}
function gammaPrimeY(t) {
  return PAR_A * Math.sin(t);
}

function tubeRadius(t) {
  return PAR_C - PAR_D * (t - Math.PI) * Math.sqrt(t * (TAU - t));
}

// ============================================================
// sample(s, t, state)
// ============================================================
function sample(s, v, state) {
  // Map s in [0, 1] -> tParam in (T_EPS, 2*pi - T_EPS).
  const tParam = T_EPS + s * (TAU - 2 * T_EPS);
  const theta = v * TAU;

  const gx = gammaX(tParam);
  const gy = gammaY(tParam);
  const dgx = gammaPrimeX(tParam);
  const dgy = gammaPrimeY(tParam);

  const norm = Math.hypot(dgx, dgy) + 1e-12;
  const Tx = dgx / norm;
  const Ty = dgy / norm;

  // J(T) = (-Ty, Tx) in the (X, Y) plane (in-plane perpendicular)
  const Jx = -Ty;
  const Jy =  Tx;

  const r = tubeRadius(tParam);
  const cosV = Math.cos(theta);
  const sinV = Math.sin(theta);

  // Raw 3D position (before centering/scaling)
  const xRaw = gx + r * cosV * Jx;
  const yRaw = gy + r * cosV * Jy;
  const zRaw =      r * sinV;             // along world z-axis

  // Flip vertically so the cusp (handle opening) is at the top of the screen
  // and the body bulge sits at the bottom; recenter and scale to viewport.
  return new THREE.Vector3(
    MODEL_SCALE * xRaw * state.stretchU,
    MODEL_SCALE * (MODEL_CENTER_Y_RAW - yRaw) * state.stretchV,
    MODEL_SCALE * zRaw * state.stretchU
  );
}

// ============================================================
// Export
// ============================================================
export const kleinGlassDef = {
  label: "Klein bottle (glass)",
  closedU: false,   // s wraps via the cusp -- the tube closes there
  closedV: true,    // theta wraps around the cross-section
  isVisualOnly: true,
  uSegOverride: 360,  // many segments along the long parameter to resolve the cusp
  vSegOverride: 52,
  sample,
};
