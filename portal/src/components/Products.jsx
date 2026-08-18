import { products } from '../data/products.js'

export default function Products() {
  return (
    <section className="products container" id="works">
      <h2 className="section-label mono">PRODUCTS · 产品索引</h2>
      <div className="product-list">
        {products.map((p, i) => (
          <a key={p.en} className="product-card" href={p.url}>
            <span className="product-num mono">{String(i + 1).padStart(2, '0')}</span>
            <span className="product-body">
              <span className="product-title">
                {p.zh}
                <span className="product-title-en">{p.en}</span>
              </span>
              <span className="product-slogan">{p.sloganZh}</span>
            </span>
            <span className="product-arrow" aria-hidden="true">→</span>
          </a>
        ))}
      </div>
    </section>
  )
}
