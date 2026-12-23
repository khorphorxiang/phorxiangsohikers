import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brandsSection } from '../lib/brands.mjs';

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
