import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../build.mjs';
import { dmLink } from '../lib/trips.mjs';

function fixture(trips = {}) {
  const root = mkdtempSync(join(tmpdir(), 'trips-'));
  for (const d of ['content/trails', 'content/trips', 'public', 'assets']) mkdirSync(join(root, d), { recursive: true });
  writeFileSync(join(root, 'content', 'site.json'), JSON.stringify({ site_name: 'testhikers', owner_name: 'PX', instagram: 'https://www.instagram.com/phorxiang/', domain: 'example.com' }));
  writeFileSync(join(root, 'content', 'trails', 'a.json'), JSON.stringify({ name: 'Broga Hill', region: 'selangor', level: 'moderate' }));
  for (const [f, d] of Object.entries(trips)) writeFileSync(join(root, 'content', 'trips', f), typeof d === 'string' ? d : JSON.stringify(d));
  return root;
}
const kk = {
  name: 'Mount Kinabalu', length: '5D4N', location: 'Sabah, Malaysia', season: '2027', order: 1, photo: '/images/kk.jpg', photos: ['/images/k1.jpg'],
  reels: [{ label: 'Day 1', url: 'https://www.instagram.com/reel/AAA111/' }, { label: 'Bad', url: 'javascript:alert(1)' }, { label: 'Day 2', url: 'https://www.instagram.com/reel/BBB222/' }],
  itinerary: [{ title: 'Kota Kinabalu', plan: '3pm: Check in\n\n5pm: Sunset <b>walk</b>' }, { title: 'Kundasang', plan: '10am: Depart' }],
  included: 'Permit\nGuide', not_included: 'Flight', good_to_know: 'Bring your MyKad',
};
const read = (r, ...p) => readFileSync(join(r.out, ...p), 'utf8');

test('each trip gets a page with its itinerary, reels, lists and DM button', () => {
  const r = build({ root: fixture({ 'kk.json': kk }), base: '/b', warn: () => {} });
  const page = read(r, 'trips', 'mount-kinabalu-5d4n', 'index.html');
  assert.equal((page.match(/<li class="day"/g) || []).length, 2);
  assert.match(page, /Kota Kinabalu/);
  assert.match(page, /5pm: Sunset &lt;b&gt;walk&lt;\/b&gt;/);
  assert.equal((page.match(/<iframe /g) || []).length, 2, 'bad reel link dropped');
  assert.match(page, /instagram\.com\/reel\/BBB222\/embed\//);
  assert.match(page, /href="https:\/\/ig\.me\/m\/phorxiang"/);
  assert.match(page, /<li>Permit<\/li><li>Guide<\/li>/);
  assert.match(page, /<li>Flight<\/li>/);
  assert.match(page, /src="\/b\/images\/kk\.jpg"/);
  assert.ok(!page.includes('javascript:'));
});

test('home and the trips page list the trips in order, with a menu link', () => {
  const r = build({ root: fixture({ 'a.json': { name: 'Zed', order: 1 }, 'b.json': { name: 'Alpha', order: 2 }, 'c.json': { name: 'Last' } }), base: '/b', warn: () => {} });
  for (const html of [read(r, 'index.html'), read(r, 'trips', 'index.html')]) {
    assert.deepEqual([...html.matchAll(/class="trip-card" href="\/b\/trips\/([\w-]+)\/"/g)].map((m) => m[1]), ['zed', 'alpha', 'last']);
    assert.match(html, /<a class="nav-trips" href="\/b\/trips\/">Trips<\/a>/);
  }
  assert.match(read(r, 'sitemap.xml'), /<loc>https:\/\/example\.com\/b\/trips\/zed\/<\/loc>/);
});

test('trips that are hidden, unnamed or broken are left out and do not stop the build', () => {
  const warnings = [];
  const r = build({ root: fixture({ 'a.json': { name: 'Hidden', hidden: true }, 'b.json': { order: 1 }, 'c.json': '{ broken', 'd.json': { name: 'Bare' } }), warn: (m) => warnings.push(m) });
  assert.deepEqual(r.trips.map((t) => t.name), ['Bare']);
  assert.ok(warnings.some((w) => w.includes('c.json')));
  const page = read(r, 'trips', 'bare', 'index.html');
  assert.ok(!page.includes('<iframe'));
  assert.ok(!page.includes('undefined'));
});

test('a site with no trips has no trips menu, section or page', () => {
  const r = build({ root: fixture(), warn: () => {} });
  assert.ok(!read(r, 'index.html').includes('/trips/'));
  assert.ok(!existsSync(join(r.out, 'trips')));
});

test('DM link is built from the Instagram profile link', () => {
  assert.equal(dmLink({ instagram: 'https://www.instagram.com/phorxiang/' }), 'https://ig.me/m/phorxiang');
  assert.equal(dmLink({ instagram: 'https://instagram.com/so.hikers?igsh=1' }), 'https://ig.me/m/so.hikers');
  assert.equal(dmLink({ instagram: 'javascript:alert(1)' }), '');
  assert.equal(dmLink({}), '');
});

test('trip page offers the GPX of matching trails, and nothing when there is none', () => {
  const root = fixture({ 'kk.json': { ...kk, trails: 'broga hill\nNo Such Trail' }, 'z.json': { name: 'Other', trails: 'Empty Hill' } });
  mkdirSync(join(root, 'public', 'gpx'));
  writeFileSync(join(root, 'public', 'gpx', 'b.gpx'), '<gpx><trk><trkseg><trkpt lat="3.1" lon="101.6"/><trkpt lat="3.2" lon="101.6"/></trkseg></trk></gpx>');
  const trail = (f, d) => writeFileSync(join(root, 'content', 'trails', f), JSON.stringify({ region: 'selangor', level: 'moderate', ...d }));
  trail('a.json', { name: 'Broga Hill', route: 'Full loop', gpx: '/gpx/b.gpx', combined: true });
  trail('e.json', { name: 'Empty Hill' });
  const r = build({ root, base: '/b', warn: () => {} });
  const page = read(r, 'trips', 'mount-kinabalu-5d4n', 'index.html');
  assert.match(page, /href="\/b\/gpx\/b\.gpx" download/);
  assert.match(page, /href="\/b\/trails\/broga-hill-full-loop\/"/);
  assert.ok(!read(r, 'trips', 'other', 'index.html').includes('id="gpx"'));
  assert.match(read(r, 'index.html'), /<b>0<\/b><span>km recorded/, 'combined files are not counted twice');
});
