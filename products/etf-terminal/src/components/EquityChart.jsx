import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

function EquityTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="terminal-tooltip">
      <div className="tt-date">{label}</div>
      {payload.map((p) => (
        <div className="tt-row" key={p.dataKey} style={{ marginTop: 4 }}>
          <span className="tt-dot" style={{ background: p.color }} />
          <span>{p.name} {Number(p.value).toFixed(2)}%</span>
        </div>
      ))}
    </div>
  )
}

// 回测收益曲线：策略 vs 基准，纵轴为累计收益百分比
export default function EquityChart({ data, initial }) {
  const rows = data.map((d) => ({
    date: d.date,
    策略: ((d.strategy / initial - 1) * 100).toFixed(2),
    沪深300: ((d.benchmark / initial - 1) * 100).toFixed(2),
  }))
  return (
    <ResponsiveContainer width="100%" height={340} className="terminal-chart">
      <AreaChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
        <defs>
          <linearGradient id="gStrategy" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#edbd79" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#edbd79" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gBench" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#28c5d4" stopOpacity={0.18} />
            <stop offset="100%" stopColor="#28c5d4" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" tickFormatter={(v) => v.slice(0, 7)} minTickGap={60} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={(v) => `${Number(v).toFixed(0)}%`} width={52} axisLine={false} tickLine={false} />
        <Tooltip content={<EquityTooltip />} />
        <Legend wrapperStyle={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#b3aaa0' }} />
        <Area type="monotone" dataKey="策略" stroke="#edbd79" strokeWidth={2} fill="url(#gStrategy)" />
        <Area type="monotone" dataKey="沪深300" stroke="#28c5d4" strokeWidth={1.5} fill="url(#gBench)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}
