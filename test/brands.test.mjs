import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brandsSection, jpegRatio } from '../lib/brands.mjs';

const site = { instagram: 'https://www.instagram.com/phorxiang/' };

test('lists each brand once, escaped, with a DM button', () => {
  const h = brandsSection(site, { main: ['HOKA', ' ', null, 'A <b>'], more: ['hoka', 'Garmin'], cta_text: 'DM me' });
  assert.equal((h.match(/hoka/gi) || []).length, 1);
  assert.match(h, /<li>A &lt;b&gt;<\/li>/);
  assert.match(h, /<li>Garmin<\/li>/);
  assert.match(h, /DM me on Instagram/);
});

test('press links must be https', () => {
  const h = brandsSection(site, { main: ['HOKA'], press: [{ text: 'Good', link: 'https://a.my/x' }, { text: 'Bad', link: 'javascript:alert(1)' }] });
  assert.match(h, /https:\/\/a\.my\/x/);
  assert.ok(!h.includes('Bad'));
});

test('no section without brands', () => {
  for (const b of [null, {}, { main: [] }, { main: 'HOKA' }]) assert.equal(brandsSection(site, b), '');
});

test('photos show with captions, and bad paths are left out', () => {
  const h = brandsSection(site, { main: ['HOKA'], photos: [{ photo: '/images/a.jpg', caption: 'A & B' }, { photo: 'javascript:alert(1)' }, null] }, { base: '/x', ratio: () => 1.5 });
  assert.match(h, /href="\/x\/images\/a\.jpg"[^>]*--r:1\.500/);
  assert.match(h, /A &amp; B/);
  assert.ok(!h.includes('javascript:'));
});

test('reads the shape of a JPEG, or falls back', () => {
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc2, 0, 11, 8, 0, 100, 0, 200, 1, 0, 0, 0]);
  assert.equal(jpegRatio(jpg), 2);
  assert.equal(jpegRatio(null), 4 / 3);
});
