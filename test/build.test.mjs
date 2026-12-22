import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../build.mjs';

const gpx = (n) => `<?xml version="1.0"?><gpx><trk><trkseg>${Array.from({ length: n }, (_, i) =>
  `<trkpt lat="${3.1 + i * 0.001}" lon="101.6"><ele>${100 + i * 10}</ele></trkpt>`).join('')}</trkseg></trk></gpx>`;

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  for (const d of ['content/trails', 'public/gpx', 'assets']) mkdirSync(join(root, d), { recursive: true });
  writeFileSync(join(root, 'assets', 'style.css'), '');
  writeFileSync(join(root, 'content', 'site.json'), JSON.stringify({ site_name: 'testhikers', owner_name: 'PX', tagline: 'T', intro: 'I', instagram: 'https://instagram.com/x', domain: 'example.com' }));
  writeFileSync(join(root, 'public', 'gpx', 'Bukit Kiara (1).gpx'), gpx(20));
  const t = (file, data) => writeFileSync(join(root, 'content', 'trails', file), JSON.stringify(data));
  t('a.json', { name: 'Bukit Kiara', region: 'kuala-lumpur', level: 'beginner', gpx: '/gpx/Bukit Kiara (1).gpx', waze: 'Taman Persekutuan Bukit Kiara' });
  t('b.json', { name: 'Broga Hill', region: 'selangor', level: 'moderate', gpx: '/gpx/missing.gpx' });
  t('c.json', { name: 'Broga Hill', region: 'selangor', level: 'moderate' });
  t('d.json', { name: '<script>alert(1)</script>', region: 'selangor', level: 'hard', video: 'javascript:alert(1)', photo: 'javascript:alert(2)', photos: ['//evil.example/x.jpg'], post: 'javascript:alert(3)' });
  t('e.json', { region: 'selangor' });
  writeFileSync(join(root, 'content', 'trails', 'f.json'), '{ broken json');
  return root;
}

test('builds home, one page per trail, zip, CNAME; bad entries do not stop the build', () => {
  const root = fixture();
  const warnings = [];
  const r = build({ root, warn: (m) => warnings.push(m) });
  assert.equal(r.trails.length, 4); // e (no name) and f (broken) skipped
  assert.ok(warnings.some((w) => w.includes('missing.gpx')));
  assert.ok(warnings.some((w) => w.includes('f.json')));
  const home = readFileSync(join(r.out, 'index.html'), 'utf8');
  assert.equal((home.match(/<article class="card"/g) || []).length, 4);
  assert.match(home, /GPX coming soon/);
  assert.match(home, /href="\/gpx\/Bukit%20Kiara%20\(1\)\.gpx" download/);
  assert.match(home, /waze\.com\/ul\?q=Taman%20Persekutuan%20Bukit%20Kiara/);
  assert.ok(existsSync(join(r.out, 'trails', 'bukit-kiara', 'index.html')));
  assert.ok(existsSync(join(r.out, 'trails', 'broga-hill', 'index.html')));
  assert.ok(existsSync(join(r.out, 'trails', 'broga-hill-2', 'index.html')));
  assert.ok(existsSync(join(r.out, 'gpx', 'Bukit Kiara (1).gpx')));
  assert.ok(r.zip && existsSync(join(r.out, r.zip.url)));
  assert.equal(readFileSync(join(r.out, 'CNAME'), 'utf8'), 'example.com\n');
});

test('names are escaped and only https links are used', () => {
  const r = build({ root: fixture(), warn: () => {} });
  const home = readFileSync(join(r.out, 'index.html'), 'utf8');
  assert.ok(!home.includes('<script>alert(1)</script>'));
  assert.match(home, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.ok(!home.includes('javascript:alert'));
});

test('trail page has stats from the GPX and map data', () => {
  const r = build({ root: fixture(), warn: () => {} });
  const page = readFileSync(join(r.out, 'trails', 'bukit-kiara', 'index.html'), 'utf8');
  assert.match(page, /2\.1 km/); // 19 steps × 0.001° lat ≈ 2.11 km
  assert.match(page, /190 m/); // gain 100→290
  assert.match(page, /window\.TRAIL=/);
  assert.match(page, /class="elev"/);
});

test('public GPX copies drop heart rate but keep the track', () => {
  const root = fixture();
  writeFileSync(join(root, 'public', 'gpx', 'Bukit Kiara (1).gpx'), `<gpx><trk><trkseg>
    <trkpt lat="3.1" lon="101.6"><ele>10</ele><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>151</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>
    <trkpt lat="3.11" lon="101.6"><ele>20</ele><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>160</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>
  </trkseg></trk></gpx>`);
  const r = build({ root, warn: () => {} });
  const pub = readFileSync(join(r.out, 'gpx', 'Bukit Kiara (1).gpx'), 'utf8');
  assert.ok(!pub.includes('hr>'), 'heart rate removed');
  assert.equal((pub.match(/<trkpt/g) || []).length, 2);
  assert.ok(readFileSync(join(root, 'public', 'gpx', 'Bukit Kiara (1).gpx'), 'utf8').includes('hr>151'), 'original untouched');
});

test('base path is applied for project sites', () => {
  const r = build({ root: fixture(), base: '/gpx-site/', warn: () => {} });
  const home = readFileSync(join(r.out, 'index.html'), 'utf8');
  assert.match(home, /href="\/gpx-site\/assets\/style\.css"/);
  assert.match(home, /href="\/gpx-site\/trails\/bukit-kiara\/"/);
});

test('reel plays on the trail page; photos show on the card and in a gallery', () => {
  const root = fixture();
  writeFileSync(join(root, 'content', 'trails', 'a.json'), JSON.stringify({
    name: 'Bukit Kiara', region: 'kuala-lumpur', level: 'beginner', gpx: '/gpx/Bukit Kiara (1).gpx',
    photo: '/images/kiara cover.jpg', photos: ['/images/k1.jpg', '/images/kiara cover.jpg', '/images/k2.jpg'],
    video: 'https://www.instagram.com/reel/ABC123xyz/?igsh=abc', post: 'https://www.instagram.com/p/XYZ789/',
  }));
  const r = build({ root, base: '/b', warn: () => {} });
  const home = readFileSync(join(r.out, 'index.html'), 'utf8');
  assert.match(home, /class="card-photo"[^>]*><img src="\/b\/images\/kiara%20cover\.jpg"/);
  assert.match(home, />Reel</);
  assert.match(home, />Photos</);
  const page = readFileSync(join(r.out, 'trails', 'bukit-kiara', 'index.html'), 'utf8');
  assert.match(page, /<iframe src="https:\/\/www\.instagram\.com\/reel\/ABC123xyz\/embed\/"/);
  assert.match(page, /class="trail-cover" href="\/b\/images\/kiara%20cover\.jpg"/);
  const gallery = page.match(/<div class="gallery">([\s\S]*?)<\/div>/)[1];
  assert.equal((gallery.match(/<a /g) || []).length, 2, 'cover is not repeated in the gallery');
  assert.match(page, /href="https:\/\/www\.instagram\.com\/p\/XYZ789\/"/);
  assert.match(page, /assets\/gallery\.js/);
  assert.match(page, /og:image" content="\/b\/images\/kiara%20cover\.jpg"/);
});

test('bad photo paths and links are dropped, and trails without media look as before', () => {
  const r = build({ root: fixture(), warn: () => {} });
  const home = readFileSync(join(r.out, 'index.html'), 'utf8');
  assert.ok(!home.includes('javascript:'));
  assert.ok(!home.includes('evil.example'));
  for (const slug of ['script-alert-1-script', 'broga-hill']) {
    const page = readFileSync(join(r.out, 'trails', slug, 'index.html'), 'utf8');
    assert.ok(!page.includes('javascript:'));
    assert.ok(!page.includes('evil.example'));
    assert.ok(!page.includes('<iframe'));
    assert.ok(!page.includes('gallery.js'));
    assert.ok(!page.includes('class="media-panel'));
  }
});

test('home page shows the background photo and the "From our hikes" gallery', () => {
  const root = fixture();
  const sitePath = join(root, 'content', 'site.json');
  const site = JSON.parse(readFileSync(sitePath, 'utf8'));
  Object.assign(site, { group_name: 'So Hikers', hero_photo: '/images/hero.jpg', gallery: ['/images/a.jpg', '/images/b.jpg', 'javascript:alert(1)', '/images/a.jpg'] });
  writeFileSync(sitePath, JSON.stringify(site));
  const r = build({ root, base: '/b', warn: () => {} });
  const home = readFileSync(join(r.out, 'index.html'), 'utf8');
  assert.match(home, /class="hero has-photo" style="--hero:url\('\/b\/images\/hero\.jpg'\)"/);
  const g = home.match(/<div class="gallery home-gallery">([\s\S]*?)<\/div>/)[1];
  assert.equal((g.match(/<a /g) || []).length, 2, 'bad and repeated photos dropped');
  assert.match(home, /assets\/gallery\.js/);
  assert.match(home, />Hike with us</);
});
