# my-cursor

## MeterSphere 3.6.7 × Playwright 录制集成

本仓库提供 **MeterSphere 3.6.7** 与 **Playwright 录制脚本** 的集成工具，详见：

- [`ms-playwright-recorder/README.md`](./ms-playwright-recorder/README.md)

快速使用：

```bash
cd ms-playwright-recorder
npm install
npx playwright install chromium
npm run record -- https://your-app.example.com --name demo
```

将生成的 `.har` / `.postman.json` / `.jmx` 导入 MeterSphere「接口测试 → 接口定义 → 导入」。
