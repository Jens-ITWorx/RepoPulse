// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from './App'
import { api, type ScanJob } from './api'
import { testComparison, testDetail, testMeta, testRepository, testScans, testTrend } from './test-fixtures'

const repository = testRepository()
const secondRepository = testRepository('gitea:65', 'Jens/AgentTestLab', { last_scan_health: 93, last_scan_readiness: 'READY' })
const queuedJob: ScanJob = {
  id: 'job-1',
  repository_id: repository.id,
  status: 'queued',
  trigger: 'manual',
  requested_revision: 'revision-1',
  actual_revision: null,
  phase: 'queued',
  progress: 0,
  message: 'Analysis queued',
  created_at: '2026-09-12T20:00:00Z',
  started_at: null,
  updated_at: '2026-09-12T20:00:00Z',
  finished_at: null,
  duration_ms: null,
  scan_id: null,
  error_code: null,
  error_detail: null,
  attempt: 0,
  deduplicated: false,
}

let repositoriesMock: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  window.history.replaceState({}, '', '/repositories')
  window.localStorage.clear()
  Object.defineProperty(window, 'scrollTo', { configurable: true, value: vi.fn() })
  Object.defineProperty(window, 'requestAnimationFrame', { configurable: true, value: (callback: FrameRequestCallback) => { callback(0); return 0 } })

  repositoriesMock = vi.spyOn(api, 'repositories').mockResolvedValue([repository, secondRepository])
  vi.spyOn(api, 'meta').mockResolvedValue(testMeta)
  vi.spyOn(api, 'repository').mockImplementation(async (id) => id === secondRepository.id ? testDetail(secondRepository) : testDetail(repository))
  vi.spyOn(api, 'repositoryScans').mockResolvedValue(testScans)
  vi.spyOn(api, 'repositoryTrend').mockResolvedValue(testTrend)
  vi.spyOn(api, 'comparison').mockResolvedValue(testComparison)
  vi.spyOn(api, 'scanJob').mockResolvedValue(queuedJob)
  vi.spyOn(api, 'enqueueRepositoryScan').mockResolvedValue(queuedJob)
  vi.spyOn(api, 'exportReport').mockResolvedValue('<html>report</html>')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('RepoPulse workspace shell', () => {
  it('opens the first local scan from an empty dashboard and shows the saved workspace', async () => {
    window.history.replaceState({}, '', '/')
    repositoriesMock.mockResolvedValueOnce([]).mockResolvedValue([repository])
    vi.spyOn(api, 'scan').mockResolvedValue(testDetail(repository).latest_scan!)
    render(<App />)

    fireEvent.click(await screen.findByText('Scan a local repository', { selector: 'button' }))
    const path = screen.getByLabelText('Repository path')
    fireEvent.change(path, { target: { value: '/scan/repopulse' } })
    fireEvent.click(screen.getByText('Analyze local source', { selector: 'button' }))

    expect(await screen.findByText(repository.full_name, { selector: 'h1' })).toBeTruthy()
    expect(api.scan).toHaveBeenCalledWith('/scan/repopulse')
  })

  it('syncs from the empty catalog and labels a partial connector result', async () => {
    repositoriesMock.mockResolvedValue([])
    vi.mocked(api.meta).mockResolvedValue({ ...testMeta, gitea: { ...testMeta.gitea, last_sync: { partial: true, errors: ['branch unavailable'] } } })
    const sync = vi.spyOn(api, 'syncRepositories').mockRejectedValue(new Error('Connector unavailable'))
    render(<App />)

    fireEvent.click(await screen.findByText('Sync catalog now', { selector: 'button' }))
    expect(sync).toHaveBeenCalledOnce()
    expect((await screen.findByRole('alert')).textContent).toBe('Connector unavailable')
    expect(screen.getByText(/Gitea.*Partial sync/)).toBeTruthy()
  })

  it('reports distinct queue and active job counts from the server', async () => {
    window.history.replaceState({}, '', '/queue')
    repositoriesMock.mockResolvedValue([{ ...repository, state: 'queued', active_job_id: 'job-1' }])
    vi.mocked(api.meta).mockResolvedValue({ ...testMeta, queue_depth: 3, active_jobs: 0 })
    render(<App />)
    await screen.findByText(/waiting for worker/)
    expect(screen.getByText('Waiting').parentElement?.textContent).toBe('Waiting3')
    expect(screen.getByText('Active').parentElement?.textContent).toBe('Active0')
    expect(document.title).toContain('Scan queue')
    vi.mocked(api.meta).mockResolvedValue({ ...testMeta, queue_depth: 0, active_jobs: 1 })
    fireEvent.click(screen.getByRole('button', { name: 'Refresh queue' }))
    await waitFor(() => expect(screen.getByText('Active').parentElement?.textContent).toBe('Active1'))
  })

  it('withholds catalog counts until the first listing resolves', () => {
    repositoriesMock.mockReturnValue(new Promise(() => {}))
    render(<App />)
    expect(screen.getByText('Loading repositories…')).toBeTruthy()
    expect(screen.queryByText('0 matching 0 repositories')).toBeNull()
    expect(document.querySelector('#repositories-title .count-badge')).toBeNull()
  })

  it('searches, filters and opens a repository detail route', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: /Repositories/ })

    fireEvent.change(screen.getByPlaceholderText('Search name, owner or full name'), { target: { value: 'RepoPulse' } })
    expect(screen.getByRole('region', { name: 'Repository filters' }).textContent).toContain('1 matching 2 repositories')
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by readiness' }), { target: { value: 'blocked' } })
    expect(screen.getByRole('link', { name: 'Open Jens/RepoPulse' })).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: 'Open Jens/RepoPulse' }))

    expect(await screen.findByRole('heading', { name: 'Jens/RepoPulse' })).toBeTruthy()
    expect(window.location.pathname).toBe('/repositories/gitea%3A64/overview')
    expect(screen.getByRole('button', { name: 'Scan now' })).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    expect((screen.getByLabelText('Repository path') as HTMLInputElement).value).toBe('')
    expect(document.title).toContain('Settings')
  })

  it('persists pinned repositories and opens a recent quick-switch selection', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: /Repositories/ })

    fireEvent.click(screen.getByRole('button', { name: 'Pin Jens/RepoPulse' }))
    await waitFor(() => expect(window.localStorage.getItem('repopulse:pinned-repositories')).toContain('gitea:64'))

    fireEvent.click(screen.getByRole('button', { name: /Quick switch/i }))
    const switcher = await screen.findByPlaceholderText('Search repositories…')
    fireEvent.change(switcher, { target: { value: 'AgentTestLab' } })
    fireEvent.keyDown(window, { key: 'Enter' })

    expect(await screen.findByRole('heading', { name: 'Jens/AgentTestLab' })).toBeTruthy()
    expect(window.location.pathname).toBe('/repositories/gitea%3A65/overview')
    expect(window.localStorage.getItem('repopulse:recent-repositories')).toContain('gitea:65')
  })

  it('exposes compact scan and report actions on detail', async () => {
    window.history.replaceState({}, '', '/repositories/gitea%3A64/overview')
    render(<App />)
    await screen.findByRole('button', { name: 'Scan now' })

    fireEvent.click(screen.getByText('Reports', { exact: true }))
    expect(screen.getByRole('button', { name: 'Export HTML' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Export JSON' })).toBeTruthy()

    fireEvent.click(screen.getByText('More', { exact: true }))
    expect(screen.getByRole('button', { name: 'Force rescan' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'View scan runs' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Advanced info' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Scan now' }))
    await waitFor(() => expect(api.enqueueRepositoryScan).toHaveBeenCalledWith('gitea:64', false))
  })

  it('shows an actionable empty detail state for an unscanned repository', async () => {
    const emptyRepository = testRepository('gitea:66', 'Jens/EmptyRepo', {
      state: 'never_scanned',
      last_scan_id: null,
      last_scan_at: null,
      last_scan_health: null,
      last_scan_readiness: null,
      last_scan_revision: null,
    })
    repositoriesMock.mockResolvedValue([emptyRepository])
    vi.mocked(api.repository).mockResolvedValue({ ...emptyRepository, latest_scan: null })
    window.history.replaceState({}, '', '/repositories/gitea%3A66/overview')

    render(<App />)

    expect(await screen.findByText('Jens/EmptyRepo has no persisted scan yet.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Scan repository' })).toBeTruthy()
  })
})
