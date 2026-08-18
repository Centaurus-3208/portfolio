import { indexQuotes } from '../data/market.js'
import { signedPct, dir } from '../lib/format.js'

export default function IndexStrip() {
  return (
    <div className="index-strip">
      {indexQuotes.map(({ key, label, quote }) => (
        <div className="index-card" key={key}>
          <div className="index-label">{label}</div>
          <div className="index-value">{quote.price.toFixed(2)}</div>
          <div className={`index-change ${dir(quote.changePct)}`}>{signedPct(quote.changePct)}</div>
        </div>
      ))}
    </div>
  )
}
