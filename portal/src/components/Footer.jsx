export default function Footer() {
  return (
    <footer className="footer container" id="contact">
      <h2 className="section-label mono">CONTACT · 联系</h2>
      <p className="footer-cta">想聊聊某个工具，或只是打个招呼？</p>
      <p className="hero-sub">Want to talk about a tool, or just say hi?</p>
      {/* TODO: 换成你的真实邮箱 */}
      <a className="footer-mail mono" href="mailto:you@example.com">
        you@example.com →
      </a>
      <p className="footer-meta">
        © 2026 · Built with React &amp; Vite · 纯前端 · 无后端
      </p>
    </footer>
  )
}
