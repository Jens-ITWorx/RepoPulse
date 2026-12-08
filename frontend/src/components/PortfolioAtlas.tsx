import type { CSSProperties } from 'react'
import type { RepositorySummary } from '../api'
import { readinessLabel, repositoryReadiness, type Readiness } from '../catalog'

type PortfolioAtlasProps = {
  repositories: RepositorySummary[]
  onOpenRepository: (repository: RepositorySummary) => void
}

const laneOrder: Readiness[] = ['blocked', 'warnings', 'ready', 'unassessed']

const laneCopy: Record<Readiness, { title: string; description: string }> = {
  unassessed: { title: 'Unassessed', description: 'No retained score' },
  blocked: { title: 'Blocked', description: 'Release-blocking signals' },
  warnings: { title: 'Warnings', description: 'Worth resolving before the next release' },
  ready: { title: 'Ready', description: 'Clear release signal' },
}

function scanRhythm(repository: RepositorySummary) {
  if (repository.state === 'scanning') return 'scan in progress'
  if (repository.stale) return 'stale scan'
  if (!repository.last_scan_at) return 'not scanned'
  const difference = Date.now() - Date.parse(repository.last_scan_at)
  if (Number.isNaN(difference)) return 'scan time unknown'
  if (difference < 3_600_000) return 'scanned this hour'
  if (difference < 86_400_000) return `scanned ${Math.floor(difference / 3_600_000)}h ago`
  return `scanned ${Math.floor(difference / 86_400_000)}d ago`
}

export function PortfolioAtlas({ repositories, onOpenRepository }: PortfolioAtlasProps) {
  const ordered = [...repositories].sort((left, right) => {
    const lane = laneOrder.indexOf(repositoryReadiness(left)) - laneOrder.indexOf(repositoryReadiness(right))
    return lane || (left.last_scan_health ?? -1) - (right.last_scan_health ?? -1) || left.full_name.localeCompare(right.full_name)
  })
  const density = ordered.length > 160 ? 'compact' : ordered.length > 96 ? 'dense' : 'comfortable'

  return (
    <section className="portfolio-atlas panel" aria-labelledby="atlas-title" data-density={density}>
      <div className="panel-heading">
        <div>
          <h2 id="atlas-title">Portfolio health map</h2>
          <p className="panel-subtitle">{ordered.length} repositories, lowest health first. Select a cell to open its workspace.</p>
        </div>
        <p className="atlas-legend" aria-hidden="true"><span><i className="swatch stale" />Stale scan</span><span><i className="swatch scanning" />Scanning</span></p>
      </div>
      <div className="atlas-bands">
        {laneOrder.map((lane) => {
          const laneRepositories = ordered.filter((repository) => repositoryReadiness(repository) === lane)
          const copy = laneCopy[lane]
          return <section className={`atlas-band ${lane}`} key={lane} aria-labelledby={`atlas-${lane}-title`} data-lane={lane}>
            <header><i className={`status-orb ${lane}`} aria-hidden="true" /><span id={`atlas-${lane}-title`}>{copy.title}</span><strong>{laneRepositories.length}</strong><small>{copy.description}</small></header>
            {laneRepositories.length ? <ol className="atlas-tiles" aria-label={`${readinessLabel(lane)} repositories`}>
              {laneRepositories.map((repository) => {
                const health = repository.last_scan_health
                const style = { '--health': `${Math.max(0, Math.min(100, health ?? 0))}` } as CSSProperties
                const primary = repository.last_scan_primary_signal
                const signalDetail = primary ? `${primary.count} ${primary.category.toLowerCase()} signal${primary.count === 1 ? '' : 's'}` : 'no primary finding retained'
                return <li key={repository.id}><button type="button" className={`atlas-repository ${repository.stale ? 'stale' : ''} ${repository.state === 'scanning' ? 'scanning' : ''}`} onClick={() => onOpenRepository(repository)} style={style} title={`${repository.full_name} · ${health ?? '—'} health`} aria-label={`Open ${repository.full_name}: ${health ?? 'not scanned'} health, ${readinessLabel(lane)}, ${signalDetail}, ${scanRhythm(repository)}`}>
                  <span className="atlas-repository-health">{health ?? '—'}</span>
                  <span className="atlas-repository-name">{repository.name}</span>
                </button></li>
              })}
            </ol> : <p className="empty-inline">No repositories in this lane.</p>}
          </section>
        })}
      </div>
    </section>
  )
}
