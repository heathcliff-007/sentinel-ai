/**
 * SENTINEL — Database Seed
 *
 * Demo data for local development and portfolio demonstrations.
 *
 * IMPORTANT: CVE records in this seed are based on real publicly disclosed
 * vulnerabilities. CVSS scores and KEV status reflect data available at time
 * of writing and may have been updated since. Always verify against:
 *   - NVD: https://nvd.nist.gov/vuln/detail/<CVE-ID>
 *   - CISA KEV: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
 *
 * Seed last reviewed: January 2025
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { calculateRiskScore } from '../src/modules/findings/risk.engine'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding SENTINEL demo data...')

  // ── Demo user ──────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Demo1234!', 12)
  const user = await prisma.user.upsert({
    where: { email: 'demo@sentinel.local' },
    update: {},
    create: {
      email: 'demo@sentinel.local',
      passwordHash,
      name: 'Demo Analyst',
    },
  })
  console.log(`  User: ${user.email}`)

  // ── Demo assets ───────────────────────────────────────────────────────────
  const assetDefs = [
    {
      name: 'web-prod-01',
      owner: 'Platform Team',
      environment: 'PRODUCTION',
      criticality: 'CRITICAL',
      internetExposed: true,
      os: 'Ubuntu 22.04 LTS',
      products: [
        { name: 'apache2', version: '2.4.51' },
        { name: 'log4j', version: '2.14.1' },
        { name: 'openssl', version: '1.1.1' },
      ],
    },
    {
      name: 'db-prod-01',
      owner: 'Database Team',
      environment: 'PRODUCTION',
      criticality: 'CRITICAL',
      internetExposed: false,
      os: 'Red Hat Enterprise Linux 8',
      products: [
        { name: 'postgresql', version: '14.2' },
        { name: 'openssl', version: '1.1.1k' },
      ],
    },
    {
      name: 'dev-workstation-03',
      owner: 'Engineering',
      environment: 'DEVELOPMENT',
      criticality: 'LOW',
      internetExposed: false,
      os: 'Windows 10 21H2',
      products: [
        { name: 'microsoft office', version: '2019' },
        { name: 'microsoft outlook', version: '2019' },
        { name: 'google chrome', version: '108.0' },
      ],
    },
    {
      name: 'exchange-prod-01',
      owner: 'IT Operations',
      environment: 'PRODUCTION',
      criticality: 'HIGH',
      internetExposed: true,
      os: 'Windows Server 2019',
      products: [
        { name: 'microsoft exchange server', version: '2019 CU11' },
        { name: 'iis', version: '10.0' },
      ],
    },
    {
      name: 'confluence-staging-01',
      owner: 'DevOps',
      environment: 'STAGING',
      criticality: 'MEDIUM',
      internetExposed: false,
      os: 'Ubuntu 20.04 LTS',
      products: [
        { name: 'confluence', version: '7.13.0' },
        { name: 'java', version: '11.0.13' },
      ],
    },
    {
      name: 'api-gateway-prod',
      owner: 'Platform Team',
      environment: 'PRODUCTION',
      criticality: 'HIGH',
      internetExposed: true,
      os: 'Ubuntu 22.04 LTS',
      products: [
        { name: 'nginx', version: '1.18.0' },
        { name: 'node', version: '16.14.0' },
        { name: 'openssl', version: '3.0.2' },
      ],
    },
  ]

  const assets: { id: string; products: Array<{ name: string; version: string }> }[] = []
  for (const def of assetDefs) {
    const asset = await prisma.asset.upsert({
      where: { id: `demo-asset-${def.name}` },
      update: {},
      create: {
        id: `demo-asset-${def.name}`,
        userId: user.id,
        name: def.name,
        owner: def.owner,
        environment: def.environment,
        criticality: def.criticality,
        internetExposed: def.internetExposed,
        os: def.os,
        products: JSON.stringify(def.products),
      },
    })
    assets.push({ id: asset.id, products: def.products })
    console.log(`  Asset: ${def.name}`)
  }

  // ── Demo CVEs ─────────────────────────────────────────────────────────────
  // These are real publicly disclosed vulnerabilities. Data sourced from NVD
  // and CISA KEV catalogue as of January 2025.
  const cveDefs = [
    {
      id: 'demo-cve-log4shell',
      cveId: 'CVE-2021-44228',
      description:
        'Apache Log4j2 2.0-beta9 through 2.15.0 JNDI features used in configuration, log messages, and parameters do not protect against attacker controlled LDAP and other JNDI related endpoints. An attacker who can control log messages or log message parameters can execute arbitrary code loaded from LDAP servers when message lookup substitution is enabled.',
      cvssScore: 10.0,
      cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H',
      cvssVersion: '3.1',
      severity: 'CRITICAL',
      published: new Date('2021-12-10'),
      modified: new Date('2023-04-03'),
      affectedProducts: [{ vendor: 'apache', product: 'log4j', versionRange: '>=2.0-beta9,<2.15.0' }],
      kevStatus: true,
      kevDueDate: new Date('2021-12-24'),
      kevNotes: 'Remote code execution via JNDI lookup. Widely exploited in the wild immediately after disclosure.',
      sourceUrl: 'https://nvd.nist.gov/vuln/detail/CVE-2021-44228',
      dataSource: 'DEMO',
    },
    {
      id: 'demo-cve-outlook-ntlm',
      cveId: 'CVE-2023-23397',
      description:
        'Microsoft Outlook Elevation of Privilege Vulnerability. An attacker can exploit this by sending a specially crafted email with a UNC path to an attacker-controlled server. This causes Outlook to send the NTLM hash of the victim. Exploitation occurs when the email is received and processed — no interaction required.',
      cvssScore: 9.8,
      cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
      cvssVersion: '3.1',
      severity: 'CRITICAL',
      published: new Date('2023-03-14'),
      modified: new Date('2023-03-24'),
      affectedProducts: [
        { vendor: 'microsoft', product: 'microsoft outlook', versionRange: '2016,2019,2021,Microsoft 365' },
      ],
      kevStatus: true,
      kevDueDate: new Date('2023-04-04'),
      kevNotes: 'No user interaction required. NTLM relay attacks possible. Patch immediately.',
      sourceUrl: 'https://nvd.nist.gov/vuln/detail/CVE-2023-23397',
      dataSource: 'DEMO',
    },
    {
      id: 'demo-cve-exchange-proxynotshell',
      cveId: 'CVE-2022-41040',
      description:
        'Microsoft Exchange Server Elevation of Privilege Vulnerability, part of the ProxyNotShell chain. A Server Side Request Forgery (SSRF) vulnerability allows an authenticated attacker to chain with CVE-2022-41082 to achieve remote code execution on the Exchange server.',
      cvssScore: 8.8,
      cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H',
      cvssVersion: '3.1',
      severity: 'HIGH',
      published: new Date('2022-10-03'),
      modified: new Date('2022-11-08'),
      affectedProducts: [
        { vendor: 'microsoft', product: 'microsoft exchange server', versionRange: '2013,2016,2019' },
      ],
      kevStatus: true,
      kevDueDate: new Date('2022-10-21'),
      kevNotes: 'Exploited in the wild before patch availability. Chained with CVE-2022-41082 for RCE.',
      sourceUrl: 'https://nvd.nist.gov/vuln/detail/CVE-2022-41040',
      dataSource: 'DEMO',
    },
    {
      id: 'demo-cve-follina',
      cveId: 'CVE-2022-30190',
      description:
        'Microsoft Windows Support Diagnostic Tool (MSDT) Remote Code Execution Vulnerability, known as Follina. A remote code execution vulnerability exists when MSDT is called using the URL protocol from a calling application such as Word. An attacker who successfully exploits this vulnerability can run arbitrary code with the privileges of the calling application.',
      cvssScore: 7.8,
      cvssVector: 'CVSS:3.1/AV:L/AC:L/PR:N/UI:R/S:U/C:H/I:H/A:H',
      cvssVersion: '3.1',
      severity: 'HIGH',
      published: new Date('2022-06-01'),
      modified: new Date('2023-03-10'),
      affectedProducts: [
        { vendor: 'microsoft', product: 'microsoft office', versionRange: '2013,2016,2019,2021' },
        { vendor: 'microsoft', product: 'windows 10', versionRange: 'all' },
      ],
      kevStatus: true,
      kevDueDate: new Date('2022-06-14'),
      kevNotes: 'Exploited via malicious Office documents. Does not require macros to be enabled.',
      sourceUrl: 'https://nvd.nist.gov/vuln/detail/CVE-2022-30190',
      dataSource: 'DEMO',
    },
    {
      id: 'demo-cve-confluence-ognl',
      cveId: 'CVE-2021-26084',
      description:
        'Atlassian Confluence Server and Data Center OGNL injection vulnerability in the Widget Connector macro. An attacker can exploit this to execute arbitrary code on a Confluence Server or Data Center instance without authentication.',
      cvssScore: 9.8,
      cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
      cvssVersion: '3.1',
      severity: 'CRITICAL',
      published: new Date('2021-08-25'),
      modified: new Date('2022-04-15'),
      affectedProducts: [
        { vendor: 'atlassian', product: 'confluence', versionRange: '<7.13.5,<7.12.5,<7.11.6' },
      ],
      kevStatus: true,
      kevDueDate: new Date('2021-09-03'),
      kevNotes: 'Mass exploitation observed. Unauthenticated RCE. Patch immediately.',
      sourceUrl: 'https://nvd.nist.gov/vuln/detail/CVE-2021-26084',
      dataSource: 'DEMO',
    },
    {
      id: 'demo-cve-apache-path-traversal',
      cveId: 'CVE-2021-41773',
      description:
        'A flaw was found in a change made to path normalization in Apache HTTP Server 2.4.49. An attacker could use a path traversal attack to map URLs to files outside the directories configured by Alias-like directives. If files outside of these directories are not protected by the usual default configuration "require all denied", these requests can succeed. If CGI scripts are enabled, this could lead to remote code execution.',
      cvssScore: 7.5,
      cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      cvssVersion: '3.1',
      severity: 'HIGH',
      published: new Date('2021-10-05'),
      modified: new Date('2022-04-20'),
      affectedProducts: [{ vendor: 'apache', product: 'apache2', versionRange: '2.4.49' }],
      kevStatus: true,
      kevDueDate: new Date('2021-10-15'),
      kevNotes: 'Exploited within hours of disclosure. Affects only Apache 2.4.49.',
      sourceUrl: 'https://nvd.nist.gov/vuln/detail/CVE-2021-41773',
      dataSource: 'DEMO',
    },
    {
      id: 'demo-cve-openssl-heartbleed',
      cveId: 'CVE-2014-0160',
      description:
        'The Heartbleed bug — a missing bounds check in the handling of the TLS heartbeat extension in OpenSSL 1.0.1 through 1.0.1f. An attacker can read memory from the process, potentially exposing private keys, usernames, passwords, and session tokens.',
      cvssScore: 7.5,
      cvssVector: 'CVSS:2.0/AV:N/AC:L/Au:N/C:P/I:N/A:N',
      cvssVersion: '2.0',
      severity: 'HIGH',
      published: new Date('2014-04-07'),
      modified: new Date('2022-07-01'),
      affectedProducts: [{ vendor: 'openssl', product: 'openssl', versionRange: '>=1.0.1,<1.0.1g' }],
      kevStatus: true,
      kevDueDate: new Date('2022-05-25'),
      kevNotes: 'Historic but CISA added to KEV in 2022. Presence may indicate legacy systems.',
      sourceUrl: 'https://nvd.nist.gov/vuln/detail/CVE-2014-0160',
      dataSource: 'DEMO',
    },
    {
      id: 'demo-cve-http2-rapid-reset',
      cveId: 'CVE-2023-44487',
      description:
        'HTTP/2 Rapid Reset Attack — multiple HTTP/2 implementations are vulnerable to a denial of service attack (server resource consumption) because request cancellation can reset many streams quickly. This vulnerability allows an attacker to send a large amount of HTTP requests and immediately cancel them, causing the server to consume significant resources.',
      cvssScore: 7.5,
      cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H',
      cvssVersion: '3.1',
      severity: 'HIGH',
      published: new Date('2023-10-10'),
      modified: new Date('2023-11-16'),
      affectedProducts: [
        { vendor: 'nginx', product: 'nginx', versionRange: '<1.25.3' },
        { vendor: 'apache', product: 'apache2', versionRange: '<2.4.58' },
      ],
      kevStatus: false,
      sourceUrl: 'https://nvd.nist.gov/vuln/detail/CVE-2023-44487',
      dataSource: 'DEMO',
    },
  ]

  const vulns: { id: string; cveId: string }[] = []
  for (const def of cveDefs) {
    const vuln = await prisma.vulnerability.upsert({
      where: { cveId: def.cveId },
      update: {},
      create: {
        id: def.id,
        cveId: def.cveId,
        description: def.description,
        cvssScore: def.cvssScore,
        cvssVector: def.cvssVector,
        cvssVersion: def.cvssVersion,
        severity: def.severity,
        published: def.published,
        modified: def.modified,
        affectedProducts: JSON.stringify(def.affectedProducts),
        kevStatus: def.kevStatus,
        kevDueDate: def.kevDueDate ?? null,
        kevNotes: def.kevNotes ?? null,
        sourceUrl: def.sourceUrl,
        dataSource: def.dataSource,
        lastRefreshed: new Date(),
      },
    })
    vulns.push({ id: vuln.id, cveId: vuln.cveId })
    console.log(`  CVE: ${def.cveId} (${def.severity})`)
  }

  // ── Demo findings ─────────────────────────────────────────────────────────
  // Match vulnerabilities to assets based on product matches
  const findingDefs = [
    // Log4Shell on web-prod-01 (log4j 2.14.1 matches CVE-2021-44228 range)
    {
      assetId: 'demo-asset-web-prod-01',
      cveId: 'CVE-2021-44228',
      matchedProduct: 'log4j',
      matchedVersion: '2.14.1',
      matchConfidence: 'EXACT' as const,
      status: 'OPEN',
      recommendation:
        'Upgrade Log4j to 2.17.1 or later immediately. As an interim mitigation, set LOG4J_FORMAT_MSG_NO_LOOKUPS=true or remove the JndiLookup class from the classpath.',
    },
    // Apache path traversal on web-prod-01 (apache 2.4.51 — patched version, APPROXIMATE)
    {
      assetId: 'demo-asset-web-prod-01',
      cveId: 'CVE-2021-41773',
      matchedProduct: 'apache2',
      matchedVersion: '2.4.51',
      matchConfidence: 'APPROXIMATE' as const,
      status: 'MITIGATED',
      recommendation:
        'Apache 2.4.51 includes the patch for CVE-2021-41773 (fixed in 2.4.50). Verify this is confirmed patched — version string match may be approximate.',
    },
    // HTTP/2 on web-prod-01
    {
      assetId: 'demo-asset-web-prod-01',
      cveId: 'CVE-2023-44487',
      matchedProduct: 'apache2',
      matchedVersion: '2.4.51',
      matchConfidence: 'APPROXIMATE' as const,
      status: 'OPEN',
      recommendation:
        'Upgrade Apache to 2.4.58 or later. Apply rate limiting to HTTP/2 connections as an interim control.',
    },
    // Outlook NTLM on dev workstation
    {
      assetId: 'demo-asset-dev-workstation-03',
      cveId: 'CVE-2023-23397',
      matchedProduct: 'microsoft outlook',
      matchedVersion: '2019',
      matchConfidence: 'APPROXIMATE' as const,
      status: 'IN_PROGRESS',
      recommendation:
        'Apply Microsoft March 2023 Patch Tuesday updates. Add users to Protected Users security group. Block outbound SMB (TCP 445) at the perimeter.',
    },
    // Follina on dev workstation
    {
      assetId: 'demo-asset-dev-workstation-03',
      cveId: 'CVE-2022-30190',
      matchedProduct: 'microsoft office',
      matchedVersion: '2019',
      matchConfidence: 'APPROXIMATE' as const,
      status: 'OPEN',
      recommendation:
        'Apply June 2022 cumulative updates. Disable MSDT URL protocol via registry. Consider disabling macro execution for documents from external sources.',
    },
    // ProxyNotShell on Exchange
    {
      assetId: 'demo-asset-exchange-prod-01',
      cveId: 'CVE-2022-41040',
      matchedProduct: 'microsoft exchange server',
      matchedVersion: '2019 CU11',
      matchConfidence: 'APPROXIMATE' as const,
      status: 'OPEN',
      recommendation:
        'Apply November 2022 Exchange Security Update. Enable Windows Extended Protection. Block known exploitation patterns at the WAF.',
    },
    // Confluence OGNL on staging
    {
      assetId: 'demo-asset-confluence-staging-01',
      cveId: 'CVE-2021-26084',
      matchedProduct: 'confluence',
      matchedVersion: '7.13.0',
      matchConfidence: 'EXACT' as const,
      status: 'OPEN',
      recommendation:
        'Upgrade Confluence to 7.13.5 or later immediately. If immediate patching is not possible, disable the Widget Connector macro and restrict network access.',
    },
    // HTTP/2 Rapid Reset on nginx api-gateway
    {
      assetId: 'demo-asset-api-gateway-prod',
      cveId: 'CVE-2023-44487',
      matchedProduct: 'nginx',
      matchedVersion: '1.18.0',
      matchConfidence: 'EXACT' as const,
      status: 'OPEN',
      recommendation:
        'Upgrade nginx to 1.25.3 or later. Apply http2_max_concurrent_streams and limit_req_zone directives as interim controls.',
    },
  ]

  for (const def of findingDefs) {
    const assetRecord = await prisma.asset.findUnique({ where: { id: def.assetId } })
    const vuln = await prisma.vulnerability.findUnique({ where: { cveId: def.cveId } })
    if (!assetRecord || !vuln) continue

    const assetProducts = JSON.parse(assetRecord.products) as Array<{ name: string; version: string }>
    const product = assetProducts.find((p) => p.name.toLowerCase() === def.matchedProduct.toLowerCase())

    const riskCalc = calculateRiskScore({
      cvssScore: vuln.cvssScore ?? 5.0,
      kevStatus: vuln.kevStatus,
      internetExposed: assetRecord.internetExposed,
      criticality: assetRecord.criticality as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
      environment: assetRecord.environment as 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT',
      publishedDate: vuln.published,
    })

    await prisma.finding.upsert({
      where: { assetId_vulnerabilityId: { assetId: def.assetId, vulnerabilityId: vuln.id } },
      update: {},
      create: {
        assetId: def.assetId,
        vulnerabilityId: vuln.id,
        riskScore: riskCalc.score,
        priority: riskCalc.priority,
        matchConfidence: def.matchConfidence,
        matchedProduct: def.matchedProduct,
        matchedVersion: product?.version ?? def.matchedVersion,
        status: def.status,
        recommendation: def.recommendation,
        calculationBreakdown: JSON.stringify(riskCalc.breakdown),
      },
    })

    console.log(`  Finding: ${def.assetId} / ${def.cveId} → ${riskCalc.priority} (${riskCalc.score})`)
  }

  console.log('\nSeed complete.')
  console.log('  Demo login: demo@sentinel.local / Demo1234!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
