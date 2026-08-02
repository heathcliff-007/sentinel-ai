const BASE = import.meta.env.VITE_API_URL ?? '/api'

function getToken(): string | null {
  return localStorage.getItem('sentinel_token')
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> ?? {}),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${BASE}${path}`, { ...init, headers })

  if (res.status === 401) {
    localStorage.removeItem('sentinel_token')
    window.location.href = '/login'
    throw new Error('Session expired')
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as { error?: string }).error ?? `Request failed: ${res.status}`)
  }

  return data as T
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export const auth = {
  register: (body: { email: string; password: string; name: string }) =>
    request<{ token: string; user: User }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request<User>('/auth/me'),
}

// ── Assets ────────────────────────────────────────────────────────────────────
export const assets = {
  list: () => request<Asset[]>('/assets'),
  get: (id: string) => request<AssetDetail>(`/assets/${id}`),
  create: (body: CreateAssetInput) => request<Asset>('/assets', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: Partial<CreateAssetInput>) =>
    request<Asset>(`/assets/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (id: string) => request<void>(`/assets/${id}`, { method: 'DELETE' }),
  importCsv: (file: File) => {
    const token = getToken()
    const form = new FormData()
    form.append('file', file)
    return fetch(`${BASE}/assets/import`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    }).then((r) => r.json() as Promise<CsvImportResult>)
  },
  templateUrl: () => `${BASE}/assets/template.csv`,
}

// ── Vulnerabilities ───────────────────────────────────────────────────────────
export const vulnerabilities = {
  list: (search?: string) => request<VulnSummary[]>(`/vulnerabilities${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  get: (cveId: string) => request<Vulnerability>(`/vulnerabilities/${encodeURIComponent(cveId)}`),
}

// ── Findings ──────────────────────────────────────────────────────────────────
export const findings = {
  dashboard: () => request<DashboardStats>('/findings/dashboard'),
  list: (filters?: { priority?: string; status?: string; search?: string }) => {
    const params = new URLSearchParams()
    if (filters?.priority) params.set('priority', filters.priority)
    if (filters?.status) params.set('status', filters.status)
    if (filters?.search) params.set('search', filters.search)
    return request<Finding[]>(`/findings${params.toString() ? `?${params}` : ''}`)
  },
  get: (id: string) => request<FindingDetail>(`/findings/${id}`),
  updateStatus: (id: string, status: FindingStatus) =>
    request<Finding>(`/findings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
}

// ── Reports ───────────────────────────────────────────────────────────────────
export const reports = {
  htmlUrl: () => {
    const token = getToken()
    return `${BASE}/reports/html${token ? `?token=${token}` : ''}`
  },
  openHtml: () => {
    const token = getToken()
    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    fetch(`${BASE}/reports/html`, { headers })
      .then((r) => r.text())
      .then((html) => {
        const blob = new Blob([html], { type: 'text/html' })
        const url = URL.createObjectURL(blob)
        window.open(url, '_blank')
      })
  },
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  name: string
  createdAt: string
}

export interface Product { name: string; version: string }

export interface Asset {
  id: string
  name: string
  owner: string
  environment: 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT'
  criticality: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  internetExposed: boolean
  os?: string
  products: Product[]
  findingCount: number
  createdAt: string
}

export interface AssetDetail extends Omit<Asset, 'findingCount'> {
  findings: Finding[]
}

export interface CreateAssetInput {
  name: string
  owner: string
  environment: 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT'
  criticality: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  internetExposed: boolean
  os?: string
  products: Product[]
}

export interface CsvImportResult {
  imported: number
  skipped: number
  errors: Array<{ row: number; issues: string[] }>
}

export interface VulnSummary {
  id: string
  cveId: string
  severity: string
  cvssScore: number | null
  kevStatus: boolean
  published: string
  lastRefreshed: string
  dataSource: string
  description: string
  sourceUrl: string
}

export interface Vulnerability extends VulnSummary {
  cvssVector: string | null
  cvssVersion: string | null
  modified: string
  affectedProducts: Array<{ vendor: string; product: string; versionRange: string }>
  kevDueDate: string | null
  kevNotes: string | null
}

export type FindingStatus = 'OPEN' | 'IN_PROGRESS' | 'MITIGATED' | 'ACCEPTED_RISK'

export interface Finding {
  id: string
  assetId: string
  asset: Pick<Asset, 'id' | 'name' | 'environment' | 'criticality' | 'internetExposed'>
  vulnerabilityId: string
  vulnerability: Pick<VulnSummary, 'id' | 'cveId' | 'severity' | 'cvssScore' | 'kevStatus' | 'description' | 'sourceUrl' | 'lastRefreshed' | 'dataSource'>
  riskScore: number
  priority: 'P1' | 'P2' | 'P3'
  matchConfidence: 'EXACT' | 'APPROXIMATE'
  matchedProduct: string
  matchedVersion: string | null
  status: FindingStatus
  recommendation: string
  calculationBreakdown: CalculationBreakdown
  createdAt: string
  updatedAt: string
}

export interface FindingDetail extends Finding {
  asset: AssetDetail
  vulnerability: Vulnerability
}

export interface ComponentScore {
  rawValue: number
  weight: number
  weightedValue: number
  label: string
}

export interface CalculationBreakdown {
  cvss: ComponentScore
  kev: ComponentScore
  exposure: ComponentScore
  criticality: ComponentScore
  environment: ComponentScore
  age: ComponentScore
}

export interface DashboardStats {
  totalAssets: number
  totalFindings: number
  openFindings: number
  p1Count: number
  kevCount: number
  postureScore: number
  severityCounts: Record<string, number>
  envCounts: Record<string, number>
  statusCounts: Record<string, number>
  riskByAsset: Array<{ name: string; score: number }>
}
