import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseGpx, profile, simplify } from '../lib/gpx.mjs';

const trk = (pts) => pts.map(([la, lo, e]) =>
  `<trkpt lat="${la}" lon="${lo}">${e == null ? '' : `<ele>${e}</ele>`}<time>2026-01-01T00:00:00Z</time></trkpt>`).join('\n');

test('reads points across several track segments', () => {
  const xml = `<gpx><trk><trkseg>${trk([[3.1, 101.6, 50], [3.101, 101.6, 60]])}</trkseg>
    <trkseg>${trk([[3.102, 101.6, 70]])}</trkseg></trk></gpx>`;
  const r = parseGpx(xml);
  assert.equal(r.points.length, 3);
  assert.ok(Math.abs(r.distanceKm - 0.2224) < 0.005, `distance ${r.distanceKm}`);
});

test('falls back to route points (rtept) and single-quoted, reordered attributes', () => {
  const xml = `<gpx><rte><rtept lon='101.6' lat='3.1'><ele>10</ele></rtept><rtept lon='101.6' lat='3.109'><ele>12</ele></rtept></rte></gpx>`;
  const r = parseGpx(xml);
  assert.equal(r.points.length, 2);
  assert.ok(Math.abs(r.distanceKm - 1.0008) < 0.01);
});

test('no elevation → gain and peak are null, no crash', () => {
  const r = parseGpx(`<gpx><trk><trkseg>${trk([[3.1, 101.6], [3.11, 101.6]])}</trkseg></trk></gpx>`);
  assert.equal(r.gainM, null);
  assert.equal(r.peakM, null);
  assert.equal(profile(r.points).length, 0);
});

test('gain ignores small GPS jitter but counts real climbs', () => {
  const jitter = [100, 101, 100, 102, 100, 101, 100, 150, 149, 151, 200].map((e, i) => [3.1 + i * 0.0001, 101.6, e]);
  const r = parseGpx(`<gpx><trk><trkseg>${trk(jitter)}</trkseg></trk></gpx>`);
  assert.ok(r.gainM >= 95 && r.gainM <= 102, `gain ${r.gainM}`);
  assert.equal(r.peakM, 200);
});

test('empty or junk input gives zero points', () => {
  assert.equal(parseGpx('not xml').points.length, 0);
  assert.equal(parseGpx('').distanceKm, 0);
});

test('simplify caps the number of points and keeps the ends', () => {
  const pts = Array.from({ length: 5000 }, (_, i) => ({ lat: 3 + i * 1e-5, lon: 101 + Math.sin(i / 50) * 1e-3, ele: 0 }));
  const s = simplify(pts, 400);
  assert.ok(s.length <= 400 && s.length > 50);
  assert.deepEqual(s[0], pts[0]);
  assert.deepEqual(s.at(-1), pts.at(-1));
});
