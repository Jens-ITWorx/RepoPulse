import type { ScanReport } from '../api'

export function HotspotsView({ report }: { report: ScanReport }) {
  return (
    <section className="section-card">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Engineering hotspots</span>
          <h3>Where maintenance risk concentrates</h3>
        </div>
        <span className="section-note">Score combines size, debt markers, recent Git churn and local coupling.</span>
      </div>

      <div className="hotspot-list">
        {report.hotspots.map((hotspot, index) => (
          <article className="hotspot-row" key={hotspot.path}>
            <div className="hotspot-rank">{index + 1}</div>
            <div className="hotspot-main">
              <div className="hotspot-title"><strong>{hotspot.path}</strong><span>{hotspot.language}</span></div>
              <div className="hotspot-reasons">
                {hotspot.reasons.length ? hotspot.reasons.map((reason) => <span key={reason}>{reason}</span>) : <span>No dominant risk signal</span>}
              </div>
              <div className="bar hotspot-bar"><i style={{ width: `${hotspot.score}%` }} /></div>
            </div>
            <div className="hotspot-metrics">
              <strong>{hotspot.score}</strong>
              <small>{hotspot.lines_of_code} LOC</small>
              <small>{hotspot.churn} churn</small>
              <small>{hotspot.inbound + hotspot.outbound} edges</small>
            </div>
          </article>
        ))}
        {!report.hotspots.length && <div className="empty-inline">No supported source files were available for hotspot scoring.</div>}
      </div>
    </section>
  )
}
