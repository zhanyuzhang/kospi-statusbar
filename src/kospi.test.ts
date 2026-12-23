import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeGbk, parseKospiResponse } from './kospi.js';

// 真实接口采样的 GBK 原始字节（「韩国KOSPI指数」的 GBK 编码，已用 iconv 核对）
const gbkName = Buffer.from('baabb9fa4b4f535049d6b8cafd', 'hex');
const realBody = Buffer.concat([
  Buffer.from('var hq_str_b_KOSPI="', 'latin1'),
  gbkName,
  Buffer.from(
    ',5255.4200,82.01,1.59,2:27 AM,14:27:00,2026-12-23,09:18:10,' +
      '5200.6400,5173.4100,5312.7700,5198.9500,0";',
    'latin1',
  ),
]);

test('decodeGbk 将 GBK 响应解码为 UTF-8 文本', () => {
  const text = decodeGbk(realBody);
  assert.ok(text.includes('韩国KOSPI指数'), `名称解码失败: ${text}`);
});

test('解析正常上涨响应，提取全部行情字段', () => {
  const q = parseKospiResponse(decodeGbk(realBody));
  assert.ok(q, '应返回行情对象');
  assert.equal(q!.name, '韩国KOSPI指数');
  assert.equal(q!.price, 5255.42);
  assert.equal(q!.change, 82.01);
  assert.equal(q!.changePercent, 1.59);
  assert.equal(q!.open, 5200.64);
  assert.equal(q!.prevClose, 5173.41);
  assert.equal(q!.high, 5312.77);
  assert.equal(q!.low, 5198.95);
  assert.equal(q!.date, '2026-12-23');
  assert.equal(q!.time, '09:18:10');
});

test('解析下跌响应，负数正确解析', () => {
  const down =
    'var hq_str_b_KOSPI="韩国KOSPI指数,5100.0000,-73.4100,-1.42,3:27 AM,15:27:00,2026-12-24,09:15:00,5173.4100,5173.4100,5180.0000,5090.0000,0";';
  const q = parseKospiResponse(down);
  assert.ok(q, '下跌样本应返回行情对象');
  assert.equal(q!.price, 5100);
  assert.equal(q!.change, -73.41);
  assert.equal(q!.changePercent, -1.42);
});

test('空字符串返回 null', () => {
  assert.equal(parseKospiResponse(''), null);
});

test('接口无数据（引号内为空）返回 null', () => {
  assert.equal(parseKospiResponse('var hq_str_b_KOSPI="";'), null);
});

test('非行情格式文本（如 403 页面）返回 null', () => {
  assert.equal(parseKospiResponse('403 Forbidden'), null);
});
