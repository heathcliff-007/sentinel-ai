import { describe, it, expect } from 'vitest'
import { calculateRiskScore } from '../modules/findings/risk.engine'

const OLD_DATE = new Date('2020-01-01') // definitely > 1 year old → age component = 100

describe('calculateRiskScore', () => {
  it('returns a score between 0 and 100', () => {
    const result = calculateRiskScore({
      cvssScore: 5.0,
      kevStatus: false,
      internetExposed: false,
      criticality: 'MEDIUM',
      environment: 'STAGING',
      publishedDate: OLD_DATE,
    })
    expect(result.score).toBeGreaterThanOrEqual(0)
    expect(result.score).toBeLessThanOrEqual(100)
  })

  it('assigns P1 for CVSS 10 + KEV + internet-exposed critical production', () => {
    const result = calculateRiskScore({
      cvssScore: 10.0,
      kevStatus: true,
      internetExposed: true,
      criticality: 'CRITICAL',
      environment: 'PRODUCTION',
      publishedDate: OLD_DATE,
    })
    expect(result.priority).toBe('P1')
    expect(result.score).toBeGreaterThanOrEqual(70)
  })

  it('assigns P3 for low CVSS + non-KEV + internal dev asset', () => {
    const result = calculateRiskScore({
      cvssScore: 2.0,
      kevStatus: false,
      internetExposed: false,
      criticality: 'LOW',
      environment: 'DEVELOPMENT',
      publishedDate: new Date(), // brand new — low age component
    })
    expect(result.priority).toBe('P3')
    expect(result.score).toBeLessThan(40)
  })

  it('applies KEV override: score 45 + KEV → P1', () => {
    // Calibrate to produce score around 45 without KEV
    // Low CVSS, no exposure, medium asset — should be in P2 range
    // Adding KEV should push it to P1 via override
    const withoutKev = calculateRiskScore({
      cvssScore: 4.0,
      kevStatus: false,
      internetExposed: false,
      criticality: 'MEDIUM',
      environment: 'STAGING',
      publishedDate: OLD_DATE,
    })

    const withKev = calculateRiskScore({
      cvssScore: 4.0,
      kevStatus: true,
      internetExposed: false,
      criticality: 'MEDIUM',
      environment: 'STAGING',
      publishedDate: OLD_DATE,
    })

    // withoutKev should be P2 or P3
    expect(['P2', 'P3']).toContain(withoutKev.priority)
    // withKev should be P1 due to override (score ≥ 40 + KEV)
    expect(withKev.priority).toBe('P1')
  })

  it('returns breakdown with all six components', () => {
    const result = calculateRiskScore({
      cvssScore: 7.5,
      kevStatus: false,
      internetExposed: true,
      criticality: 'HIGH',
      environment: 'PRODUCTION',
      publishedDate: OLD_DATE,
    })
    expect(result.breakdown).toHaveProperty('cvss')
    expect(result.breakdown).toHaveProperty('kev')
    expect(result.breakdown).toHaveProperty('exposure')
    expect(result.breakdown).toHaveProperty('criticality')
    expect(result.breakdown).toHaveProperty('environment')
    expect(result.breakdown).toHaveProperty('age')
  })

  it('weighted values sum approximately to the total score', () => {
    const result = calculateRiskScore({
      cvssScore: 8.0,
      kevStatus: true,
      internetExposed: true,
      criticality: 'HIGH',
      environment: 'PRODUCTION',
      publishedDate: OLD_DATE,
    })
    const { breakdown } = result
    const componentSum =
      breakdown.cvss.weightedValue +
      breakdown.kev.weightedValue +
      breakdown.exposure.weightedValue +
      breakdown.criticality.weightedValue +
      breakdown.environment.weightedValue +
      breakdown.age.weightedValue

    // Allow rounding difference of ±3
    expect(Math.abs(result.score - componentSum)).toBeLessThanOrEqual(3)
  })

  it('brand-new vulnerability has low age component', () => {
    const result = calculateRiskScore({
      cvssScore: 5.0,
      kevStatus: false,
      internetExposed: false,
      criticality: 'MEDIUM',
      environment: 'PRODUCTION',
      publishedDate: new Date(),
    })
    expect(result.breakdown.age.rawValue).toBeLessThan(5)
  })

  it('clamps CVSS score at boundaries', () => {
    const r10 = calculateRiskScore({
      cvssScore: 10.0,
      kevStatus: false,
      internetExposed: false,
      criticality: 'LOW',
      environment: 'DEVELOPMENT',
      publishedDate: OLD_DATE,
    })
    expect(r10.breakdown.cvss.rawValue).toBe(100)
  })
})
