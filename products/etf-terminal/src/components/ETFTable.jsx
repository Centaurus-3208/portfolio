import { etfList } from '../data/market.js'
import { signedPct, dir } from '../lib/format.js'

export default function ETFTable({ onSelect }) {
  return (
    <table className="etf-table">
      <thead>
        <tr>
          <th>代码</th>
          <th>名称</th>
          <th className="num">最新价</th>
          <th className="num">涨跌幅</th>
          <th className="num">成交额</th>
        </tr>
      </thead>
      <tbody>
        {etfList.map((e) => (
          <tr key={e.code} onClick={() => onSelect(e.code)}>
            <td className="etf-code">{e.code}</td>
            <td className="etf-name">{e.name}</td>
            <td className="num">{e.quote.price.toFixed(3)}</td>
            <td className={`num ${dir(e.quote.changePct)}`}>{signedPct(e.quote.changePct)}</td>
            <td className="num">{e.amount.toFixed(1)}亿</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
