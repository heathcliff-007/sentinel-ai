import { parse } from 'csv-parse/sync'
import { z } from 'zod'

const ENVIRONMENT_VALUES = ['PRODUCTION', 'STAGING', 'DEVELOPMENT'] as const
const CRITICALITY_VALUES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const

const csvRowSchema = z.object({
  name: z.string().min(1).max(120),
  owner: z.string().min(1).max(120),
  environment: z.enum(ENVIRONMENT_VALUES),
  criticality: z.enum(CRITICALITY_VALUES),
  internetExposed: z
    .string()
    .toLowerCase()
    .pipe(z.enum(['true', 'false', 'yes', 'no']))
    .transform((v) => v === 'true' || v === 'yes'),
  os: z.string().max(200).optional(),
  products: z
    .string()
    .optional()
    .transform((v) => {
      if (!v) return []
      return v.split(';').map((pair) => {
        const [name, version] = pair.trim().split(':')
        return { name: name?.trim() ?? '', version: version?.trim() ?? 'unknown' }
      }).filter((p) => p.name)
    }),
})

export type ParsedCsvRow = z.infer<typeof csvRowSchema>

export interface CsvParseResult {
  rows: ParsedCsvRow[]
  errors: Array<{ row: number; issues: string[] }>
}

export function parseAssetCsv(buffer: Buffer): CsvParseResult {
  let raw: Record<string, string>[]

  try {
    raw = parse(buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as Record<string, string>[]
  } catch {
    throw new Error('Could not parse file as CSV. Ensure the file uses comma-separated values with a header row.')
  }

  if (raw.length === 0) {
    throw new Error('CSV file contains no data rows.')
  }

  if (raw.length > 500) {
    throw new Error('CSV file exceeds the 500-row limit. Split the file and import in batches.')
  }

  const rows: ParsedCsvRow[] = []
  const errors: Array<{ row: number; issues: string[] }> = []

  raw.forEach((rawRow, idx) => {
    const result = csvRowSchema.safeParse(rawRow)
    if (result.success) {
      rows.push(result.data)
    } else {
      errors.push({
        row: idx + 2, // 1-indexed, accounting for header
        issues: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      })
    }
  })

  return { rows, errors }
}
