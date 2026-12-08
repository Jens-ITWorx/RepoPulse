import type { RepositorySummary } from '../api'
import { repositoryReadiness } from '../catalog'
import { Icon } from './Icon'
import { RepoAvatar } from './RepoAvatar'

type RemediationCenterProps = {
  repositories: RepositorySummary[]
  onOpenRepository: (repository: RepositorySummary) => void
}

export function RemediationCenter({ repositories, onOpenRepository }: RemediationCenterProps) {
  const candidates = [...repositories]
    .filter((repository) => !repository.archived && repository.last_scan_primary_signal && repositoryReadiness(repository) !== 'ready')
    .sort((left, right) => (right.last_scan_priority ?? 0) - (left.last_scan_priority ?? 0) || left.full_name.localeCompare(right.full_name))
    .slice(0, 5)

  if (!candidates.length) return null

  return (
    <section className="panel remediation-center" aria-labelledby="remediation-center-title">
      <div className="panel-heading">
        <div>
          <h2 id="remediation-center-title">Remediation Center</h2>
          <p className="panel-subtitle">Highest-priority fixes, ranked by the backend from retained scan evidence.</p>
        </div>
      </div>
      <ol className="remediation-list">
        {candidates.map((repository) => {
          const signal = repository.last_scan_primary_signal
          const guidance = signal?.guidance
          if (!signal) return null
          return (
            <li key={repository.id}>
              <button type="button" className="remediation-row" onClick={() => onOpenRepository(repository)}>
                <RepoAvatar repository={repository} />
                <span className="remediation-copy">
                  <span className="remediation-title"><strong>{repository.full_name}</strong><span className="remediation-priority" aria-label={`Priority ${repository.last_scan_priority ?? 0}`}>P{repository.last_scan_priority ?? 0}</span></span>
                  <small>{guidance?.remediation_class ?? signal.category} · {guidance?.confidence ?? 'review'} confidence</small>
                  <em>{guidance?.why ?? signal.message}</em>
                  <b><Icon name="wrench" />{guidance?.recommended_action ?? 'Open the retained evidence and select the smallest safe next action.'}</b>
                </span>
                <span className="remediation-arrow" aria-hidden="true"><Icon name="chevronRight" /></span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
