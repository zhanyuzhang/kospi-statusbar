"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const kospi_js_1 = require("./kospi.js");
// 真实接口采样的 GBK 原始字节（「韩国KOSPI指数」的 GBK 编码，已用 iconv 核对）
const gbkName = Buffer.from('baabb9fa4b4f535049d6b8cafd', 'hex');
const realBody = Buffer.concat([
    Buffer.from('var hq_str_b_KOSPI="', 'latin1'),
    gbkName,
    Buffer.from(',5255.4200,82.01,1.59,2:27 AM,14:27:00,2026-12-23,09:18:10,' +
        '5200.6400,5173.4100,5312.7700,5198.9500,0";', 'latin1'),
]);
(0, node_test_1.test)('decodeGbk 将 GBK 响应解码为 UTF-8 文本', () => {
    const text = (0, kospi_js_1.decodeGbk)(realBody);
    strict_1.default.ok(text.includes('韩国KOSPI指数'), `名称解码失败: ${text}`);
});
(0, node_test_1.test)('解析正常上涨响应，提取全部行情字段', () => {
    const q = (0, kospi_js_1.parseKospiResponse)((0, kospi_js_1.decodeGbk)(realBody));
    strict_1.default.ok(q, '应返回行情对象');
    strict_1.default.equal(q.name, '韩国KOSPI指数');
    strict_1.default.equal(q.price, 5255.42);
    strict_1.default.equal(q.change, 82.01);
    strict_1.default.equal(q.changePercent, 1.59);
    strict_1.default.equal(q.open, 5200.64);
    strict_1.default.equal(q.prevClose, 5173.41);
    strict_1.default.equal(q.high, 5312.77);
    strict_1.default.equal(q.low, 5198.95);
    strict_1.default.equal(q.date, '2026-12-23');
    strict_1.default.equal(q.time, '09:18:10');
});
(0, node_test_1.test)('解析下跌响应，负数正确解析', () => {
    const down = 'var hq_str_b_KOSPI="韩国KOSPI指数,5100.0000,-73.4100,-1.42,3:27 AM,15:27:00,2026-12-24,09:15:00,5173.4100,5173.4100,5180.0000,5090.0000,0";';
    const q = (0, kospi_js_1.parseKospiResponse)(down);
    strict_1.default.ok(q, '下跌样本应返回行情对象');
    strict_1.default.equal(q.price, 5100);
    strict_1.default.equal(q.change, -73.41);
    strict_1.default.equal(q.changePercent, -1.42);
});
(0, node_test_1.test)('空字符串返回 null', () => {
    strict_1.default.equal((0, kospi_js_1.parseKospiResponse)(''), null);
});
(0, node_test_1.test)('接口无数据（引号内为空）返回 null', () => {
    strict_1.default.equal((0, kospi_js_1.parseKospiResponse)('var hq_str_b_KOSPI="";'), null);
});
(0, node_test_1.test)('非行情格式文本（如 403 页面）返回 null', () => {
    strict_1.default.equal((0, kospi_js_1.parseKospiResponse)('403 Forbidden'), null);
});
