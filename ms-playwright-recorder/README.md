# MeterSphere 3.6.7 × Playwright 录制脚本集成

MeterSphere **3.6.7** 本身不内置 Playwright UI 录制能力（官方浏览器插件仅录制 HTTP → JMX/JSON）。本工具用 Playwright Codegen 补齐「页面操作录制」，并同步产出可导入 MeterSphere 的接口脚本。

## 能力概览

| 产物 | 用途 |
|------|------|
| `*.spec.js` | Playwright UI 自动化脚本（本地/CI 回归） |
| `*.har` | 导入 MeterSphere「接口定义」 |
| `*.postman.json` | Postman Collection v2.1，导入 MeterSphere |
| `*.jmx` | JMeter 脚本，导入接口测试 / 性能测试 |

## 环境要求

- Node.js ≥ 18
- 可图形化桌面环境（Codegen 需要弹出浏览器与 Inspector）
- MeterSphere **v3.6.7-lts**（或同系列 3.6.x）

## 安装

```bash
cd ms-playwright-recorder
npm install
npx playwright install chromium
```

可选：全局链接 CLI

```bash
npm link
# 之后可直接使用 ms-pw
```

## 快速开始

### 1. 录制

```bash
npm run record -- https://your-app.example.com --name login-flow

# 或
npx ms-pw record https://your-app.example.com \
  --name login-flow \
  --har-glob "**/api/**"
```

操作说明：

1. 自动打开浏览器 + Playwright Inspector
2. 在页面中完成业务操作（登录、查询、提交等）
3. 关闭 Inspector / 浏览器结束录制
4. 产物写入 `recordings/login-flow/`

### 2. 导入 MeterSphere 3.6.7

1. 打开 **接口测试 → 接口定义**
2. 点击 **导入**
3. 选择格式并上传：
   - **HAR**：`login-flow.har`（推荐，平台原生支持）
   - **Postman**：`login-flow.postman.json`
   - **JMeter**：`login-flow.jmx`（也可用于性能测试）
4. 选择目标模块与导入模式后确认

### 3. 仅从已有 HAR 导出

若已有 HAR（Playwright / Chrome DevTools 导出均可）：

```bash
npx ms-pw export ./recordings/login-flow/login-flow.raw.har \
  --name login-flow \
  --formats har,postman,jmx
```

## CLI 参考

```text
ms-pw record [url] [options]
  -u, --url <url>
  -o, --out <dir>           默认 recordings
  -n, --name <name>
  -b, --browser <name>      chromium|firefox|webkit
  -t, --target <lang>       默认 javascript
      --har-glob <glob>     如 **/api/**
      --include-static
      --formats <list>      har,postman,jmx,playwright

ms-pw export <har> [options]
  -o, --out <dir>
  -n, --name <name>
      --include-static
      --formats <list>      har,postman,jmx
```

## 推荐工作流

```text
Playwright Codegen（操作录制）
        │
        ├─► UI 脚本 (.spec.js) ──► 本地/CI 执行 Playwright
        │
        └─► 网络 HAR ──► 过滤静态资源 ──► HAR / Postman / JMX
                                              │
                                              ▼
                                   MeterSphere 3.6.7 接口/性能
```

建议：

- API 流量用 `--har-glob "**/api/**"` 缩小范围
- 默认过滤 css/js/图片等静态资源；需要全量时加 `--include-static`
- 导入后在 MeterSphere 中补充断言、变量提取与环境配置
- UI 脚本不要直接当接口脚本导入；两者职责分离

## 与官方能力的关系

| 方案 | 录制内容 | 导出 | 适用 |
|------|----------|------|------|
| MeterSphere Chrome 插件 | HTTP 请求 | JMX / JSON | 接口 / 性能 |
| 本工具 | 页面操作 + HTTP | Playwright + HAR/Postman/JMX | UI + 接口联动 |
| Selenium IDE（MS 2.x） | UI 步骤 | `.side` | 仅 2.x UI 模块，3.x 已移除 |

## 测试

```bash
npm test
```

## 目录结构

```text
ms-playwright-recorder/
├── bin/ms-pw.js                 # CLI 入口
├── src/
│   ├── cli.js                   # 参数解析
│   ├── record.js                # Playwright codegen + HAR
│   ├── export.js                # 导出编排
│   ├── har-filter.js            # 静态资源/主机过滤
│   └── converters/
│       ├── postman.js           # HAR → Postman
│       └── jmx.js               # HAR → JMeter
└── test/                        # 单元测试
```

## 限制说明

- Codegen 需本机 GUI；纯服务器环境请改用「外部 HAR + `ms-pw export`」
- 生成的 JMX 为基础 HTTP Sampler，关联/参数化需在 MeterSphere 或 JMeter 中继续完善
- MeterSphere 3.x 无内置 UI 自动化执行引擎；`*.spec.js` 需外部 Playwright 执行
