import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { findings as findingsApi, type DashboardStats } from '../api/client'
import { Badge, Card, CardHeader, CardTitle, CardBody, Spinner, ErrorAlert } from '../components/ui'

const SEV_CFG: Record<string, string> = {
  CRITICAL: '#F43F5E', HIGH: '#F59E0B', MEDIUM: '#EAB308', LOW: '#10B981',
}
const STA_COLOURS: Record<string, string> = {
  OPEN: '#F43F5E', IN_PROGRESS: '#F59E0B', MITIGATED: '#10B981', ACCEPTED_RISK: '#6B7080',
}

const TT = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--surface2)', border: '1px solid var(--border)',
      padding: '10px 14px', borderRadius: 'var(--radius)',
      fontFamily: 'var(--mono)', fontSize: '11px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
    }}>
      <div style={{ color: 'var(--muted)', marginBottom: '4px' }}>{label}</div>
      <div style={{ color: 'var(--text)', fontWeight: 600 }}>{payload[0]?.value} findings</div>
    </div>
  )
}

function StatCard({ label, value, sub, colour, glow }: {
  label: string; value: number | string; sub?: string; colour?: string; glow?: string
}) {
  return (
    <div style={{
      background: 'var(--surface)',
      border: `1px solid ${colour ? `${colour}30` : 'var(--border)'}`,
      borderRadius: 'var(--radius-lg)',
      padding: '20px 24px',
      position: 'relative', overflow: 'hidden',
      boxShadow: glow ? `0 0 24px ${glow}` : 'none',
      transition: 'transform .2s',
    }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: '1px',
        background: colour ? `linear-gradient(90deg, ${colour}60, transparent)` : 'transparent',
      }}/>
      <div style={{
        fontFamily: 'var(--mono)', fontSize: '9px', letterSpacing: '.15em',
        color: 'var(--muted)', marginBottom: '10px', textTransform: 'uppercase',
      }}>
        {label}
      </div>
      <div style={{
        fontSize: '36px', fontWeight: 800, lineHeight: 1,
        color: colour ?? 'var(--text)',
        textShadow: glow ? `0 0 20px ${glow}` : 'none',
      }}>
        {value}
      </div>
      {sub && (
        <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '6px' }}>
          {sub}
        </div>
      )}
    </div>
  )
}

function PostureGauge({ score }: { score: number }) {
  const colour = score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : '#F43F5E'
  const glow = score >= 80 ? 'rgba(16,185,129,0.4)' : score >= 60 ? 'rgba(245,158,11,0.4)' : 'rgba(244,63,94,0.4)'
  const label = score >= 80 ? 'Good' : score >= 60 ? 'At Risk' : 'Critical'
  const arc = (score / 100) * 251

  return (
    <div style={{ textAlign: 'center', padding: '8px 0' }}>
      <div style={{ position: 'relative', width: 150, height: 90, margin: '0 auto' }}>
        <svg width="150" height="90" viewBox="0 0 150 90">
          <path d="M15 80 A60 60 0 0 1 135 80" fill="none" stroke="var(--dim)" strokeWidth="10" strokeLinecap="round"/>
          <path d="M15 80 A60 60 0 0 1 135 80"
            fill="none" stroke={colour} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${arc} 251`}
            style={{ filter: `drop-shadow(0 0 6px ${glow})` }}
          />
        </svg>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, textAlign: 'center' }}>
          <span style={{
            fontSize: '30px', fontWeight: 800, color: colour,
            textShadow: `0 0 16px ${glow}`,
          }}>{score}</span>
          <span style={{ fontSize: '13px', color: 'var(--muted)' }}>/100</span>
        </div>
      </div>
      <div style={{
        fontFamily: 'var(--mono)', fontSize: '11px', color: colour,
        marginTop: '6px', letterSpacing: '.08em',
        textShadow: `0 0 12px ${glow}`,
      }}>
        {label}
      </div>
    </div>
  )
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    findingsApi.dashboard()
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '80px' }}>
      <Spinner size={32} />
    </div>
  )
  if (error) return <ErrorAlert message={error} />
  if (!stats) return null

  const severityData = Object.entries(stats.severityCounts)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: k, count: v, fill: SEV_CFG[k] ?? '#6B7080' }))

  const statusData = Object.entries(stats.statusCounts)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: k.replace('_', ' '), value: v, colour: STA_COLOURS[k] ?? '#6B7080' }))

  const envData = Object.entries(stats.envCounts).map(([k, v]) => ({ name: k, count: v }))

  return (
    <div style={{ animation: 'fade-up .3s ease' }}>
      {/* Header */}
      <div style={{ marginBottom: '36px' }}>
        <div style={{
          fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--primary-light)',
          letterSpacing: '.2em', marginBottom: '8px',
        }}>
          — OVERVIEW
        </div>
        <h1 style={{ fontWeight: 800, fontSize: '30px', letterSpacing: '-.02em' }}>Dashboard</h1>
        <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
          Risk posture across all authorised assets &mdash; sourced from NVD and CISA KEV.
        </p>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px', marginBottom: '24px' }}>
        <StatCard label="Total Assets" value={stats.totalAssets} colour="var(--primary-light)" />
        <StatCard label="Total Findings" value={stats.totalFindings} />
        <StatCard
          label="Open Findings"
          value={stats.openFindings}
          colour={stats.openFindings > 0 ? '#F59E0B' : undefined}
          glow={stats.openFindings > 0 ? 'rgba(245,158,11,0.08)' : undefined}
        />
        <StatCard
          label="P1 — Immediate"
          value={stats.p1Count}
          colour={stats.p1Count > 0 ? '#F43F5E' : undefined}
          glow={stats.p1Count > 0 ? 'rgba(244,63,94,0.12)' : undefined}
          sub={stats.p1Count > 0 ? 'Requires action' : 'None outstanding'}
        />
        <StatCard
          label="KEV Findings"
          value={stats.kevCount}
          colour={stats.kevCount > 0 ? '#F43F5E' : undefined}
          glow={stats.kevCount > 0 ? 'rgba(244,63,94,0.12)' : undefined}
          sub="Actively exploited"
        />
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 200px', gap: '14px', marginBottom: '14px' }}>

        <Card>
          <CardHeader><CardTitle>Findings by Severity</CardTitle></CardHeader>
          <CardBody>
            {severityData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={severityData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <XAxis dataKey="name" tick={{ fill: '#6B7080', fontSize: 10, fontFamily: 'var(--mono)' }} axisLine={false} tickLine={false}/>
                  <YAxis tick={{ fill: '#6B7080', fontSize: 10, fontFamily: 'var(--mono)' }} axisLine={false} tickLine={false}/>
                  <Tooltip content={<TT/>} cursor={{ fill: 'rgba(124,58,237,0.06)' }}/>
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {severityData.map((e, i) => <Cell key={i} fill={e.fill}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: '13px' }}>
                No open findings
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Findings by Status</CardTitle></CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={48} outerRadius={75} dataKey="value" paddingAngle={3}>
                  {statusData.map((e, i) => <Cell key={i} fill={e.colour}/>)}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface2)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)', fontFamily: 'var(--mono)', fontSize: '11px',
                  }}
                />
                <Legend iconSize={7} iconType="circle" wrapperStyle={{ fontSize: '10px', fontFamily: 'var(--mono)', color: 'var(--muted)' }}/>
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Posture Score</CardTitle></CardHeader>
          <CardBody style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <PostureGauge score={stats.postureScore} />
            <div style={{
              fontFamily: 'var(--mono)', fontSize: '9px', color: 'var(--muted)',
              textAlign: 'center', marginTop: '8px', lineHeight: 1.6,
            }}>
              Higher = fewer open<br/>high-risk findings
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px', marginBottom: '24px' }}>
        <Card>
          <CardHeader>
            <CardTitle>Risk by Asset</CardTitle>
            <span style={{ marginLeft: 'auto', fontFamily: 'var(--mono)', fontSize: '9px', color: 'var(--muted)', letterSpacing: '.1em' }}>
              MAX RISK SCORE
            </span>
          </CardHeader>
          <CardBody>
            {stats.riskByAsset.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={stats.riskByAsset} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: '#6B7080', fontSize: 10, fontFamily: 'var(--mono)' }} axisLine={false} tickLine={false}/>
                  <YAxis type="category" dataKey="name" tick={{ fill: '#C4C0E8', fontSize: 11, fontFamily: 'var(--mono)' }} axisLine={false} tickLine={false} width={120}/>
                  <Tooltip contentStyle={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontFamily: 'var(--mono)', fontSize: '11px' }} cursor={{ fill: 'rgba(124,58,237,0.06)' }}/>
                  <Bar dataKey="score" fill="url(#barGrad)" radius={[0, 4, 4, 0]}>
                    <defs>
                      <linearGradient id="barGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#7C3AED"/>
                        <stop offset="100%" stopColor="#06B6D4"/>
                      </linearGradient>
                    </defs>
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: '13px' }}>
                No findings yet
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>By Environment</CardTitle></CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={envData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <XAxis dataKey="name" tick={{ fill: '#6B7080', fontSize: 9, fontFamily: 'var(--mono)' }} axisLine={false} tickLine={false}/>
                <YAxis tick={{ fill: '#6B7080', fontSize: 10, fontFamily: 'var(--mono)' }} axisLine={false} tickLine={false}/>
                <Tooltip content={<TT/>} cursor={{ fill: 'rgba(6,182,212,0.06)' }}/>
                <Bar dataKey="count" fill="#06B6D4" radius={[4, 4, 0, 0]}/>
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      {/* P1 banner */}
      {stats.p1Count > 0 && (
        <div style={{
          background: 'rgba(244,63,94,0.06)',
          border: '1px solid rgba(244,63,94,0.2)',
          borderRadius: 'var(--radius-lg)',
          padding: '16px 20px',
          display: 'flex', alignItems: 'center', gap: '14px',
        }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%', background: '#F43F5E', flexShrink: 0,
            boxShadow: '0 0 8px rgba(244,63,94,0.8)',
            animation: 'pulse-ring 2s infinite',
          }}/>
          <span style={{ fontSize: '13px', color: 'var(--text2)' }}>
            <strong style={{ color: '#F43F5E' }}>{stats.p1Count} P1 finding{stats.p1Count !== 1 ? 's' : ''}</strong> require immediate action —
            risk score ≥ 70 or CISA KEV confirmed.
          </span>
          <Link to="/remediation" style={{
            marginLeft: 'auto', fontFamily: 'var(--mono)', fontSize: '10px',
            color: '#F43F5E', whiteSpace: 'nowrap', letterSpacing: '.06em',
          }}>
            Open remediation board →
          </Link>
        </div>
      )}
    </div>
  )
}