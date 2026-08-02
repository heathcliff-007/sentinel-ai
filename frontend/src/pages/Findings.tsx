import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { findings as findingsApi, type Finding, type FindingStatus } from '../api/client'
import { Badge, Button, EmptyState, ErrorAlert, Select, Spinner } from '../components/ui'

const STATUSES: FindingStatus[] = ['OPEN', 'IN_PROGRESS', 'MITIGATED', 'ACCEPTED_RISK']
const PRIORITIES = ['P1', 'P2', 'P3']

function statusLabel(s: string) {
  return s.replace('_', ' ')
}

function ConfidenceTag({ confidence }: { confidence: string }) {
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: '9px', letterSpacing: '.06em',
      padding: '2px 6px', borderRadius: '3px',
      background: confidence === 'APPROXIMATE' ? 'rgba(245,158,11,.1)' : 'rgba(16,185,129,.1)',
      color: confidence === 'APPROXIMATE' ? '#F59E0B' : '#10B981',
      border: `1px solid ${confidence === 'APPROXIMATE' ? 'rgba(245,158,11,.3)' : 'rgba(16,185,129,.3)'}`,
    }}>
      {confidence === 'APPROXIMATE' ? '⚠ Needs verification' : 'Matched'}
    </span>
  )
}

function StatusSelect({ findingId, currentStatus, onUpdate }: { findingId: string; currentStatus: FindingStatus; onUpdate: (id: string, s: FindingStatus) => void }) {
  const [loading, setLoading] = useState(false)

  const change = async (s: FindingStatus) => {
    setLoading(true)
    try {
      await findingsApi.updateStatus(findingId, s)
      onUpdate(findingId, s)
    } catch { /* noop */ } finally {
      setLoading(false)
    }
  }

  return (
    <select
      value={currentStatus}
      onChange={(e) => change(e.target.value as FindingStatus)}
      disabled={loading}
      style={{
        background: 'var(--surface2)', border: '1px solid var(--border2)',
        color: 'var(--text)', padding: '4px 8px', fontSize: '11px',
        fontFamily: 'var(--mono)', borderRadius: 'var(--radius)', cursor: 'pointer', outline: 'none',
      }}
    >
      {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
    </select>
  )
}

export function Findings() {
  const [list, setList] = useState<Finding[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')

  const load = (p?: string, s?: string, q?: string) => {
    setLoading(true)
    findingsApi
      .list({ priority: p || undefined, status: s || undefined, search: q || undefined })
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const applyFilters = () => {
    setSearch(searchInput)
    load(filterPriority, filterStatus, searchInput)
  }

  const clearFilters = () => {
    setFilterPriority(''); setFilterStatus(''); setSearch(''); setSearchInput('')
    load()
  }

  const onStatusUpdate = (id: string, s: FindingStatus) => {
    setList((prev) => prev.map((f) => f.id === id ? { ...f, status: s } : f))
  }

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--accent)', letterSpacing: '.2em', marginBottom: '8px' }}>
          — FINDINGS
        </div>
        <h1 style={{ fontWeight: 800, fontSize: '28px', letterSpacing: '-.02em' }}>Findings</h1>
        <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
          Vulnerability-to-asset matches. All matches marked <strong style={{ color: '#F59E0B' }}>Approximate</strong> require analyst verification before remediation.
        </p>
      </div>

      {/* Filters */}
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
        padding: '16px 20px', marginBottom: '20px',
        display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end',
      }}>
        <div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: 'var(--muted)', marginBottom: '6px', letterSpacing: '.1em' }}>PRIORITY</div>
          <Select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} style={{ width: '120px', padding: '8px 10px', fontSize: '12px' }}>
            <option value="">All</option>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </Select>
        </div>
        <div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: 'var(--muted)', marginBottom: '6px', letterSpacing: '.1em' }}>STATUS</div>
          <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ width: '150px', padding: '8px 10px', fontSize: '12px' }}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </Select>
        </div>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: 'var(--muted)', marginBottom: '6px', letterSpacing: '.1em' }}>SEARCH</div>
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            placeholder="CVE ID, asset name, product..."
            style={{
              background: 'var(--surface2)', border: '1px solid var(--border2)', color: 'var(--text)',
              padding: '8px 12px', fontFamily: 'var(--sans)', fontSize: '13px',
              borderRadius: 'var(--radius)', outline: 'none', width: '100%',
            }}
          />
        </div>
        <Button onClick={applyFilters} size="sm">Apply</Button>
        <Button variant="ghost" size="sm" onClick={clearFilters}>Clear</Button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}><Spinner size={28} /></div>
      ) : error ? (
        <ErrorAlert message={error} />
      ) : list.length === 0 ? (
        <EmptyState icon="◉" title="No findings" message="Add assets with known software versions to generate findings." />
      ) : (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
            {list.length} finding{list.length !== 1 ? 's' : ''}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: 'var(--surface2)' }}>
                  {['CVE ID', 'Asset', 'Severity', 'CVSS', 'KEV', 'Risk', 'Priority', 'Match', 'Status', ''].map((h) => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontFamily: 'var(--mono)', fontSize: '9px', letterSpacing: '.1em', color: 'var(--muted)', fontWeight: 700, borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((f) => (
                  <tr key={f.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <a href={f.vulnerability.sourceUrl} target="_blank" rel="noopener noreferrer"
                        style={{ fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--accent)', fontWeight: 700 }}>
                        {f.vulnerability.cveId}
                      </a>
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', color: '#9AACBC' }}>{f.asset.name}</td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <Badge type="severity" value={f.vulnerability.severity}>{f.vulnerability.severity}</Badge>
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--muted)' }}>
                      {f.vulnerability.cvssScore ?? '—'}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {f.vulnerability.kevStatus && (
                        <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', background: 'rgba(239,68,68,.15)', color: '#EF4444', border: '1px solid rgba(239,68,68,.3)', padding: '2px 6px', borderRadius: '3px' }}>
                          KEV
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--mono)', fontSize: '13px', fontWeight: 700 }}>
                      {Math.round(f.riskScore)}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <Badge type="priority" value={f.priority}>{f.priority}</Badge>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <ConfidenceTag confidence={f.matchConfidence} />
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <StatusSelect findingId={f.id} currentStatus={f.status} onUpdate={onStatusUpdate} />
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <Link to={`/findings/${f.id}`} style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--accent)' }}>
                        Detail →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
