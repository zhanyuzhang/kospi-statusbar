/** KOSPI 行情快照（来自新浪 b_KOSPI 接口） */
export interface KospiQuote {
  /** 指数名称，如「韩国KOSPI指数」 */
  name: string;
  /** 最新点位 */
  price: number;
  /** 涨跌点数（相对昨收） */
  change: number;
  /** 涨跌幅（百分比，如 1.59 表示 +1.59%） */
  changePercent: number;
  /** 今开 */
  open: number;
  /** 昨收 */
  prevClose: number;
  /** 最高 */
  high: number;
  /** 最低 */
  low: number;
  /** 行情日期 YYYY-MM-DD */
  date: string;
  /** 数据更新时间 HH:MM:SS */
  time: string;
}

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
} as const;

const gbkDecoder = new TextDecoder('gbk');

/** 将 GBK 编码的响应体解码为 UTF-8 文本 */
export function decodeGbk(buf: Buffer): string {
  return gbkDecoder.decode(buf);
}

/** 解析新浪 b_KOSPI 接口返回的 JS 变量文本；无有效数据时返回 null */
export function parseKospiResponse(text: string): KospiQuote | null {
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
  if (
    ![price, change, changePercent, open, prevClose, high, low].every(
      Number.isFinite,
    )
  ) {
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
