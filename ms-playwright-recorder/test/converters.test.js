import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filterHar } from '../src/har-filter.js';
import { harToPostman } from '../src/converters/postman.js';
import { harToJmx } from '../src/converters/jmx.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function loadFilteredHar() {
  const raw = await fs.readFile(path.join(__dirname, 'fixtures/sample.har'), 'utf8');
  return filterHar(JSON.parse(raw));
}

test('harToPostman 生成 Postman Collection v2.1', async () => {
  const har = await loadFilteredHar();
  const collection = harToPostman(har, { name: 'demo' });
  assert.equal(collection.info.name, 'demo');
  assert.match(collection.info.schema, /v2\.1\.0/);
  assert.equal(collection.item.length, 2);

  const login = collection.item.find((item) => item.request.method === 'POST');
  assert.ok(login);
  assert.equal(login.request.body.mode, 'raw');
  assert.match(login.request.body.raw, /username/);
});

test('harToJmx 生成可导入的 JMX', async () => {
  const har = await loadFilteredHar();
  const jmx = harToJmx(har, { name: 'demo' });
  assert.match(jmx, /<jmeterTestPlan/);
  assert.match(jmx, /HTTPSamplerProxy/);
  assert.match(jmx, /api\.example\.com/);
  assert.match(jmx, /Bearer demo-token/);
  assert.match(jmx, /&quot;username&quot;:&quot;demo&quot;/);
});
