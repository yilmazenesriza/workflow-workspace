import { NavLink } from 'react-router-dom'
import { useAuth } from '../auth'

const links = [
  ['/', 'Genel bakış'],
  ['/skills', 'Beceriler'],
  ['/tasks', 'Görevler'],
  ['/jobs', 'Başvurular'],
  ['/documents', 'Belgeler'],
  ['/projects', 'Projeler'],
  ['/notes', 'Notlar'],
  ['/search', 'Arama']
]

export default function Layout({ open, setOpen, children }) {
  const { user, logout } = useAuth()
  return (
    <div className="shell">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          <strong>Workflow</strong>
          <span>Öğrenme ve iş takibi</span>
        </div>
        <nav>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <strong>{user?.fullName}</strong>
          <span>{user?.email}</span>
          <button type="button" onClick={logout}>Çıkış yap</button>
        </div>
      </aside>
      {open ? <button className="scrim" type="button" aria-label="Menüyü kapat" onClick={() => setOpen(false)} /> : null}
      <div className="main">
        <header className="topbar">
          <button className="menu-btn" type="button" onClick={() => setOpen((value) => !value)}>Menü</button>
          <span>Kişisel çalışma alanı</span>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  )
}
