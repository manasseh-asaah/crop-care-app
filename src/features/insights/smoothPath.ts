// Turns a run of points into a smooth SVG path.
//
// Monotone cubic Hermite, not a plain cardinal spline. A cardinal spline
// overshoots around a peak, and this curve plots a percentage: an overshoot
// would draw the farm at 105% healthy, or dip it below zero between two good
// weeks. Monotone interpolation cannot do that — the curve never leaves the
// range its own points set.

export interface Pt {
  x: number;
  y: number;
}

/** A cubic path through every point, or a straight run when there are only two. */
export function smoothPath(points: Pt[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${r(points[0].x)},${r(points[0].y)}`;

  const n = points.length;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const h = points[i + 1].x - points[i].x;
    dx.push(h);
    slope.push(h === 0 ? 0 : (points[i + 1].y - points[i].y) / h);
  }

  // Tangent at each point: the average of the slopes either side of it.
  const m: number[] = new Array(n);
  m[0] = slope[0];
  m[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  }

  // Fritsch–Carlson: pull the tangents back in wherever they would overshoot.
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / slope[i];
    const b = m[i + 1] / slope[i];
    const s = a * a + b * b;
    if (s > 9) {
      const tau = 3 / Math.sqrt(s);
      m[i] = tau * a * slope[i];
      m[i + 1] = tau * b * slope[i];
    }
  }

  let d = `M${r(points[0].x)},${r(points[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    const c1x = points[i].x + h;
    const c1y = points[i].y + m[i] * h;
    const c2x = points[i + 1].x - h;
    const c2y = points[i + 1].y - m[i + 1] * h;
    d += ` C${r(c1x)},${r(c1y)} ${r(c2x)},${r(c2y)} ${r(points[i + 1].x)},${r(points[i + 1].y)}`;
  }
  return d;
}

/** The same curve, closed down to a baseline so it can be filled. */
export function closedPath(points: Pt[], baselineY: number): string | null {
  if (points.length < 2) return null;
  const last = points[points.length - 1];
  const first = points[0];
  return `${smoothPath(points)} L${r(last.x)},${r(baselineY)} L${r(first.x)},${r(baselineY)} Z`;
}

function r(v: number): number {
  return Math.round(v * 10) / 10;
}
