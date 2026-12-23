// "Brands I've worked with": names from the form, press links, and a DM button for new brands.
import { esc, httpsOnly, imgUrl } from './render.mjs';
import { dmBox } from './trips.mjs';

const text = (v) => String(v ?? '').trim();
const names = (v, seen) => (Array.isArray(v) ? v : []).map(text).filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()));

/** Width divided by height of a JPEG, read from its header. Falls back to 4:3. */
export function jpegRatio(buf) {
  if (buf?.[0] !== 0xff || buf[1] !== 0xd8) return 4 / 3;
  for (let i = 2; i + 9 < buf.length && buf[i] === 0xff;) {
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return buf.readUInt16BE(i + 7) / buf.readUInt16BE(i + 5) || 4 / 3;
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return 4 / 3;
}

export function brandsSection(site, b, { base = '', ratio = () => 4 / 3 } = {}) {
  const seen = new Set();
  const main = names(b?.main, seen), more = names(b?.more, seen);
  if (!main.length) return '';
  const press = (Array.isArray(b.press) ? b.press : []).map((p) => ({ text: text(p?.text), link: httpsOnly(p?.link) })).filter((p) => p.text && p.link);
  const photos = (Array.isArray(b.photos) ? b.photos : []).map((p) => ({ src: imgUrl(p?.photo, base), r: ratio(p?.photo), caption: text(p?.caption) })).filter((p) => p.src);
  return `<section class="brands" id="brands">
  <h2>${esc(text(b.title) || "Brands I've worked with")}</h2>
  ${text(b.intro) ? `<p class="muted brands-intro">${esc(text(b.intro))}</p>` : ''}
  ${photos.length ? `<div class="gallery brand-photos">${photos.map((p) => `<a href="${esc(p.src)}" target="_blank" rel="noopener" style="--r:${p.r.toFixed(3)}"><img src="${esc(p.src)}" alt="${esc(p.caption || 'Brand hike')}" loading="lazy" decoding="async">${p.caption ? `<span>${esc(p.caption)}</span>` : ''}</a>`).join('')}</div>` : ''}
  <ul class="brand-grid">${main.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
  ${more.length ? `<h3>${esc(text(b.more_title) || 'More brands')}</h3><ul class="brand-more">${more.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
  ${press.length ? `<h3>In the news</h3><ul class="brand-press">${press.map((p) => `<li><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.text)}</a></li>`).join('')}</ul>` : ''}
  ${dmBox(site, text(b.cta_title) || 'Work with me', text(b.cta_text))}
</section>`;
}
