import path from 'node:path';
import { recordSession } from './record.js';
import { exportArtifacts } from './export.js';
import { printHelp } from './help.js';

/**
 * @param {string[]} argv
 */
export async function main(argv) {
  const [command, ...rest] = argv;

  if (!command || command === '-h' || command === '--help' || command === 'help') {
    printHelp();
    return;
  }

  if (command === 'record') {
    const options = parseRecordOptions(rest);
    await recordSession(options);
    return;
  }

  if (command === 'export') {
    const options = parseExportOptions(rest);
    await exportArtifacts(options);
    return;
  }

  throw new Error(`未知命令: ${command}。使用 ms-pw --help 查看用法。`);
}

/**
 * @param {string[]} args
 */
function parseRecordOptions(args) {
  const options = {
    url: '',
    outDir: path.resolve('recordings'),
    name: `ms-record-${formatStamp()}`,
    browser: 'chromium',
    target: 'javascript',
    harGlob: '',
    includeStatic: false,
    formats: ['har', 'postman', 'jmx', 'playwright'],
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--url' || arg === '-u') {
      options.url = requireValue(args, ++i, arg);
    } else if (arg === '--out' || arg === '-o') {
      options.outDir = path.resolve(requireValue(args, ++i, arg));
    } else if (arg === '--name' || arg === '-n') {
      options.name = requireValue(args, ++i, arg);
    } else if (arg === '--browser' || arg === '-b') {
      options.browser = requireValue(args, ++i, arg);
    } else if (arg === '--target' || arg === '-t') {
      options.target = requireValue(args, ++i, arg);
    } else if (arg === '--har-glob') {
      options.harGlob = requireValue(args, ++i, arg);
    } else if (arg === '--include-static') {
      options.includeStatic = true;
    } else if (arg === '--formats') {
      options.formats = requireValue(args, ++i, arg)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    } else if (!arg.startsWith('-') && !options.url) {
      options.url = arg;
    } else {
      throw new Error(`未知参数: ${arg}`);
    }
  }

  return options;
}

/**
 * @param {string[]} args
 */
function parseExportOptions(args) {
  const options = {
    har: '',
    outDir: '',
    name: '',
    includeStatic: false,
    formats: ['har', 'postman', 'jmx'],
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--har' || arg === '-i') {
      options.har = path.resolve(requireValue(args, ++i, arg));
    } else if (arg === '--out' || arg === '-o') {
      options.outDir = path.resolve(requireValue(args, ++i, arg));
    } else if (arg === '--name' || arg === '-n') {
      options.name = requireValue(args, ++i, arg);
    } else if (arg === '--include-static') {
      options.includeStatic = true;
    } else if (arg === '--formats') {
      options.formats = requireValue(args, ++i, arg)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    } else if (!arg.startsWith('-') && !options.har) {
      options.har = path.resolve(arg);
    } else {
      throw new Error(`未知参数: ${arg}`);
    }
  }

  if (!options.har) {
    throw new Error('export 需要指定 HAR 文件路径，例如: ms-pw export ./recordings/demo/network.har');
  }

  if (!options.outDir) {
    options.outDir = path.dirname(options.har);
  }

  if (!options.name) {
    options.name = path.basename(options.har, path.extname(options.har));
  }

  return options;
}

/**
 * @param {string[]} args
 * @param {number} index
 * @param {string} flag
 */
function requireValue(args, index, flag) {
  const value = args[index];
  if (!value || value.startsWith('-')) {
    throw new Error(`参数 ${flag} 需要取值`);
  }
  return value;
}

function formatStamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}
