import type { ScanComparison, ScanSummary, TrendPoint } from '../api'

function chronological(trend: TrendPoint[]) {
  return [...trend].sort((left, right) => Date.parse(left.scanned_at) - Date.parse(right.scanned_at))
}

function shortDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString([], { day: 'numeric', month: 'short' })
}

function TrendDelta({ trend }: { trend: TrendPoint[] }) {
  const points = chronological(trend)
  const delta = points[points.length - 1].health_score - points[0].health_score
  return <span className={`trend-delta ${delta > 0 ? 'positive' : delta < 0 ? 'negative' : ''}`}>{delta > 0 ? '+' : ''}{delta} since {shortDate(points[0].scanned_at)}</span>
}

/** Health per persisted snapshot as an area chart; the y-domain hugs the observed range. */
function TrendChart({ trend }: { trend: TrendPoint[] }) {
  const points = chronological(trend)
  const scores = points.map((point) => point.health_score)
  const low = Math.max(0, Math.floor((Math.min(...scores) - 6) / 5) * 5)
  const high = Math.min(100, Math.ceil((Math.max(...scores) + 6) / 5) * 5)
  const span = Math.max(1, high - low)
  const x = (index: number) => (points.length === 1 ? 50 : (index / (points.length - 1)) * 100)
  const y = (score: number) => 100 - ((score - low) / span) * 100
  const line = points.map((point, index) => `${index ? 'L' : 'M'}${x(index).toFixed(2)} ${y(point.health_score).toFixed(2)}`).join(' ')
  const area = `${line} L${x(points.length - 1).toFixed(2)} 100 L${x(0).toFixed(2)} 100 Z`
  const last = points[points.length - 1]
  const ticks = [high, Math.round((high + low) / 2), low]
  return (
    <div className="trend-chart" role="img" aria-label={`Repository health trend: ${points.length} snapshots from ${scores[0]} to ${last.health_score}`}>
      <div className="trend-axis" aria-hidden="true">{ticks.map((tick) => <span key={tick}>{tick}</span>)}</div>
      <div className="trend-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".32" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
          {[0, 50, 100].map((grid) => <line key={grid} className="trend-grid" x1="0" x2="100" y1={grid} y2={grid} vectorEffect="non-scaling-stroke" />)}
          <path className="trend-area" d={area} fill="url(#trend-fill)" />
          <path className="trend-line" d={line} vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="trend-marker" style={{ left: `${x(points.length - 1)}%`, top: `${y(last.health_score)}%` }} aria-hidden="true"><b>{last.health_score}</b></span>
        <div className="trend-hits">{points.map((point) => <span key={point.scan_id} title={`${new Date(point.scanned_at).toLocaleString()} · ${point.health_score}/100 · ${point.findings} finding(s)`} />)}</div>
      </div>
      <div className="trend-dates" aria-hidden="true"><span>{shortDate(points[0].scanned_at)}</span>{points.length > 2 && <span>{shortDate(points[Math.floor(points.length / 2)].scanned_at)}</span>}<span>{shortDate(last.scanned_at)}</span></div>
    </div>
  )
}

export function HistoryView({ trend, comparison, scanSummaries = [], currentScanId, onSelectScan }: { trend: TrendPoint[]; comparison: ScanComparison | null; scanSummaries?: ScanSummary[]; currentScanId?: string; onSelectScan?: (summary: ScanSummary) => void }) {
  if (currentScanId && comparison?.current_scan_id !== currentScanId) comparison = null
  return (
    <div className="view-stack">
      <section className="section-card">
        <div className="section-heading">
          <div><h3>Repository health over time</h3><p className="panel-subtitle">{trend.length} persisted scan snapshot{trend.length === 1 ? '' : 's'}</p></div>
          {trend.length > 1 && <TrendDelta trend={trend} />}
        </div>
        {trend.length ? <TrendChart trend={trend} /> : <div className="empty-inline">Run multiple scans of the same repository to build a trend.</div>}
      </section>

      <section className="comparison-grid">
        <article className="section-card">
          <span className="eyebrow">Since previous scan</span>
          <h3>{!comparison ? 'Comparison unavailable' : comparison.health_score_delta == null ? 'No baseline yet' : `${comparison.health_score_delta >= 0 ? '+' : ''}${comparison.health_score_delta} health points`}</h3>
          {comparison?.previous_scan_id ? (
            <div className="delta-grid">
              {Object.entries(comparison.category_score_deltas).map(([name, value]) => (
                <div key={name}><span>{name}</span><strong className={value > 0 ? 'positive' : value < 0 ? 'negative' : ''}>{value > 0 ? '+' : ''}{value}</strong></div>
              ))}
            </div>
          ) : <p className="muted">{comparison ? 'The first scan establishes the baseline for comparisons.' : 'Comparison data for this scan has not been received.'}</p>}
        </article>

        <article className="section-card">
          <span className="eyebrow">Finding delta</span>
          <h3>{comparison ? `${comparison.added_findings.length} added · ${comparison.resolved_findings.length} resolved` : 'Finding changes unavailable'}</h3>
          <div className="delta-findings">
            {comparison?.resolved_findings.slice(0, 6).map((item, index) => (
              <div className="resolved" key={`resolved-${item.code}-${index}`}>Resolved · {item.message}</div>
            ))}
            {comparison?.added_findings.slice(0, 6).map((item, index) => (
              <div className="added" key={`added-${item.code}-${index}`}>Added · {item.message}</div>
            ))}
            {comparison?.previous_scan_id && !comparison.added_findings.length && !comparison.resolved_findings.length && (
              <div className="empty-inline">No finding-level changes since the previous scan.</div>
            )}
          </div>
        </article>
      </section>

      <section className="section-card scan-run-card">
        <div className="section-heading">
          <div><h3>Scan runs</h3></div>
          <span className="section-note">Select a revision to inspect its report.</span>
        </div>
        {scanSummaries.length ? (
          <div className="scan-run-list">
            {scanSummaries.map((item) => (
              <button type="button" className={`scan-run-row ${item.id === currentScanId ? 'selected' : ''}`} key={item.id} onClick={() => onSelectScan?.(item)} disabled={!onSelectScan}>
                <span><strong>{item.actual_revision ? item.actual_revision.slice(0, 10) : 'not acquired'}</strong><small>{new Date(item.scanned_at).toLocaleString()} · {item.trigger} · {item.findings} finding(s)</small></span>
                <strong>{item.health_score}</strong>
              </button>
            ))}
          </div>
        ) : <div className="empty-inline">Analyze this repository to start its history.</div>}
      </section>
    </div>
  )
}
