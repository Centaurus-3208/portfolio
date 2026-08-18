// 回测引擎：动量策略「每月首个交易日买入过去 lookback 日动量最高的 topN 只 ETF，等权持有」。
// 输入 market（数据层产物）+ 策略参数，输出净值曲线与汇总指标。纯函数，不碰 UI。
import { etfs } from '../data/etfs.js'
import { dailyReturns, annualizedReturn, maxDrawdown, sharpe, winRate } from './stats.js'

export function runBacktest(market, { lookback = 20, topN = 5, initial = 100000 } = {}) {
  const { dates, etfSeries, indexSeries } = market
  const n = dates.length

  // 每只 ETF 的日收益序列（长度 n-1，retRets[i-1] 即第 i 天的日收益）
  const rets = {}
  for (const etf of etfs) rets[etf.code] = dailyReturns(etfSeries[etf.code])

  // 每月首个交易日 = 调仓日
  const rebalanceIdx = []
  let lastMonth = ''
  for (let i = 0; i < n; i++) {
    const m = dates[i].slice(0, 7)
    if (m !== lastMonth) {
      rebalanceIdx.push(i)
      lastMonth = m
    }
  }

  // 动量选股：取过去 lookback 日累计收益前 topN
  function pickTop(atIdx) {
    const ranked = etfs.map((etf) => ({
      code: etf.code,
      mom: etfSeries[etf.code][atIdx] / etfSeries[etf.code][atIdx - lookback] - 1,
    }))
    ranked.sort((a, b) => b.mom - a.mom)
    return ranked.slice(0, topN).map((r) => r.code)
  }

  // 逐日推进：调仓日更新持仓，其余日按当前持仓等权计算组合日收益
  let positions = []
  let navValue = initial
  const strategy = new Array(n)
  strategy[0] = navValue
  for (let i = 1; i < n; i++) {
    if (rebalanceIdx.includes(i) && i >= lookback) positions = pickTop(i)
    let dayRet = 0
    if (positions.length) {
      let acc = 0
      for (const code of positions) acc += rets[code][i - 1]
      dayRet = acc / positions.length
    }
    navValue *= 1 + dayRet
    strategy[i] = navValue
  }

  // 基准：沪深300 归一化到同一净值起点
  const bench = indexSeries.hs300
  const benchSeries = bench.map((v) => (v / bench[0]) * initial)

  const summary = {
    cumulative: strategy[n - 1] / strategy[0] - 1,
    annualized: annualizedReturn(strategy),
    maxDrawdown: maxDrawdown(strategy),
    sharpe: sharpe(strategy),
    winRate: winRate(dates, strategy),
  }

  const curve = dates.map((d, i) => ({
    date: d,
    strategy: strategy[i],
    benchmark: benchSeries[i],
  }))

  return { curve, summary, rebalanceCount: rebalanceIdx.length }
}
