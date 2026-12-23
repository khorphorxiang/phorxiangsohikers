// "Brands I've worked with": names from the form, press links, and a DM button for new brands.
import { esc, httpsOnly } from './render.mjs';
import { dmBox } from './trips.mjs';

const text = (v) => String(v ?? '').trim();
const names = (v, seen) => (Array.isArray(v) ? v : []).map(text).filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()));

export function brandsSection(site, b) {
  const seen = new Set();
  const main = names(b?.main, seen), more = names(b?.more, seen);
  if (!main.length) return '';
  const press = (Array.isArray(b.press) ? b.press : []).map((p) => ({ text: text(p?.text), link: httpsOnly(p?.link) })).filter((p) => p.text && p.link);
  return `<section class="brands" id="brands">
  <h2>${esc(text(b.title) || "Brands I've worked with")}</h2>
  ${text(b.intro) ? `<p class="muted brands-intro">${esc(text(b.intro))}</p>` : ''}
  <ul class="brand-grid">${main.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
  ${more.length ? `<h3>${esc(text(b.more_title) || 'More brands')}</h3><ul class="brand-more">${more.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
  ${press.length ? `<h3>In the news</h3><ul class="brand-press">${press.map((p) => `<li><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.text)}</a></li>`).join('')}</ul>` : ''}
  ${dmBox(site, text(b.cta_title) || 'Work with me', text(b.cta_text))}
</section>`;
}
