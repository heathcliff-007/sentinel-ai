/**
 * NVD CVE 2.0 API provider.
 * Documentation: https://nvd.nist.gov/developers/vulnerabilities
 *
 * Rate limits:
 *   - Without API key: 5 requests / 30 seconds
 *   - With API key:    50 requests / 30 seconds
 *
 * Register for a free key at: https://nvd.nist.gov/developers/request-an-api-key
 */

import { env } from '../../../config/env'

const NVD_BASE = 'https://services.nvd.nist.gov/rest/json/cves/2.0'

export interface NvdCveResult {
  cveId: string
  description: string
  cvssScore: number | null
  cvssVector: string | null
  cvssVersion: string | null
  severity: string
  published: Date
  modified: Date
  affectedProducts: Array<{ vendor: string; product: string; versionRange: string }>
  sourceUrl: string
}

export async function fetchCveFromNvd(cveId: string): Promise<NvdCveResult | null> {
  if (!env.NVD_API_KEY) return null

  const url = `${NVD_BASE}?cveId=${encodeURIComponent(cveId)}`
  const headers: Record<string, string> = {
    'Accept': 'application/json',
  }
  if (env.NVD_API_KEY) {
    headers['apiKey'] = env.NVD_API_KEY
  }

  try {
    const res = await fetch(url, { headers })
    if (!res.ok) return null

    const data = (await res.json()) as NvdApiResponse
    const item = data.vulnerabilities?.[0]?.cve
    if (!item) return null

    return parseNvdItem(item)
  } catch {
    return null
  }
}

function parseNvdItem(item: NvdCveItem): NvdCveResult {
  const desc =
    item.descriptions.find((d) => d.lang === 'en')?.value ?? 'No description available'

  // Prefer CVSS v3.1 > v3.0 > v2
  const cvss31 = item.metrics?.cvssMetricV31?.[0]
  const cvss30 = item.metrics?.cvssMetricV30?.[0]
  const cvss2 = item.metrics?.cvssMetricV2?.[0]

  let cvssScore: number | null = null
  let cvssVector: string | null = null
  let cvssVersion: string | null = null
  let severity = 'UNKNOWN'

  if (cvss31) {
    cvssScore = cvss31.cvssData.baseScore
    cvssVector = cvss31.cvssData.vectorString
    cvssVersion = '3.1'
    severity = cvss31.cvssData.baseSeverity
  } else if (cvss30) {
    cvssScore = cvss30.cvssData.baseScore
    cvssVector = cvss30.cvssData.vectorString
    cvssVersion = '3.0'
    severity = cvss30.cvssData.baseSeverity
  } else if (cvss2) {
    cvssScore = cvss2.cvssData.baseScore
    cvssVector = cvss2.cvssData.vectorString
    cvssVersion = '2.0'
    severity = cvss2.baseSeverity ?? 'UNKNOWN'
  }

  const affectedProducts =
    item.configurations?.flatMap((cfg) =>
      cfg.nodes?.flatMap((node) =>
        (node.cpeMatch ?? []).map((cpe) => ({
          vendor: extractCpeField(cpe.criteria, 3),
          product: extractCpeField(cpe.criteria, 4),
          versionRange: buildVersionRange(cpe),
        })),
      ) ?? [],
    ) ?? []

  return {
    cveId: item.id,
    description: desc,
    cvssScore,
    cvssVector,
    cvssVersion,
    severity: severity.toUpperCase(),
    published: new Date(item.published),
    modified: new Date(item.lastModified),
    affectedProducts,
    sourceUrl: `https://nvd.nist.gov/vuln/detail/${item.id}`,
  }
}

function extractCpeField(cpe: string, index: number): string {
  return cpe.split(':')[index] ?? 'unknown'
}

function buildVersionRange(cpe: { versionStartIncluding?: string; versionEndExcluding?: string; versionEndIncluding?: string }): string {
  const parts: string[] = []
  if (cpe.versionStartIncluding) parts.push(`>=${cpe.versionStartIncluding}`)
  if (cpe.versionEndExcluding) parts.push(`<${cpe.versionEndExcluding}`)
  if (cpe.versionEndIncluding) parts.push(`<=${cpe.versionEndIncluding}`)
  return parts.join(',') || 'see source'
}

// ── NVD API type definitions ─────────────────────────────────────────────────

interface NvdApiResponse {
  vulnerabilities?: Array<{ cve: NvdCveItem }>
}

interface NvdCveItem {
  id: string
  published: string
  lastModified: string
  descriptions: Array<{ lang: string; value: string }>
  metrics?: {
    cvssMetricV31?: Array<{ cvssData: { baseScore: number; vectorString: string; baseSeverity: string } }>
    cvssMetricV30?: Array<{ cvssData: { baseScore: number; vectorString: string; baseSeverity: string } }>
    cvssMetricV2?: Array<{ cvssData: { baseScore: number; vectorString: string }; baseSeverity?: string }>
  }
  configurations?: Array<{
    nodes?: Array<{
      cpeMatch?: Array<{
        criteria: string
        versionStartIncluding?: string
        versionEndExcluding?: string
        versionEndIncluding?: string
      }>
    }>
  }>
}
