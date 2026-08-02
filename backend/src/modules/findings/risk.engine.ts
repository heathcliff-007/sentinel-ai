/**
 * SENTINEL Risk Scoring Engine
 * ─────────────────────────────────────────────────────────────────────────────
 * Produces an explainable 0–100 risk score and P1/P2/P3 priority classification
 * for a vulnerability-asset pairing. Every component is documented and returned
 * in the breakdown so analysts can understand and challenge the output.
 *
 * SCORE FORMULA
 * ─────────────────────────────────────────────────────────────────────────────
 * Score = (CVSS × 0.30) + (KEV × 0.25) + (Exposure × 0.15)
 *       + (Criticality × 0.15) + (Environment × 0.10) + (Age × 0.05)
 *
 * COMPONENT DETAILS
 * ─────────────────────────────────────────────────────────────────────────────
 * CVSS (30%):         Raw CVSS base score (0–10) scaled to 0–100.
 *                     Reflects technical severity as assessed by the NVD.
 *
 * KEV (25%):          100 if CISA confirms active exploitation; 0 otherwise.
 *                     CISA KEV = real-world threat evidence, highest weight
 *                     after CVSS because exploitation proves attacker interest.
 *
 * Exposure (15%):     100 if internet-exposed; 25 if internal only.
 *                     Unexposed assets are harder to reach but not impossible
 *                     (lateral movement, insider threat).
 *
 * Criticality (15%):  Asset criticality set by the analyst:
 *                     CRITICAL=100, HIGH=75, MEDIUM=50, LOW=25.
 *
 * Environment (10%):  PRODUCTION=100, STAGING=60, DEVELOPMENT=30.
 *                     Production systems carry higher business impact.
 *
 * Age (5%):           Vulnerability age as a fraction of one year, capped at 1.
 *                     Older unpatched vulnerabilities indicate missed patch cycles.
 *
 * PRIORITY THRESHOLDS
 * ─────────────────────────────────────────────────────────────────────────────
 * P1 (Immediate):     Score ≥ 70  OR  (KEV confirmed AND score ≥ 40).
 *                     KEV override recognises that even lower-CVSS exploited
 *                     vulnerabilities demand urgent attention.
 * P2 (Scheduled):     Score ≥ 40 (and not P1).
 * P3 (Backlog):       Score < 40.
 *
 * LIMITATIONS
 * ─────────────────────────────────────────────────────────────────────────────
 * - CVSS base scores do not account for environmental or temporal factors.
 * - Product version matching is approximate; findings marked APPROXIMATE
 *   must be verified by a human analyst before remediation is prioritised.
 * - This score supplements, not replaces, professional security assessment.
 */

export interface RiskParams {
  cvssScore: number
  kevStatus: boolean
  internetExposed: boolean
  criticality: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  environment: 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT'
  publishedDate: Date
}

export interface ComponentScore {
  rawValue: number      // 0–100 before weighting
  weight: number        // weight applied
  weightedValue: number // rawValue × weight
  label: string         // human-readable explanation
}

export interface RiskCalculation {
  score: number         // final 0–100
  priority: 'P1' | 'P2' | 'P3'
  kevOverride: boolean  // true if P1 was set via KEV override
  breakdown: {
    cvss: ComponentScore
    kev: ComponentScore
    exposure: ComponentScore
    criticality: ComponentScore
    environment: ComponentScore
    age: ComponentScore
  }
}

const CRITICALITY_SCORES: Record<string, number> = {
  CRITICAL: 100,
  HIGH: 75,
  MEDIUM: 50,
  LOW: 25,
}

const ENVIRONMENT_SCORES: Record<string, number> = {
  PRODUCTION: 100,
  STAGING: 60,
  DEVELOPMENT: 30,
}

const WEIGHTS = {
  cvss: 0.30,
  kev: 0.25,
  exposure: 0.15,
  criticality: 0.15,
  environment: 0.10,
  age: 0.05,
} as const

export function calculateRiskScore(params: RiskParams): RiskCalculation {
  // CVSS component
  const cvssRaw = Math.min(Math.max((params.cvssScore / 10) * 100, 0), 100)

  // KEV component
  const kevRaw = params.kevStatus ? 100 : 0

  // Exposure component — 100 if internet-facing, 25 if internal
  const exposureRaw = params.internetExposed ? 100 : 25

  // Criticality component
  const criticalityRaw = CRITICALITY_SCORES[params.criticality] ?? 50

  // Environment component
  const environmentRaw = ENVIRONMENT_SCORES[params.environment] ?? 60

  // Age component — fraction of one year, capped at 1, scaled to 100
  const daysSincePublished = Math.max(
    0,
    (Date.now() - params.publishedDate.getTime()) / (1000 * 60 * 60 * 24),
  )
  const ageRaw = Math.min(daysSincePublished / 365, 1) * 100

  // Weighted sum
  const rawScore =
    cvssRaw * WEIGHTS.cvss +
    kevRaw * WEIGHTS.kev +
    exposureRaw * WEIGHTS.exposure +
    criticalityRaw * WEIGHTS.criticality +
    environmentRaw * WEIGHTS.environment +
    ageRaw * WEIGHTS.age

  const score = Math.round(rawScore)

  // KEV override: active exploitation makes any score ≥ 40 a P1
  const kevOverride = params.kevStatus && score >= 40 && score < 70

  let priority: 'P1' | 'P2' | 'P3'
  if (score >= 70 || (params.kevStatus && score >= 40)) {
    priority = 'P1'
  } else if (score >= 40) {
    priority = 'P2'
  } else {
    priority = 'P3'
  }

  const component = (raw: number, weight: number, label: string): ComponentScore => ({
    rawValue: Math.round(raw),
    weight,
    weightedValue: Math.round(raw * weight),
    label,
  })

  return {
    score,
    priority,
    kevOverride,
    breakdown: {
      cvss: component(cvssRaw, WEIGHTS.cvss, `CVSS ${params.cvssScore}/10`),
      kev: component(kevRaw, WEIGHTS.kev, params.kevStatus ? 'CISA KEV: actively exploited' : 'Not in CISA KEV catalogue'),
      exposure: component(exposureRaw, WEIGHTS.exposure, params.internetExposed ? 'Internet-exposed' : 'Internal only'),
      criticality: component(criticalityRaw, WEIGHTS.criticality, `Asset criticality: ${params.criticality}`),
      environment: component(environmentRaw, WEIGHTS.environment, `Environment: ${params.environment}`),
      age: component(ageRaw, WEIGHTS.age, `${Math.round(daysSincePublished)} days since published`),
    },
  }
}
