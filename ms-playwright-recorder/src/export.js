import fs from 'node:fs/promises';
import path from 'node:path';
import { filterHar, listHosts } from './har-filter.js';
import { harToPostman } from './converters/postman.js';
import { harToJmx } from './converters/jmx.js';

/**
 * @typedef {object} ExportOptions
 * @property {string} har
 * @property {string} outDir
 * @property {string} name
 * @property {boolean} includeStatic
 * @property {string[]} formats
 * @property {string[]} [hostAllowlist]
 */

/**
 * @param {ExportOptions} options
 */
export async function exportArtifacts(options) {
  const raw = await fs.readFile(options.har, 'utf8');
  /** @type {object} */
  let har;
  try {
    har = JSON.parse(raw);
  } catch {
    throw new Error(`无法解析 HAR JSON: ${options.har}`);
  }

  const filtered = filterHar(har, {
    includeStatic: options.includeStatic,
    hostAllowlist: options.hostAllowlist,
  });

  await fs.mkdir(options.outDir, { recursive: true });

  const hosts = listHosts(filtered);
  const summaryPath = path.join(options.outDir, `${options.name}.summary.json`);
  await fs.writeFile(
    summaryPath,
    `${JSON.stringify(
      {
        name: options.name,
        sourceHar: options.har,
        includeStatic: Boolean(options.includeStatic),
        totalEntries: har.log?.entries?.length || 0,
        exportedEntries: filtered.log.entries.length,
        hosts,
        generatedAt: new Date().toISOString(),
        metersphereHint: {
          version: '3.6.7',
          importPath: '接口测试 → 接口定义 → 导入',
          supportedFormats: ['HAR', 'Postman', 'JMeter(JMX)'],
        },
      },
      null,
      2,
    )}\n`,
    'utf8',
  );

  /** @type {string[]} */
  const files = [summaryPath];
  const formats = new Set(options.formats.map((item) => item.toLowerCase()));

  if (formats.has('har')) {
    const harOut = path.join(options.outDir, `${options.name}.har`);
    await fs.writeFile(harOut, `${JSON.stringify(filtered, null, 2)}\n`, 'utf8');
    files.push(harOut);
  }

  if (formats.has('postman')) {
    const collection = harToPostman(filtered, { name: options.name });
    const postmanOut = path.join(options.outDir, `${options.name}.postman.json`);
    await fs.writeFile(postmanOut, `${JSON.stringify(collection, null, 2)}\n`, 'utf8');
    files.push(postmanOut);
  }

  if (formats.has('jmx')) {
    const jmx = harToJmx(filtered, { name: options.name });
    const jmxOut = path.join(options.outDir, `${options.name}.jmx`);
    await fs.writeFile(jmxOut, jmx, 'utf8');
    files.push(jmxOut);
  }

  console.log(
    `[ms-pw] 已导出 ${filtered.log.entries.length}/${har.log?.entries?.length || 0} 条请求（已过滤静态资源: ${!options.includeStatic}）`,
  );

  return { files, hosts, entryCount: filtered.log.entries.length };
}
