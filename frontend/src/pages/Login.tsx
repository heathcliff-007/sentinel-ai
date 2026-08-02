import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Button, Input, Label, ErrorAlert, Spinner } from '../components/ui'

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: '20px',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Ambient glow */}
      <div style={{
        position: 'absolute', top: '-20%', left: '50%', transform: 'translateX(-50%)',
        width: '600px', height: '400px',
        background: 'radial-gradient(ellipse, rgba(124,58,237,0.15) 0%, transparent 70%)',
        pointerEvents: 'none',
      }}/>
      <div style={{
        position: 'absolute', bottom: '-10%', right: '20%',
        width: '400px', height: '300px',
        background: 'radial-gradient(ellipse, rgba(6,182,212,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }}/>

      <div style={{ width: '100%', maxWidth: '420px', position: 'relative', animation: 'fade-up .4s ease' }}>

        {/* Brand */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{
            width: 52, height: 52, margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
            borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 32px rgba(124,58,237,0.5)',
          }}>
            <svg width="26" height="26" viewBox="0 0 34 34" fill="none">
              <path d="M17 2L31 9.5V24.5L17 32L3 24.5V9.5L17 2Z" fill="rgba(255,255,255,0.95)"/>
              <path d="M17 9L24 13V21L17 25L10 21V13L17 9Z" fill="rgba(255,255,255,0.4)"/>
            </svg>
          </div>
          <div style={{ fontWeight: 800, fontSize: '22px', letterSpacing: '.1em', color: 'var(--text)' }}>
            SENTINEL
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '4px', letterSpacing: '.15em' }}>
            VULNERABILITY INTELLIGENCE PLATFORM
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: 'rgba(12,12,20,0.9)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: '32px',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 0 0 1px rgba(124,58,237,0.1), 0 24px 48px rgba(0,0,0,0.4)',
          position: 'relative', overflow: 'hidden',
        }}>
          {/* Top gradient bar */}
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: '2px',
            background: 'linear-gradient(90deg, #7C3AED, #06B6D4)',
          }}/>

          <h1 style={{ fontWeight: 700, fontSize: '20px', marginBottom: '6px' }}>Welcome back</h1>
          <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '28px' }}>
            Sign in to your analyst workspace
          </p>

          <form onSubmit={submit} noValidate>
            <div style={{ marginBottom: '16px' }}>
              <Label>Email address</Label>
              <Input
                type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="analyst@org.com" required autoComplete="email" autoFocus
              />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <Label>Password</Label>
              <Input
                type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" required autoComplete="current-password"
              />
            </div>

            {error && <div style={{ marginBottom: '16px' }}><ErrorAlert message={error} /></div>}

            <Button type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '13px' }}>
              {loading ? <><Spinner size={14} /> Signing in...</> : 'Sign in →'}
            </Button>
          </form>

          <div style={{ marginTop: '20px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
            No account? <Link to="/register" style={{ color: 'var(--primary-light)' }}>Create one</Link>
          </div>
        </div>

        {/* Demo credentials */}
        <div style={{
          marginTop: '16px', padding: '12px 16px',
          background: 'rgba(6,182,212,0.06)',
          border: '1px solid rgba(6,182,212,0.2)',
          borderRadius: 'var(--radius)',
          fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--cyan)',
          display: 'flex', gap: '12px', justifyContent: 'center',
        }}>
          <span style={{ color: 'var(--muted)' }}>Demo:</span>
          <span>demo@sentinel.local</span>
          <span style={{ color: 'var(--muted)' }}>/</span>
          <span>Demo1234!</span>
        </div>
      </div>
    </div>
  )
}