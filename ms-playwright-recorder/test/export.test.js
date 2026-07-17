import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportArtifacts } from '../src/export.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('exportArtifacts 写出 har/postman/jmx', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'ms-pw-'));
  const result = await exportArtifacts({
    har: path.join(__dirname, 'fixtures/sample.har'),
    outDir: tmp,
    name: 'sample',
    includeStatic: false,
    formats: ['har', 'postman', 'jmx'],
  });

  assert.equal(result.entryCount, 2);
  assert.equal(result.files.length, 4);

  const harOut = await fs.readFile(path.join(tmp, 'sample.har'), 'utf8');
  const postmanOut = await fs.readFile(path.join(tmp, 'sample.postman.json'), 'utf8');
  const jmxOut = await fs.readFile(path.join(tmp, 'sample.jmx'), 'utf8');

  assert.equal(JSON.parse(harOut).log.entries.length, 2);
  assert.equal(JSON.parse(postmanOut).item.length, 2);
  assert.match(jmxOut, /ThreadGroup/);
});
