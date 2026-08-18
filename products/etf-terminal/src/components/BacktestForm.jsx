import { useState } from 'react'

export default function BacktestForm({ params, onRun }) {
  const [draft, setDraft] = useState(params)
  const submit = (e) => {
    e.preventDefault()
    onRun({
      lookback: Math.max(5, Number(draft.lookback) || 20),
      topN: Math.max(1, Number(draft.topN) || 5),
      initial: Math.max(10000, Number(draft.initial) || 100000),
    })
  }
  return (
    <form className="backtest-form" onSubmit={submit}>
      <div className="field">
        <label>动量回看天数</label>
        <input
          type="number"
          value={draft.lookback}
          min={5}
          max={120}
          onChange={(e) => setDraft({ ...draft, lookback: e.target.value })}
        />
      </div>
      <div className="field">
        <label>持仓数量 topN</label>
        <input
          type="number"
          value={draft.topN}
          min={1}
          max={12}
          onChange={(e) => setDraft({ ...draft, topN: e.target.value })}
        />
      </div>
      <div className="field">
        <label>初始资金（元）</label>
        <input
          type="number"
          value={draft.initial}
          min={10000}
          step={10000}
          onChange={(e) => setDraft({ ...draft, initial: e.target.value })}
        />
      </div>
      <button className="run-btn" type="submit">运行回测</button>
    </form>
  )
}
