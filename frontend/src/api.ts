export type Severity = 'info' | 'warning' | 'blocker'
export type GateState = 'pass' | 'warn' | 'block'
export type SourceOrigin = 'local' | 'gitea'
export type ScanTrigger = 'manual' | 'scheduled' | 'webhook' | 'local'
export type ScanJobStatus = 'queued' | 'acquiring_source' | 'scanning' | 'analyzing' | 'persisting' | 'completed' | 'failed' | 'cancelled' | 'superseded'
export type RepositoryState = 'never_scanned' | 'current' | 'stale' | 'queued' | 'scanning' | 'failed' | 'unavailable' | 'archived'

export type Finding = {
  code: string
  category: string
  severity: Severity
  message: string
  path: string | null
  line: number | null
  deduction: number
  fingerprint: string | null
  suppressed: boolean
  guidance?: FindingGuidance | null
}

export type FindingGuidance = {
  remediation_class: string
  confidence: string
  why: string
  recommended_action: string
  priority: number
  priority_rationale: string
}

export type RepositoryMetrics = {
  files: number
  source_files: number
  lines_of_code: number
  test_files: number
  todo: number
  fixme: number
  hack: number
  xxx: number
  dependency_manifests: number
  declared_dependencies: number
  large_files: number
  large_source_files: number
}

export type TestSignals = {
  frameworks: string[]
  coverage_artifacts: string[]
  ci_workflows: string[]
  ci_validation_workflows?: string[]
  ci_build_workflows?: string[]
  ci_deploy_only_workflows?: string[]
  coverage_evidence?: string[]
  test_source_ratio: number | null
}

export type GitSignals = {
  available: boolean
  commit_count: number | null
  contributor_count: number | null
  latest_commit_at: string | null
  tracked_files: number | null
  renamed_files: string[]
}

export type DependencySignals = {
  manifests: string[]
  lockfiles: string[]
  declared_dependencies: number
  unbounded_dependencies: number
  unpinned_dependencies: number
  duplicate_dependencies: string[]
  included_requirements?: string[]
}

export type ArchitectureNode = {
  id: string
  label: string
  path: string
  language: string
  inbound: number
  outbound: number
  visible_inbound: number
  visible_outbound: number
  hotspot_score: number
}

export type ArchitectureEdge = {
  source: string
  target: string
  kind: string
}

export type ArchitectureGraph = {
  nodes: ArchitectureNode[]
  edges: ArchitectureEdge[]
  clusters: Record<string, number>
  truncated: boolean
  total_nodes: number
  total_edges: number
}

export type Hotspot = {
  path: string
  language: string
  lines_of_code: number
  debt_markers: number
  churn: number
  inbound: number
  outbound: number
  score: number
  reasons: string[]
}

export type GateCheck = {
  key: string
  label: string
  state: GateState
  detail: string
}

export type ReleaseGate = {
  status: string
  checks: GateCheck[]
}

export type RepositoryPolicy = {
  auto_scan: boolean
  min_health_score: number
  max_blockers: number
  require_tests: boolean
  require_ci: boolean
  suppressions: string[]
}

export type RemediationSignal = {
  code: string
  category: string
  severity: Severity
  message: string
  count: number
  guidance?: FindingGuidance | null
}

export type ScanLimits = {
  max_files: number
  max_text_bytes_per_file: number
  max_total_text_bytes?: number
  max_findings: number
  max_secret_findings: number
}

export type ScanCoverage = {
  limits: ScanLimits
  discovered_files: number
  scanned_files: number
  skipped_files_by_budget: number
  skipped_files_by_size: number
  skipped_files_by_text_budget?: number
  text_bytes_scanned: number
  truncated: boolean
  notes: string[]
}

export type ScanSource = {
  origin: SourceOrigin
  provider: string | null
  repository_id: string | null
  repository_full_name: string | null
  branch: string | null
  requested_revision: string | null
  actual_revision: string | null
  trigger: ScanTrigger
}

export type ScanReport = {
  id: string
  repository_path: string
  repository_name: string
  source: ScanSource
  policy: RepositoryPolicy
  scanned_at: string
  duration_ms: number
  metrics: RepositoryMetrics
  languages: Record<string, number>
  category_scores: Record<string, number>
  health_score: number
  release_readiness: string
  findings: Finding[]
  tests: TestSignals
  git: GitSignals
  dependencies: DependencySignals
  architecture: ArchitectureGraph
  hotspots: Hotspot[]
  release_gate: ReleaseGate | null
  coverage?: ScanCoverage | null
  compacted?: boolean
}

export type RepositorySummary = {
  id: string
  provider: string
  provider_repository_id: string
  owner: string
  name: string
  full_name: string
  description: string | null
  html_url: string | null
  clone_url: string | null
  default_branch: string
  private: boolean
  archived: boolean
  available: boolean
  latest_revision: string | null
  latest_revision_at: string | null
  last_synced_at: string | null
  sync_error: string | null
  state: RepositoryState
  stale: boolean
  active_job_id: string | null
  last_scan_id: string | null
  last_scan_at: string | null
  last_scan_health: number | null
  last_scan_readiness: string | null
  last_scan_revision: string | null
  last_scan_blockers: number
  last_scan_warnings: number
  last_scan_primary_signal: RemediationSignal | null
  last_scan_health_delta: number | null
  last_scan_added_findings: number
  last_scan_resolved_findings: number
  last_scan_priority?: number
  last_scan_priority_rationale?: string | null
  policy: RepositoryPolicy
}

export type RepositoryDetail = RepositorySummary & { latest_scan: ScanReport | null }

export type AppMeta = {
  login_enabled?: boolean
  name: string
  version: string
  stage: string
  scan_root_restricted: boolean
  scan_root: string | null
  max_concurrent_scans: number
  repository_count: number
  repository_states: Record<string, number>
  current_repositories: number
  stale_repositories: number
  queue_depth: number
  active_jobs: number
  completed_jobs: number
  failed_jobs: number
  worker_heartbeat: string | null
  gitea: {
    configured: boolean
    url: string | null
    last_sync: unknown
  }
  storage?: {
    database_bytes: number
    journal_bytes: number
    mirror_count: number
    mirror_cache_bytes: number
    worktree_count: number
    scan_count: number
    compacted_scan_count: number
    oldest_scan_at: string | null
    newest_scan_at: string | null
    history_per_repository: number
    full_reports_per_repository: number
    report_retention_days: number
    last_schema_migration_backup?: string | null
  }
  database_recovery?: Record<string, unknown>
  mutation_authentication?: 'operator_token' | 'perimeter_required'
}

export type ScanJob = {
  id: string
  repository_id: string
  status: ScanJobStatus
  trigger: ScanTrigger
  requested_revision: string | null
  actual_revision: string | null
  phase: string
  progress: number
  message: string | null
  created_at: string
  started_at: string | null
  updated_at: string
  finished_at: string | null
  duration_ms: number | null
  scan_id: string | null
  error_code: string | null
  error_detail: string | null
  attempt: number
  deduplicated: boolean
}

export type ScanSummary = {
  id: string
  repository_id: string
  scanned_at: string
  branch: string | null
  requested_revision: string | null
  actual_revision: string | null
  trigger: ScanTrigger
  health_score: number
  release_readiness: string
  findings: number
  duration_ms: number
}

export type RepositorySyncResult = {
  provider: string
  discovered: number
  created: number
  updated: number
  unavailable: number
  errors: string[]
  partial?: boolean
  branch_failures?: number
  listing_complete?: boolean
  synced_at: string
}

export type ScanComparison = {
  current_scan_id: string
  previous_scan_id: string | null
  health_score_delta: number | null
  category_score_deltas: Record<string, number>
  metric_deltas: Record<string, number>
  added_findings: Finding[]
  resolved_findings: Finding[]
}

export type TrendPoint = {
  scan_id: string
  scanned_at: string
  health_score: number
  findings: number
  blockers: number
  warnings: number
  debt_markers: number
}

// Operator credentials live only in this tab's memory and expire on page reload.
let operatorToken = ''
export function setOperatorToken(value: string) { operatorToken = value.trim() }
export function hasOperatorToken() { return Boolean(operatorToken) }

function signInAgain(response: Response, code?: string) {
  if (response.status !== 401 || code !== 'session_required') return
  const next = window.location.pathname + window.location.search + window.location.hash
  window.location.replace(`/login?${new URLSearchParams({ next })}`)
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body) headers.set('Content-Type', 'application/json')
  const authenticatedWrite = init?.method === 'POST' && Boolean(operatorToken)
  if (authenticatedWrite) headers.set('X-RepoPulse-Token', operatorToken)
  const response = await fetch(url, { ...init, headers, ...(authenticatedWrite && { redirect: 'error' }) })
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    signInAgain(response, payload?.code)
    if (response.status === 401 && init?.method === 'POST' && payload?.code !== 'session_required') {
      throw new Error('Operator authorization is required. Enter your token in Operator access, then retry.')
    }
    throw new Error(payload?.detail || `Request failed (${response.status})`)
  }
  return response.json() as Promise<T>
}

const repositoryPath = (id: string) => encodeURIComponent(id)

async function loadRepositories(): Promise<RepositorySummary[]> {
  const pageSize = 1000
  const catalog = new Map<string, RepositorySummary>()
  for (let offset = 0; offset <= 100_000; offset += pageSize) {
    const page = await request<RepositorySummary[]>(`/api/v1/repositories?limit=${pageSize}&offset=${offset}`)
    const previousSize = catalog.size
    for (const repository of page) catalog.set(repository.id, repository)
    if (page.length < pageSize) return [...catalog.values()]
    if (catalog.size === previousSize) break
  }
  throw new Error('The repository listing could not be completed. Refresh the catalog to try again.')
}

export const api = {
  scan: (path: string) => request<ScanReport>('/api/v1/scans', {
    method: 'POST',
    body: JSON.stringify({ path }),
  }),
  recent: () => request<ScanReport[]>('/api/v1/scans?limit=20'),
  meta: () => request<AppMeta>('/api/v1/meta'),
  repositories: loadRepositories,
  repository: (id: string) => request<RepositoryDetail>(`/api/v1/repositories/${repositoryPath(id)}`),
  repositoryScans: (id: string) => request<ScanSummary[]>(`/api/v1/repositories/${repositoryPath(id)}/scans?limit=200`),
  repositoryTrend: (id: string) => request<TrendPoint[]>(`/api/v1/repositories/${repositoryPath(id)}/trend?limit=100`),
  syncRepositories: () => request<RepositorySyncResult>('/api/v1/repositories/sync', { method: 'POST' }),
  enqueueRepositoryScan: (id: string, force = false) => request<ScanJob>(`/api/v1/repositories/${repositoryPath(id)}/scans`, {
    method: 'POST',
    body: JSON.stringify({ force }),
  }),
  scanJob: (id: string) => request<ScanJob>(`/api/v1/scan-jobs/${encodeURIComponent(id)}`),
  repositoryScan: (repositoryId: string, scanId: string) => request<ScanReport>(`/api/v1/repositories/${repositoryPath(repositoryId)}/scans/${encodeURIComponent(scanId)}`),
  comparison: (scanId: string) => request<ScanComparison>(`/api/v1/scans/${encodeURIComponent(scanId)}/comparison`),
  trend: (path: string) => request<TrendPoint[]>(`/api/v1/trend?path=${encodeURIComponent(path)}&limit=50`),
  exportReport: async (scanId: string, format: 'html' | 'json') => {
    const response = await fetch(`/api/v1/scans/${encodeURIComponent(scanId)}/export?format=${format}`)
    if (!response.ok) {
      const payload = await response.json().catch(() => null)
      signInAgain(response, payload?.code)
      throw new Error(payload?.detail || `Export failed (${response.status})`)
    }
    return response.text()
  },
}
