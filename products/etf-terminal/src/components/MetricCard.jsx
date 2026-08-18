import { pct, signedPct, num, dir } from '../lib/format.js'

function renderValue(metric) {
  if (metric.display != null) return metric.display
  if (metric.tone === 'pct') return signedPct(metric.value)
  if (metric.tone === 'pctMag') return pct(metric.value)
  if (metric.tone === 'num') return num(metric.value)
  return String(metric.value)
}

export default function MetricCard({ label, metric }) {
  const directional = metric.tone === 'pct' || metric.tone === 'num'
  const toneClass = directional ? dir(metric.value) : ''
  const small = metric.tone === 'neutral'
  return (
    <div className="metric-card">
      <div className="metric-label mono">{label}</div>
      <div className={`metric-value mono ${small ? 'small' : ''} ${toneClass}`}>
        {renderValue(metric)}
      </div>
    </div>
  )
}
