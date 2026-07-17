import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { exportArtifacts } from './export.js';

const require = createRequire(import.meta.url);

/**
 * @typedef {object} RecordOptions
 * @property {string} url
 * @property {string} outDir
 * @property {string} name
 * @property {string} browser
 * @property {string} target
 * @property {string} harGlob
 * @property {boolean} includeStatic
 * @property {string[]} formats
 */

/**
 * 启动 Playwright codegen 录制 UI 脚本，并同步保存 HAR 网络流量。
 * @param {RecordOptions} options
 */
export async function recordSession(options) {
  const sessionDir = path.join(options.outDir, options.name);
  await fs.mkdir(sessionDir, { recursive: true });

  const scriptPath = path.join(sessionDir, `${options.name}.spec.js`);
  const rawHarPath = path.join(sessionDir, `${options.name}.raw.har`);
  const metaPath = path.join(sessionDir, 'session.json');

  const playwrightCli = resolvePlaywrightCli();
  const args = [
    'codegen',
    `--browser=${options.browser}`,
    `--target=${options.target}`,
    `--output=${scriptPath}`,
    `--save-har=${rawHarPath}`,
  ];

  if (options.harGlob) {
    args.push(`--save-har-glob=${options.harGlob}`);
  }

  if (options.url) {
    args.push(options.url);
  }

  console.log(`[ms-pw] 开始录制: ${options.name}`);
  console.log(`[ms-pw] 会话目录: ${sessionDir}`);
  console.log(`[ms-pw] 命令: ${playwrightCli} ${args.join(' ')}`);
  console.log('[ms-pw] 请在浏览器中完成操作，关闭 Inspector/浏览器后结束录制。');

  await runCommand(playwrightCli, args, {
    stdio: 'inherit',
    env: process.env,
  });

  const meta = {
    name: options.name,
    url: options.url || '',
    browser: options.browser,
    target: options.target,
    harGlob: options.harGlob || '',
    createdAt: new Date().toISOString(),
    files: {
      playwright: path.basename(scriptPath),
      rawHar: path.basename(rawHarPath),
    },
  };
  await fs.writeFile(metaPath, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');

  const harExists = await fileExists(rawHarPath);
  if (!harExists) {
    console.warn('[ms-pw] 未生成 HAR（可能未产生网络请求）。Playwright 脚本仍已保存。');
    console.log(`[ms-pw] UI 脚本: ${scriptPath}`);
    return { sessionDir, scriptPath, exports: [] };
  }

  const exportResult = await exportArtifacts({
    har: rawHarPath,
    outDir: sessionDir,
    name: options.name,
    includeStatic: options.includeStatic,
    formats: options.formats.filter((item) => item !== 'playwright'),
  });

  console.log('[ms-pw] 录制完成。可导入 MeterSphere 3.6.7 的文件:');
  for (const file of exportResult.files) {
    console.log(`  - ${file}`);
  }
  console.log(`[ms-pw] Playwright UI 脚本: ${scriptPath}`);

  return {
    sessionDir,
    scriptPath,
    exports: exportResult.files,
  };
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {import('node:child_process').SpawnOptions} options
 */
function runCommand(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, options);
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      if (signal) {
        reject(new Error(`进程被信号中断: ${signal}`));
        return;
      }
      if (code && code !== 0) {
        reject(new Error(`Playwright codegen 退出码 ${code}`));
        return;
      }
      resolve();
    });
  });
}

function resolvePlaywrightCli() {
  try {
    const pkgPath = require.resolve('playwright/package.json');
    return path.join(path.dirname(pkgPath), 'cli.js');
  } catch {
    return 'npx';
  }
}

/**
 * @param {string} filePath
 */
async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}
