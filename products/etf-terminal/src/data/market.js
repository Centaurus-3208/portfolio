// 行情视图层：从生成的序列推导"当前"行情，并为每只 ETF 组装详情指标。
// 数据源是确定性的（series.js），因此这里也是确定性的。
import { buildMarket, INDEX_KEYS, ASSETS } from './series.js'
import { etfs } from './etfs.js'
import { annualizedReturn, maxDrawdown, sharpe, volatility, trackingError } from '../lib/stats.js'

export const market = buildMarket()

// 某条序列的"今日"行情：最新价、较昨收的涨跌幅
export function quote(values) {
  const last = values[values.length - 1]
  const prev = values[values.length - 2]
  return { price: last, changePct: last / prev - 1 }
}

// 指数条
export const indexQuotes = INDEX_KEYS.map((key) => ({
  key,
  label: ASSETS[key].label,
  quote: quote(market.indexSeries[key]),
}))

// 热门 ETF 列表（按成交额排序）
export const etfList = etfs
  .map((etf) => ({ ...etf, quote: quote(market.etfSeries[etf.code]) }))
  .sort((a, b) => b.amount - a.amount)

// ETF 详情：十个指标 + 净值曲线
export function getETFDetail(code) {
  const etf = etfs.find((e) => e.code === code)
  const values = market.etfSeries[code]
  const idxValues = market.trackingSeries[etf.trackKey]
  const q = quote(values)
  return {
    ...etf,
    quote: q,
    metrics: {
      基金规模: { value: etf.scale, display: `${etf.scale.toLocaleString()} 亿`, tone: 'neutral' },
      跟踪指数: { value: etf.trackingIndex, display: etf.trackingIndex, tone: 'neutral' },
      跟踪误差: { value: trackingError(values, idxValues), display: null, tone: 'pctMag' },
      年化收益: { value: annualizedReturn(values), display: null, tone: 'pct' },
      最大回撤: { value: maxDrawdown(values), display: null, tone: 'pct' },
      Sharpe: { value: sharpe(values), display: null, tone: 'num' },
      波动率: { value: volatility(values), display: null, tone: 'pctMag' },
      换手率: { value: etf.turnoverRate / 100, display: null, tone: 'pctMag' },
      折溢价: { value: etf.premium / 100, display: null, tone: 'pct' },
      成交额: { value: etf.amount, display: `${etf.amount.toFixed(1)} 亿`, tone: 'neutral' },
    },
    series: market.dates.map((d, i) => ({ date: d, nav: values[i] })),
  }
}
