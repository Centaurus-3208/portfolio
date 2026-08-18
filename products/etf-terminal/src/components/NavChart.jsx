import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

function NavTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="terminal-tooltip">
      <div className="tt-date">{label}</div>
      <div className="tt-row">
        <span className="tt-dot" style={{ background: '#edbd79' }} />
        <span>净值 {Number(payload[0].value).toFixed(3)}</span>
      </div>
    </div>
  )
}

export default function NavChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={300} className="terminal-chart">
      <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
        <defs>
          <linearGradient id="gNav" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#edbd79" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#edbd79" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" tickFormatter={(v) => v.slice(0, 7)} minTickGap={60} axisLine={false} tickLine={false} />
        <YAxis domain={['auto', 'auto']} width={56} axisLine={false} tickLine={false} />
        <Tooltip content={<NavTooltip />} />
        <Area type="monotone" dataKey="nav" name="净值" stroke="#edbd79" strokeWidth={2} fill="url(#gNav)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}
