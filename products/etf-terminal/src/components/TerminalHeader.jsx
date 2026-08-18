const navs = [
  { key: 'overview', zh: '市场概览', en: 'MARKET' },
  { key: 'backtest', zh: '策略回测', en: 'BACKTEST' },
]

export default function TerminalHeader({ active, onNav }) {
  // 详情页归入"市场概览"的高亮
  const effective = active === 'detail' ? 'overview' : active
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <a className="brand" href="#top">
          <span className="brand-mark">▮</span>
          <span className="brand-name">ETF RESEARCH TERMINAL</span>
          <span className="brand-sub">个人 ETF 研究终端</span>
        </a>
        <nav className="nav">
          {navs.map((n) => (
            <button
              key={n.key}
              className={`nav-item ${effective === n.key ? 'active' : ''}`}
              onClick={onNav[n.key]}
            >
              {n.zh}
              <span className="mono" style={{ marginLeft: 6, fontSize: 11, opacity: 0.6 }}>{n.en}</span>
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}
