// 数据层：确定性生成 3 年（约 750 交易日）日行情。
// 用固定随机种子生成，保证每次刷新、每个访客看到的数据完全一致（演示稳定）。
// 设计：先按资产类别（指数/行业/跨境）生成基准收益曲线，再让每只 ETF =
//   其跟踪指数收益 × beta + 小幅特质噪声，从而跟踪误差、相关性自然可信。
import { etfs } from './etfs.js'

export const TRADING_DAYS = 750

// 资产类别：年化收益 mu 与年化波动率 sigma（小数）
export const ASSETS = {
  sh:     { label: '上证指数',    mu: 0.06, sigma: 0.16 },
  hs300:  { label: '沪深300',     mu: 0.08, sigma: 0.18 },
  zz500:  { label: '中证500',     mu: 0.08, sigma: 0.22 },
  sz50:   { label: '上证50',      mu: 0.07, sigma: 0.17 },
  cyb:    { label: '创业板指',    mu: 0.10, sigma: 0.28 },
  kc50:   { label: '科创50',      mu: 0.08, sigma: 0.32 },
  zz1000: { label: '中证1000',    mu: 0.09, sigma: 0.24 },
  nasdaq: { label: '纳斯达克100', mu: 0.14, sigma: 0.24 },
  sp500:  { label: '标普500',     mu: 0.11, sigma: 0.18 },
  gold:   { label: '黄金',        mu: 0.08, sigma: 0.14 },
  sec:    { label: '证券公司',    mu: 0.07, sigma: 0.30 },
  liquor: { label: '中证酒',      mu: 0.08, sigma: 0.24 },
  pharma: { label: '中证医药',    mu: 0.06, sigma: 0.24 },
  bank:   { label: '中证银行',    mu: 0.06, sigma: 0.18 },
  semi:   { label: '半导体',      mu: 0.10, sigma: 0.36 },
  pv:     { label: '光伏产业',    mu: 0.08, sigma: 0.36 },
  nev:    { label: '新能源汽车',  mu: 0.09, sigma: 0.32 },
  comm:   { label: '通信设备',    mu: 0.09, sigma: 0.26 },
  cnint:  { label: '中概互联',    mu: 0.10, sigma: 0.36 },
  hkint:  { label: '港股通互联网', mu: 0.09, sigma: 0.34 },
}

// 市场概览页展示的指数
export const INDEX_KEYS = ['sh', 'hs300', 'zz500']

// 展示指数的"现实"当前点位（仅缩放绝对水平，不影响涨跌幅形状）
const INDEX_BASE_LEVEL = { sh: 3300, hs300: 3900, zz500: 5800 }

// ---------- 确定性随机数工具 ----------
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function normal(rng) {
  let u = 0
  let v = 0
  while (u === 0) u = rng()
  while (v === 0) v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// 生成 n 个工作日（跳过周末），截止到固定日期
function tradingDates(n) {
  const dates = []
  const d = new Date(2026, 7, 14) // 2026-08-14（周五）
  while (dates.length < n) {
    const day = d.getDay()
    if (day !== 0 && day !== 6) {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const dayStr = String(d.getDate()).padStart(2, '0')
      dates.unshift(`${y}-${m}-${dayStr}`)
    }
    d.setDate(d.getDate() - 1)
  }
  return dates
}

// 把日收益序列累计成净值/价格序列
function cumulate(rets, start) {
  const values = new Array(rets.length)
  values[0] = start
  for (let i = 1; i < rets.length; i++) {
    values[i] = values[i - 1] * (1 + rets[i])
  }
  return values
}

// 生成单条日收益序列
function returnsOf(seed, mu, sigma, n) {
  const rng = mulberry32(seed)
  const muDay = mu / 252
  const sigmaDay = sigma / Math.sqrt(252)
  const rets = new Array(n)
  for (let i = 0; i < n; i++) rets[i] = muDay + sigmaDay * normal(rng)
  return rets
}

// ---------- 构建完整行情 ----------
export function buildMarket() {
  const dates = tradingDates(TRADING_DAYS)

  // 1. 每个资产类别的基础日收益
  const assetReturns = {}
  for (const key of Object.keys(ASSETS)) {
    const { mu, sigma } = ASSETS[key]
    assetReturns[key] = returnsOf(hashStr(key), mu, sigma, TRADING_DAYS)
  }

  // 2. 可跟踪指数曲线（所有资产，起点 1000）
  const trackingSeries = {}
  for (const key of Object.keys(ASSETS)) {
    trackingSeries[key] = cumulate(assetReturns[key], 1000)
  }

  // 3. 展示用指数（上证 / 沪深300 / 中证500），缩放到现实点位
  const indexSeries = {}
  for (const key of INDEX_KEYS) {
    const series = trackingSeries[key]
    const target = INDEX_BASE_LEVEL[key]
    const factor = target / series[series.length - 1]
    indexSeries[key] = series.map((v) => v * factor)
  }

  // 4. 每只 ETF：跟踪指数收益 × beta + 特质噪声
  const etfSeries = {}
  for (const etf of etfs) {
    const base = assetReturns[etf.trackKey]
    const idioDay = etf.idio / Math.sqrt(252)
    const rng = mulberry32(hashStr(etf.code))
    const rets = base.map((r) => r * etf.beta + idioDay * normal(rng))
    etfSeries[etf.code] = cumulate(rets, etf.basePrice)
  }

  return { dates, indexSeries, trackingSeries, etfSeries }
}
