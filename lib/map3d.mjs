// The 3D mountain map of a trip: a full-screen page at /trips/<trip>/3d/ and the picture that opens it.
import { esc, httpsOnly, imgUrl, trailPhotos, ICON } from './render.mjs';

const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const list = (v) => (Array.isArray(v) ? v : []);
const r5 = (n) => Math.round(n * 1e5) / 1e5;
export const MAPLIBRE = 'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl';

/** Trail names of a trip (text box, one per line) → the recordings on this site, Day 1 first, full route last. */
export function tripTrails(t, trails) {
  const names = String(t.trails || '').split('\n').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return trails.filter((x) => x.gpxUrl && names.includes(x.name.toLowerCase()))
    .sort((a, b) => !!a.combined - !!b.combined || (a.recorded || '').localeCompare(b.recorded || ''));
}

/**
 * One area per mountain. content/map3d.json gives the satellite picture and place names; the lines come from the GPX.
 * A trip with a GPX but no entry in map3d.json still gets a map, on the plain background picture.
 */
export function map3dAreas(t, trails, config) {
  const names = String(t.trails || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const mine = tripTrails(t, trails);
  return names.map((name) => {
    const same = (s) => String(s || '').toLowerCase() === name.toLowerCase();
    const cfg = list(config).find((c) => same(c?.trail));
    const recs = mine.filter((x) => same(x.name));
    const days = recs.some((x) => !x.combined) ? recs.filter((x) => !x.combined) : recs;
    const routes = days.filter((x) => x.track?.length > 1).map((x) => ({
      label: String(x.route || x.name).replace(/\s*\(\d+D\d+N\)\s*$/i, ''),
      slug: x.slug,
      track: x.track.map((p) => [r5(p.lon), r5(p.lat), p.ele == null ? null : Math.round(p.ele)]),
    }));
    if (!cfg && !routes.length) return null;
    return { title: cfg?.title || name, image: cfg?.image || '', bounds: cfg?.bounds || null, bearing: cfg?.bearing || 0, points: list(cfg?.points), caps: list(cfg?.caps), routes };
  }).filter(Boolean);
}

/** The picture on the trip page that opens the 3D map. */
export function map3dTeaser(t, base) {
  if (!t.map3dUrl) return '';
  const img = imgUrl(t.map3dPoster, base) || imgUrl(trailPhotos(t)[0], base);
  const hasRoute = t.map3d.some((a) => a.routes.length);
  return `<section class="panel" id="map3d"><h2>3D map</h2>
  <a class="map3d-open" href="${esc(base + t.map3dUrl)}">${img ? `<img src="${esc(img)}" alt="3D view of ${esc(t.name)}" loading="lazy" decoding="async">` : ''}<span class="btn primary big">${ICON.cube}Open the 3D map</span></a>
  <p class="muted map3d-hint">${hasRoute ? 'Spin the mountain and press play to fly along my real GPS route.' : 'Spin the mountain and see the places on this trip.'}</p></section>`;
}

export function renderMap3d(site, t, { base = '', dm = '' } = {}) {
  const title = `${t.name} in 3D · ${site.site_name}`;
  const desc = `Spin ${t.name} in 3D${t.map3d.some((a) => a.routes.length) ? ' and fly along the real GPS route' : ''}.`;
  const image = imgUrl(t.map3dPoster, base) || imgUrl(trailPhotos(t)[0], base);
  const origin = site.domain ? `https://${esc(String(site.domain).trim().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))}` : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${image ? `<meta property="og:image" content="${esc(image)}">` : ''}
${origin ? `<link rel="canonical" href="${origin}${esc(base + t.map3dUrl)}">` : ''}
<meta name="theme-color" content="#14382a">
<link rel="icon" href="${base}/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${MAPLIBRE}.css">
<link rel="stylesheet" href="${base}/assets/map3d.css">
</head>
<body>
<div id="map3d" role="region" aria-label="3D map of ${esc(t.name)}"></div>
<header class="m3-top">
  <a class="m3-btn" href="${esc(base + t.url)}" aria-label="Back to the trip">←<span> Trip</span></a>
  <h1>${esc(t.name)}</h1>
  ${httpsOnly(dm) ? `<a class="m3-btn m3-dm" href="${esc(dm)}" target="_blank" rel="noopener">DM to join</a>` : ''}
</header>
<div class="m3-msg" id="m3-msg" role="status">Loading the mountain…</div>
<div class="m3-bottom">
  <p class="m3-read" id="m3-read" aria-live="off"></p>
  <div class="m3-bar"><button class="m3-btn m3-play" id="m3-play" type="button" hidden>▶ Fly the route</button><div class="m3-chips" id="m3-chips" role="group" aria-label="Choose a view"></div></div>
</div>
<script>window.MAP3D=${json({ areas: t.map3d.map((a) => ({ ...a, image: imgUrl(a.image, base) })) })};</script>
<script src="${MAPLIBRE}.js"></script>
<script src="${base}/assets/map3d.js"></script>
</body>
</html>`;
}
