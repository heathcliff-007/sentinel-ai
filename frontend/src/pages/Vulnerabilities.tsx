import { useEffect, useState } from 'react'
import { vulnerabilities as vulnApi, type VulnSummary } from '../api/client'
import { Badge, EmptyState, ErrorAlert, Spinner } from '../components/ui'

export function Vulnerabilities() {
  const [list, setList] = useState<VulnSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [refreshing, setRefreshing] = useState<string | null>(null)

  const load = (q?: string) => {
    setLoading(true)
    vulnApi.list(q)
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const doSearch = () => { setSearch(searchInput); load(searchInput) }

  const refresh = async (cveId: string) => {
    setRefreshing(cveId)
    try {
      const updated = await vulnApi.get(cveId)
      setList((prev) => prev.map((v) => v.cveId === cveId ? { ...v, lastRefreshed: updated.lastRefreshed, dataSource: updated.dataSource } : v))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Refresh failed — ensure NVD_API_KEY is configured.')
    } finally {
      setRefreshing(null)
    }
  }

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--accent)', letterSpacing: '.2em', marginBottom: '8px' }}>
          — CVE LIBRARY
        </div>
        <h1 style={{ fontWeight: 800, fontSize: '28px', letterSpacing: '-.02em' }}>Vulnerability Library</h1>
        <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
          CVE records sourced from NVD and CISA KEV. Demo data is seeded; refresh individual records with your NVD API key.
        </p>
      </div>

      {/* Search */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && doSearch()}
          placeholder="Search CVE ID or keyword..."
          style={{
            flex: 1, background: 'var(--surface)', border: '1px solid var(--border2)', color: 'var(--text)',
            padding: '11px 14px', fontFamily: 'var(--sans)', fontSize: '13px',
            borderRadius: 'var(--radius)', outline: 'none',
          }}
        />
        <button onClick={doSearch} style={{ padding: '11px 20px', background: 'var(--accent)', color: '#08090D', fontWeight: 700, border: 'none', borderRadius: 'var(--radius)', cursor: 'pointer', fontFamily: 'var(--sans)', fontSize: '13px' }}>
          Search
        </button>
        {search && (
          <button onClick={() => { setSearchInput(''); setSearch(''); load() }}
            style={{ padding: '11px 16px', background: 'transparent', border: '1px solid var(--border2)', color: 'var(--muted)', borderRadius: 'var(--radius)', cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: '11px' }}>
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}><Spinner size={28} /></div>
      ) : error ? (
        <ErrorAlert message={error} />
      ) : list.length === 0 ? (
        <EmptyState icon="◇" title="No CVEs found" message="Try a different search term." />
      ) : (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
            {list.length} record{list.length !== 1 ? 's' : ''}{search ? ` matching "${search}"` : ''}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: 'var(--surface2)' }}>
                  {['CVE ID', 'Severity', 'CVSS', 'KEV', 'Published', 'Source', 'Last Refreshed', ''].map((h) => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontFamily: 'var(--mono)', fontSize: '9px', letterSpacing: '.1em', color: 'var(--muted)', fontWeight: 700, borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((v) => (
                  <tr key={v.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <a href={v.sourceUrl} target="_blank" rel="noopener noreferrer"
                        style={{ fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--accent)', fontWeight: 700 }}>
                        {v.cveId}
                      </a>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <Badge type="severity" value={v.severity}>{v.severity}</Badge>
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--muted)' }}>
                      {v.cvssScore ?? '—'}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {v.kevStatus && (
                        <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', background: 'rgba(239,68,68,.15)', color: '#EF4444', border: '1px solid rgba(239,68,68,.3)', padding: '2px 6px', borderRadius: '3px' }}>
                          KEV
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                      {new Date(v.published).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--mono)', fontSize: '10px', color: v.dataSource === 'NVD' ? '#10B981' : 'var(--muted)' }}>
                      {v.dataSource}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                      {new Date(v.lastRefreshed).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <button
                        onClick={() => refresh(v.cveId)}
                        disabled={refreshing === v.cveId}
                        style={{ fontFamily: 'var(--mono)', fontSize: '9px', letterSpacing: '.06em', padding: '4px 10px', background: 'transparent', border: '1px solid var(--border2)', color: 'var(--muted)', borderRadius: '3px', cursor: 'pointer' }}
                      >
                        {refreshing === v.cveId ? '...' : '↻ Refresh'}
                      </button>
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
