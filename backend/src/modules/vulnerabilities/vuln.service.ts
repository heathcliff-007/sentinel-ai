import { PrismaClient } from '@prisma/client'
import { AppError } from '../../middleware/errorHandler'
import { fetchCveFromNvd } from './providers/nvd.provider'
import { fetchKevStatus } from './providers/cisa.provider'

const prisma = new PrismaClient()

export async function listVulnerabilities(search?: string) {
  const vulns = await prisma.vulnerability.findMany({
    where: search
      ? {
          OR: [
            { cveId: { contains: search } },
            { description: { contains: search } },
          ],
        }
      : undefined,
    orderBy: [{ cvssScore: 'desc' }, { published: 'desc' }],
    select: {
      id: true,
      cveId: true,
      severity: true,
      cvssScore: true,
      kevStatus: true,
      published: true,
      lastRefreshed: true,
      dataSource: true,
      description: true,
      sourceUrl: true,
    },
  })
  return vulns
}

export async function getVulnerability(cveId: string) {
  const vuln = await prisma.vulnerability.findUnique({
    where: { cveId },
  })
  if (!vuln) throw new AppError(404, `Vulnerability ${cveId} not found`)
  return {
    ...vuln,
    affectedProducts: JSON.parse(vuln.affectedProducts),
  }
}

export async function refreshCveFromNvd(cveId: string) {
  // Try NVD first
  const nvdData = await fetchCveFromNvd(cveId)
  if (!nvdData) {
    throw new AppError(503, 'NVD lookup unavailable. Ensure NVD_API_KEY is set and NVD is reachable.')
  }

  // Check CISA KEV status
  const kevEntry = await fetchKevStatus(cveId)

  const updated = await prisma.vulnerability.upsert({
    where: { cveId },
    create: {
      cveId: nvdData.cveId,
      description: nvdData.description,
      cvssScore: nvdData.cvssScore,
      cvssVector: nvdData.cvssVector,
      cvssVersion: nvdData.cvssVersion,
      severity: nvdData.severity,
      published: nvdData.published,
      modified: nvdData.modified,
      affectedProducts: JSON.stringify(nvdData.affectedProducts),
      kevStatus: !!kevEntry,
      kevDueDate: kevEntry?.dueDate ?? null,
      kevNotes: kevEntry?.notes ?? null,
      sourceUrl: nvdData.sourceUrl,
      dataSource: 'NVD',
      lastRefreshed: new Date(),
    },
    update: {
      description: nvdData.description,
      cvssScore: nvdData.cvssScore,
      cvssVector: nvdData.cvssVector,
      cvssVersion: nvdData.cvssVersion,
      severity: nvdData.severity,
      modified: nvdData.modified,
      affectedProducts: JSON.stringify(nvdData.affectedProducts),
      kevStatus: !!kevEntry,
      kevDueDate: kevEntry?.dueDate ?? null,
      kevNotes: kevEntry?.notes ?? null,
      dataSource: 'NVD',
      lastRefreshed: new Date(),
    },
  })

  return { ...updated, affectedProducts: JSON.parse(updated.affectedProducts) }
}
