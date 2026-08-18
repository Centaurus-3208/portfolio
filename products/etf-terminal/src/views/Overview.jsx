import IndexStrip from '../components/IndexStrip.jsx'
import ETFTable from '../components/ETFTable.jsx'

export default function Overview({ onSelect }) {
  return (
    <>
      <IndexStrip />
      <section className="panel">
        <div className="panel-head">
          <span className="panel-title">
            HOT ETFS
            <span className="zh">热门 ETF · 点击任意行查看分析</span>
          </span>
        </div>
        <ETFTable onSelect={onSelect} />
      </section>
    </>
  )
}
