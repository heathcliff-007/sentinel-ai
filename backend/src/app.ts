import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import path from 'path'
import { env } from './config/env'
import { errorHandler } from './middleware/errorHandler'
import { authRouter } from './modules/auth/auth.router'
import { assetsRouter } from './modules/assets/assets.router'
import { vulnRouter } from './modules/vulnerabilities/vuln.router'
import { findingsRouter } from './modules/findings/findings.router'
import { reportsRouter } from './modules/reports/reports.router'

export function createApp() {
  const app = express()

  // ── Security headers ────────────────────────────────────────────────────────
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
        },
      },
    }),
  )

  // ── CORS ────────────────────────────────────────────────────────────────────
  // Development: allow Vite dev server. Production: configure to your domain.
  const allowedOrigins =
    env.NODE_ENV === 'production'
      ? [process.env.FRONTEND_URL ?? 'https://your-domain.com']
      : ['http://localhost:5173', 'http://localhost:3000']

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  )

  // ── Body parsing ────────────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true, limit: '1mb' }))

  // ── Health check ────────────────────────────────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' })
  })

  // ── CSV template (must come before the authenticated /api/assets routes) ──────────────────────────────────────────────────────
  app.get('/api/assets/template.csv', (_req, res) => {
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="sentinel-asset-template.csv"')
    res.send(
      [
        'name,owner,environment,criticality,internetExposed,os,products',
        'web-prod-01,Platform Team,PRODUCTION,CRITICAL,true,Ubuntu 22.04 LTS,"apache2:2.4.58;openssl:3.0.2"',
        'db-prod-01,DBA Team,PRODUCTION,HIGH,false,Red Hat Enterprise Linux 8,"postgresql:15.2;openssl:1.1.1w"',
        'dev-laptop-01,Engineering,DEVELOPMENT,LOW,false,macOS 14.0,"node:20.10.0;google chrome:120.0"',
      ].join('\n'),
    )
  })

  // ── Routes ──────────────────────────────────────────────────────────────────
  app.use('/api/auth', authRouter)
  app.use('/api/assets', assetsRouter)
  app.use('/api/vulnerabilities', vulnRouter)
  app.use('/api/findings', findingsRouter)
  app.use('/api/reports', reportsRouter)

  // ── 404 ─────────────────────────────────────────────────────────────────────
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  // ── Error handler ───────────────────────────────────────────────────────────
  app.use(errorHandler)

  return app
}
