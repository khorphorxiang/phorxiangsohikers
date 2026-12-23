// HTML for the guided trips: the cards on the home page, the /trips/ list and one page per trip.
import { esc, httpsOnly, imgUrl, trailPhotos, embedOf, layout, fmtKm, ICON } from './render.mjs';
import { map3dTeaser, tripTrails } from './map3d.mjs';

/** Text box from the form → list, one item per line. */
const lines = (v) => String(v || '').split('\n').map((s) => s.trim()).filter(Boolean);
const list = (v) => (Array.isArray(v) ? v : []);

/** Opens an Instagram chat with the account in Site settings. */
export function dmLink(site) {
  const m = httpsOnly(site.instagram).match(/^https:\/\/(?:www\.)?instagram\.com\/([\w.]+)/i);
  return m ? `https://ig.me/m/${m[1]}` : '';
}

const dmButton = (site, text, cls = 'btn primary big') => {
  const u = dmLink(site);
  return u ? `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">${ICON.ig}${esc(text)}</a>` : '';
};

const tripCard = (t, base) => {
  const cover = imgUrl(trailPhotos(t)[0], base);
  return `<a class="trip-card" href="${esc(base + t.url)}">
  <span class="trip-photo">${cover ? `<img src="${esc(cover)}" alt="" loading="lazy" decoding="async">` : ICON.mountain}${t.length ? `<b class="trip-len">${esc(t.length)}</b>` : ''}${t.map3dUrl ? `<b class="trip-3d">${ICON.cube}3D map</b>` : ''}</span>
  <span class="trip-body"><b class="trip-name">${esc(t.name)}</b>${t.location ? `<span class="loc">${ICON.pin}${esc(t.location)}</span>` : ''}<span class="trip-more">See itinerary →</span></span>
</a>`;
};

export function tripsSection(site, trips, base) {
  if (!trips.length) return '';
  return `<section id="trips" class="wrap trips-home">
  <div class="sec-head"><h2>Hike with me</h2><p class="muted">Trips I lead with ${esc(site.group_name || site.site_name)}. Pick one, see the day-by-day plan, then DM me.</p></div>
  <div class="trip-row">${trips.map((t) => tripCard(t, base)).join('\n')}</div>
</section>`;
}

export function renderTrips(site, trips, { base = '', reviewsHtml = '' } = {}) {
  const body = `
<main class="wrap trips-page">
  <div class="sec-head"><h1>Hike with me</h1><p class="muted">Join solo, bring your group, or ask for a customised trip. Tap a trip for the day-by-day plan and my reels.</p></div>
  <div class="trip-grid">${trips.map((t) => tripCard(t, base)).join('\n')}</div>
  ${reviewsHtml}
  ${dmBox(site, 'Not sure which one?', 'DM me on Instagram. Tell me your hiking experience, your month and how many people.')}
</main>`;
  return layout(site, { title: `Hiking trips · ${site.site_name}`, description: `Guided hiking trips with ${site.group_name || site.site_name}: ${trips.map((t) => t.name).join(', ')}.`,
    body, base, path: '/trips/', image: imgUrl(trailPhotos(trips[0])[0], base) });
}

export const dmBox = (site, title, text) => (dmLink(site) ? `<section class="dm-box"><div><h2>${esc(title)}</h2><p>${esc(text)}</p></div>${dmButton(site, 'DM me on Instagram')}</section>` : '');

export function renderTrip(site, t, others, { base = '', trails = [], reviewsHtml = '' } = {}) {
  const gpx = tripTrails(t, trails);
  const photos = trailPhotos(t);
  const cover = imgUrl(photos[0], base);
  const reels = list(t.reels).map((r) => ({ label: String(r?.label || '').trim(), url: httpsOnly(r?.url), emb: embedOf(r?.url) })).filter((r) => r.emb);
  const days = list(t.itinerary).filter((d) => d && (d.title || d.plan));
  const inc = lines(t.included), exc = lines(t.not_included), know = lines(t.good_to_know);
  const ul = (items) => `<ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const summary = String(t.summary || '').trim();
  const body = `
<main class="wrap trail trip">
  <nav class="crumbs"><a href="${base}/trips/">← All trips</a><span>${esc(t.season || '')}</span></nav>
  ${cover ? `<a class="trail-cover" href="${esc(cover)}" target="_blank" rel="noopener"><img src="${esc(cover)}" alt="${esc(t.name)}" fetchpriority="high"></a>` : ''}
  <header class="trail-head"><div>
    <h1>${esc(t.name)}</h1>
    ${t.location ? `<p class="loc">${ICON.pin}${esc(t.location)}</p>` : ''}
    <div class="badges">${[t.length, ...lines(t.tags)].filter(Boolean).map((x) => `<span class="tag tag-trip">${esc(x)}</span>`).join('')}</div>
  </div></header>
  ${summary ? `<p class="trip-lede">${esc(summary)}</p>` : ''}
  <div class="actions">${dmButton(site, 'DM me for dates & price', 'btn primary')}${reels.length ? `<a class="btn" href="#reels">${ICON.play}Watch my reel${reels.length > 1 ? 's' : ''}</a>` : ''}${t.map3dUrl ? `<a class="btn" href="${esc(base + t.map3dUrl)}">${ICON.cube}3D map</a>` : ''}${gpx.length ? `<a class="btn" href="#gpx">${ICON.dl}GPX</a>` : ''}</div>
  ${map3dTeaser(t, base)}
  ${days.length ? `<section class="panel"><h2>Itinerary</h2><ol class="days">${days.map((d, i) => `<li class="day"><span class="day-n">Day ${i + 1}</span><div><h3>${esc(d.title || '')}</h3>${lines(d.plan).length ? ul(lines(d.plan)) : ''}</div></li>`).join('')}</ol></section>` : ''}
  ${reels.length ? `<section class="panel" id="reels"><h2>My reel${reels.length > 1 ? 's' : ''} from this trip</h2><div class="reel-row">${reels.map((r) => `<figure>${r.label ? `<figcaption>${esc(r.label)}</figcaption>` : ''}<div class="embed embed-${r.emb.kind}"><iframe src="${esc(r.emb.src)}" title="${esc(`${t.name} ${r.label}`.trim())}" loading="lazy" allowfullscreen allow="autoplay; encrypted-media; picture-in-picture; web-share" scrolling="no"></iframe></div><p class="embed-open"><a href="${esc(r.url)}" target="_blank" rel="noopener">Not playing? Open it here →</a></p></figure>`).join('')}</div></section>` : ''}
  ${gpx.length ? `<section class="panel" id="gpx"><h2>Free GPX for this hike</h2><ul class="gpx-list">${gpx.map((x) => `<li><a href="${esc(base + x.url)}"><b>${esc(x.route || x.name)}</b><span class="muted">${esc(fmtKm(x))} · map &amp; elevation</span></a><a class="btn primary" href="${esc(base + x.gpxUrl)}" download>${ICON.dl}Download GPX</a></li>`).join('')}</ul></section>` : ''}
  ${inc.length || exc.length ? `<section class="panel inc-panel">${inc.length ? `<div class="inc"><h2>What's included</h2>${ul(inc)}</div>` : ''}${exc.length ? `<div class="exc"><h2>Not included</h2>${ul(exc)}</div>` : ''}</section>` : ''}
  ${know.length ? `<section class="panel know"><h2>Good to know</h2>${ul(know)}</section>` : ''}
  ${photos.length > 1 ? `<section class="panel"><h2>Photos</h2><div class="gallery">${photos.slice(1).map((g, i) => `<a href="${esc(imgUrl(g, base))}" target="_blank" rel="noopener"><img src="${esc(imgUrl(g, base))}" alt="${esc(t.name)} photo ${i + 1}" loading="lazy" decoding="async"></a>`).join('')}</div></section>` : ''}
  ${reviewsHtml}
  ${dmBox(site, `Want to join ${t.name}?`, 'DM me on Instagram for dates, price and booking. Tell me the trip, your month and how many people.')}
  ${others.length ? `<section class="nearby"><h2>More trips</h2><div class="trip-row">${others.map((o) => tripCard(o, base)).join('\n')}</div></section>` : ''}
</main>`;
  return layout(site, {
    title: `${[t.name, t.length].filter(Boolean).join(' ')} trip · ${site.site_name}`,
    description: summary || [t.name, t.length, t.location].filter(Boolean).join(' · '),
    body, base, path: t.url, image: cover,
    scripts: photos.length ? `<script src="${base}/assets/gallery.js" defer></script>` : '',
  });
}
