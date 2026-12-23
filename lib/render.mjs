// HTML for the home page and each trail page. Every value from content/ goes through esc().
import { LEVELS, REGIONS, levelLabel, regionLabel } from './options.mjs';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
export const httpsOnly = (u) => (/^https:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');

export function wazeLink(w) {
  const s = String(w || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return httpsOnly(s.replace(/^http:/i, 'https:'));
  return `https://waze.com/ul?q=${encodeURIComponent(s)}&navigate=yes`;
}

const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

/** A photo path from the CMS (/images/x.jpg) or an https URL, ready for src=. Anything else gives ''. */
export function imgUrl(p, base = '') {
  const s = String(p || '').trim();
  if (/^https:\/\//i.test(s)) return s;
  if (!s.startsWith('/') || s.startsWith('//') || s.split('/').includes('..')) return '';
  return base + s.split('/').map((x) => encodeURIComponent(safeDecode(x))).join('/');
}

/** Cover photo first, then the gallery, without repeats or bad paths. */
export function trailPhotos(t) {
  const list = [t.photo, ...(Array.isArray(t.photos) ? t.photos : t.photos ? [t.photos] : [])]
    .map((x) => String(x || '').trim()).filter((x) => imgUrl(x));
  return [...new Set(list)];
}

/** Player URL for an Instagram reel/post, YouTube or TikTok link; '' if we can't embed it. */
export function embedOf(url) {
  const u = httpsOnly(url);
  if (!u) return null;
  let m = u.match(/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]+)/i);
  if (m) return { src: `https://www.instagram.com/${m[1].toLowerCase() === 'p' ? 'p' : 'reel'}/${m[2]}/embed/`, kind: 'ig' };
  m = u.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/i);
  if (m) return { src: `https://www.youtube-nocookie.com/embed/${m[1]}`, kind: /\/shorts\//i.test(u) ? 'tall' : 'wide' };
  m = u.match(/^https:\/\/(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/i);
  if (m) return { src: `https://www.tiktok.com/embed/v2/${m[1]}`, kind: 'tall' };
  return null;
}

export const fmtKm = (t) => (t.stats ? `${t.stats.distanceKm.toFixed(1)} km` : t.distance_km ? `~${t.distance_km} km` : '');
const fmtM = (v) => (v == null ? '' : `${v.toLocaleString('en-US')} m`);

export const ICON = {
  mountain: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 27 12 9l5 9 3-5 10 14z" fill="currentColor"/><path d="m12 9 2.6 4.7-2.6-1.2-2.4 1.6z" fill="#fff" opacity=".9"/></svg>',
  cube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4zM4.3 7.6 12 12l7.7-4.4M12 12v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" fill="currentColor"/></svg>',
  dl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0-4.5-4.5M12 14l4.5-4.5M4 17v3h16v-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  car: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11m-14 0h14a2 2 0 0 1 2 2v4h-2.5m-13 0H3v-4a2 2 0 0 1 2-2m.5 6a1.5 1.5 0 1 0 3 0m7 0a1.5 1.5 0 1 0 3 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  photos: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="2" fill="currentColor"/><path d="m4 18 5-5 3 3 3-4 5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/></svg>',
  fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v7h4v-7h3l1-4h-4V8z" fill="currentColor"/></svg>',
  tt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3c.4 2.6 2 4.2 4.5 4.4v3.3a8 8 0 0 1-4.4-1.4v6.1A5.6 5.6 0 1 1 9.5 10v3.4a2.3 2.3 0 1 0 2.2 2.3V3z" fill="currentColor"/></svg>',
  yt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .4-3.8 31 31 0 0 0-.4-3.8zM10 15V9l5.2 3z" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15l-1.4 5 5.1-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2s-1 .2-3.3-.7a11 11 0 0 1-4.4-3.9 5 5 0 0 1-1-2.7 2.9 2.9 0 0 1 .9-2.1 1 1 0 0 1 .7-.3h.5c.2 0 .4 0 .6.5l.9 2.1a.6.6 0 0 1 0 .5l-.3.5-.4.5c-.2.1-.3.3-.1.6a8.7 8.7 0 0 0 1.6 2 7.9 7.9 0 0 0 2.3 1.4c.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3a2.400 2.400 0 0 1-.1 1.3z" fill="currentColor"/></svg>',
};

function socials(site, cls = 'socials') {
  const items = [
    ['instagram', 'Instagram', ICON.ig], ['facebook', 'Facebook', ICON.fb],
    ['tiktok', 'TikTok', ICON.tt], ['youtube', 'YouTube', ICON.yt],
  ].filter(([k]) => httpsOnly(site[k]));
  const wa = String(site.whatsapp || '').replace(/[^\d]/g, '');
  const links = items.map(([k, label, icon]) => `<a href="${esc(httpsOnly(site[k]))}" target="_blank" rel="noopener" aria-label="${label}">${icon}<span>${label}</span></a>`);
  if (wa) links.push(`<a href="https://wa.me/${wa}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}<span>WhatsApp</span></a>`);
  return links.length ? `<div class="${cls}">${links.join('')}</div>` : '';
}

export function layout(site, { title, description, body, base, path = '/', head = '', scripts = '', image = '' }) {
  const u = (p) => base + p;
  const canonical = site.domain ? `https://${esc(site.domain)}${esc(path)}` : '';
  const joinUrl = httpsOnly(site.instagram) || httpsOnly(site.facebook);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
${image || imgUrl(site.photo, base) ? `<meta property="og:image" content="${esc(image || imgUrl(site.photo, base))}">` : ''}
${canonical ? `<link rel="canonical" href="${canonical}">` : ''}
<meta name="theme-color" content="#14382a">
<link rel="icon" href="${u('/assets/favicon.svg')}" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${u('/assets/style.css')}">
${head}
</head>
<body>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="${u('/')}">${ICON.mountain}<span><b>${esc(site.site_name)}</b><small>${esc(site.group_name)}</small></span></a>
    <nav>
      <a href="${u('/#trails')}">Trails</a>
      ${site.has_trips ? `<a class="nav-trips" href="${u('/trips/')}">Trips</a>` : ''}
      <a href="${u('/#how')}">How to use GPX</a>
      <a href="${u('/#about')}">About</a>
      ${joinUrl ? `<a class="nav-cta" href="${esc(joinUrl)}" target="_blank" rel="noopener">Join a hike</a>` : ''}
    </nav>
  </div>
</header>
${body}
<footer class="foot">
  <div class="wrap foot-in">
    <div>
      <a class="brand light" href="${u('/')}">${ICON.mountain}<span><b>${esc(site.site_name)}</b><small>${esc(site.group_name)}</small></span></a>
      <p class="muted">Free GPX files, no sign-up. Hike safe, leave no trace.</p>
    </div>
    ${socials(site, 'socials light')}
  </div>
  <div class="wrap fine">© ${new Date().getFullYear()} ${esc(site.owner_name)} · Map data © OpenStreetMap contributors</div>
</footer>
${scripts}
</body>
</html>`;
}

function badges(t) {
  const out = [`<span class="lvl lvl-${esc(t.level || 'none')}">${esc(t.level_note || levelLabel(t.level))}</span>`];
  if (t.permit) out.push('<span class="tag tag-warn">Permit required</span>');
  if (t.guide) out.push('<span class="tag tag-warn">Guide needed</span>');
  if (t.notice) out.push(`<span class="tag tag-alert">${esc(t.notice)}</span>`);
  return out.join('');
}

function statList(t) {
  const s = t.stats;
  const rows = [
    ['Distance', fmtKm(t)],
    ['Gain', s ? fmtM(s.gainM) : ''],
    ['Peak', s ? fmtM(s.peakM) : t.elevation_m ? fmtM(Number(t.elevation_m)) : ''],
    ['Time', t.duration || ''],
  ].filter(([, v]) => v);
  return rows.length ? `<dl class="stats">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '';
}

function actions(t, base, withDetails = true) {
  const a = [];
  if (t.gpxUrl) a.push(`<a class="btn primary" href="${esc(base + t.gpxUrl)}" download>${ICON.dl}Download GPX</a>`);
  else a.push(`<span class="btn soon" aria-disabled="true">GPX coming soon</span>`);
  const w = wazeLink(t.waze);
  if (w) a.push(`<a class="btn" href="${esc(w)}" target="_blank" rel="noopener">${ICON.car}${/google|goo\.gl/i.test(w) ? 'Map' : 'Waze'}</a>`);
  const v = httpsOnly(t.video);
  if (v) a.push(`<a class="btn" href="${esc(v)}" target="_blank" rel="noopener">${ICON.play}${withDetails ? 'Reel' : 'Watch reel'}</a>`);
  const p = httpsOnly(t.post);
  if (p) a.push(`<a class="btn" href="${esc(p)}" target="_blank" rel="noopener">${ICON.ig}${withDetails ? 'Photos' : 'See photos on Instagram'}</a>`);
  if (!withDetails && t.map3dUrl) a.push(`<a class="btn" href="${esc(base + t.map3dUrl)}">${ICON.cube}3D map</a>`);
  if (withDetails) a.push(`<a class="more" href="${esc(base + t.url)}">Details →</a>`);
  return `<div class="actions">${a.join('')}</div>`;
}

function card(t, i, base) {
  const cover = imgUrl(trailPhotos(t)[0], base);
  const search = [t.name, t.route, t.location, regionLabel(t.region), t.level_note].filter(Boolean).join(' ').toLowerCase();
  return `<article class="card" data-level="${esc(t.level)}" data-region="${esc(t.region)}" data-gpx="${t.gpxUrl ? 1 : 0}" data-km="${t.stats?.distanceKm ?? t.distance_km ?? ''}" data-date="${esc(t.date || '')}" data-name="${esc(t.name.toLowerCase())}" data-search="${esc(search)}">
  ${cover ? `<a class="card-photo" href="${esc(base + t.url)}" tabindex="-1" aria-hidden="true"><img src="${esc(cover)}" alt="" loading="lazy" decoding="async"></a>` : ''}
  <div class="card-top"><span class="num">${String(i + 1).padStart(2, '0')}</span><span class="region">${esc(regionLabel(t.region))}</span></div>
  <h3><a href="${esc(base + t.url)}">${esc(t.name)}</a></h3>
  ${t.route ? `<p class="route">${esc(t.route)}</p>` : ''}
  ${t.location ? `<p class="loc">${ICON.pin}${esc(t.location)}</p>` : ''}
  <div class="badges">${badges(t)}</div>
  ${statList(t)}
  ${actions(t, base)}
</article>`;
}

export function renderHome(site, trails, { base = '', zip = null, tripsHtml = '', reviewsHtml = '', brandsHtml = '' } = {}) {
  const withGpx = trails.filter((t) => t.gpxUrl);
  // "combined" files repeat tracks that have their own page, so they don't count twice.
  const totalKm = Math.round(withGpx.filter((t) => !t.combined).reduce((s, t) => s + (t.stats?.distanceKm || 0), 0));
  const count = (k, v) => trails.filter((t) => t[k] === v).length;
  const chips = [`<button class="chip on" data-level="">All <i>${trails.length}</i></button>`]
    .concat(LEVELS.filter((l) => count('level', l.value)).map((l) => `<button class="chip" data-level="${l.value}"><b class="dot lvl-${l.value}"></b>${l.label} <i>${count('level', l.value)}</i></button>`)).join('');
  const regionOpts = REGIONS.filter((r) => count('region', r.value)).map((r) => `<option value="${r.value}">${r.label} (${count('region', r.value)})</option>`).join('');
  const hero = imgUrl(site.hero_photo, base).replace(/['()\\]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  const homePhotos = [...new Set((Array.isArray(site.gallery) ? site.gallery : []).map((x) => String(x || '').trim()).filter((x) => imgUrl(x)))];
  const joinUrl = httpsOnly(site.instagram) || httpsOnly(site.facebook);
  const aboutParas = String(site.about || '').split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p.trim())}</p>`).join('');

  const body = `
<section class="hero${hero ? ' has-photo' : ''}"${hero ? ` style="--hero:url('${esc(hero)}')"` : ''}>
  <div class="wrap hero-in">
    <p class="eyebrow">Free GPX · No sign-up · Recorded on real hikes</p>
    <h1>${esc(site.tagline)}</h1>
    <p class="lede">${esc(site.intro)}</p>
    <div class="hero-stats">
      <div><b>${trails.length}</b><span>trails</span></div>
      <div><b>${withGpx.length}</b><span>GPX files</span></div>
      <div><b>${totalKm.toLocaleString('en-US')}</b><span>km recorded</span></div>
    </div>
    <div class="hero-cta">
      <a class="btn primary big" href="#trails">Browse trails</a>
      ${tripsHtml ? '<a class="btn ghost big" href="#trips">Join a trip</a>' : ''}
      ${zip ? `<a class="btn ghost big" href="${esc(base + zip.url)}" download>${ICON.dl}Download all GPX (.zip, ${zip.sizeLabel})</a>` : ''}
    </div>
  </div>
  <svg class="ridge" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120V70l120-38 110 30 140-52 160 64 120-28 150 40 170-70 140 46 130-22 200 60v20z"/></svg>
</section>

${tripsHtml}
<main id="trails" class="wrap">
  <div class="sec-head">
    <h2>Pick a trail</h2>
    <p class="muted">Tap <b>Download GPX</b>, then open it in your hiking app. New trails are added after every hike.</p>
  </div>
  <div class="filters">
    <div class="chips" role="group" aria-label="Difficulty">${chips}</div>
    <div class="filter-row">
      <label class="search"><span class="sr">Search trails</span><input id="q" type="search" placeholder="Search a trail, e.g. Broga" autocomplete="off"></label>
      <select id="region" aria-label="Region"><option value="">All regions</option>${regionOpts}</select>
      <select id="sort" aria-label="Sort"><option value="name">A–Z</option><option value="new">Newest</option><option value="short">Shortest</option><option value="long">Longest</option></select>
      <label class="toggle"><input id="onlygpx" type="checkbox"> GPX ready only</label>
    </div>
    <p class="result-count" id="count" aria-live="polite"></p>
  </div>
  <div class="grid" id="grid">
${trails.map((t, i) => card(t, i, base)).join('\n')}
  </div>
  <p class="empty" id="empty" hidden>No trails match your search. Try a different name.</p>
</main>

${homePhotos.length ? `<section id="photos" class="wrap home-photos">
  <div class="sec-head"><h2>From our hikes</h2><p class="muted">Weekend hikes with ${esc(site.group_name || site.site_name)}. Tap a photo to see it big.</p></div>
  <div class="gallery home-gallery">${homePhotos.map((g) => `<a href="${esc(imgUrl(g, base))}" target="_blank" rel="noopener"><img src="${esc(imgUrl(g, base))}" alt="${esc(site.group_name || site.site_name)} hike" loading="lazy" decoding="async"></a>`).join('')}</div>
  ${joinUrl ? `<p class="join-cta"><a class="btn primary big" href="${esc(joinUrl)}" target="_blank" rel="noopener">${ICON.ig}Hike with us</a></p>` : ''}
</section>
` : ''}<section id="how" class="band">
  <div class="wrap">
    <div class="sec-head"><h2>How to use a GPX file</h2><p class="muted">A GPX file is the line of the trail. Your phone or watch shows where you are on it, even with no signal.</p></div>
    <ol class="steps">
      <li><b>Download</b><span>Tap <i>Download GPX</i> on a trail. On iPhone it goes to the Files app; on Android to Downloads.</span></li>
      <li><b>Open in a hiking app</b><span>Free: Organic Maps, Wikiloc, AllTrails (import). Watches: Suunto, Garmin Connect, Zepp, COROS. Choose <i>Import</i> or <i>Open with</i>.</span></li>
      <li><b>Save offline</b><span>Download the offline map for the area before you go. Many trails have no phone signal.</span></li>
      <li><b>Follow the line</b><span>Check the map at every junction. If you leave the line, go back to the last point you were on it.</span></li>
    </ol>
  </div>
</section>

<section class="wrap safety">
  <div class="sec-head"><h2>Before you hike</h2></div>
  <div class="tips">
    <div><h3>Check permits &amp; closures</h3><p>Many Selangor forest-reserve trails need a permit and some close during the monsoon. Check the trail notes and the <a href="https://forestry.selangor.gov.my/" target="_blank" rel="noopener">Selangor Forestry</a> site before you go.</p></div>
    <div><h3>Never hike alone</h3><p>Go with a friend or join a group hike, and tell someone your trail and return time.</p></div>
    <div><h3>Start early</h3><p>Aim to finish before the afternoon rain. Bring a headlamp in case you are slower than planned.</p></div>
    <div><h3>Pack the basics</h3><p>1.5–2 L of water, snacks, a charged phone and power bank, rain cover, and a small first-aid kit.</p></div>
  </div>
</section>

<section id="about" class="band about">
  <div class="wrap about-in">
    ${imgUrl(site.photo) ? `<img class="about-photo" src="${esc(imgUrl(site.photo, base))}" alt="${esc(site.owner_name)}" loading="lazy">` : `<div class="about-photo ph">${ICON.mountain}</div>`}
    <div>
      <p class="eyebrow dark">About</p>
      <h2>Hi, I'm ${esc(site.owner_name)}</h2>
      ${aboutParas}
      <div class="join">
        <p><b>${esc(site.join_text)}</b></p>
        ${socials(site)}
      </div>
    </div>
  </div>
</section>
${brandsHtml || reviewsHtml ? `<div class="wrap">${reviewsHtml}${brandsHtml}</div>` : ''}`;

  return layout(site, {
    title: `${site.site_name}: free hiking GPX trails in Malaysia`,
    description: `${trails.length} free hiking trails with GPX downloads, Waze meeting points and trail notes, by ${site.owner_name} of ${site.group_name}.`,
    body, base, path: '/',
    image: hero,
    scripts: `<script src="${base}/assets/app.js" defer></script>${homePhotos.length ? `\n<script src="${base}/assets/gallery.js" defer></script>` : ''}`,
  });
}

function elevationSvg(prof) {
  if (prof.length < 2) return '';
  const W = 800, H = 260, P = { l: 70, r: 12, t: 14, b: 34 };
  const maxKm = prof.at(-1)[0] || 1;
  const eles = prof.map((p) => p[1]);
  let lo = Math.min(...eles), hi = Math.max(...eles);
  const pad = Math.max(10, (hi - lo) * 0.12); lo = Math.max(0, lo - pad); hi += pad;
  const x = (k) => P.l + (k / maxKm) * (W - P.l - P.r);
  const y = (e) => P.t + (1 - (e - lo) / (hi - lo)) * (H - P.t - P.b);
  const line = prof.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join('');
  const area = `${line}L${x(maxKm).toFixed(1)} ${H - P.b}L${P.l} ${H - P.b}Z`;
  const ticks = [lo, (lo + hi) / 2, hi].map((e) => `<text x="${P.l - 8}" y="${y(e) + 6}" text-anchor="end">${Math.round(e)} m</text><line x1="${P.l}" x2="${W - P.r}" y1="${y(e)}" y2="${y(e)}"/>`).join('');
  const kmTicks = [0, maxKm / 2, maxKm].map((k) => `<text x="${x(k)}" y="${H - 8}" text-anchor="${k === 0 ? 'start' : k === maxKm ? 'end' : 'middle'}">${k.toFixed(1)} km</text>`).join('');
  return `<svg class="elev" viewBox="0 0 ${W} ${H}" role="img" aria-label="Elevation profile" data-w="${W}" data-pl="${P.l}" data-pr="${P.r}">
  <defs><linearGradient id="eg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f08a24" stop-opacity=".55"/><stop offset="1" stop-color="#f08a24" stop-opacity=".05"/></linearGradient></defs>
  <g class="grid-lines">${ticks}</g>${kmTicks}
  <path d="${area}" fill="url(#eg)"/><path d="${line}" fill="none" stroke="#d96b0c" stroke-width="2.2" stroke-linejoin="round"/>
  <line class="cursor" x1="0" x2="0" y1="${P.t}" y2="${H - P.b}" visibility="hidden"/>
</svg><p class="elev-read" id="elev-read" aria-live="polite">Touch the chart to see the height along the trail.</p>`;
}

export function renderTrail(site, t, nearby, { base = '' } = {}) {
  const hasMap = t.track && t.track.length > 1;
  const wz = wazeLink(t.waze);
  const photos = trailPhotos(t);
  const cover = photos[0] ? imgUrl(photos[0], base) : '';
  const gallery = photos.slice(1);
  const emb = embedOf(t.video);
  const igLink = (href, text) => `<a class="btn" href="${esc(href)}" target="_blank" rel="noopener">${ICON.ig}${text}</a>`;
  const media = emb || gallery.length ? `
  <section class="panel media-panel">
    ${emb ? `<div class="media-reel"><h2>Watch the trail</h2><div class="embed embed-${emb.kind}"><iframe src="${esc(emb.src)}" title="Video of ${esc(t.name)}" loading="lazy" allowfullscreen allow="autoplay; encrypted-media; picture-in-picture; web-share" scrolling="no"></iframe></div>${httpsOnly(t.video) ? `<p class="embed-open"><a href="${esc(httpsOnly(t.video))}" target="_blank" rel="noopener">Not playing? Open it on ${emb.kind === 'ig' ? 'Instagram' : /tiktok/i.test(t.video) ? 'TikTok' : 'YouTube'} →</a></p>` : ''}</div>` : ''}
    ${gallery.length ? `<div class="media-photos"><h2>Photos</h2><div class="gallery">${gallery.map((g, i) => `<a href="${esc(imgUrl(g, base))}" target="_blank" rel="noopener"><img src="${esc(imgUrl(g, base))}" alt="${esc(t.name)} photo ${i + 1}" loading="lazy" decoding="async"></a>`).join('')}</div>${httpsOnly(t.post) ? igLink(httpsOnly(t.post), 'See the full post on Instagram') : ''}</div>` : ''}
  </section>` : '';
  const notes = String(t.notes || '').split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p.trim())}</p>`).join('');
  const body = `
<main class="wrap trail">
  <nav class="crumbs"><a href="${base}/#trails">← All trails</a><span>${esc(regionLabel(t.region))}</span></nav>
  ${cover ? `<a class="trail-cover" href="${esc(cover)}" target="_blank" rel="noopener"><img src="${esc(cover)}" alt="${esc(t.name)}" fetchpriority="high"></a>` : ''}
  <header class="trail-head">
    <div>
      <h1>${esc(t.name)}</h1>
      ${t.route ? `<p class="route big">${esc(t.route)}</p>` : ''}
      ${t.location ? `<p class="loc">${ICON.pin}${esc(t.location)}</p>` : ''}
      <div class="badges">${badges(t)}</div>
    </div>
  </header>
  ${statList(t)}
  ${actions(t, base, false)}
  ${media}
  ${hasMap ? `<section class="panel"><h2>Map &amp; elevation</h2><div id="map" class="map" role="region" aria-label="Trail map"></div>${elevationSvg(t.profile)}</section>`
    : `<section class="panel soon-panel"><h2>Map &amp; elevation</h2><p class="muted">The GPX for this trail is coming soon. Follow <a href="${esc(httpsOnly(site.instagram) || base + '/')}">${esc(site.site_name)}</a> to know when it's up.</p></section>`}
  <section class="panel details">
    <h2>Getting there</h2>
    <dl class="kv">
      ${t.waze ? `<div><dt>Meeting point</dt><dd>${/^https?:/i.test(t.waze) ? '' : esc(t.waze) + ' · '}<a href="${esc(wz)}" target="_blank" rel="noopener">Open in Waze</a></dd></div>` : ''}
      ${t.start ? `<div><dt>Trail start</dt><dd>${t.start.lat.toFixed(5)}, ${t.start.lon.toFixed(5)} · <a href="https://www.google.com/maps?q=${t.start.lat},${t.start.lon}" target="_blank" rel="noopener">Google Maps</a> · <a href="https://waze.com/ul?ll=${t.start.lat},${t.start.lon}&navigate=yes" target="_blank" rel="noopener">Waze</a></dd></div>` : ''}
      <div><dt>Level</dt><dd>${esc(t.level_note || levelLabel(t.level))}</dd></div>
      ${t.duration ? `<div><dt>Time</dt><dd>${esc(t.duration)}</dd></div>` : ''}
      <div><dt>Permit</dt><dd>${t.permit ? 'Required. Apply before your hike.' : 'Not needed as far as we know. Check before you go.'}</dd></div>
      ${t.guide ? '<div><dt>Guide</dt><dd>A licensed mountain guide is needed.</dd></div>' : ''}
    </dl>
    ${notes ? `<h2>Trail notes</h2>${notes}` : ''}
  </section>
  ${nearby.length ? `<section class="nearby"><h2>More trails nearby</h2><div class="mini-grid">${nearby.map((n) => `<a class="mini" href="${esc(base + n.url)}"><b>${esc(n.name)}</b>${n.route ? `<span>${esc(n.route)}</span>` : ''}<span class="lvl lvl-${esc(n.level)}">${esc(levelLabel(n.level))}</span><span class="muted">${esc(fmtKm(n))}</span></a>`).join('')}</div></section>` : ''}
</main>`;
  const desc = [`${t.name}${t.route ? ` (${t.route})` : ''}`, t.location, levelLabel(t.level), fmtKm(t), t.gpxUrl ? 'Free GPX download, map and elevation profile.' : ''].filter(Boolean).join(' · ');
  const head = hasMap ? '<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="">' : '';
  const galleryJs = photos.length ? `\n<script src="${base}/assets/gallery.js" defer></script>` : '';
  const scripts = (hasMap ? `<script>window.TRAIL=${json({ track: t.track.map((p) => [p.lat, p.lon]), profile: t.profile })};</script>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
<script src="${base}/assets/trail.js" defer></script>` : '') + galleryJs;
  return layout(site, { title: `${t.name}${t.route ? ` (${t.route})` : ''}: free GPX · ${site.site_name}`, description: desc, body, base, path: t.url, head, scripts, image: cover });
}
