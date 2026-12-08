import { useState } from 'react'

import type { RepositorySummary } from '../api'
import { repositoryReadiness } from '../catalog'

// Repositories without a usable icon answer 404 once; remember that for this session.
const missingIcons = new Set<string>()

export function repositoryIconUrl(repository: RepositorySummary) {
  const revision = repository.last_scan_revision ?? repository.latest_revision
  return revision ? `/api/v1/repositories/${encodeURIComponent(repository.id)}/icon?rev=${encodeURIComponent(revision)}` : null
}

function initialsFor(name: string) {
  const words = name.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_.-]+/).filter(Boolean)
  return (words.length > 1 ? `${words[0][0]}${words[1][0]}` : name.slice(0, 2)).toUpperCase()
}

/** The project's own favicon or logo from its retained revision, with honest initials as fallback. */
export function RepoAvatar({ repository, size = 'md' }: { repository: RepositorySummary; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const url = repositoryIconUrl(repository)
  const [failed, setFailed] = useState(() => !url || missingIcons.has(url))
  const [loaded, setLoaded] = useState(false)
  const showIcon = Boolean(url) && !failed
  return (
    <span className={`repo-avatar repo-avatar-${size} ${repositoryReadiness(repository)} ${repository.state === 'scanning' ? 'scanning' : ''} ${showIcon && loaded ? 'has-icon' : ''}`} aria-hidden="true">
      {(!showIcon || !loaded) && <span className="repo-avatar-initials">{initialsFor(repository.name)}</span>}
      {showIcon && url && <img src={url} alt="" loading="lazy" decoding="async" draggable={false} onLoad={() => setLoaded(true)} onError={() => { missingIcons.add(url); setFailed(true) }} style={loaded ? undefined : { opacity: 0 }} />}
    </span>
  )
}
