import type { RepositoryState, RepositorySummary } from './api'

export type Readiness = 'ready' | 'warnings' | 'blocked' | 'unassessed'

export type CatalogFilters = {
  query: string
  state: 'all' | RepositoryState
  readiness: 'all' | Readiness
  owner: string
  branch: string
  visibility: 'all' | 'private' | 'public'
  archived: 'all' | 'active' | 'archived'
}

export type CatalogSortKey = 'name' | 'health' | 'last_scan' | 'state'

export type CatalogSort = {
  key: CatalogSortKey
  direction: 'asc' | 'desc'
}

export type CatalogPage = {
  items: RepositorySummary[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

export function repositoryReadiness(repository: RepositorySummary): Readiness {
  if (!repository.available || repository.state === 'failed' || repository.state === 'unavailable') return 'blocked'
  if (!repository.last_scan_id || repository.state === 'never_scanned' || repository.last_scan_health == null) return 'unassessed'
  const persistedReadiness = repository.last_scan_readiness?.toUpperCase() ?? ''
  if (persistedReadiness.includes('BLOCK')) return 'blocked'
  if (persistedReadiness.includes('WARNING')) return 'warnings'
  if (persistedReadiness === 'READY') return 'ready'
  if (repository.last_scan_health < 60) return 'blocked'
  if (repository.stale || repository.state === 'stale' || repository.state === 'queued' || repository.state === 'scanning' || repository.last_scan_health < 80) return 'warnings'
  return 'ready'
}

export function readinessLabel(readiness: Readiness) {
  if (readiness === 'unassessed') return 'Unassessed'
  if (readiness === 'ready') return 'Ready'
  if (readiness === 'warnings') return 'Warnings'
  return 'Blocked'
}

export function stateLabel(state: RepositoryState) {
  if (state === 'scanning') return 'Scanning'
  if (state === 'queued') return 'Queued'
  if (state === 'never_scanned') return 'Never scanned'
  if (state === 'current') return 'Current'
  if (state === 'stale') return 'Stale'
  if (state === 'archived') return 'Archived'
  if (state === 'unavailable') return 'Unavailable'
  return 'Failed'
}

export function filterRepositories(repositories: RepositorySummary[], filters: CatalogFilters) {
  const query = filters.query.trim().toLowerCase()
  return repositories.filter((repository) => {
    if (query && !`${repository.full_name} ${repository.owner} ${repository.name} ${repository.provider} ${repository.default_branch}`.toLowerCase().includes(query)) return false
    if (filters.state !== 'all' && repository.state !== filters.state) return false
    if (filters.readiness !== 'all' && repositoryReadiness(repository) !== filters.readiness) return false
    if (filters.owner !== 'all' && repository.owner !== filters.owner) return false
    if (filters.branch !== 'all' && repository.default_branch !== filters.branch) return false
    if (filters.visibility === 'private' && !repository.private) return false
    if (filters.visibility === 'public' && repository.private) return false
    if (filters.archived === 'active' && repository.archived) return false
    if (filters.archived === 'archived' && !repository.archived) return false
    return true
  })
}

export function sortRepositories(repositories: RepositorySummary[], sort: CatalogSort) {
  const sorted = [...repositories].sort((left, right) => {
    let comparison = 0
    if (sort.key === 'name') comparison = collator.compare(left.full_name, right.full_name)
    if (sort.key === 'health') comparison = (left.last_scan_health ?? -1) - (right.last_scan_health ?? -1)
    if (sort.key === 'last_scan') comparison = (Date.parse(left.last_scan_at ?? '') || 0) - (Date.parse(right.last_scan_at ?? '') || 0)
    if (sort.key === 'state') comparison = collator.compare(stateLabel(left.state), stateLabel(right.state))
    if (comparison === 0) comparison = collator.compare(left.full_name, right.full_name)
    return sort.direction === 'asc' ? comparison : -comparison
  })
  return sorted
}

export function paginateRepositories(repositories: RepositorySummary[], page: number, pageSize: number): CatalogPage {
  const safePageSize = Math.max(1, pageSize)
  const pageCount = Math.max(1, Math.ceil(repositories.length / safePageSize))
  const safePage = Math.min(Math.max(1, page), pageCount)
  const start = (safePage - 1) * safePageSize
  return {
    items: repositories.slice(start, start + safePageSize),
    total: repositories.length,
    page: safePage,
    pageSize: safePageSize,
    pageCount,
  }
}

export function orderSwitcherRepositories(repositories: RepositorySummary[], pinnedIds: string[], recentIds: string[], query = '') {
  const needle = query.trim().toLowerCase()
  return repositories
    .filter((item) => !needle || `${item.full_name} ${item.owner} ${item.name} ${item.default_branch}`.toLowerCase().includes(needle))
    .sort((left, right) => {
      const leftPinned = pinnedIds.includes(left.id) ? 0 : 1
      const rightPinned = pinnedIds.includes(right.id) ? 0 : 1
      if (leftPinned !== rightPinned) return leftPinned - rightPinned
      const leftRecent = recentIds.indexOf(left.id)
      const rightRecent = recentIds.indexOf(right.id)
      if (leftRecent !== rightRecent) return (leftRecent < 0 ? 99 : leftRecent) - (rightRecent < 0 ? 99 : rightRecent)
      return left.full_name.localeCompare(right.full_name)
    })
    .slice(0, 50)
}
