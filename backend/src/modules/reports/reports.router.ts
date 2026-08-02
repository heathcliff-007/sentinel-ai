import { Router } from 'express'
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth'
import { logAudit } from '../../utils/audit'
import { generateHtmlReport } from './reports.service'

export const reportsRouter = Router()
reportsRouter.use(requireAuth)

reportsRouter.get('/html', async (req, res, next) => {
  try {
    const userId = (req as AuthenticatedRequest).userId
    const html = await generateHtmlReport(userId)
    await logAudit(userId, 'REPORT_GENERATED', 'HTML report', req)
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Content-Disposition', `inline; filename="sentinel-report-${Date.now()}.html"`)
    res.send(html)
  } catch (err) {
    next(err)
  }
})
