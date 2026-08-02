import type { ReactNode, ButtonHTMLAttributes } from 'react'

// ── Badge ─────────────────────────────────────────────────────────────────────

const SEV_CFG: Record<string, { c: string; glow: string }> = {
  CRITICAL: { c: '#F43F5E', glow: 'rgba(244,63,94,0.3)' },
  HIGH:     { c: '#F59E0B', glow: 'rgba(245,158,11,0.25)' },
  MEDIUM:   { c: '#EAB308', glow: 'rgba(234,179,8,0.2)' },
  LOW:      { c: '#10B981', glow: 'rgba(16,185,129,0.2)' },
  NONE:     { c: '#6B7080', glow: 'none' },
  UNKNOWN:  { c: '#6B7080', glow: 'none' },
}
const PRI_CFG: Record<string, { c: string; glow: string }> = {
  P1: { c: '#F43F5E', glow: 'rgba(244,63,94,0.3)' },
  P2: { c: '#F59E0B', glow: 'rgba(245,158,11,0.25)' },
  P3: { c: '#10B981', glow: 'rgba(16,185,129,0.2)' },
}
const STA_CFG: Record<string, { c: string }> = {
  OPEN:          { c: '#F43F5E' },
  IN_PROGRESS:   { c: '#F59E0B' },
  MITIGATED:     { c: '#10B981' },
  ACCEPTED_RISK: { c: '#6B7080' },
}

interface BadgeProps { children: ReactNode; type?: 'severity'|'priority'|'status'|'default'; value?: string }

export function Badge({ children, type = 'default', value }: BadgeProps) {
  const cfg = type === 'severity' ? SEV_CFG[value ?? '']
    : type === 'priority' ? PRI_CFG[value ?? '']
    : type === 'status' ? STA_CFG[value ?? '']
    : null
  const colour = cfg?.c ?? '#6B7080'
  const glow = (cfg as { glow?: string } | null)?.glow

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '3px 10px', borderRadius: '999px',
      fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '.06em', fontWeight: 700,
      color: colour,
      background: `${colour}18`,
      border: `1px solid ${colour}50`,
      boxShadow: glow && glow !== 'none' ? `0 0 8px ${glow}` : 'none',
    }}>
      {children}
    </span>
  )
}

// ── Card ──────────────────────────────────────────────────────────────────────

export function Card({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      position: 'relative',
      ...style,
    }}>
      {children}
    </div>
  )
}

export function CardHeader({ children }: { children: ReactNode }) {
  return (
    <div style={{
      padding: '14px 20px',
      background: 'var(--surface2)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', gap: '10px',
    }}>
      {children}
    </div>
  )
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text2)' }}>{children}</span>
}

export function CardBody({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return <div style={{ padding: '20px', ...style }}>{children}</div>
}

// ── Button ────────────────────────────────────────────────────────────────────

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary'|'ghost'|'danger'|'cyan'
  size?: 'sm'|'md'
  children: ReactNode
}

export function Button({ variant = 'primary', size = 'md', children, style, disabled, ...rest }: ButtonProps) {
  const base: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
    border: 'none', borderRadius: 'var(--radius)', fontFamily: 'var(--sans)',
    fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', transition: 'all .18s',
    padding: size === 'sm' ? '6px 14px' : '11px 22px',
    fontSize: size === 'sm' ? '12px' : '13px',
    opacity: disabled ? 0.4 : 1,
  }
  const variants: Record<string, React.CSSProperties> = {
    primary: {
      background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
      color: '#fff',
      boxShadow: '0 0 20px rgba(124,58,237,0.35), inset 0 1px 0 rgba(255,255,255,0.1)',
    },
    cyan: {
      background: 'linear-gradient(135deg, #06B6D4, #0891B2)',
      color: '#fff',
      boxShadow: '0 0 20px rgba(6,182,212,0.3)',
    },
    ghost: {
      background: 'rgba(255,255,255,0.04)',
      color: 'var(--muted)',
      border: '1px solid var(--border-subtle)',
    },
    danger: {
      background: 'rgba(244,63,94,0.1)',
      color: 'var(--danger)',
      border: '1px solid rgba(244,63,94,0.3)',
    },
  }
  return (
    <button style={{ ...base, ...variants[variant], ...style }} disabled={disabled} {...rest}>
      {children}
    </button>
  )
}

// ── Spinner ───────────────────────────────────────────────────────────────────

export function Spinner({ size = 24 }: { size?: number }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      border: '2px solid var(--dim)',
      borderTopColor: 'var(--primary-light)',
      animation: 'spin 0.7s linear infinite',
      display: 'inline-block',
    }}/>
  )
}

// ── EmptyState ────────────────────────────────────────────────────────────────

export function EmptyState({ icon, title, message, action }: {
  icon?: string; title: string; message?: string; action?: ReactNode
}) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted)' }}>
      {icon && (
        <div style={{
          fontSize: '28px', marginBottom: '16px', opacity: .5,
          fontFamily: 'var(--mono)',
        }}>
          {icon}
        </div>
      )}
      <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--text2)', marginBottom: '8px' }}>{title}</div>
      {message && <div style={{ fontSize: '13px', maxWidth: '360px', margin: '0 auto 20px', lineHeight: 1.6, color: 'var(--muted)' }}>{message}</div>}
      {action}
    </div>
  )
}

// ── ErrorAlert ────────────────────────────────────────────────────────────────

export function ErrorAlert({ message }: { message: string }) {
  return (
    <div style={{
      padding: '12px 16px',
      background: 'rgba(244,63,94,0.07)',
      border: '1px solid rgba(244,63,94,0.25)',
      borderRadius: 'var(--radius)',
      fontSize: '13px', color: 'var(--danger)',
      fontFamily: 'var(--mono)',
    }}>
      {message}
    </div>
  )
}

// ── Label ─────────────────────────────────────────────────────────────────────

export function Label({ children }: { children: ReactNode }) {
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '.12em',
      color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: '8px',
    }}>
      {children}
    </span>
  )
}

// ── Input / Select ────────────────────────────────────────────────────────────

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      style={{
        width: '100%',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid var(--border)',
        borderBottom: '2px solid var(--border2)',
        color: 'var(--text)',
        padding: '11px 14px',
        fontFamily: 'var(--sans)', fontSize: '14px',
        borderRadius: 'var(--radius) var(--radius) 0 0',
        outline: 'none',
        transition: 'border-color .2s, background .2s',
        ...props.style,
      }}
    />
  )
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  const { children, ...rest } = props
  return (
    <select
      {...rest}
      style={{
        width: '100%',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid var(--border)',
        borderBottom: '2px solid var(--border2)',
        color: 'var(--text)',
        padding: '11px 14px',
        fontFamily: 'var(--sans)', fontSize: '14px',
        borderRadius: 'var(--radius) var(--radius) 0 0',
        outline: 'none',
        WebkitAppearance: 'none',
        ...rest.style,
      }}
    >
      {children}
    </select>
  )
}