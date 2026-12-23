import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewsSection } from '../lib/reviews.mjs';

const site = { group_name: 'So Hikers' };
const base = { rating: 5, count: 90, as_of: 'December 2026', link: 'https://share.google/x', themes: [{ title: 'Planned', text: 'All settled' }], quotes: [] };

test('shows the rating, count, date, themes and Google link', () => {
  const h = reviewsSection(site, base);
  assert.match(h, /<b>5\.0<\/b>/);
  assert.match(h, /90 Google reviews of So Hikers, December 2026/);
  assert.match(h, /href="https:\/\/share\.google\/x"/);
  assert.match(h, /Planned/);
  assert.ok(!h.includes('<blockquote>'));
});

test('pasted reviews need a name, and are escaped', () => {
  const h = reviewsSection(site, { ...base, quotes: [{ name: 'Ann', trip: 'Kinabalu', text: 'Great <b>trip</b>' }, { name: '', text: 'nobody' }, null] });
  assert.equal((h.match(/<blockquote>/g) || []).length, 1);
  assert.match(h, /Great &lt;b&gt;trip&lt;\/b&gt;/);
});

test('no section without a real rating, count and safe link', () => {
  for (const bad of [null, {}, { ...base, rating: 0 }, { ...base, rating: 9 }, { ...base, count: '' }, { ...base, link: 'javascript:alert(1)' }]) assert.equal(reviewsSection(site, bad), '');
});
