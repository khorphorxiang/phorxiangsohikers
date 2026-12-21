// Read a GPX file (Suunto, Zepp/Amazfit, Garmin, Strava…) without any library.

const R = 6371.0088; // km
const rad = (d) => (d * Math.PI) / 180;

export function haversineKm(a, b) {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`));
  return m ? parseFloat(m[1]) : NaN;
}

function readPoints(xml, el) {
  const out = [];
  const re = new RegExp(`<(?:\\w+:)?${el}\\b([^>]*?)(?:/>|>([\\s\\S]*?)</(?:\\w+:)?${el}>)`, 'g');
  let m;
  while ((m = re.exec(xml))) {
    const lat = attr(m[1], 'lat'), lon = attr(m[1], 'lon');
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (lat === 0 && lon === 0) continue; // some watches write 0,0 before GPS lock
    const e = m[2] && m[2].match(/<(?:\w+:)?ele>\s*([-\d.eE+]+)\s*</);
    const ele = e ? parseFloat(e[1]) : null;
    out.push({ lat, lon, ele: Number.isFinite(ele) ? ele : null });
  }
  return out;
}

/** Climb with a small dead-band so GPS/barometer noise is not counted as climbing. */
function gainOf(points, threshold = 3) {
  const eles = points.map((p) => p.ele).filter((e) => e != null);
  if (eles.length < 2) return null;
  let anchor = eles[0], gain = 0;
  for (const e of eles) {
    if (e - anchor >= threshold) { gain += e - anchor; anchor = e; }
    else if (anchor - e >= threshold) anchor = e;
  }
  return Math.round(gain);
}

export function parseGpx(xml = '') {
  let points = readPoints(xml, 'trkpt');
  if (!points.length) points = readPoints(xml, 'rtept');
  let distanceKm = 0;
  for (let i = 1; i < points.length; i++) {
    const d = haversineKm(points[i - 1], points[i]);
    if (d < 2) distanceKm += d; // skip GPS jumps between segments / pauses
  }
  const eles = points.map((p) => p.ele).filter((e) => e != null);
  const hasEle = eles.length >= 2 && Math.max(...eles) - Math.min(...eles) > 0;
  return {
    points,
    distanceKm: Math.round(distanceKm * 100) / 100,
    gainM: hasEle ? gainOf(points) : null,
    peakM: hasEle ? Math.round(Math.max(...eles)) : null,
    lowM: hasEle ? Math.round(Math.min(...eles)) : null,
  };
}

/** Elevation profile: [[km, metres, lat, lon], …] sampled to about n points. Empty if no elevation. */
export function profile(points, n = 200) {
  if (points.filter((p) => p.ele != null).length < 2) return [];
  const all = [];
  let km = 0;
  points.forEach((p, i) => {
    if (i) { const d = haversineKm(points[i - 1], p); if (d < 2) km += d; }
    if (p.ele != null) all.push([km, p.ele, p.lat, p.lon]);
  });
  const pick = all.length <= n ? all : Array.from({ length: n }, (_, i) => all[Math.round((i * (all.length - 1)) / (n - 1))]);
  return pick.map(([k, e, la, lo]) => [round(k, 3), Math.round(e), round(la, 5), round(lo, 5)]);
}

const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

/** Douglas–Peucker on lat/lon, tightened until at most maxPoints remain. */
export function simplify(points, maxPoints = 500) {
  if (points.length <= maxPoints) return points;
  let tol = 0.00002;
  let out = points;
  for (let k = 0; k < 20 && out.length > maxPoints; k++, tol *= 1.8) out = dp(points, tol);
  return out;
}

function dp(pts, tol) {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let max = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segDist(pts[i], pts[a], pts[b]);
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

function segDist(p, a, b) {
  const x = p.lon, y = p.lat, x1 = a.lon, y1 = a.lat, x2 = b.lon, y2 = b.lat;
  const dx = x2 - x1, dy = y2 - y1;
  const t = dx || dy ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}
