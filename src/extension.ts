import * as https from 'node:https';
import * as vscode from 'vscode';
import { decodeGbk, parseKospiResponse, KospiQuote } from './kospi';

const SINA_URL = 'https://hq.sinajs.cn/list=b_KOSPI';
/** 轮询间隔（用户需求：每 3 秒更新） */
const POLL_INTERVAL_MS = 3000;
/** 请求超时须短于轮询间隔，避免请求堆积 */
const REQUEST_TIMEOUT_MS = 2500;

/** 状态栏文字固定灰色（不随涨跌变色） */
const COLOR_GRAY = '#888888';

let statusItem: vscode.StatusBarItem;
let pollTimer: NodeJS.Timeout | undefined;
let fetching = false;
let lastQuote: KospiQuote | null = null;
let lastError: string | null = null;

export function activate(context: vscode.ExtensionContext): void {
  statusItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    100,
  );
  statusItem.name = 'KOSPI 行情';
  statusItem.command = 'kospi-statusbar.refresh';
  statusItem.text = '$(loading~spin) KOSPI …';
  statusItem.tooltip = '正在获取行情…';
  statusItem.show();

  const refreshCmd = vscode.commands.registerCommand(
    'kospi-statusbar.refresh',
    () => void refresh(),
  );

  context.subscriptions.push(statusItem, refreshCmd, {
    dispose: stopPolling,
  });

  startPolling();
}

export function deactivate(): void {
  stopPolling();
}

function startPolling(): void {
  void refresh();
  pollTimer = setInterval(() => void refresh(), POLL_INTERVAL_MS);
}

function stopPolling(): void {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = undefined;
  }
}

async function refresh(): Promise<void> {
  if (fetching) {
    return; // 上一次请求未完成，跳过本轮
  }
  fetching = true;
  try {
    const body = await fetchSina();
    const quote = parseKospiResponse(decodeGbk(body));
    if (quote) {
      lastQuote = quote;
      lastError = null;
    } else {
      lastError = '接口返回内容无法解析';
    }
  } catch (e) {
    lastError = e instanceof Error ? e.message : String(e);
  } finally {
    fetching = false;
  }
  render();
}

/** 请求新浪行情接口（带防盗链 Referer），返回 GBK 原始字节 */
function fetchSina(): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      SINA_URL,
      {
        headers: { Referer: 'https://finance.sina.com.cn' },
        timeout: REQUEST_TIMEOUT_MS,
      },
      (res) => {
        if (res.statusCode && res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      },
    );
    req.on('timeout', () => req.destroy(new Error('请求超时')));
    req.on('error', reject);
  });
}

function render(): void {
  statusItem.color = COLOR_GRAY;
  const q = lastQuote;
  if (!q) {
    statusItem.text = '$(warning) KOSPI';
    statusItem.tooltip = lastError
      ? `获取行情失败：${lastError}`
      : '正在获取行情…';
    return;
  }

  const up = q.changePercent > 0;
  const down = q.changePercent < 0;
  const sign = up ? '+' : '';
  const icon = up ? '$(arrow-up)' : down ? '$(arrow-down)' : '$(dash)';

  statusItem.text = `${icon} KOSPI ${q.price.toFixed(2)} ${sign}${q.changePercent.toFixed(2)}%`;

  const lines = [
    `**${q.name}**`,
    `最新 ${q.price.toFixed(2)}　${sign}${q.change.toFixed(2)}（${sign}${q.changePercent.toFixed(2)}%）`,
    `今开 ${q.open.toFixed(2)}　昨收 ${q.prevClose.toFixed(2)}`,
    `最高 ${q.high.toFixed(2)}　最低 ${q.low.toFixed(2)}`,
    `更新 ${q.date} ${q.time}`,
  ];
  if (lastError) {
    lines.push(`$(warning) 上次刷新失败：${lastError}`);
  }
  statusItem.tooltip = new vscode.MarkdownString(lines.join('  \n'));
}
