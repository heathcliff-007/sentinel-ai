import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { assets as assetsApi, type Asset, type CreateAssetInput, type CsvImportResult } from '../api/client'
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, EmptyState, ErrorAlert, Input, Label, Select, Spinner } from '../components/ui'

const CRITICALITY_COLOUR: Record<string, string> = {
  CRITICAL: '#EF4444', HIGH: '#F59E0B', MEDIUM: '#FCD34D', LOW: '#10B981',
}

const ENVS = ['PRODUCTION', 'STAGING', 'DEVELOPMENT'] as const
const CRITS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const

function AssetCard({ asset, onDelete }: { asset: Asset; onDelete: (id: string) => void }) {
  const [deleting, setDeleting] = useState(false)

  const doDelete = async () => {
    if (!confirm(`Delete asset "${asset.name}"? This will remove all associated findings.`)) return
    setDeleting(true)
    await assetsApi.delete(asset.id).catch(() => null)
    onDelete(asset.id)
  }

  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', padding: '18px 20px',
      borderLeft: `3px solid ${CRITICALITY_COLOUR[asset.criticality] ?? '#6B7280'}`,
      display: 'flex', flexDirection: 'column', gap: '10px',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
        <div>
          <Link to={`/assets`} style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text)', textDecoration: 'none' }}>
            {asset.name}
          </Link>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '3px' }}>
            {asset.owner}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Badge type="severity" value={asset.criticality}>{asset.criticality}</Badge>
          <Badge type="default" value={asset.environment}>{asset.environment}</Badge>
          {asset.internetExposed && <Badge value="EXPOSED" type="severity">EXPOSED</Badge>}
        </div>
      </div>

      {asset.os && (
        <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>{asset.os}</div>
      )}

      {asset.products.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {asset.products.map((p, i) => (
            <span key={i} style={{
              fontFamily: 'var(--mono)', fontSize: '10px', color: '#9AACBC',
              background: 'var(--surface2)', border: '1px solid var(--border)',
              padding: '2px 8px', borderRadius: '3px',
            }}>
              {p.name}:{p.version}
            </span>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '4px', borderTop: '1px solid var(--border)' }}>
        <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: asset.findingCount > 0 ? '#F59E0B' : 'var(--muted)' }}>
          {asset.findingCount} finding{asset.findingCount !== 1 ? 's' : ''}
        </span>
        <Button variant="danger" size="sm" onClick={doDelete} disabled={deleting}>
          {deleting ? 'Deleting…' : 'Delete'}
        </Button>
      </div>
    </div>
  )
}

function AddAssetForm({ onAdd }: { onAdd: (asset: Asset) => void }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<CreateAssetInput>({
    name: '', owner: '', environment: 'PRODUCTION', criticality: 'MEDIUM',
    internetExposed: false, os: '', products: [],
  })
  const [productsRaw, setProductsRaw] = useState('')

  const set = <K extends keyof CreateAssetInput>(k: K, v: CreateAssetInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  const submit = async () => {
    setError('')
    const products = productsRaw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [name, version] = l.split(':')
        return { name: name?.trim() ?? '', version: version?.trim() ?? 'unknown' }
      })
      .filter((p) => p.name)

    setLoading(true)
    try {
      const asset = await assetsApi.create({ ...form, products })
      onAdd(asset)
      setOpen(false)
      setForm({ name: '', owner: '', environment: 'PRODUCTION', criticality: 'MEDIUM', internetExposed: false, os: '', products: [] })
      setProductsRaw('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create asset')
    } finally {
      setLoading(false)
    }
  }

  if (!open) return (
    <Button onClick={() => setOpen(true)}>+ Add Asset</Button>
  )

  return (
    <Card style={{ marginBottom: '24px' }}>
      <CardHeader>
        <CardTitle>Add Asset</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)} style={{ marginLeft: 'auto' }}>Cancel</Button>
      </CardHeader>
      <CardBody>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div><Label>Asset Name *</Label><Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="web-prod-01" /></div>
          <div><Label>Owner / Team *</Label><Input value={form.owner} onChange={(e) => set('owner', e.target.value)} placeholder="Platform Team" /></div>
          <div>
            <Label>Environment</Label>
            <Select value={form.environment} onChange={(e) => set('environment', e.target.value as typeof form.environment)}>
              {ENVS.map((e) => <option key={e}>{e}</option>)}
            </Select>
          </div>
          <div>
            <Label>Criticality</Label>
            <Select value={form.criticality} onChange={(e) => set('criticality', e.target.value as typeof form.criticality)}>
              {CRITS.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </div>
          <div><Label>Operating System</Label><Input value={form.os} onChange={(e) => set('os', e.target.value)} placeholder="Ubuntu 22.04 LTS" /></div>
          <div>
            <Label>Internet Exposed</Label>
            <Select value={form.internetExposed ? 'yes' : 'no'} onChange={(e) => set('internetExposed', e.target.value === 'yes')}>
              <option value="no">No — Internal only</option>
              <option value="yes">Yes — Internet-facing</option>
            </Select>
          </div>
          <div style={{ gridColumn: '1/-1' }}>
            <Label>Products &amp; Versions (one per line, format: name:version)</Label>
            <textarea
              value={productsRaw}
              onChange={(e) => setProductsRaw(e.target.value)}
              placeholder={'apache2:2.4.58\nopenssl:3.0.2\nlog4j:2.17.1'}
              rows={4}
              style={{
                width: '100%', background: 'var(--surface2)', border: '1px solid var(--border2)',
                color: 'var(--text)', padding: '12px 14px', fontFamily: 'var(--mono)',
                fontSize: '12px', borderRadius: 'var(--radius)', outline: 'none', resize: 'vertical',
              }}
            />
          </div>
        </div>
        {error && <div style={{ marginTop: '12px' }}><ErrorAlert message={error} /></div>}
        <div style={{ marginTop: '16px' }}>
          <Button onClick={submit} disabled={loading || !form.name || !form.owner}>
            {loading ? <><Spinner size={14} /> Creating...</> : 'Create Asset'}
          </Button>
        </div>
      </CardBody>
    </Card>
  )
}

export function Assets() {
  const [assetList, setAssetList] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [importResult, setImportResult] = useState<CsvImportResult | null>(null)
  const [importing, setImporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    assetsApi.list()
      .then(setAssetList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)
    setImportResult(null)
    try {
      const result = await assetsApi.importCsv(file)
      setImportResult(result)
      const updated = await assetsApi.list()
      setAssetList(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setImporting(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--accent)', letterSpacing: '.2em', marginBottom: '8px' }}>
            — ASSET INVENTORY
          </div>
          <h1 style={{ fontWeight: 800, fontSize: '28px', letterSpacing: '-.02em' }}>Assets</h1>
          <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
            Only upload and manage systems you are <strong style={{ color: 'var(--text)' }}>authorised to assess</strong>.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <a
            href={assetsApi.templateUrl()}
            style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', letterSpacing: '.08em', border: '1px solid var(--border2)', padding: '8px 14px', borderRadius: 'var(--radius)', textDecoration: 'none' }}
          >
            ↓ CSV Template
          </a>
          <label style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--accent)', letterSpacing: '.08em', border: '1px solid var(--border2)', padding: '8px 14px', borderRadius: 'var(--radius)', cursor: 'pointer' }}>
            {importing ? 'Importing...' : '↑ Import CSV'}
            <input ref={fileRef} type="file" accept=".csv" onChange={handleImport} style={{ display: 'none' }} />
          </label>
        </div>
      </div>

      {importResult && (
        <div style={{ marginBottom: '20px', padding: '14px 18px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '11px' }}>
            <span style={{ color: '#10B981' }}>✓ {importResult.imported} imported</span>
            {importResult.skipped > 0 && <span style={{ color: '#F59E0B', marginLeft: '16px' }}>⚠ {importResult.skipped} skipped</span>}
          </div>
          {importResult.errors.map((e, i) => (
            <div key={i} style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--danger)', marginTop: '4px' }}>
              Row {e.row}: {e.issues.join('; ')}
            </div>
          ))}
        </div>
      )}

      <AddAssetForm onAdd={(a) => setAssetList((prev) => [a, ...prev])} />

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}><Spinner size={28} /></div>
      ) : error ? (
        <ErrorAlert message={error} />
      ) : assetList.length === 0 ? (
        <EmptyState
          icon="◈"
          title="No assets yet"
          message="Add your first asset manually above or import a CSV inventory. Only add systems you are authorised to assess."
        />
      ) : (
        <div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginBottom: '16px', letterSpacing: '.08em' }}>
            {assetList.length} asset{assetList.length !== 1 ? 's' : ''} in inventory
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '14px' }}>
            {assetList.map((a) => (
              <AssetCard key={a.id} asset={a} onDelete={(id) => setAssetList((prev) => prev.filter((x) => x.id !== id))} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
