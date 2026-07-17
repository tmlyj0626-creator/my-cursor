import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filterHar, isStaticAsset, listHosts } from '../src/har-filter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function loadSampleHar() {
  const raw = await fs.readFile(path.join(__dirname, 'fixtures/sample.har'), 'utf8');
  return JSON.parse(raw);
}

test('filterHar 默认过滤静态资源', async () => {
  const har = await loadSampleHar();
  const filtered = filterHar(har);
  assert.equal(filtered.log.entries.length, 2);
  assert.ok(filtered.log.entries.every((entry) => !entry.request.url.includes('app.js')));
});

test('filterHar includeStatic 保留静态资源', async () => {
  const har = await loadSampleHar();
  const filtered = filterHar(har, { includeStatic: true });
  assert.equal(filtered.log.entries.length, 3);
});

test('filterHar 支持主机白名单', async () => {
  const har = await loadSampleHar();
  const filtered = filterHar(har, { hostAllowlist: ['api.example.com'] });
  assert.equal(filtered.log.entries.length, 2);
  assert.ok(filtered.log.entries.every((entry) => entry.request.url.includes('api.example.com')));
});

test('isStaticAsset 识别 js/css', () => {
  assert.equal(
    isStaticAsset({
      request: { url: 'https://a.com/a.css' },
      response: { content: { mimeType: 'text/css' } },
    }),
    true,
  );
  assert.equal(
    isStaticAsset({
      request: { url: 'https://a.com/api/users' },
      response: { content: { mimeType: 'application/json' } },
    }),
    false,
  );
});

test('listHosts 汇总主机计数', async () => {
  const har = await loadSampleHar();
  const hosts = listHosts(har);
  assert.deepEqual(
    hosts.map((item) => item.host).sort(),
    ['api.example.com', 'cdn.example.com'],
  );
});
