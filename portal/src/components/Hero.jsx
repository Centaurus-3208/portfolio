export default function Hero() {
  return (
    <section className="hero container" id="top">
      <p className="hero-label mono">PORTFOLIO · 作品集</p>
      {/* TODO: 把"你的名字"和邮箱换成你自己的 */}
      <h1 className="hero-name">
        你的名字
        <span className="hero-name-en">YOUR NAME</span>
      </h1>
      <p className="hero-tagline">为自己而造，用得上的数字工具。</p>
      <p className="hero-sub">
        Digital tools I built because I wanted to use them myself.
      </p>
    </section>
  )
}
