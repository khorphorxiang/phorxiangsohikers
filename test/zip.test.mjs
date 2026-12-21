import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeZip } from '../lib/zip.mjs';

test('zip opens with the system unzip and round-trips content', () => {
  const dir = mkdtempSync(join(tmpdir(), 'zip-'));
  const z = makeZip([{ name: 'a.gpx', data: Buffer.from('<gpx>a</gpx>') }, { name: 'Bukit Kiara.gpx', data: Buffer.from('x'.repeat(5000)) }]);
  assert.equal(z.subarray(0, 4).toString('latin1'), 'PK\x03\x04');
  writeFileSync(join(dir, 't.zip'), z);
  const list = execFileSync('unzip', ['-l', join(dir, 't.zip')]).toString();
  assert.match(list, /a\.gpx/);
  assert.match(list, /Bukit Kiara\.gpx/);
  execFileSync('unzip', ['-q', join(dir, 't.zip'), '-d', join(dir, 'out')]);
  assert.equal(readFileSync(join(dir, 'out', 'Bukit Kiara.gpx'), 'utf8'), 'x'.repeat(5000));
});
