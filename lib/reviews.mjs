// "What hikers say": the Google rating, what reviewers mention, and any reviews pasted into the form.
import { esc, httpsOnly, ICON } from './render.mjs';

const list = (v) => (Array.isArray(v) ? v : []);
const text = (v) => String(v ?? '').trim();

export function reviewsSection(site, r) {
  const rating = Number(r?.rating), count = Math.round(Number(r?.count)), link = httpsOnly(r?.link);
  if (!(rating > 0 && rating <= 5 && count > 0 && link)) return '';
  const themes = list(r.themes).filter((t) => text(t?.title));
  const quotes = list(r.quotes).filter((q) => text(q?.text) && text(q?.name));
  return `<section class="reviews" id="reviews">
  <div class="rev-head">
    <div><h2>What hikers say</h2><p class="rev-score"><b>${rating.toFixed(1)}</b><span class="stars" role="img" aria-label="${rating.toFixed(1)} out of 5 stars" style="--fill:${rating * 20}%">★★★★★</span><span class="muted">${count} Google reviews of ${esc(site.group_name || site.site_name)}${text(r.as_of) ? `, ${esc(text(r.as_of))}` : ''}</span></p></div>
    <a class="btn primary" href="${esc(link)}" target="_blank" rel="noopener">Read them on Google</a>
  </div>
  ${quotes.length ? `<div class="rev-grid">${quotes.map((q) => `<figure class="rev"><blockquote>${esc(text(q.text))}</blockquote><figcaption><b>${esc(text(q.name))}</b>${text(q.trip) ? `<span class="muted">${esc(text(q.trip))}</span>` : ''}</figcaption></figure>`).join('')}</div>` : ''}
  ${themes.length ? `<p class="rev-sub">What hikers mention in the reviews, in short:</p><div class="rev-grid">${themes.map((t) => `<div class="rev"><h3>${ICON.mountain}${esc(text(t.title))}</h3><p>${esc(text(t.text))}</p></div>`).join('')}</div>` : ''}
</section>`;
}
