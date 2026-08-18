// 统计引擎：全部是纯函数，输入净值序列，输出指标。
// 假设输入为日频序列（一年按 252 个交易日）。

export function dailyReturns(values) {
  const rets = new Array(values.length - 1)
  for (let i = 1; i < values.length; i++) rets[i - 1] = values[i] / values[i - 1] - 1
  return rets
}

export function meanStd(rets) {
  const n = rets.length
  const mean = rets.reduce((a, b) => a + b, 0) / n
  const variance = rets.reduce((a, r) => a + (r - mean) ** 2, 0) / n
  return { mean, sd: Math.sqrt(variance) }
}

// 年化收益：(终点/起点)^(252/天数) - 1
export function annualizedReturn(values) {
  const n = values.length
  if (n < 2) return 0
  return Math.pow(values[n - 1] / values[0], 252 / (n - 1)) - 1
}

// 最大回撤：从峰值到谷值的最大跌幅（负值）
export function maxDrawdown(values) {
  let peak = values[0]
  let mdd = 0
  for (const v of values) {
    if (v > peak) peak = v
    const dd = v / peak - 1
    if (dd < mdd) mdd = dd
  }
  return mdd
}

// 年化波动率：日收益标准差 × √252
export function volatility(values) {
  const rets = dailyReturns(values)
  return meanStd(rets).sd * Math.sqrt(252)
}

// 年化 Sharpe：日超额收益均值 / 标准差 × √252，rf 为年化无风险利率（默认 2%）
export function sharpe(values, rf = 0.02) {
  const rets = dailyReturns(values)
  const { mean, sd } = meanStd(rets)
  if (sd === 0) return 0
  return ((mean - rf / 252) / sd) * Math.sqrt(252)
}

// 跟踪误差：ETF 与跟踪指数日收益差的标准差 × √252（年化）
export function trackingError(etfValues, indexValues) {
  const n = Math.min(etfValues.length, indexValues.length)
  const diffs = []
  for (let i = 1; i < n; i++) {
    diffs.push(etfValues[i] / etfValues[i - 1] - 1 - (indexValues[i] / indexValues[i - 1] - 1))
  }
  return meanStd(diffs).sd * Math.sqrt(252)
}

// 按自然月聚合月收益（dates 与 values 等长）
export function monthlyReturns(dates, values) {
  const months = {}
  const order = []
  for (let i = 1; i < values.length; i++) {
    const m = dates[i].slice(0, 7)
    if (!(m in months)) {
      months[m] = { start: values[i - 1], end: values[i] }
      order.push(m)
    } else {
      months[m].end = values[i]
    }
  }
  return order.map((m) => months[m].end / months[m].start - 1)
}

// 胜率：月收益 > 0 的占比
export function winRate(dates, values) {
  const months = monthlyReturns(dates, values)
  if (!months.length) return 0
  return months.filter((r) => r > 0).length / months.length
}

// 动量：最近 lookback 日的累计收益（用于回测选股）
export function momentum(values, atIdx, lookback) {
  return values[atIdx] / values[atIdx - lookback] - 1
}
