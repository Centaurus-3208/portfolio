const links = [
  { zh: '作品', en: 'WORKS', href: '#works' },
  { zh: '联系', en: 'CONTACT', href: '#contact' },
]

export default function Header() {
  return (
    <header className="header">
      <div className="container header-inner">
        <a className="brand" href="#top">
          <span className="brand-mark">✦</span>
          <span className="brand-name">TOOLSHED</span>
          <span className="brand-zh">工具间</span>
        </a>
        <nav className="nav">
          {links.map((l) => (
            <a key={l.en} className="nav-link" href={l.href}>
              {l.zh}
              <span className="nav-en">{l.en}</span>
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}
