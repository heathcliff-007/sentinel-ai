import { z } from 'zod'

const productSchema = z.object({
  name: z.string().min(1).max(120),
  version: z.string().min(1).max(50),
})

export const createAssetSchema = z.object({
  name: z.string().min(1, 'Asset name is required').max(120),
  owner: z.string().min(1, 'Owner is required').max(120),
  environment: z.enum(['PRODUCTION', 'STAGING', 'DEVELOPMENT']),
  criticality: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  internetExposed: z.boolean(),
  os: z.string().max(200).optional(),
  products: z.array(productSchema).max(50).default([]),
})

export const updateAssetSchema = createAssetSchema.partial()

export const assetIdSchema = z.object({ id: z.string().cuid() })

export type CreateAssetInput = z.infer<typeof createAssetSchema>
export type UpdateAssetInput = z.infer<typeof updateAssetSchema>
