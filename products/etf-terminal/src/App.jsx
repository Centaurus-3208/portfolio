import { useState } from 'react'
import TerminalHeader from './components/TerminalHeader.jsx'
import Overview from './views/Overview.jsx'
import ETFDetail from './views/ETFDetail.jsx'
import Backtest from './views/Backtest.jsx'
import './index.css'

export default function App() {
  const [route, setRoute] = useState({ name: 'overview' })

  const goOverview = () => setRoute({ name: 'overview' })
  const goDetail = (code) => setRoute({ name: 'detail', code })
  const goBacktest = () => setRoute({ name: 'backtest' })

  return (
    <>
      <TerminalHeader active={route.name} onNav={{ overview: goOverview, backtest: goBacktest }} />
      <main className="view container">
        {route.name === 'overview' && <Overview onSelect={goDetail} />}
        {route.name === 'detail' && <ETFDetail code={route.code} onBack={goOverview} />}
        {route.name === 'backtest' && <Backtest />}
      </main>
    </>
  )
}
