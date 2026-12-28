import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { logAudit } from '../../utils/audit'
import { listFindings, getFinding, updateFindingStatus, getDashboardStats } from './findings.service'

export const findingsRouter = Router()
findingsRouter.use(requireAuth)

findingsRouter.get('/dashboard', async (req, res, next) => {
  try {
    res.json(await getDashboardStats((req as AuthenticatedRequest).userId))
  } catch (err) {
    next(err)
  }
})

findingsRouter.get('/', async (req, res, next) => {
  try {
    const { priority, status, search } = req.query
    res.json(
      await listFindings((req as AuthenticatedRequest).userId, {
        priority: typeof priority === 'string' ? priority : undefined,
        status: typeof status === 'string' ? status : undefined,
        search: typeof search === 'string' ? search : undefined,
      }),
    )
  } catch (err) {
    next(err)
  }
})

findingsRouter.get('/:id', async (req, res, next) => {
  try {
    res.json(await getFinding((req as AuthenticatedRequest<{ id: string }>).userId, req.params.id))
  } catch (err) {
    next(err)
  }
})

const statusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'MITIGATED', 'ACCEPTED_RISK']),
})

findingsRouter.patch('/:id/status', validate(statusSchema), async (req, res, next) => {
  try {
    const userId = (req as AuthenticatedRequest).userId
    const updated = await updateFindingStatus(userId, req.params.id, req.body.status)
    await logAudit(userId, 'FINDING_STATUS_CHANGE', `Finding ${req.params.id} → ${req.body.status}`, req)
    res.json(updated)
  } catch (err) {
    next(err)
  }
})
