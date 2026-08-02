import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Button, Input, Label, ErrorAlert, Spinner } from '../components/ui'

export function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(email, password, name)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: '20px',
    }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <svg width="44" height="44" viewBox="0 0 34 34" fill="none" style={{ margin: '0 auto 12px', display: 'block' }}>
            <path d="M17 2L31 9.5V24.5L17 32L3 24.5V9.5L17 2Z" stroke="#E8A020" strokeWidth="1.5" fill="rgba(232,160,32,0.06)"/>
            <path d="M17 9L24 13V21L17 25L10 21V13L17 9Z" stroke="#E8A020" strokeWidth="1" opacity="0.35"/>
          </svg>
          <div style={{ fontWeight: 800, fontSize: '20px', letterSpacing: '.15em' }}>
            SENTI<span style={{ color: 'var(--accent)' }}>NEL</span>
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '4px', letterSpacing: '.1em' }}>
            VULNERABILITY INTELLIGENCE PLATFORM
          </div>
        </div>

        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', padding: '32px',
          position: 'relative', overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg, var(--accent), #4B8BF5)' }}/>
          <h1 style={{ fontWeight: 800, fontSize: '18px', marginBottom: '24px' }}>Create account</h1>

          <form onSubmit={submit} noValidate>
            <div style={{ marginBottom: '16px' }}>
              <Label>Full name</Label>
              <Input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Smith" required autoFocus />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <Label>Email address</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="analyst@org.com" required autoComplete="email" />
            </div>
            <div style={{ marginBottom: '8px' }}>
              <Label>Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="new-password" />
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginBottom: '24px' }}>
              Min 8 characters, at least one uppercase letter and one number.
            </div>

            {error && <div style={{ marginBottom: '16px' }}><ErrorAlert message={error} /></div>}

            <Button type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? <><Spinner size={14} /> Creating account...</> : 'Create account'}
            </Button>
          </form>

          <div style={{ marginTop: '20px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--accent)' }}>Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
