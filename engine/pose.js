// Positurer er tal: en vinkel pr. led. En værdi kan være
//   12                      fast vinkel
//   [base, udsving, fart, fase]   svingning: base + udsving * sin(t * fart + fase)
//   { "spin": 360 }         drejer konstant (grader pr. sekund), fx hjul og propeller
// Nøglen "bob" flytter hele figuren lodret med samme former.

import { lerp } from './util.js';

export function poseValue(v, t) {
  if (typeof v === 'number') return v;
  if (Array.isArray(v)) {
    const [base, amp = 0, speed = 1, phase = 0] = v;
    return base + amp * Math.sin(t * speed + phase);
  }
  return (v.spin * t) % 360;
}

export function poseAngles(pose, t) {
  const out = {};
  for (const k in pose) out[k] = poseValue(pose[k], t);
  return out;
}

// Bland to positurer. Spin-led blandes ikke (de ville snurre baglæns).
export function blendPoses(a, b, w, t) {
  const pa = poseAngles(a, t);
  const pb = poseAngles(b, t);
  const out = {};
  for (const k of new Set([...Object.keys(pa), ...Object.keys(pb)])) {
    const spin = (b[k] && b[k].spin !== undefined) || (a[k] && a[k].spin !== undefined);
    out[k] = spin ? (w < 0.5 ? pa[k] || 0 : pb[k] || 0) : lerp(pa[k] || 0, pb[k] || 0, w);
  }
  return out;
}

export function validPoseValue(v) {
  if (typeof v === 'number') return true;
  if (Array.isArray(v)) return v.length >= 1 && v.length <= 4 && v.every((x) => typeof x === 'number');
  return !!v && typeof v === 'object' && typeof v.spin === 'number' && Object.keys(v).length === 1;
}
