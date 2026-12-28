import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'

export interface AuthenticatedRequest<P = Request["params"]> extends Request<P> {
  userId: string
}

interface JwtPayload {
  userId: string
  iat: number
  exp: number
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization

  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }

  const token = header.slice(7)

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload
    ;(req as AuthenticatedRequest).userId = payload.userId
    next()
  } catch {
    // Intentionally generic — do not distinguish expired vs invalid
    res.status(401).json({ error: 'Authentication required' })
  }
}
