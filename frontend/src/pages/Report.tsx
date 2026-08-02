import { useState } from 'react'
import { reports } from '../api/client'
import { Button, Card, CardBody, CardHeader, CardTitle } from '../components/ui'

export function Report() {
  const [generating, setGenerating] = useState(false)

  const generate = async () => {
    setGenerating(true)
    try {
      await reports.openHtml()
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--accent)', letterSpacing: '.2em', marginBottom: '8px' }}>
          — REPORT
        </div>
        <h1 style={{ fontWeight: 800, fontSize: '28px', letterSpacing: '-.02em' }}>Generate Report</h1>
        <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
          Produces a print-ready HTML report covering all your current assets and findings.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          <Card>
            <CardHeader><CardTitle>Report Contents</CardTitle></CardHeader>
            <CardBody>
              <ul style={{ paddingLeft: '18px', fontSize: '14px', lineHeight: 2, color: '#9AACBC' }}>
                <li>Report date, analyst name, and scope declaration</li>
                <li>Authorised-assets disclaimer</li>
                <li>Asset inventory summary</li>
                <li>Methodology and scoring formula</li>
                <li>All findings with CVE citations and source links</li>
                <li>Prioritised remediation plan (P1 / P2 / P3)</li>
                <li>Limitations and caveats</li>
              </ul>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>How to Save as PDF</CardTitle></CardHeader>
            <CardBody style={{ fontSize: '13px', lineHeight: 1.8, color: '#9AACBC' }}>
              <ol style={{ paddingLeft: '18px', lineHeight: 2 }}>
                <li>Click <strong style={{ color: 'var(--text)' }}>Generate Report</strong> below.</li>
                <li>The report opens in a new browser tab.</li>
                <li>Click the <strong style={{ color: 'var(--text)' }}>Print / Save as PDF</strong> button in the report, or press <code style={{ fontFamily: 'var(--mono)', background: 'var(--surface2)', padding: '1px 6px', borderRadius: '3px', fontSize: '11px' }}>Ctrl+P</code> / <code style={{ fontFamily: 'var(--mono)', background: 'var(--surface2)', padding: '1px 6px', borderRadius: '3px', fontSize: '11px' }}>Cmd+P</code>.</li>
                <li>Choose <strong style={{ color: 'var(--text)' }}>Save as PDF</strong> as the printer destination.</li>
              </ol>
            </CardBody>
          </Card>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card>
            <CardHeader><CardTitle>Important Disclaimers</CardTitle></CardHeader>
            <CardBody>
              <div style={{ padding: '16px', background: 'rgba(245,158,11,.06)', border: '1px solid rgba(245,158,11,.2)', borderRadius: 'var(--radius)', fontSize: '13px', color: '#9AACBC', lineHeight: 1.8 }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: '#F59E0B', marginBottom: '10px', letterSpacing: '.1em' }}>
                  ⚠ READ BEFORE SHARING
                </div>
                <ul style={{ paddingLeft: '16px', lineHeight: 2 }}>
                  <li>This report covers <strong style={{ color: 'var(--text)' }}>only assets you entered manually or imported</strong>. It is not a comprehensive assessment of your full attack surface.</li>
                  <li>All findings are <strong style={{ color: 'var(--text)' }}>approximate matches</strong> and must be verified before remediation.</li>
                  <li>This is <strong style={{ color: 'var(--text)' }}>not a penetration test</strong>, security certification, or professional audit.</li>
                  <li>Demo CVE data may not reflect the latest published records. Refresh via the CVE Library page.</li>
                  <li>Do not describe this output as a pen test report or security certification to stakeholders.</li>
                </ul>
              </div>
            </CardBody>
          </Card>

          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', padding: '28px',
            textAlign: 'center',
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg, var(--accent), #4B8BF5)' }}/>
            <div style={{ fontWeight: 800, fontSize: '18px', marginBottom: '8px' }}>Ready to generate</div>
            <p style={{ color: 'var(--muted)', fontSize: '13px', marginBottom: '24px', lineHeight: 1.6 }}>
              Your report will open in a new tab. Use your browser's Print function to save as PDF.
            </p>
            <Button onClick={generate} disabled={generating} style={{ fontSize: '14px', padding: '14px 32px' }}>
              {generating ? 'Generating...' : '↗ Generate Report'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
