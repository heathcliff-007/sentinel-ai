import { PrismaClient } from '@prisma/client'
import type { Request } from 'express'

const prisma = new PrismaClient()

export type AuditAction = 'LOGIN' | 'LOGOUT' | 'IMPORT_ASSETS' | 'FINDING_STATUS_CHANGE' | 'REPORT_GENERATED' | 'ASSET_CREATED' | 'ASSET_DELETED'

export async function logAudit(
  userId: string,
  action: AuditAction,
  detail?: string,
  req?: Request,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        detail,
        ipAddress: req ? (req.ip ?? req.socket.remoteAddress ?? null) : null,
      },
    })
  } catch (err) {
    // Audit log failures should not break the request
    console.error('[AUDIT LOG ERROR]', err)
  }
}
