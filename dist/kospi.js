"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeGbk = decodeGbk;
exports.parseKospiResponse = parseKospiResponse;
/** 新浪 b_KOSPI 接口字段序（已用东方财富接口交叉验证）：
 *  [0]名称 [1]最新价 [2]涨跌点数 [3]涨跌幅% [4]静态 [5]静态
 *  [6]日期 [7]更新时间 [8]今开 [9]昨收 [10]最高 [11]最低 [12]常量0 */
const FIELD = {
    name: 0,
    price: 1,
    change: 2,
    changePercent: 3,
    date: 6,
    time: 7,
    open: 8,
    prevClose: 9,
    high: 10,
    low: 11,
};
const gbkDecoder = new TextDecoder('gbk');
/** 将 GBK 编码的响应体解码为 UTF-8 文本 */
function decodeGbk(buf) {
    return gbkDecoder.decode(buf);
}
/** 解析新浪 b_KOSPI 接口返回的 JS 变量文本；无有效数据时返回 null */
function parseKospiResponse(text) {
    const match = text.match(/hq_str_b_KOSPI="([^"]*)"/);
    if (!match) {
        return null;
    }
    const fields = match[1].split(',');
    if (fields.length < 12) {
        return null;
    }
    const price = Number(fields[FIELD.price]);
    const change = Number(fields[FIELD.change]);
    const changePercent = Number(fields[FIELD.changePercent]);
    const open = Number(fields[FIELD.open]);
    const prevClose = Number(fields[FIELD.prevClose]);
    const high = Number(fields[FIELD.high]);
    const low = Number(fields[FIELD.low]);
    if (![price, change, changePercent, open, prevClose, high, low].every(Number.isFinite)) {
        return null;
    }
    return {
        name: fields[FIELD.name],
        price,
        change,
        changePercent,
        open,
        prevClose,
        high,
        low,
        date: fields[FIELD.date],
        time: fields[FIELD.time],
    };
}
