"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const https = __importStar(require("node:https"));
const vscode = __importStar(require("vscode"));
const kospi_1 = require("./kospi");
const SINA_URL = 'https://hq.sinajs.cn/list=b_KOSPI';
/** 轮询间隔（用户需求：每 3 秒更新） */
const POLL_INTERVAL_MS = 3000;
/** 请求超时须短于轮询间隔，避免请求堆积 */
const REQUEST_TIMEOUT_MS = 2500;
/** 状态栏文字固定灰色（不随涨跌变色） */
const COLOR_GRAY = '#888888';
let statusItem;
let pollTimer;
let fetching = false;
let lastQuote = null;
let lastError = null;
function activate(context) {
    statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    statusItem.name = 'KOSPI 行情';
    statusItem.command = 'kospi-statusbar.refresh';
    statusItem.text = '$(loading~spin) KOSPI …';
    statusItem.tooltip = '正在获取行情…';
    statusItem.show();
    const refreshCmd = vscode.commands.registerCommand('kospi-statusbar.refresh', () => void refresh());
    context.subscriptions.push(statusItem, refreshCmd, {
        dispose: stopPolling,
    });
    startPolling();
}
function deactivate() {
    stopPolling();
}
function startPolling() {
    void refresh();
    pollTimer = setInterval(() => void refresh(), POLL_INTERVAL_MS);
}
function stopPolling() {
    if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = undefined;
    }
}
async function refresh() {
    if (fetching) {
        return; // 上一次请求未完成，跳过本轮
    }
    fetching = true;
    try {
        const body = await fetchSina();
        const quote = (0, kospi_1.parseKospiResponse)((0, kospi_1.decodeGbk)(body));
        if (quote) {
            lastQuote = quote;
            lastError = null;
        }
        else {
            lastError = '接口返回内容无法解析';
        }
    }
    catch (e) {
        lastError = e instanceof Error ? e.message : String(e);
    }
    finally {
        fetching = false;
    }
    render();
}
/** 请求新浪行情接口（带防盗链 Referer），返回 GBK 原始字节 */
function fetchSina() {
    return new Promise((resolve, reject) => {
        const req = https.get(SINA_URL, {
            headers: { Referer: 'https://finance.sina.com.cn' },
            timeout: REQUEST_TIMEOUT_MS,
        }, (res) => {
            if (res.statusCode && res.statusCode !== 200) {
                res.resume();
                reject(new Error(`HTTP ${res.statusCode}`));
                return;
            }
            const chunks = [];
            res.on('data', (chunk) => chunks.push(chunk));
            res.on('end', () => resolve(Buffer.concat(chunks)));
            res.on('error', reject);
        });
        req.on('timeout', () => req.destroy(new Error('请求超时')));
        req.on('error', reject);
    });
}
function render() {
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
