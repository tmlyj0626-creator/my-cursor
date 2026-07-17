export function printHelp() {
  console.log(`ms-playwright-recorder — MeterSphere 3.6.7 × Playwright 录制集成

用法:
  ms-pw record [url] [options]
  ms-pw export <har文件> [options]
  ms-pw --help

record 选项:
  -u, --url <url>           起始 URL（也可作为位置参数）
  -o, --out <dir>           输出根目录（默认 recordings）
  -n, --name <name>         本次录制名称
  -b, --browser <name>      chromium | firefox | webkit（默认 chromium）
  -t, --target <lang>       Playwright 脚本语言（默认 javascript）
      --har-glob <glob>     仅录制匹配的请求，如 "**/api/**"
      --include-static      导出时保留静态资源请求
      --formats <list>      逗号分隔: har,postman,jmx,playwright

export 选项:
  -i, --har <file>          输入 HAR
  -o, --out <dir>           输出目录（默认与 HAR 同目录）
  -n, --name <name>         导出文件名前缀
      --include-static      保留静态资源
      --formats <list>      逗号分隔: har,postman,jmx

典型流程（对接 MeterSphere 3.6.7）:
  1. ms-pw record https://your-app.example.com --name login-flow
  2. 在浏览器中操作业务，关闭 Inspector / 浏览器结束录制
  3. 将输出目录中的 *.har / *.postman.json / *.jmx
     导入 MeterSphere「接口测试 → 接口定义 → 导入」
  4. Playwright 脚本（*.spec.js）可本地回归或接入 CI
`);
}
