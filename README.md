# KOSPI Statusbar

在 VSCode 状态栏实时显示韩国 KOSPI 指数行情，每 3 秒自动刷新。

数据源：新浪财经全球指数接口（`hq.sinajs.cn/list=b_KOSPI`）。

## 效果

状态栏左侧显示：

```
↑ KOSPI 5255.42 +1.59%
```

- 固定灰色，箭头标注涨跌方向
- 鼠标悬停查看今开 / 昨收 / 最高 / 最低 / 更新时间
- 点击状态栏立即刷新
- 请求失败时保留上次数据，悬停可见失败原因，恢复后自动继续

## 安装

方式一（命令行）：

```bash
code --install-extension kospi-statusbar-0.0.2.vsix
```

方式二：VSCode 扩展面板 → `…` 菜单 → 「从 VSIX 安装…」→ 选择 `.vsix` 文件。

安装后重启（或 Reload Window）即可看到状态栏行情。

## 开发

```bash
npm install          # 安装依赖
npm run compile      # 编译 TypeScript → dist/
npm test             # 编译 + 运行单元测试（node:test）
npm run watch        # 监听模式编译（配合 F5 调试）
npx @vscode/vsce@2.15.0 package --allow-missing-repository   # 打包 .vsix（3.9 需要 Node 22+）
```

F5 启动「运行插件」配置可在扩展开发宿主窗口中调试。

## 实现说明

- `src/kospi.ts`：接口响应解析（GBK 解码 + 字段提取），字段序已用东方财富
  接口交叉验证：`[1]`最新价 `[2]`涨跌点数 `[3]`涨跌幅 `[8]`今开 `[9]`昨收
  `[10]`最高 `[11]`最低。纯函数，单元测试覆盖。
- `src/extension.ts`：状态栏渲染、3 秒轮询（请求超时 2.5 秒防堆积）、
  错误降级（保留上次数据）。
