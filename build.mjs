// Builds the website into _site/ from content/ and public/.  Run: node build.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync, cpSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseGpx, profile, simplify, haversineKm } from './lib/gpx.mjs';
import { makeZip } from './lib/zip.mjs';
import { renderHome, renderTrail, layout } from './lib/render.mjs';
import { dmLink, renderTrip, renderTrips, tripsSection } from './lib/trips.mjs';
import { reviewsSection } from './lib/reviews.mjs';
import { brandsSection, jpegRatio } from './lib/brands.mjs';
import { map3dAreas, renderMap3d, tripTrails } from './lib/map3d.mjs';

export const slugify = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'trail';

function readJson(file, warn) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { warn(`Skipped ${file}: ${e.message}`); return null; }
}

export function loadTrails(root, warn = console.warn) {
  const dir = join(root, 'content', 'trails');
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
  const used = new Set();
  const trails = [];
  for (const f of files) {
    const t = readJson(join(dir, f), warn);
    if (!t || !String(t.name || '').trim()) { if (t) warn(`Skipped ${f}: no trail name`); continue; }
    t.name = String(t.name).trim();
    let slug = slugify(t.route ? `${t.name} ${t.route}` : t.name), n = 2;
    while (used.has(slug)) slug = `${slugify(t.route ? `${t.name} ${t.route}` : t.name)}-${n++}`;
    used.add(slug);
    t.slug = slug;
    t.url = `/trails/${slug}/`;
    t.gpxUrl = null;
    const rel = String(t.gpx || '').trim();
    if (rel) {
      let file;
      try { file = join(root, 'public', decodeURIComponent(rel.replace(/^\/+/, ''))); } catch { file = join(root, 'public', rel.replace(/^\/+/, '')); }
      if (existsSync(file) && statSync(file).isFile()) {
        const xml = readFileSync(file, 'utf8');
        const g = parseGpx(xml);
        if (g.points.length > 1) {
          t.gpxFile = file;
          t.gpxUrl = '/' + rel.replace(/^\/+/, '').split('/').map((p) => encodeURIComponent(safeDecode(p))).join('/');
          t.recorded = xml.match(/<trkpt\b[\s\S]*?<time>([^<]*)<\/time>/)?.[1] || '';
          t.stats = { distanceKm: g.distanceKm, gainM: g.gainM, peakM: g.peakM };
          t.track = simplify(g.points, 700);
          t.profile = profile(g.points);
          t.start = { lat: g.points[0].lat, lon: g.points[0].lon };
        } else warn(`${f}: ${rel} has no track points; showing "GPX coming soon"`);
      } else warn(`${f}: GPX file ${rel} not found; showing "GPX coming soon"`);
    }
    trails.push(t);
  }
  return trails.sort((a, b) => (a.name + (a.route || '')).localeCompare(b.name + (b.route || ''), 'en', { sensitivity: 'base' }));
}

/** Guided trips from content/trips, in the order set in the form. */
export function loadTrips(root, warn = console.warn) {
  const dir = join(root, 'content', 'trips');
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
  const used = new Set();
  const trips = [];
  for (const f of files) {
    const t = readJson(join(dir, f), warn);
    if (!t || t.hidden) continue;
    t.name = String(t.name || '').trim();
    if (!t.name) { warn(`Skipped ${f}: no trip name`); continue; }
    const want = slugify([t.name, t.length].filter(Boolean).join(' '));
    let slug = want, n = 2;
    while (used.has(slug)) slug = `${want}-${n++}`;
    used.add(slug);
    trips.push({ ...t, slug, url: `/trips/${slug}/` });
  }
  const rank = (t) => (Number(t.order) > 0 ? Number(t.order) : 1e6);
  return trips.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

/** Remove <extensions> blocks (heart rate, cadence, temperature…) from track points. */
export const cleanGpx = (xml) => xml.replace(/<((?:\w+:)?extensions)\b[^>]*>[\s\S]*?<\/\1>/g, '');

const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

function nearbyOf(t, all) {
  const others = all.filter((o) => o !== t);
  const score = (o) => (t.start && o.start ? haversineKm(t.start, o.start) : (o.region === t.region ? 500 : 5000));
  return others.filter((o) => o.region === t.region || (t.start && o.start && haversineKm(t.start, o.start) < 40))
    .sort((a, b) => score(a) - score(b)).slice(0, 4);
}

const sizeLabel = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function write(file, data) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, data); }

export function build({ root = dirname(fileURLToPath(import.meta.url)), out, base = '', warn = console.warn } = {}) {
  out ??= join(root, '_site');
  base = base.replace(/\/+$/, '');
  const site = readJson(join(root, 'content', 'site.json'), warn) || {};
  site.site_name ||= 'My GPX trails';
  const trails = loadTrails(root, warn);
  const trips = loadTrips(root, warn);
  site.has_trips = trips.length > 0;
  const map3dFile = join(root, 'content', 'map3d.json');
  const map3d = existsSync(map3dFile) ? readJson(map3dFile, warn) : [];
  for (const t of trips) {
    t.map3d = map3dAreas(t, trails, map3d);
    if (!t.map3d.length) continue;
    t.map3dUrl = `${t.url}3d/`;
    const poster = t.map3d[0].image.replace(/\.webp$/, '-3d.jpg');
    if (poster && existsSync(join(root, 'public', poster))) t.map3dPoster = poster;
    // Trail pages of this mountain link to the same map, opened on their own day.
    for (const r of t.map3d.flatMap((a) => a.routes)) trails.find((x) => x.slug === r.slug).map3dUrl = `${t.map3dUrl}#${r.slug}`;
    for (const x of tripTrails(t, trails)) x.map3dUrl ||= t.map3dUrl; // the joined full-route file
  }

  const brandsFile = join(root, 'content', 'brands.json');
  const brandsHtml = existsSync(brandsFile) ? brandsSection(site, readJson(brandsFile, warn), { base, ratio: (p) => { const f = join(root, 'public', String(p || '')); return jpegRatio(existsSync(f) && /\.jpe?g$/i.test(f) ? readFileSync(f) : null); } }) : '';
  const reviewsFile = join(root, 'content', 'reviews.json');
  const reviewsHtml = existsSync(reviewsFile) ? reviewsSection(site, readJson(reviewsFile, warn)) : '';

  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  if (existsSync(join(root, 'public'))) cpSync(join(root, 'public'), out, { recursive: true });
  cpSync(join(root, 'assets'), join(out, 'assets'), { recursive: true });
  // Public copies of GPX files drop watch extras (heart rate, cadence, temperature).
  const gpxOut = join(out, 'gpx');
  if (existsSync(gpxOut)) for (const f of readdirSync(gpxOut)) {
    if (extname(f).toLowerCase() !== '.gpx') continue;
    writeFileSync(join(gpxOut, f), cleanGpx(readFileSync(join(gpxOut, f), 'utf8')));
  }

  let zip = null;
  const zipFiles = trails.filter((t) => t.gpxFile).map((t) => ({ name: `${t.slug}.gpx`, data: Buffer.from(cleanGpx(readFileSync(t.gpxFile, 'utf8'))) }));
  if (zipFiles.length) {
    const buf = makeZip(zipFiles);
    const name = `${slugify(site.site_name)}-all-gpx.zip`;
    write(join(out, 'downloads', name), buf);
    zip = { url: `/downloads/${name}`, sizeLabel: sizeLabel(buf.length) };
  }

  write(join(out, 'index.html'), renderHome(site, trails, { base, zip, tripsHtml: tripsSection(site, trips, base), reviewsHtml, brandsHtml }));
  for (const t of trails) write(join(out, 'trails', t.slug, 'index.html'), renderTrail(site, t, nearbyOf(t, trails), { base }));
  if (trips.length) write(join(out, 'trips', 'index.html'), renderTrips(site, trips, { base, reviewsHtml }));
  for (const t of trips) write(join(out, 'trips', t.slug, 'index.html'), renderTrip(site, t, trips.filter((o) => o !== t), { base, trails, reviewsHtml }));
  for (const t of trips) if (t.map3dUrl) write(join(out, 'trips', t.slug, '3d', 'index.html'), renderMap3d(site, t, { base, dm: dmLink(site) }));
  write(join(out, '404.html'), layout(site, { title: `Page not found · ${site.site_name}`, description: 'Page not found', base,
    body: `<main class="wrap notfound"><h1>Lost the trail?</h1><p>This page doesn't exist. <a href="${base}/#trails">Back to all trails →</a></p></main>` }));
  write(join(out, '.nojekyll'), '');
  if (site.domain) write(join(out, 'CNAME'), String(site.domain).trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '') + '\n');
  const origin = site.domain ? `https://${String(site.domain).trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '')}` : '';
  if (origin) {
    write(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...(trips.length ? ['/trips/'] : []), ...trips.flatMap((t) => (t.map3dUrl ? [t.url, t.map3dUrl] : [t.url])), ...trails.map((t) => t.url)].map((p) => `<url><loc>${origin}${base}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
    write(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}${base}/sitemap.xml\n`);
  }
  return { trails, trips, zip, out };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const r = build({ base: process.env.BASE_PATH || '' });
  const ready = r.trails.filter((t) => t.gpxUrl).length;
  console.log(`Built ${r.trails.length} trails (${ready} with GPX) and ${r.trips.length} trips into ${r.out}`);
}
