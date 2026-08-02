import { PrismaClient } from '@prisma/client'
import { AppError } from '../../middleware/errorHandler'
import { parseAssetCsv } from '../../utils/csv'
import { matchAndScoreAsset } from '../findings/findings.service'
import type { CreateAssetInput, UpdateAssetInput } from './assets.schema'

const prisma = new PrismaClient()

function parseProducts(raw: string) {
  try {
    return JSON.parse(raw) as Array<{ name: string; version: string }>
  } catch {
    return []
  }
}

function assetWithProducts(asset: ReturnType<typeof mapAsset>) {
  return asset
}

function mapAsset(raw: { id: string; userId: string; name: string; owner: string; environment: string; criticality: string; internetExposed: boolean; os: string | null; products: string; createdAt: Date; updatedAt: Date }) {
  return {
    ...raw,
    products: parseProducts(raw.products),
  }
}

export async function listAssets(userId: string) {
  const assets = await prisma.asset.findMany({
    where: { userId },
    orderBy: [{ criticality: 'desc' }, { name: 'asc' }],
    include: {
      _count: { select: { findings: true } },
    },
  })
  return assets.map((a) => ({ ...mapAsset(a), findingCount: a._count.findings }))
}

export async function getAsset(userId: string, assetId: string) {
  const asset = await prisma.asset.findFirst({
    where: { id: assetId, userId },
    include: {
      findings: {
        include: { vulnerability: true },
        orderBy: { riskScore: 'desc' },
      },
    },
  })
  if (!asset) throw new AppError(404, 'Asset not found')
  return {
    ...mapAsset(asset),
    findings: asset.findings.map((f) => ({
      ...f,
      calculationBreakdown: JSON.parse(f.calculationBreakdown),
      vulnerability: {
        ...f.vulnerability,
        affectedProducts: JSON.parse(f.vulnerability.affectedProducts),
      },
    })),
  }
}

export async function createAsset(userId: string, input: CreateAssetInput) {
  const asset = await prisma.asset.create({
    data: {
      userId,
      name: input.name,
      owner: input.owner,
      environment: input.environment,
      criticality: input.criticality,
      internetExposed: input.internetExposed,
      os: input.os,
      products: JSON.stringify(input.products),
    },
  })
  // Auto-match against known vulnerabilities
  await matchAndScoreAsset(asset.id)
  return mapAsset(asset)
}

export async function updateAsset(userId: string, assetId: string, input: UpdateAssetInput) {
  const existing = await prisma.asset.findFirst({ where: { id: assetId, userId } })
  if (!existing) throw new AppError(404, 'Asset not found')

  const asset = await prisma.asset.update({
    where: { id: assetId },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.owner !== undefined && { owner: input.owner }),
      ...(input.environment !== undefined && { environment: input.environment }),
      ...(input.criticality !== undefined && { criticality: input.criticality }),
      ...(input.internetExposed !== undefined && { internetExposed: input.internetExposed }),
      ...(input.os !== undefined && { os: input.os }),
      ...(input.products !== undefined && { products: JSON.stringify(input.products) }),
    },
  })
  // Re-run matching after update
  await matchAndScoreAsset(assetId)
  return mapAsset(asset)
}

export async function deleteAsset(userId: string, assetId: string) {
  const existing = await prisma.asset.findFirst({ where: { id: assetId, userId } })
  if (!existing) throw new AppError(404, 'Asset not found')
  await prisma.asset.delete({ where: { id: assetId } })
}

export async function importAssetsFromCsv(
  userId: string,
  buffer: Buffer,
): Promise<{ imported: number; skipped: number; errors: Array<{ row: number; issues: string[] }> }> {
  const { rows, errors } = parseAssetCsv(buffer)

  let imported = 0
  const skipped = errors.length

  for (const row of rows) {
    const asset = await prisma.asset.create({
      data: {
        userId,
        name: row.name,
        owner: row.owner,
        environment: row.environment,
        criticality: row.criticality,
        internetExposed: row.internetExposed,
        os: row.os,
        products: JSON.stringify(row.products),
      },
    })
    await matchAndScoreAsset(asset.id)
    imported++
  }

  return { imported, skipped, errors }
}
