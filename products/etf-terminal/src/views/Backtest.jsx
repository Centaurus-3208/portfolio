import { useState, useMemo } from 'react'
import { market } from '../data/market.js'
import { runBacktest } from '../lib/backtest.js'
import BacktestForm from '../components/BacktestForm.jsx'
import MetricCard from '../components/MetricCard.jsx'
import EquityChart from '../components/EquityChart.jsx'

export default function Backtest() {
  const [params, setParams] = useState({ lookback: 20, topN: 5, initial: 100000 })
  const result = useMemo(() => runBacktest(market, params), [params])

  const metrics = [
    { label: '累计收益', value: result.summary.cumulative, tone: 'pct' },
    { label: '年化收益', value: result.summary.annualized, tone: 'pct' },
    { label: '最大回撤', value: result.summary.maxDrawdown, tone: 'pct' },
    { label: 'Sharpe', value: result.summary.sharpe, tone: 'num' },
    { label: '胜率', value: result.summary.winRate, tone: 'pctMag' },
  ]

  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <span className="panel-title">
            MOMENTUM BACKTEST
            <span className="zh">动量策略回测</span>
          </span>
        </div>
        <BacktestForm params={params} onRun={setParams} />
        <p className="chart-note" style={{ padding: '12px 18px 0' }}>
          策略：每月第一个交易日，买入过去 {params.lookback} 日动量最高的 {params.topN} 只 ETF，
          等权持有至下次调仓，初始资金 {params.initial.toLocaleString()} 元。
        </p>
        <div className="results-grid">
          {metrics.map((m) => (
            <MetricCard key={m.label} label={m.label} metric={m} />
          ))}
        </div>
        <div className="chart-box">
          <EquityChart data={result.curve} initial={params.initial} />
        </div>
      </section>
      <p className="chart-note">
        数据为内置演示数据（确定性生成，近 3 年日频）。基准：沪深300 归一化至同一净值起点。
      </p>
    </>
  )
}
