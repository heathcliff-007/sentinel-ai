import { PrismaClient } from '@prisma/client'
import { AppError } from '../../middleware/errorHandler'
import { calculateRiskScore } from './risk.engine'

const prisma = new PrismaClient()

type FindingStatus = 'OPEN' | 'IN_PROGRESS' | 'MITIGATED' | 'ACCEPTED_RISK'

function normalise(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function productNameMatches(assetProduct: string, vulnProduct: string): boolean {
  const a = normalise(assetProduct)
  const v = normalise(vulnProduct)
  return a === v || a.includes(v) || v.includes(a)
}

/**
 * Match an asset's products against all known vulnerabilities and create/update
 * finding records. Conservative matching: any ambiguous match is marked APPROXIMATE
 * and requires analyst verification.
 */
export async function matchAndScoreAsset(assetId: string): Promise<void> {
  const asset = await prisma.asset.findUnique({ where: { id: assetId } })
  if (!asset) return

  const assetProducts = JSON.parse(asset.products) as Array<{ name: string; version: string }>
  if (assetProducts.length === 0) return

  const vulns = await prisma.vulnerability.findMany()

  for (const vuln of vulns) {
    const affected = JSON.parse(vuln.affectedProducts) as Array<{
      vendor: string
      product: string
      versionRange: string
    }>

    for (const ap of affected) {
      const matchingAssetProduct = assetProducts.find((p) => productNameMatches(p.name, ap.product))
      if (!matchingAssetProduct) continue

      // Conservative: treat all version matches as APPROXIMATE unless exact
      // A full version range parser is out of scope here — mark for analyst verification
      const matchConfidence = 'APPROXIMATE'

      const riskCalc = calculateRiskScore({
        cvssScore: vuln.cvssScore ?? 5.0,
        kevStatus: vuln.kevStatus,
        internetExposed: asset.internetExposed,
        criticality: asset.criticality as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
        environment: asset.environment as 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT',
        publishedDate: vuln.published,
      })

      const recommendation = buildRecommendation(vuln.cveId, vuln.kevStatus, vuln.severity, matchingAssetProduct.name)

      await prisma.finding.upsert({
        where: { assetId_vulnerabilityId: { assetId, vulnerabilityId: vuln.id } },
        update: {
          riskScore: riskCalc.score,
          priority: riskCalc.priority,
          matchConfidence,
          matchedProduct: matchingAssetProduct.name,
          matchedVersion: matchingAssetProduct.version,
          calculationBreakdown: JSON.stringify(riskCalc.breakdown),
        },
        create: {
          assetId,
          vulnerabilityId: vuln.id,
          riskScore: riskCalc.score,
          priority: riskCalc.priority,
          matchConfidence,
          matchedProduct: matchingAssetProduct.name,
          matchedVersion: matchingAssetProduct.version,
          status: 'OPEN',
          recommendation,
          calculationBreakdown: JSON.stringify(riskCalc.breakdown),
        },
      })
    }
  }
}

function buildRecommendation(cveId: string, kevStatus: boolean, severity: string, product: string): string {
  const urgency = kevStatus ? 'immediately (CISA KEV: actively exploited)' : severity === 'CRITICAL' ? 'as a priority' : 'as scheduled'
  return `Apply the vendor patch for ${cveId} on all systems running ${product} ${urgency}. ` +
    `Verify the match and affected version range before scheduling remediation. ` +
    `See ${`https://nvd.nist.gov/vuln/detail/${cveId}`} for full details.`
}

export async function listFindings(userId: string, filters?: {
  priority?: string
  status?: string
  search?: string
}) {
  const userAssets = await prisma.asset.findMany({
    where: { userId },
    select: { id: true },
  })
  const assetIds = userAssets.map((a) => a.id)

  const findings = await prisma.finding.findMany({
    where: {
      assetId: { in: assetIds },
      ...(filters?.priority ? { priority: filters.priority } : {}),
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.search
        ? {
            OR: [
              { vulnerability: { cveId: { contains: filters.search } } },
              { asset: { name: { contains: filters.search } } },
              { matchedProduct: { contains: filters.search } },
            ],
          }
        : {}),
    },
    include: {
      asset: { select: { id: true, name: true, environment: true, criticality: true, internetExposed: true } },
      vulnerability: {
        select: {
          id: true, cveId: true, severity: true, cvssScore: true,
          kevStatus: true, kevDueDate: true, description: true, sourceUrl: true,
          lastRefreshed: true, dataSource: true,
        },
      },
    },
    orderBy: [{ priority: 'asc' }, { riskScore: 'desc' }],
  })

  return findings.map((f) => ({
    ...f,
    calculationBreakdown: JSON.parse(f.calculationBreakdown),
  }))
}

export async function getFinding(userId: string, findingId: string) {
  const finding = await prisma.finding.findUnique({
    where: { id: findingId },
    include: {
      asset: true,
      vulnerability: true,
    },
  })

  if (!finding) throw new AppError(404, 'Finding not found')

  // Verify ownership via asset
  const asset = await prisma.asset.findFirst({ where: { id: finding.assetId, userId } })
  if (!asset) throw new AppError(404, 'Finding not found')

  return {
    ...finding,
    asset: { ...finding.asset, products: JSON.parse(finding.asset.products) },
    vulnerability: {
      ...finding.vulnerability,
      affectedProducts: JSON.parse(finding.vulnerability.affectedProducts),
    },
    calculationBreakdown: JSON.parse(finding.calculationBreakdown),
  }
}

export async function updateFindingStatus(
  userId: string,
  findingId: string,
  status: FindingStatus,
) {
  const finding = await prisma.finding.findUnique({ where: { id: findingId }, include: { asset: true } })
  if (!finding) throw new AppError(404, 'Finding not found')

  const asset = await prisma.asset.findFirst({ where: { id: finding.assetId, userId } })
  if (!asset) throw new AppError(404, 'Finding not found')

  return prisma.finding.update({
    where: { id: findingId },
    data: { status },
  })
}

export async function getDashboardStats(userId: string) {
  const userAssets = await prisma.asset.findMany({ where: { userId } })
  const assetIds = userAssets.map((a) => a.id)

  const [findings, p1Count, kevCount] = await Promise.all([
    prisma.finding.findMany({
      where: { assetId: { in: assetIds } },
      include: {
        vulnerability: { select: { severity: true, kevStatus: true } },
        asset: { select: { environment: true, criticality: true } },
      },
    }),
    prisma.finding.count({ where: { assetId: { in: assetIds }, priority: 'P1', status: { not: 'MITIGATED' } } }),
    prisma.finding.count({ where: { assetId: { in: assetIds }, vulnerability: { kevStatus: true }, status: { not: 'MITIGATED' } } }),
  ])

  const openFindings = findings.filter((f) => f.status !== 'MITIGATED' && f.status !== 'ACCEPTED_RISK')
  const postureScore = openFindings.length === 0
    ? 100
    : Math.max(0, 100 - Math.round((openFindings.reduce((sum, f) => sum + f.riskScore, 0) / openFindings.length)))

  const severityCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 }
  for (const f of openFindings) {
    const sev = f.vulnerability.severity as keyof typeof severityCounts
    if (sev in severityCounts) severityCounts[sev]++
  }

  const envCounts: Record<string, number> = {}
  for (const f of openFindings) {
    const env = f.asset.environment
    envCounts[env] = (envCounts[env] ?? 0) + 1
  }

  const statusCounts = { OPEN: 0, IN_PROGRESS: 0, MITIGATED: 0, ACCEPTED_RISK: 0 }
  for (const f of findings) {
    const s = f.status as keyof typeof statusCounts
    if (s in statusCounts) statusCounts[s]++
  }

  // Risk by asset (top 10)
  const riskByAsset: Record<string, { name: string; score: number }> = {}
  for (const f of openFindings) {
    const assetId = f.assetId
    const asset = userAssets.find((a) => a.id === assetId)
    if (!asset) continue
    if (!riskByAsset[assetId]) riskByAsset[assetId] = { name: asset.name, score: 0 }
    riskByAsset[assetId]!.score = Math.max(riskByAsset[assetId]!.score, f.riskScore)
  }

  return {
    totalAssets: userAssets.length,
    totalFindings: findings.length,
    openFindings: openFindings.length,
    p1Count,
    kevCount,
    postureScore,
    severityCounts,
    envCounts,
    statusCounts,
    riskByAsset: Object.values(riskByAsset)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10),
  }
}
