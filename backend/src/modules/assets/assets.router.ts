import { Router } from 'express'
import multer from 'multer'
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { logAudit } from '../../utils/audit'
import { createAssetSchema, updateAssetSchema, assetIdSchema } from './assets.schema'
import {
  listAssets,
  getAsset,
  createAsset,
  updateAsset,
  deleteAsset,
  importAssetsFromCsv,
} from './assets.service'

export const assetsRouter = Router()
assetsRouter.use(requireAuth)

// 2 MB limit, CSV only
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true)
    } else {
      cb(new Error('Only CSV files are accepted'))
    }
  },
})

assetsRouter.get('/', async (req, res, next) => {
  try {
    const assets = await listAssets((req as AuthenticatedRequest).userId)
    res.json(assets)
  } catch (err) {
    next(err)
  }
})

assetsRouter.get('/:id', validate(assetIdSchema, 'params'), async (req, res, next) => {
  try {
    const asset = await getAsset((req as AuthenticatedRequest).userId, req.params.id)
    res.json(asset)
  } catch (err) {
    next(err)
  }
})

assetsRouter.post('/', validate(createAssetSchema), async (req, res, next) => {
  try {
    const userId = (req as AuthenticatedRequest).userId
    const asset = await createAsset(userId, req.body)
    await logAudit(userId, 'ASSET_CREATED', `Asset: ${asset.name}`, req)
    res.status(201).json(asset)
  } catch (err) {
    next(err)
  }
})

assetsRouter.patch('/:id', validate(assetIdSchema, 'params'), validate(updateAssetSchema), async (req, res, next) => {
  try {
    const asset = await updateAsset((req as AuthenticatedRequest).userId, req.params.id, req.body)
    res.json(asset)
  } catch (err) {
    next(err)
  }
})

assetsRouter.delete('/:id', validate(assetIdSchema, 'params'), async (req, res, next) => {
  try {
    const userId = (req as AuthenticatedRequest).userId
    await deleteAsset(userId, req.params.id)
    await logAudit(userId, 'ASSET_DELETED', `Asset ID: ${req.params.id}`, req)
    res.status(204).send()
  } catch (err) {
    next(err)
  }
})

assetsRouter.post('/import', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' })
      return
    }
    const userId = (req as AuthenticatedRequest).userId
    const result = await importAssetsFromCsv(userId, req.file.buffer)
    await logAudit(userId, 'IMPORT_ASSETS', `Imported: ${result.imported}, Skipped: ${result.skipped}`, req)
    res.json(result)
  } catch (err) {
    next(err)
  }
})
