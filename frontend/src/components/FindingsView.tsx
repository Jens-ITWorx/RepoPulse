import { useEffect, useMemo, useState } from 'react'

import type { Finding, ScanReport, Severity } from '../api'

function findingLocation(finding: Finding) {
  if (!finding.path) return 'Repository-level'
  return `${finding.path}${finding.line ? `:${finding.line}` : ''}`
}

export function FindingsView({ report }: { report: ScanReport }) {
  const [severity, setSeverity] = useState<'all' | Severity>('all')
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const categories = useMemo(() => [...new Set(report.findings.map((item) => item.category))].sort(), [report.findings])
  const suppressedCount = report.findings.filter((item) => item.suppressed).length

  useEffect(() => {
    if (category !== 'all' && !categories.includes(category)) setCategory('all')
  }, [category, categories])

  const findings = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return report.findings.filter((item) => {
      if (severity !== 'all' && item.severity !== severity) return false
      if (category !== 'all' && item.category !== category) return false
      if (!needle) return true
      return `${item.message} ${item.path ?? ''} ${item.code}`.toLowerCase().includes(needle)
    })
  }, [report.findings, severity, category, query])

  return (
    <section className="section-card">
      <div className="section-heading findings-heading">
        <div><span className="eyebrow">Findings</span><h3>Explain every deduction</h3></div>
        <span className="section-note">Showing {findings.length} of {report.findings.length}. {suppressedCount ? `${suppressedCount} accepted-risk finding(s) suppressed. ` : ''}Potential secret values are intentionally redacted.</span>
      </div>
      <div className="finding-filters">
        <input aria-label="Filter findings" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter message, code or path" />
        <select aria-label="Filter findings by severity" value={severity} onChange={(event) => setSeverity(event.target.value as 'all' | Severity)}>
          <option value="all">All severities</option>
          <option value="blocker">Blockers</option>
          <option value="warning">Warnings</option>
          <option value="info">Info</option>
        </select>
        <select aria-label="Filter findings by category" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="all">All categories</option>
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>

      <div className="findings-list">
        {findings.map((finding, index) => (
          <details className={`finding ${finding.suppressed ? 'suppressed' : ''}`} key={`${finding.code}-${finding.path}-${finding.line}-${index}`}>
            <summary className="finding-summary">
              <span className={`severity severity-${finding.severity}`}>{finding.suppressed ? 'accepted' : finding.severity}</span>
              <span className="finding-copy">
                <strong>{finding.message}</strong>
                <span>{finding.category} · {finding.code}{finding.path ? ` · ${findingLocation(finding)}` : ''}</span>
              </span>
              <span className="deduction">{finding.deduction ? `−${finding.deduction}` : 'info'}</span>
            </summary>
            <div className="finding-details">
              <dl className="finding-detail-grid">
                <div><dt>Severity</dt><dd>{finding.suppressed ? 'Accepted risk' : finding.severity}</dd></div>
                <div><dt>Rule</dt><dd><code>{finding.code}</code></dd></div>
                <div><dt>Category</dt><dd>{finding.category}</dd></div>
                <div><dt>Location</dt><dd><code>{findingLocation(finding)}</code></dd></div>
                <div><dt>Deduction</dt><dd>{finding.deduction ? `−${finding.deduction} points` : 'Informational'}</dd></div>
                <div><dt>Status</dt><dd>{finding.suppressed ? 'Suppressed' : 'Active'}</dd></div>
              </dl>
            </div>
          </details>
        ))}
        {!findings.length && <div className="empty-inline">No findings match the current filters.</div>}
      </div>
    </section>
  )
}
