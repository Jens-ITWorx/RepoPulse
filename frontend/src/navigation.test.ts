import { describe, expect, it } from 'vitest'

import { parseRoute, routePath } from './navigation'

describe('client navigation', () => {
  it('round-trips repository identities and detail views', () => {
    const path = routePath({ page: 'repositories', repositoryId: 'gitea:64', view: 'findings' })
    expect(path).toBe('/repositories/gitea%3A64/findings')
    expect(parseRoute(path)).toEqual({ page: 'repositories', repositoryId: 'gitea:64', view: 'findings' })
  })

  it('maps global destinations and safe repository defaults', () => {
    expect(parseRoute('/')).toEqual({ page: 'dashboard' })
    expect(routePath({ page: 'dashboard' })).toBe('/')
    expect(parseRoute('/activity')).toEqual({ page: 'activity' })
    expect(parseRoute('/repositories')).toEqual({ page: 'repositories' })
    expect(parseRoute('/repositories/gitea%3A64/unknown')).toEqual({ page: 'repositories', repositoryId: 'gitea:64', view: 'overview' })
    expect(routePath({ page: 'settings' })).toBe('/settings')
  })
})
