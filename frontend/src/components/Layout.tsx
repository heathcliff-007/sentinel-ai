import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const NAV = [
  { to: '/dashboard',      label: 'Dashboard',   icon: '▣' },
  { to: '/assets',         label: 'Assets',      icon: '◈' },
  { to: '/findings',       label: 'Findings',    icon: '◉' },
  { to: '/remediation',    label: 'Remediation', icon: '◎' },
  { to: '/vulnerabilities',label: 'CVE Library', icon: '◇' },
  { to: '/report',         label: 'Report',      icon: '↗' },
]

export function Layout() {
  const { user, logout } = useAuth()
  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase() ?? 'DA'

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: '230px', flexShrink: 0,
        background: 'linear-gradient(180deg, rgba(124,58,237,0.08) 0%, rgba(12,12,20,0.98) 100%)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        position: 'sticky', top: 0, height: '100vh',
        backdropFilter: 'blur(20px)',
      }}>

        {/* Logo */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: 32, height: 32,
              background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
              borderRadius: '8px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 16px rgba(124,58,237,0.4)',
            }}>
              <svg width="16" height="16" viewBox="0 0 34 34" fill="none">
                <path d="M17 2L31 9.5V24.5L17 32L3 24.5V9.5L17 2Z" fill="rgba(255,255,255,0.9)"/>
                <path d="M17 9L24 13V21L17 25L10 21V13L17 9Z" fill="rgba(255,255,255,0.35)"/>
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', letterSpacing: '.12em', color: 'var(--text)' }}>
                SENTINEL
              </div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '8px', color: 'var(--muted)', letterSpacing: '.1em', marginTop: '1px' }}>
                VULN INTELLIGENCE
              </div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 10px' }} aria-label="Main navigation">
          {NAV.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '9px 12px', textDecoration: 'none',
              fontFamily: 'var(--mono)', fontSize: '11px', letterSpacing: '.06em',
              color: isActive ? '#fff' : 'var(--muted)',
              background: isActive
                ? 'linear-gradient(90deg, rgba(124,58,237,0.25), rgba(124,58,237,0.08))'
                : 'transparent',
              borderRadius: 'var(--radius)',
              borderLeft: isActive ? '2px solid var(--primary-light)' : '2px solid transparent',
              marginBottom: '2px',
              transition: 'all .15s',
              fontWeight: isActive ? 500 : 400,
            })}>
              <span style={{ fontSize: '13px', opacity: .8, width: '16px', textAlign: 'center' }}>{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding: '16px 10px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', padding: '0 4px' }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
              background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '11px', fontWeight: 700, color: '#fff',
            }}>
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name}
              </div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.email}
              </div>
            </div>
          </div>
          <button
            onClick={logout}
            style={{
              width: '100%', padding: '7px 12px',
              background: 'rgba(244,63,94,0.06)',
              border: '1px solid rgba(244,63,94,0.2)',
              color: '#F43F5E',
              fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '.08em',
              borderRadius: 'var(--radius)', cursor: 'pointer', transition: 'all .15s',
            }}
          >
            SIGN OUT
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, overflow: 'auto', padding: '36px 44px', minWidth: 0 }}>
        <Outlet />
      </main>
    </div>
  )
}