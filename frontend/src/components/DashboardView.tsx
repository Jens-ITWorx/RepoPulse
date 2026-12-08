import type { RepositorySummary } from '../api'
import { readinessLabel, repositoryReadiness, type Readiness } from '../catalog'
import { CountUp, HealthRing } from './HealthRing'
import { Icon, type IconName } from './Icon'
import { PortfolioAtlas } from './PortfolioAtlas'
import { RemediationCenter } from './RemediationCenter'
import { RepoAvatar } from './RepoAvatar'

type DashboardViewProps = {
  repositories: RepositorySummary[]
  pinnedIds: string[]
  onOpenRepository: (repository: RepositorySummary) => void
  onExploreReadiness: (readiness: Readiness) => void
  onOpenExplorer: () => void
  onOpenSettings: () => void
  catalogUnavailable?: boolean
  loading?: boolean
}

function relativeTime(value: string | null) {
  if (!value) return 'Not scanned'
  const difference = Date.now() - Date.parse(value)
  if (Number.isNaN(difference)) return 'Unknown scan time'
  if (difference < 3_600_000) return `${Math.max(1, Math.floor(difference / 60_000))}m ago`
  if (difference < 86_400_000) return `${Math.floor(difference / 3_600_000)}h ago`
  return `${Math.floor(difference / 86_400_000)}d ago`
}

function attentionReason(repository: RepositorySummary) {
  if (repository.state === 'scanning') return 'Analysis is in progress — wait for the retained result before triage.'
  if (repository.stale) return 'The retained scan is stale — refresh it before relying on the release signal.'
  if (!repository.last_scan_at) return 'No retained scan exists yet — establish an evidence baseline.'
  if (repository.last_scan_primary_signal) return repository.last_scan_primary_signal.message
  if (repositoryReadiness(repository) === 'blocked') return `Release readiness is blocked at ${repository.last_scan_health ?? '—'} health.`
  if (repositoryReadiness(repository) === 'ready') return 'The retained scan passed its release gate.'
  return `Warnings remain at ${repository.last_scan_health ?? '—'} health; review them before the next release.`
}

function remediationPath(repository: RepositorySummary) {
  return repository.last_scan_primary_signal?.guidance?.recommended_action ?? 'Open the retained evidence and first safe action.'
}

function changeContext(repository: RepositorySummary) {
  // Only surface real movement; an unchanged signal adds noise to every row.
  if (repository.last_scan_added_findings > 0) return `+${repository.last_scan_added_findings} new`
  if (repository.last_scan_resolved_findings > 0) return `${repository.last_scan_resolved_findings} resolved`
  return null
}

function triagePriority(repository: RepositorySummary) {
  return repository.last_scan_priority ?? 0
}

const KPI: Record<Readiness, { icon: IconName; description: string }> = {
  blocked: { icon: 'blocked', description: 'Need intervention' },
  warnings: { icon: 'warning', description: 'Need review' },
  ready: { icon: 'ready', description: 'Passed release gate' },
  unassessed: { icon: 'queue', description: 'Awaiting a score' },
}

function percentage(part: number, total: number) {
  return total ? Math.round((part / total) * 100) : 0
}

export function HealthScore({ value, readiness }: { value: number | null; readiness: Readiness }) {
  return <span className={`score-pill ${readiness}`} title={value == null ? 'Not scanned' : `${value} / 100 health`}>{value ?? '—'}</span>
}

export function DashboardView({ repositories, pinnedIds, onOpenRepository, onExploreReadiness, onOpenExplorer, onOpenSettings, catalogUnavailable = false, loading = false }: DashboardViewProps) {
  if (loading && !repositories.length) return <section className="page-content dashboard-page" aria-labelledby="dashboard-title" aria-busy="true"><div className="page-heading"><div><h1 id="dashboard-title">Dashboard</h1><p className="muted" role="status">Loading the repository catalog…</p></div></div><div className="catalog-loading" aria-hidden="true"><span /><span /><span /><span /></div><div className="dashboard-skeleton" aria-hidden="true"><span /><span /></div></section>
  if (!repositories.length) return (
    <section className="page-content dashboard-page" aria-labelledby="dashboard-title">
      <div className="portfolio-header welcome-header">
        <div className="portfolio-intro">
          <h1 id="dashboard-title">Dashboard</h1>
          <p>{catalogUnavailable ? 'Repository catalog unavailable. Check the connection or review a mounted repository.' : 'Start your portfolio with a Gitea catalog sync or scan a mounted repository.'}</p>
          <div className="welcome-actions">
            <button type="button" onClick={onOpenSettings}><Icon name="repositories" />Scan a local repository</button>
            <button type="button" className="ghost" onClick={onOpenExplorer}>Open repository explorer <Icon name="arrowRight" /></button>
          </div>
        </div>
      </div>
    </section>
  )
  const portfolio = repositories.filter((repository) => !repository.archived)
  const counts = portfolio.reduce<Record<Readiness, number>>((result, repository) => {
    result[repositoryReadiness(repository)] += 1
    return result
  }, { ready: 0, warnings: 0, blocked: 0, unassessed: 0 })
  const attention = [...portfolio].filter((repository) => repositoryReadiness(repository) !== 'ready').sort((left, right) => triagePriority(right) - triagePriority(left) || (left.last_scan_health ?? -1) - (right.last_scan_health ?? -1) || (Date.parse(right.last_scan_at ?? '') || 0) - (Date.parse(left.last_scan_at ?? '') || 0)).slice(0, 8)
  const recent = [...portfolio].filter((repository) => repository.last_scan_at).sort((left, right) => (Date.parse(right.last_scan_at ?? '') || 0) - (Date.parse(left.last_scan_at ?? '') || 0)).slice(0, 5)
  const pinned = pinnedIds.map((id) => portfolio.find((repository) => repository.id === id)).filter((repository): repository is RepositorySummary => Boolean(repository)).slice(0, 4)
  const nextRepository = attention[0]
  const scanned = portfolio.filter((repository) => repository.last_scan_at).length
  const scannedToday = portfolio.filter((repository) => repository.last_scan_at && Date.now() - Date.parse(repository.last_scan_at) < 86_400_000).length
  const scored = portfolio.filter((repository) => repository.last_scan_health != null)
  const averageHealth = scored.length ? Math.round(scored.reduce((sum, repository) => sum + (repository.last_scan_health ?? 0), 0) / scored.length) : null

  return (
    <section className="page-content dashboard-page" aria-labelledby="dashboard-title">
      <header className="portfolio-header">
        <div className="portfolio-intro">
          <h1 id="dashboard-title">Dashboard</h1>
          <p>{portfolio.length} active repositories · {scannedToday} scanned in the last 24 h</p>
          <button type="button" className="portfolio-browse" onClick={onOpenExplorer}>Open repository explorer <Icon name="arrowRight" /></button>
        </div>
        <div className="coverage-card">
          <div className="coverage-heading"><Icon name="activity" /><span>Repositories with scans</span></div>
          <p className="coverage-value"><strong>{scanned}</strong><span> / {portfolio.length}</span></p>
          <div className="coverage-meter" aria-hidden="true"><i style={{ width: `${percentage(scanned, portfolio.length)}%` }} /></div>
          <small>{averageHealth == null ? 'Average health awaits a scored scan' : `Average health ${averageHealth}/100 across ${scored.length} scored ${scored.length === 1 ? 'repository' : 'repositories'}`}</small>
        </div>
      </header>

      <nav className="kpi-grid" aria-label="Portfolio readiness summary">
        {(['blocked', 'warnings', 'ready', 'unassessed'] as Readiness[]).map((readiness) => <button key={readiness} type="button" className={`kpi-card ${readiness}`} onClick={() => onExploreReadiness(readiness)} aria-label={`Open ${counts[readiness]} ${readinessLabel(readiness).toLowerCase()} repositories in Explorer`}>
          <span className="kpi-label"><span className="kpi-icon"><Icon name={KPI[readiness].icon} /></span>{readinessLabel(readiness)}<Icon className="kpi-open" name="chevronRight" size={14} /></span>
          <strong><CountUp value={counts[readiness]} /></strong>
          <small>{KPI[readiness].description} · {percentage(counts[readiness], portfolio.length)}%</small>
        </button>)}
      </nav>

      <div className="dashboard-grid">
        <section className="panel attention-section" aria-labelledby="attention-title">
          <div className="panel-heading"><h2 id="attention-title">Why attention is needed</h2><button className="text-button" type="button" onClick={() => onExploreReadiness('blocked')}>View all blocked <Icon name="chevronRight" /></button></div>
          {attention.length ? <div className="attention-list">{attention.map((repository) => <button type="button" className="attention-row" key={repository.id} onClick={() => onOpenRepository(repository)}>
            <RepoAvatar repository={repository} />
            <span className="attention-copy"><strong>{repository.full_name}</strong><small>{attentionReason(repository)}</small></span>
            <span className="attention-context"><i className={`chip ${repositoryReadiness(repository)}`}>{repository.last_scan_primary_signal?.category ?? readinessLabel(repositoryReadiness(repository))}</i>{changeContext(repository) && <em className={repository.last_scan_added_findings > 0 ? 'worse' : 'better'}>{changeContext(repository)}</em>}</span>
            <span className="attention-score"><HealthRing value={repository.last_scan_health} readiness={repositoryReadiness(repository)} size={38} /><small>{relativeTime(repository.last_scan_at)}</small></span>
          </button>)}</div> : <p className="empty-inline">No repository needs attention right now.</p>}
        </section>

        <div className="dashboard-side">
          <section className="panel next-move" aria-labelledby="next-move-title">
            <span className="panel-kicker">Recommended next move</span>
            <h2 id="next-move-title">{nextRepository ? nextRepository.full_name : 'Portfolio is clear'}</h2>
            {nextRepository ? <button type="button" className="next-move-action" onClick={() => onOpenRepository(nextRepository)}>
              <span className="next-move-meta"><RepoAvatar repository={nextRepository} size="lg" /><span><strong>{nextRepository.last_scan_primary_signal?.category ?? readinessLabel(repositoryReadiness(nextRepository))}</strong><small>{relativeTime(nextRepository.last_scan_at)} · {nextRepository.default_branch}</small></span><HealthRing value={nextRepository.last_scan_health} readiness={repositoryReadiness(nextRepository)} size={52} /></span>
              <small>{attentionReason(nextRepository)}</small>
              <em className="next-move-context"><Icon name="wrench" />{remediationPath(nextRepository)}</em>
              <b>Open workspace <Icon name="arrowRight" /></b>
            </button> : <p className="muted">Review the recent scans for the latest retained release evidence.</p>}
          </section>

          <section className="panel pinned-section" aria-labelledby="pinned-title">
            <div className="panel-heading"><h2 id="pinned-title">Pinned repositories</h2></div>
            {pinned.length ? <div className="compact-list">{pinned.map((repository) => <button key={repository.id} type="button" className="compact-row" onClick={() => onOpenRepository(repository)}><RepoAvatar repository={repository} size="sm" /><span><strong>{repository.name}</strong><small>{readinessLabel(repositoryReadiness(repository))}</small></span><HealthScore value={repository.last_scan_health} readiness={repositoryReadiness(repository)} /></button>)}</div> : <div className="pin-empty"><Icon name="star" /><span>Pin repositories in the explorer to keep them here.</span><button className="text-button" type="button" onClick={onOpenExplorer}>Browse repositories</button></div>}
          </section>

          <section className="panel activity-section" aria-labelledby="recent-title">
            <div className="panel-heading"><h2 id="recent-title">Recently scanned</h2><button className="text-button" type="button" onClick={onOpenExplorer}>Explorer <Icon name="chevronRight" /></button></div>
            {recent.length ? <div className="compact-list">{recent.map((repository) => <button type="button" key={repository.id} className="compact-row" onClick={() => onOpenRepository(repository)}><RepoAvatar repository={repository} size="sm" /><span><strong>{repository.full_name}</strong><small>{repository.state === 'scanning' ? 'Analysis in progress' : relativeTime(repository.last_scan_at)} · {repository.default_branch}</small></span><HealthScore value={repository.last_scan_health} readiness={repositoryReadiness(repository)} /></button>)}</div> : <p className="empty-inline">No retained scans yet.</p>}
          </section>
        </div>
      </div>

      <RemediationCenter repositories={portfolio} onOpenRepository={onOpenRepository} />

      <PortfolioAtlas repositories={portfolio} onOpenRepository={onOpenRepository} />
    </section>
  )
}
