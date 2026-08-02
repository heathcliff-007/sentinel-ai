/**
 * Demo vulnerability dataset.
 *
 * All CVEs listed here are real, publicly disclosed vulnerabilities.
 * Data is sourced from the NVD (https://nvd.nist.gov) and the CISA KEV catalogue
 * (https://www.cisa.gov/known-exploited-vulnerabilities-catalog).
 *
 * This data was accurate at time of writing (January 2025) but may have been
 * updated since. Always verify current data against the source URLs before
 * making remediation decisions.
 *
 * This dataset exists so SENTINEL functions without requiring an NVD API key.
 * Do NOT fabricate CVEs or invent severity scores.
 */

export const DEMO_CVES = [
  'CVE-2021-44228',
  'CVE-2023-23397',
  'CVE-2022-41040',
  'CVE-2022-30190',
  'CVE-2021-26084',
  'CVE-2021-41773',
  'CVE-2014-0160',
  'CVE-2023-44487',
]
