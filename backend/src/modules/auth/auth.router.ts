import { Router } from 'express'
import { authRateLimiter } from '../../middleware/rateLimiter'
import { validate } from '../../middleware/validate'
import { requireAuth, type AuthenticatedRequest } from '../../middleware/auth'
import { registerSchema, loginSchema } from './auth.schema'
import { registerUser, loginUser, getMe } from './auth.service'
import { logAudit } from '../../utils/audit'

export const authRouter = Router()

authRouter.post('/register', authRateLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const result = await registerUser(req.body)
    res.status(201).json(result)
  } catch (err) {
    next(err)
  }
})

authRouter.post('/login', authRateLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const result = await loginUser(req.body)
    await logAudit(result.user.id, 'LOGIN', undefined, req)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getMe((req as AuthenticatedRequest).userId)
    res.json(user)
  } catch (err) {
    next(err)
  }
})
