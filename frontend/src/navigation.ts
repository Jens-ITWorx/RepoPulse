export type DetailView = 'overview' | 'architecture' | 'hotspots' | 'dependencies' | 'findings' | 'history' | 'scans'
export type Route = { page: 'dashboard' | 'repositories' | 'activity' | 'queue' | 'settings'; repositoryId?: string; view?: DetailView }

export const DETAIL_VIEWS: DetailView[] = ['overview', 'findings', 'architecture', 'hotspots', 'dependencies', 'history', 'scans']

export function parseRoute(pathname: string): Route {
  const segments = pathname.split('/').filter(Boolean)
  if (!segments.length || segments[0] === 'dashboard') return { page: 'dashboard' }
  if (segments[0] === 'activity') return { page: 'activity' }
  if (segments[0] === 'queue') return { page: 'queue' }
  if (segments[0] === 'settings') return { page: 'settings' }
  if (segments[0] === 'repositories' && segments[1]) {
    let repositoryId = segments[1]
    try {
      repositoryId = decodeURIComponent(repositoryId)
    } catch {
      // Keep the raw segment in the not-found state if a malformed URL is supplied.
    }
    const view = DETAIL_VIEWS.includes(segments[2] as DetailView) ? segments[2] as DetailView : 'overview'
    return { page: 'repositories', repositoryId, view }
  }
  return { page: 'repositories' }
}

export function routePath(route: Route): string {
  if (route.page === 'dashboard') return '/'
  if (route.page === 'activity') return '/activity'
  if (route.page === 'queue') return '/queue'
  if (route.page === 'settings') return '/settings'
  if (route.repositoryId) return `/repositories/${encodeURIComponent(route.repositoryId)}/${route.view ?? 'overview'}`
  return '/repositories'
}
