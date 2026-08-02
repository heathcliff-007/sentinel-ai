import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../../config/env'
import { AppError } from '../../middleware/errorHandler'
import type { RegisterInput, LoginInput } from './auth.schema'

const prisma = new PrismaClient()
const SALT_ROUNDS = 12

export async function registerUser(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } })
  if (existing) {
    // Generic message — do not reveal whether email exists
    throw new AppError(409, 'Registration failed. Check your details and try again.')
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS)

  const user = await prisma.user.create({
    data: { email: input.email, passwordHash, name: input.name },
    select: { id: true, email: true, name: true, createdAt: true },
  })

  const token = signToken(user.id)
  return { user, token }
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } })

  // Always run bcrypt to prevent timing attacks even when user not found
  const hash = user?.passwordHash ?? '$2a$12$invalidhashpaddingtopreventinitial'
  const valid = await bcrypt.compare(input.password, hash)

  if (!user || !valid) {
    // Generic — do not indicate which field was wrong
    throw new AppError(401, 'Invalid credentials')
  }

  const token = signToken(user.id)
  return {
    user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt },
    token,
  }
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, createdAt: true },
  })
  if (!user) throw new AppError(404, 'User not found')
  return user
}

function signToken(userId: string): string {
  return jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] })
}
