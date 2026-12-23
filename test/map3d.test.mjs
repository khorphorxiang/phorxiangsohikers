import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../build.mjs';

const gpx = (day, lat) => `<gpx><trk><trkseg>${[0, 1, 2].map((i) => `<trkpt lat="${lat + i / 100}" lon="116.5"><ele>${1000 + i * 100}</ele><time>2026-01-0${day}T0${i}:00:00Z</time></trkpt>`).join('')}</trkseg></trk></gpx>`;
function site({ map3d, trips, gpxFor = ['Peak A'] }) {
  const root = mkdtempSync(join(tmpdir(), 'map3d-'));
  for (const d of ['content/trails', 'content/trips', 'public/gpx', 'assets']) mkdirSync(join(root, d), { recursive: true });
  const put = (p, v) => writeFileSync(join(root, p), typeof v === 'string' ? v : JSON.stringify(v));
  put('content/site.json', { site_name: 'th', owner_name: 'PX', instagram: 'https://www.instagram.com/phorxiang/', domain: 'example.com' });
  put('public/gpx/1.gpx', gpx(1, 6)); put('public/gpx/2.gpx', gpx(2, 6.1)); put('public/gpx/all.gpx', gpx(1, 6));
  const tr = { region: 'overseas', level: 'hard' };
  for (const n of gpxFor) {
    put(`content/trails/${n}-2.json`, { ...tr, name: n, route: 'Day 2: Down (2D1N)', gpx: '/gpx/2.gpx' });
    put(`content/trails/${n}-1.json`, { ...tr, name: n, route: 'Day 1: Up </script>', gpx: '/gpx/1.gpx' });
    put(`content/trails/${n}-all.json`, { ...tr, name: n, route: 'Everything', gpx: '/gpx/all.gpx', combined: true });
  }
  put('content/trails/other.json', { ...tr, name: 'Other hill', gpx: '/gpx/1.gpx' });
  if (map3d) put('content/map3d.json', map3d);
  trips.forEach((t, i) => put(`content/trips/${i}.json`, t));
  return build({ root, base: '/b', warn: () => {} });
}
const page = (r, ...p) => readFileSync(join(r.out, ...p, 'index.html'), 'utf8');
const dataOf = (html) => JSON.parse(html.match(/window\.MAP3D=(.*?);<\/script>/)[1]);
const area = { trail: 'Peak A', image: '/images/3d/a.webp', bounds: [116, 5, 117, 7], bearing: 20, points: [['Top <b>', 6.02, 116.5, 'peak']] };

test('a trip with recordings gets a 3D page: one line per day in order, without the joined file', () => {
  const r = site({ map3d: [area], trips: [{ name: 'Peak A', trails: 'peak a' }] });
  const html = page(r, 'trips', 'peak-a', '3d');
  const d = dataOf(html);
  assert.equal(d.areas.length, 1);
  assert.deepEqual(d.areas[0].routes.map((x) => x.label), ['Day 1: Up </script>', 'Day 2: Down']);
  assert.deepEqual(d.areas[0].routes[0].track[0], [116.5, 6, 1000], 'longitude first, then latitude and height');
  assert.equal(d.areas[0].image, '/b/images/3d/a.webp');
  assert.equal((html.match(/<\/script>/g) || []).length, (html.match(/<script/g) || []).length, 'names cannot break out of the script');
  assert.match(html, /href="https:\/\/ig\.me\/m\/phorxiang"/);
});

test('the trip page, trip card and trail pages link to the 3D map; other trails do not', () => {
  const r = site({ map3d: [area], trips: [{ name: 'Peak A', trails: 'Peak A' }] });
  assert.match(page(r, 'trips', 'peak-a'), /class="map3d-open" href="\/b\/trips\/peak-a\/3d\/"/);
  assert.match(page(r, 'trips'), /class="trip-3d"/);
  assert.match(page(r, 'trails', 'peak-a-day-2-down-2d1n'), /href="\/b\/trips\/peak-a\/3d\/#peak-a-day-2-down-2d1n"/);
  assert.match(page(r, 'trails', 'peak-a-everything'), /href="\/b\/trips\/peak-a\/3d\/"/);
  assert.ok(!page(r, 'trails', 'other-hill').includes('/3d/'));
  assert.match(readFileSync(join(r.out, 'sitemap.xml'), 'utf8'), /trips\/peak-a\/3d\//);
});

test('a mountain without a GPX still shows, a trip with two mountains has two areas', () => {
  const r = site({ map3d: [area, { ...area, trail: 'Peak B', title: 'B' }], trips: [{ name: 'Both', trails: 'Peak A\nPeak B' }] });
  const d = dataOf(page(r, 'trips', 'both', '3d'));
  assert.deepEqual(d.areas.map((a) => [a.title, a.routes.length]), [['Peak A', 2], ['B', 0]]);
});

test('a new trip works from its GPX alone, and a trip with nothing to show has no 3D map', () => {
  const r = site({ trips: [{ name: 'New', trails: 'Peak A' }, { name: 'City', trails: 'Nowhere' }] });
  assert.equal(dataOf(page(r, 'trips', 'new', '3d')).areas[0].routes.length, 2);
  assert.ok(!existsSync(join(r.out, 'trips', 'city', '3d')));
  assert.ok(!page(r, 'trips', 'city').includes('/3d/'));
});
