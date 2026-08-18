import { getETFDetail } from '../data/market.js'
import MetricCard from '../components/MetricCard.jsx'
import NavChart from '../components/NavChart.jsx'
import { signedPct, dir } from '../lib/format.js'

export default function ETFDetail({ code, onBack }) {
  const detail = getETFDetail(code)
  return (
    <>
      <div className="detail-head">
        <button className="back-btn mono" onClick={onBack}>← 返回</button>
        <h1 className="detail-title">{detail.name}</h1>
        <span className="detail-code">{detail.code}</span>
        <span className="detail-price">{detail.quote.price.toFixed(3)}</span>
        <span className={`detail-change ${dir(detail.quote.changePct)}`}>{signedPct(detail.quote.changePct)}</span>
      </div>
      <div className="metric-grid">
        {Object.entries(detail.metrics).map(([label, m]) => (
          <MetricCard key={label} label={label} metric={m} />
        ))}
      </div>
      <section className="panel">
        <div className="panel-head">
          <span className="panel-title">
            NAV
            <span className="zh">单位净值走势（近 3 年）</span>
          </span>
        </div>
        <div className="chart-box">
          <NavChart data={detail.series} />
        </div>
      </section>
    </>
  )
}
