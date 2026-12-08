import { afterEach, describe, expect, it, vi } from 'vitest'

import { api, setOperatorToken } from './api'

afterEach(() => {
  setOperatorToken('')
  vi.unstubAllGlobals()
})

describe('RepoPulse API client', () => {
  it('sends an operator token only for writes, until it is cleared', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({}))
    vi.stubGlobal('fetch', fetchMock)
    setOperatorToken('example-for-test')
    await api.meta()
    await api.syncRepositories()
    setOperatorToken('')
    await api.enqueueRepositoryScan('gitea:1')
    const options = fetchMock.mock.calls.map(([, init]) => init)
    expect(options.map(init => new Headers(init?.headers).get('X-RepoPulse-Token')))
      .toEqual([null, 'example-for-test', null])
    expect(options[1]?.redirect).toBe('error')
  })

  it('loads repositories beyond the first API page', async () => {
    const first = Array.from({ length: 1000 }, (_, i) => ({ id: `gitea:${i}` }))
    const last = { id: 'gitea:1000' }
    const fetchMock = vi.fn().mockResolvedValueOnce(Response.json(first)).mockResolvedValueOnce(Response.json([last]))
    vi.stubGlobal('fetch', fetchMock)
    expect(await api.repositories()).toEqual([...first, last])
    expect(fetchMock.mock.calls[1][0]).toBe('/api/v1/repositories?limit=1000&offset=1000')
  })
  it('submits a local repository scan request', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'scan-1' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await api.scan('/scan/project')

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/scans',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ path: '/scan/project' }),
      }),
    )
  })

  it('encodes repository paths for trend requests', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await api.trend('/scan/Project With Space')

    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/trend?path=%2Fscan%2FProject%20With%20Space&limit=50')
  })

  it('uses the comparison endpoint for persisted scan deltas', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        current_scan_id: 'scan-2',
        previous_scan_id: 'scan-1',
        health_score_delta: 4,
        category_score_deltas: {},
        metric_deltas: {},
        added_findings: [],
        resolved_findings: [],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const result = await api.comparison('scan-2')

    expect(result.health_score_delta).toBe(4)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/scans/scan-2/comparison')
  })

  it('uses repository identity and queues a revision-aware scan without a path', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'job-1', status: 'queued' }), {
        status: 202,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await api.enqueueRepositoryScan('gitea:64')

    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/repositories/gitea%3A64/scans')
    expect(fetchMock.mock.calls[0][1]).toEqual(expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ force: false }),
    }))
  })
})
