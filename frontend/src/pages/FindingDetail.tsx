import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { findings as findingsApi, type FindingDetail, type FindingStatus, type ComponentScore } from '../api/client'
import { Badge, Card, CardBody, CardHeader, CardTitle, ErrorAlert, Spinner } from '../components/ui'

function ScoreBar({ component, name }: { component: ComponentScore; name: string }) {
  const colour = component.rawValue >= 75 ? '#EF4444' : component.rawValue >= 50 ? '#F59E0B' : '#10B981'
  return (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <div>
          <span style={{ fontWeight: 600, fontSize: '13px' }}>{name}</span>
          <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginLeft: '8px' }}>
            {(component.weight * 100).toFixed(0)}% weight
          </span>
        </div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '12px', display: 'flex', gap: '8px' }}>
          <span style={{ color: colour, fontWeight: 700 }}>{component.rawValue}/100</span>
          <span style={{ color: 'var(--muted)' }}>→ +{component.weightedValue} pts</span>
        </div>
      </div>
      <div style={{ height: '6px', background: 'var(--border2)', borderRadius: '3px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${component.rawValue}%`, background: colour, borderRadius: '3px', transition: 'width .5s' }} />
      </div>
      <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '4px' }}>{component.label}</div>
    </div>
  )
}

export function FindingDetail() {
  const { id } = useParams<{ id: string }>()
  const [finding, setFinding] = useState<FindingDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    if (!id) return
    findingsApi.get(id)
      .then(setFinding)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id])

  const updateStatus = async (status: FindingStatus) => {
    if (!finding) return
    setUpdating(true)
    try {
      await findingsApi.updateStatus(finding.id, status)
      setFinding((f) => f ? { ...f, status } : f)
    } catch { /* noop */ } finally {
      setUpdating(false)
    }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '80px' }}><Spinner size={32} /></div>
  if (error) return <ErrorAlert message={error} />
  if (!finding) return null

  const breakdown = finding.calculationBreakdown
  // P1 below the usual threshold of 70 can only come from the KEV override rule
  const kevOverride = finding.priority === 'P1' && finding.riskScore < 70 && finding.vulnerability.kevStatus

  const colour = finding.riskScore >= 70 ? '#EF4444' : finding.riskScore >= 40 ? '#F59E0B' : '#10B981'

  return (
    <div>
      {/* Back */}
      <Link to="/findings" style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)', marginBottom: '24px', display: 'inline-block' }}>
        ← Back to Findings
      </Link>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '28px', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--accent)', letterSpacing: '.2em', marginBottom: '8px' }}>
            — FINDING DETAIL
          </div>
          <h1 style={{ fontWeight: 800, fontSize: '26px', letterSpacing: '-.02em' }}>{finding.vulnerability.cveId}</h1>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)', marginTop: '6px' }}>
            {finding.asset.name} &nbsp;&middot;&nbsp; {finding.matchedProduct}:{finding.matchedVersion ?? '?'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Badge type="priority" value={finding.priority}>{finding.priority}</Badge>
          <Badge type="severity" value={finding.vulnerability.severity}>{finding.vulnerability.severity}</Badge>
          {finding.vulnerability.kevStatus && (
            <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', background: 'rgba(239,68,68,.15)', color: '#EF4444', border: '1px solid rgba(239,68,68,.3)', padding: '4px 10px', borderRadius: '3px', fontWeight: 700 }}>
              CISA KEV
            </span>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '20px', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* CVE Description */}
          <Card>
            <CardHeader>
              <CardTitle>Vulnerability Description</CardTitle>
              <a href={finding.vulnerability.sourceUrl} target="_blank" rel="noopener noreferrer"
                style={{ marginLeft: 'auto', fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--accent)' }}>
                NVD source →
              </a>
            </CardHeader>
            <CardBody>
              <p style={{ fontSize: '14px', lineHeight: 1.75, color: '#9AACBC' }}>
                {finding.vulnerability.description}
              </p>
              <div style={{ display: 'flex', gap: '12px', marginTop: '16px', flexWrap: 'wrap' }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
                  CVSS: <span style={{ color: 'var(--text)' }}>{finding.vulnerability.cvssScore ?? 'N/A'}</span>
                </div>
                {finding.vulnerability.kevStatus && (
                  <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#EF4444' }}>
                    CISA KEV: actively exploited in the wild
                  </div>
                )}
                <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
                  Match: <span style={{ color: finding.matchConfidence === 'APPROXIMATE' ? '#F59E0B' : '#10B981' }}>
                    {finding.matchConfidence === 'APPROXIMATE' ? '⚠ Approximate — requires verification' : 'Exact'}
                  </span>
                </div>
              </div>
              {finding.matchConfidence === 'APPROXIMATE' && (
                <div style={{ marginTop: '14px', padding: '12px', background: 'rgba(245,158,11,.06)', border: '1px solid rgba(245,158,11,.2)', borderRadius: 'var(--radius)', fontFamily: 'var(--mono)', fontSize: '11px', color: '#F59E0B', lineHeight: 1.6 }}>
                  ⚠ This match is based on product name matching and may not be accurate. Verify the installed version ({finding.matchedVersion}) against the affected version range in the CVE record before scheduling remediation.
                </div>
              )}
            </CardBody>
          </Card>

          {/* Risk Score Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Risk Score Breakdown</CardTitle>
              <span style={{ marginLeft: 'auto', fontFamily: 'var(--mono)', fontSize: '12px', color: colour, fontWeight: 700 }}>
                {Math.round(finding.riskScore)}/100
              </span>
            </CardHeader>
            <CardBody>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginBottom: '20px', lineHeight: 1.7 }}>
                Score = (CVSS×0.30) + (KEV×0.25) + (Exposure×0.15) + (Criticality×0.15) + (Environment×0.10) + (Age×0.05)
              </div>
              <ScoreBar component={breakdown.cvss} name="CVSS Score" />
              <ScoreBar component={breakdown.kev} name="CISA KEV Status" />
              <ScoreBar component={breakdown.exposure} name="Internet Exposure" />
              <ScoreBar component={breakdown.criticality} name="Asset Criticality" />
              <ScoreBar component={breakdown.environment} name="Environment" />
              <ScoreBar component={breakdown.age} name="Vulnerability Age" />
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '12px' }}>
                <span style={{ color: 'var(--muted)' }}>Final score</span>
                <span style={{ fontWeight: 700, color: colour, fontSize: '18px' }}>{Math.round(finding.riskScore)}</span>
              </div>
              {kevOverride && (
                <div style={{ marginTop: '12px', padding: '10px 14px', background: 'rgba(239,68,68,.06)', border: '1px solid rgba(239,68,68,.2)', borderRadius: 'var(--radius)', fontFamily: 'var(--mono)', fontSize: '10px', color: '#EF4444' }}>
                  P1 assigned via KEV override (CISA confirmed exploitation + score ≥ 40)
                </div>
              )}
            </CardBody>
          </Card>

          {/* Recommendation */}
          <Card>
            <CardHeader><CardTitle>Recommendation</CardTitle></CardHeader>
            <CardBody>
              <p style={{ fontSize: '14px', lineHeight: 1.75, color: '#9AACBC' }}>{finding.recommendation}</p>
            </CardBody>
          </Card>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Status */}
          <Card>
            <CardHeader><CardTitle>Status</CardTitle></CardHeader>
            <CardBody>
              <div style={{ marginBottom: '12px' }}>
                <Badge type="status" value={finding.status}>{finding.status.replace('_', ' ')}</Badge>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(['OPEN', 'IN_PROGRESS', 'MITIGATED', 'ACCEPTED_RISK'] as FindingStatus[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => updateStatus(s)}
                    disabled={finding.status === s || updating}
                    style={{
                      padding: '8px 14px', background: finding.status === s ? 'rgba(232,160,32,.1)' : 'var(--surface2)',
                      border: `1px solid ${finding.status === s ? 'var(--accent)' : 'var(--border)'}`,
                      color: finding.status === s ? 'var(--accent)' : 'var(--muted)',
                      fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '.08em',
                      borderRadius: 'var(--radius)', cursor: finding.status === s ? 'default' : 'pointer',
                    }}
                  >
                    {s.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </CardBody>
          </Card>

          {/* Asset info */}
          <Card>
            <CardHeader><CardTitle>Affected Asset</CardTitle></CardHeader>
            <CardBody style={{ fontSize: '13px' }}>
              {[
                ['Name', finding.asset.name],
                ['Criticality', finding.asset.criticality],
                ['Environment', finding.asset.environment],
                ['Internet Exposed', finding.asset.internetExposed ? 'Yes' : 'No'],
              ].map(([l, v]) => (
                <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>{l}</span>
                  <span style={{ fontWeight: 600 }}>{v}</span>
                </div>
              ))}
            </CardBody>
          </Card>

          {/* Data provenance */}
          <Card>
            <CardHeader><CardTitle>Data Provenance</CardTitle></CardHeader>
            <CardBody style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', lineHeight: 1.8 }}>
              <div>Source: {finding.vulnerability.dataSource}</div>
              <div>Refreshed: {new Date(finding.vulnerability.lastRefreshed).toLocaleDateString()}</div>
              <a href={finding.vulnerability.sourceUrl} target="_blank" rel="noopener noreferrer"
                style={{ color: 'var(--accent)', display: 'block', marginTop: '8px' }}>
                Verify at NVD →
              </a>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
