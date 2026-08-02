/**
 * CISA Known Exploited Vulnerabilities (KEV) catalogue provider.
 * Source: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
 * JSON feed: https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json
 *
 * The KEV catalogue is updated by CISA when vulnerabilities are confirmed
 * to be actively exploited in the wild. Presence in KEV is a strong signal
 * that a vulnerability should be treated as P1 regardless of CVSS score alone.
 */

const KEV_FEED_URL = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'

export interface KevEntry {
  cveId: string
  dueDate: Date | null
  notes: string
}

let kevCache: Map<string, KevEntry> | null = null
let kevCacheTime: number = 0
const KEV_CACHE_TTL = 6 * 60 * 60 * 1000 // 6 hours

export async function fetchKevStatus(cveId: string): Promise<KevEntry | null> {
  const catalogue = await getKevCatalogue()
  return catalogue.get(cveId) ?? null
}

export async function getKevCatalogue(): Promise<Map<string, KevEntry>> {
  if (kevCache && Date.now() - kevCacheTime < KEV_CACHE_TTL) {
    return kevCache
  }

  try {
    const res = await fetch(KEV_FEED_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    })

    if (!res.ok) throw new Error(`CISA KEV returned ${res.status}`)

    const data = (await res.json()) as CisaKevResponse
    const map = new Map<string, KevEntry>()

    for (const entry of data.vulnerabilities ?? []) {
      map.set(entry.cveID, {
        cveId: entry.cveID,
        dueDate: entry.dueDate ? new Date(entry.dueDate) : null,
        notes: entry.notes ?? '',
      })
    }

    kevCache = map
    kevCacheTime = Date.now()
    return map
  } catch {
    // Network unavailable — return empty map rather than failing
    return kevCache ?? new Map()
  }
}

interface CisaKevResponse {
  vulnerabilities?: Array<{
    cveID: string
    dueDate?: string
    notes?: string
  }>
}
