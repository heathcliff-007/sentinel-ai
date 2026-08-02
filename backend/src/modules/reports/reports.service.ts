import { PrismaClient } from '@prisma/client'
import { getDashboardStats, listFindings } from '../findings/findings.service'

const prisma = new PrismaClient()

export async function generateHtmlReport(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } })
  const stats = await getDashboardStats(userId)
  const findings = await listFindings(userId)
  const assets = await prisma.asset.findMany({ where: { userId } })
  const now = new Date()

  const priorityLabel = (p: string) => ({ P1: '🔴 P1 — Immediate', P2: '🟡 P2 — Scheduled', P3: '🟢 P3 — Backlog' }[p] ?? p)
  const sevColour = (s: string) => ({ CRITICAL: '#EF4444', HIGH: '#F59E0B', MEDIUM: '#FCD34D', LOW: '#10B981' }[s] ?? '#6B7280')

  const findingRows = findings
    .sort((a, b) => a.priority.localeCompare(b.priority) || b.riskScore - a.riskScore)
    .map((f) => `
      <tr>
        <td><a href="${f.vulnerability.sourceUrl}" target="_blank">${f.vulnerability.cveId}</a></td>
        <td>${f.asset.name}</td>
        <td style="color:${sevColour(f.vulnerability.severity)};font-weight:700">${f.vulnerability.severity}</td>
        <td>${f.vulnerability.cvssScore ?? 'N/A'}</td>
        <td>${f.vulnerability.kevStatus ? '<span class="kev-badge">KEV</span>' : '—'}</td>
        <td>${Math.round(f.riskScore)}</td>
        <td>${priorityLabel(f.priority)}</td>
        <td>${f.matchConfidence === 'APPROXIMATE' ? '⚠ Needs verification' : 'Matched'}</td>
        <td>${f.status.replace('_', ' ')}</td>
      </tr>`)
    .join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>SENTINEL — Vulnerability Assessment Report</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
  :root { --accent:#E8A020; --bg:#08090D; --surface:#0F1117; --text:#F0EDE8; --muted:#6B7280; }
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'Syne',sans-serif; background:#fff; color:#1a1a1a; padding:40px; max-width:1200px; margin:0 auto; }
  @media print { body { padding:20px; } .no-print { display:none; } }
  .report-header { border-bottom:3px solid var(--accent); padding-bottom:24px; margin-bottom:32px; }
  .report-title { font-size:32px; font-weight:800; letter-spacing:-.02em; }
  .report-title span { color:var(--accent); }
  .report-meta { font-family:'Space Mono',monospace; font-size:11px; color:var(--muted); margin-top:8px; }
  .disclaimer { background:#FEF9EC; border:1px solid #F59E0B; padding:16px 20px; border-radius:4px; margin-bottom:32px; font-size:13px; line-height:1.6; }
  .disclaimer strong { color:#92400E; }
  h2 { font-size:20px; font-weight:800; margin:32px 0 16px; padding-bottom:8px; border-bottom:1px solid #e5e5e5; }
  h3 { font-size:15px; font-weight:700; margin:20px 0 10px; }
  .stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; margin-bottom:32px; }
  .stat-card { background:#F9FAFB; border:1px solid #E5E7EB; padding:16px; border-radius:4px; text-align:center; }
  .stat-card .value { font-size:28px; font-weight:800; }
  .stat-card .label { font-family:'Space Mono',monospace; font-size:10px; color:var(--muted); margin-top:4px; }
  table { width:100%; border-collapse:collapse; font-size:13px; margin-top:16px; }
  th { background:#1a1a1a; color:#fff; padding:10px 12px; text-align:left; font-family:'Space Mono',monospace; font-size:10px; letter-spacing:.05em; }
  td { padding:10px 12px; border-bottom:1px solid #E5E7EB; vertical-align:top; }
  tr:nth-child(even) td { background:#F9FAFB; }
  a { color:#E8A020; }
  .kev-badge { background:#EF4444; color:#fff; font-family:'Space Mono',monospace; font-size:9px; padding:2px 6px; border-radius:2px; }
  .methodology { background:#F3F4F6; padding:20px; border-radius:4px; font-size:13px; line-height:1.8; margin-bottom:24px; }
  .methodology code { font-family:'Space Mono',monospace; background:#E5E7EB; padding:1px 4px; border-radius:2px; font-size:12px; }
  .limitations { background:#FEF2F2; border:1px solid #FECACA; padding:16px 20px; border-radius:4px; font-size:13px; line-height:1.6; }
  .print-btn { position:fixed; bottom:24px; right:24px; padding:12px 24px; background:var(--accent); color:#000; border:none; cursor:pointer; font-weight:700; border-radius:3px; font-size:14px; }
</style>
</head>
<body>
<button class="print-btn no-print" onclick="window.print()">Print / Save as PDF</button>

<div class="report-header">
  <div class="report-title"><span>SENTINEL</span> — Vulnerability Intelligence Report</div>
  <div class="report-meta">
    Generated: ${now.toUTCString()} &nbsp;|&nbsp;
    Analyst: ${user?.name ?? 'Unknown'} (${user?.email ?? ''}) &nbsp;|&nbsp;
    Data sources: NVD / CISA KEV / SENTINEL demo dataset
  </div>
</div>

<div class="disclaimer">
  <strong>SCOPE AND AUTHORISATION STATEMENT</strong><br/>
  This report covers only assets that have been manually entered or uploaded by the authorised user.
  SENTINEL does not perform active scanning, penetration testing, or any form of network reconnaissance.
  All vulnerability matches are based on product and version information provided by the analyst and are
  subject to the limitations described below. This report does not constitute a security certification,
  penetration test, or comprehensive security assessment. Do not act on findings without verifying
  them against the cited CVE sources and your specific system configurations.
</div>

<h2>Executive Summary</h2>
<div class="stats-grid">
  <div class="stat-card"><div class="value">${stats.totalAssets}</div><div class="label">Assets in scope</div></div>
  <div class="stat-card"><div class="value">${stats.openFindings}</div><div class="label">Open findings</div></div>
  <div class="stat-card"><div class="value" style="color:#EF4444">${stats.p1Count}</div><div class="label">P1 — Immediate</div></div>
  <div class="stat-card"><div class="value" style="color:#EF4444">${stats.kevCount}</div><div class="label">KEV findings</div></div>
</div>
<p style="font-size:14px;line-height:1.7;">Overall posture score: <strong>${stats.postureScore}/100</strong>. 
  ${stats.p1Count > 0 ? `There are ${stats.p1Count} P1 findings requiring immediate attention.` : 'No P1 findings identified.'}
  ${stats.kevCount > 0 ? ` ${stats.kevCount} findings involve vulnerabilities confirmed as actively exploited by CISA.` : ''}
</p>

<h2>Asset Summary</h2>
<table>
  <thead><tr><th>Asset Name</th><th>Owner</th><th>Environment</th><th>Criticality</th><th>Internet Exposed</th><th>OS</th></tr></thead>
  <tbody>
    ${assets.map((a) => `<tr>
      <td>${a.name}</td><td>${a.owner}</td>
      <td>${a.environment}</td><td>${a.criticality}</td>
      <td>${a.internetExposed ? 'Yes' : 'No'}</td>
      <td>${a.os ?? '—'}</td>
    </tr>`).join('')}
  </tbody>
</table>

<h2>Methodology</h2>
<div class="methodology">
  <strong>Risk scoring formula:</strong><br/>
  <code>Score = (CVSS×0.30) + (KEV×0.25) + (Exposure×0.15) + (Criticality×0.15) + (Environment×0.10) + (Age×0.05)</code>
  <br/><br/>
  <strong>Priority thresholds:</strong> P1 ≥ 70, or KEV + score ≥ 40 &nbsp;|&nbsp; P2 ≥ 40 &nbsp;|&nbsp; P3 &lt; 40<br/>
  <strong>Vulnerability sources:</strong> National Vulnerability Database (NVD) and CISA Known Exploited Vulnerabilities catalogue<br/>
  <strong>Matching approach:</strong> Product name and version string matching — conservative, all approximate matches require analyst verification
</div>

<h2>Findings (${findings.length} total)</h2>
<table>
  <thead>
    <tr>
      <th>CVE ID</th><th>Asset</th><th>Severity</th><th>CVSS</th>
      <th>KEV</th><th>Risk Score</th><th>Priority</th><th>Match</th><th>Status</th>
    </tr>
  </thead>
  <tbody>${findingRows}</tbody>
</table>

<h2>Remediation Plan</h2>
${['P1','P2','P3'].map((p) => {
  const pFindings = findings.filter((f) => f.priority === p && f.status !== 'MITIGATED')
  if (pFindings.length === 0) return ''
  return `<h3>${priorityLabel(p)}</h3><ul style="padding-left:20px;font-size:13px;line-height:2">
    ${pFindings.map((f) => `<li><strong>${f.vulnerability.cveId}</strong> on <strong>${f.asset.name}</strong> — ${f.recommendation}</li>`).join('')}
  </ul>`
}).join('')}

<h2>Limitations</h2>
<div class="limitations">
  <ul style="padding-left:20px;line-height:2;font-size:13px">
    <li>This assessment is based solely on asset information provided by the analyst — it does not reflect the complete attack surface.</li>
    <li>All findings are classified as <strong>APPROXIMATE</strong> matches and must be verified against vendor advisories and actual installed versions before remediation is prioritised.</li>
    <li>CVSS base scores reflect technical severity at time of NVD publication and do not account for compensating controls, network segmentation, or your specific environment.</li>
    <li>Demo CVE data in this instance was seeded at a point in time; refresh via the NVD integration for current data.</li>
    <li>This report is <strong>not</strong> a penetration test, red team engagement, or security certification. It should be used alongside, not instead of, professional security assessments.</li>
  </ul>
</div>

<div style="margin-top:48px;padding-top:24px;border-top:1px solid #e5e5e5;font-family:'Space Mono',monospace;font-size:10px;color:var(--muted);">
  SENTINEL Vulnerability Intelligence Platform — Report generated ${now.toUTCString()} — For authorised internal use only
</div>
</body>
</html>`
}
