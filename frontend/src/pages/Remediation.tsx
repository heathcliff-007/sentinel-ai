import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { findings as findingsApi, type Finding, type FindingStatus } from '../api/client'
import { Badge, EmptyState, ErrorAlert, Spinner } from '../components/ui'

const PRIORITY_LABELS: Record<string, { label: string; colour: string; desc: string }> = {
  P1: { label: 'P1 — Immediate', colour: '#EF4444', desc: 'Risk score ≥ 70 or CISA KEV confirmed. Address within 24–72 hours.' },
  P2: { label: 'P2 — Scheduled', colour: '#F59E0B', desc: 'Risk score ≥ 40. Schedule within the next patch cycle.' },
  P3: { label: 'P3 — Backlog', colour: '#10B981', desc: 'Risk score < 40. Address in routine maintenance windows.' },
}

function FindingRow({ finding, onStatusUpdate }: { finding: Finding; onStatusUpdate: (id: string, s: FindingStatus) => void }) {
  const [loading, setLoading] = useState(false)

  const cycle = async () => {
    const next: Record<FindingStatus, FindingStatus> = {
      OPEN: 'IN_PROGRESS', IN_PROGRESS: 'MITIGATED', MITIGATED: 'OPEN', ACCEPTED_RISK: 'OPEN',
    }
    setLoading(true)
    try {
      const s = next[finding.status]
      await findingsApi.updateStatus(finding.id, s)
      onStatusUpdate(finding.id, s)
    } catch { /* noop */ } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      background: 'var(--surface2)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', padding: '16px 18px',
      display: 'flex', gap: '14px', alignItems: 'flex-start',
      opacity: finding.status === 'MITIGATED' ? 0.5 : 1,
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
          <a href={finding.vulnerability.sourceUrl} target="_blank" rel="noopener noreferrer"
            style={{ fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--accent)', fontWeight: 700 }}>
            {finding.vulnerability.cveId}
          </a>
          <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>on</span>
          <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#9AACBC' }}>{finding.asset.name}</span>
          <Badge type="severity" value={finding.vulnerability.severity}>{finding.vulnerability.severity}</Badge>
          {finding.vulnerability.kevStatus && (
            <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', background: 'rgba(239,68,68,.15)', color: '#EF4444', border: '1px solid rgba(239,68,68,.3)', padding: '2px 6px', borderRadius: '3px', fontWeight: 700 }}>
              KEV
            </span>
          )}
          <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
            Score: <strong style={{ color: 'var(--text)' }}>{Math.round(finding.riskScore)}</strong>
          </span>
        </div>
        <p style={{ fontSize: '13px', color: '#9AACBC', lineHeight: 1.6, marginBottom: '10px' }}>
          {finding.recommendation}
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Badge type="status" value={finding.status}>{finding.status.replace('_', ' ')}</Badge>
          {finding.matchConfidence === 'APPROXIMATE' && (
            <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#F59E0B' }}>⚠ Needs verification</span>
          )}
          <Link to={`/findings/${finding.id}`} style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
            Full detail →
          </Link>
        </div>
      </div>
      <button
        onClick={cycle}
        disabled={loading || finding.status === 'MITIGATED'}
        style={{
          padding: '7px 14px', background: 'transparent', border: '1px solid var(--border2)',
          color: finding.status === 'MITIGATED' ? 'var(--muted)' : 'var(--accent)',
          fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '.06em',
          borderRadius: 'var(--radius)', cursor: finding.status === 'MITIGATED' ? 'default' : 'pointer',
          whiteSpace: 'nowrap', flexShrink: 0,
        }}
      >
        {finding.status === 'OPEN' ? 'Mark In Progress' :
         finding.status === 'IN_PROGRESS' ? 'Mark Mitigated' :
         finding.status === 'MITIGATED' ? '✓ Done' : 'Reopen'}
      </button>
    </div>
  )
}

export function Remediation() {
  const [list, setList] = useState<Finding[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showMitigated, setShowMitigated] = useState(false)

  useEffect(() => {
    findingsApi.list()
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const onStatusUpdate = (id: string, s: FindingStatus) => {
    setList((prev) => prev.map((f) => f.id === id ? { ...f, status: s } : f))
  }

  const visible = list.filter((f) => showMitigated || f.status !== 'MITIGATED')

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '32px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--accent)', letterSpacing: '.2em', marginBottom: '8px' }}>
            — REMEDIATION
          </div>
          <h1 style={{ fontWeight: 800, fontSize: '28px', letterSpacing: '-.02em' }}>Remediation Board</h1>
          <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
            Ordered by priority. Verify approximate matches before scheduling remediation.
          </p>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)', cursor: 'pointer' }}>
          <input type="checkbox" checked={showMitigated} onChange={(e) => setShowMitigated(e.target.checked)} />
          Show mitigated
        </label>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}><Spinner size={28} /></div>
      ) : error ? (
        <ErrorAlert message={error} />
      ) : list.length === 0 ? (
        <EmptyState icon="◎" title="No findings" message="Add assets to generate findings and populate the remediation board." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {(['P1', 'P2', 'P3'] as const).map((p) => {
            const group = visible.filter((f) => f.priority === p)
            if (group.length === 0) return null
            const meta = PRIORITY_LABELS[p]!
            return (
              <div key={p}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', paddingBottom: '12px', borderBottom: `1px solid ${meta.colour}30` }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '13px', fontWeight: 700, color: meta.colour }}>{meta.label}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>{group.length} finding{group.length !== 1 ? 's' : ''}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginLeft: 'auto' }}>{meta.desc}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {group.map((f) => (
                    <FindingRow key={f.id} finding={f} onStatusUpdate={onStatusUpdate} />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
