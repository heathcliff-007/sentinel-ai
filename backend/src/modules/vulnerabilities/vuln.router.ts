import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { listVulnerabilities, getVulnerability, refreshCveFromNvd } from './vuln.service'

export const vulnRouter = Router()
vulnRouter.use(requireAuth)

vulnRouter.get('/', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    res.json(await listVulnerabilities(search))
  } catch (err) {
    next(err)
  }
})

const cveIdSchema = z.object({
  cveId: z.string().regex(/^CVE-\d{4}-\d{4,}$/, 'Invalid CVE ID format'),
})

vulnRouter.get('/:cveId', validate(cveIdSchema, 'params'), async (req, res, next) => {
  try {
    res.json(await getVulnerability(req.params.cveId))
  } catch (err) {
    next(err)
  }
})

vulnRouter.post('/:cveId/refresh', validate(cveIdSchema, 'params'), async (req, res, next) => {
  try {
    res.json(await refreshCveFromNvd(req.params.cveId))
  } catch (err) {
    next(err)
  }
})
