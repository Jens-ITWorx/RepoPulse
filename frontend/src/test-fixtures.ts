import type { AppMeta, RepositoryDetail, RepositoryPolicy, RepositorySummary, ScanComparison, ScanReport, ScanSummary, TrendPoint } from './api'

export const testPolicy: RepositoryPolicy = {
  auto_scan: true,
  min_health_score: 70,
  max_blockers: 0,
  require_tests: true,
  require_ci: true,
  suppressions: [],
}

export function testRepository(id = 'gitea:64', fullName = 'Jens/RepoPulse', overrides: Partial<RepositorySummary> = {}): RepositorySummary {
  const [owner, name] = fullName.split('/')
  return {
    id,
    provider: id.startsWith('local:') ? 'local' : 'gitea',
    provider_repository_id: id.split(':')[1] ?? id,
    owner: owner ?? 'Jens',
    name: name ?? fullName,
    full_name: fullName,
    description: 'Test repository',
    html_url: null,
    clone_url: null,
    default_branch: 'main',
    private: true,
    archived: false,
    available: true,
    latest_revision: 'revision-1',
    latest_revision_at: '2026-09-12T20:00:00Z',
    last_synced_at: '2026-09-12T20:00:00Z',
    sync_error: null,
    state: 'current',
    stale: false,
    active_job_id: null,
    last_scan_id: 'scan-1',
    last_scan_at: '2026-09-12T20:00:00Z',
    last_scan_health: 82,
    last_scan_readiness: 'BLOCKED',
    last_scan_revision: 'revision-1',
    last_scan_blockers: 1,
    last_scan_warnings: 0,
    last_scan_primary_signal: { code: 'security.secret-assignment', category: 'Security basics', severity: 'blocker', message: 'Potential credential assignment detected; value intentionally redacted', count: 1 },
    last_scan_health_delta: null,
    last_scan_added_findings: 0,
    last_scan_resolved_findings: 0,
    policy: testPolicy,
    ...overrides,
  }
}

export function testReport(overrides: Partial<ScanReport> = {}): ScanReport {
  return {
    id: 'scan-1',
    repository_path: '/scan/repopulse',
    repository_name: 'RepoPulse',
    source: {
      origin: 'gitea',
      provider: 'gitea',
      repository_id: '64',
      repository_full_name: 'Jens/RepoPulse',
      branch: 'main',
      requested_revision: 'revision-1',
      actual_revision: 'revision-1',
      trigger: 'scheduled',
    },
    policy: testPolicy,
    scanned_at: '2026-09-12T20:00:00Z',
    duration_ms: 1200,
    metrics: {
      files: 2,
      source_files: 2,
      lines_of_code: 20,
      test_files: 1,
      todo: 0,
      fixme: 0,
      hack: 0,
      xxx: 0,
      dependency_manifests: 1,
      declared_dependencies: 1,
      large_files: 0,
      large_source_files: 0,
    },
    languages: { TypeScript: 20 },
    category_scores: { 'Security basics': 20, Maintainability: 80 },
    health_score: 70,
    release_readiness: 'BLOCKED',
    findings: [{
      code: 'security.secret-assignment',
      category: 'Security basics',
      severity: 'blocker',
      message: 'Potential credential assignment detected; value intentionally redacted',
      path: 'backend/app/main.py',
      line: 245,
      deduction: 20,
      fingerprint: 'fingerprint-1',
      suppressed: false,
    }],
    tests: { frameworks: ['pytest'], coverage_artifacts: [], ci_workflows: [], test_source_ratio: null },
    git: { available: true, commit_count: 1, contributor_count: 1, latest_commit_at: null, tracked_files: 2, renamed_files: [] },
    dependencies: { manifests: ['package.json'], lockfiles: ['package-lock.json'], declared_dependencies: 1, unbounded_dependencies: 0, unpinned_dependencies: 0, duplicate_dependencies: [] },
    architecture: { nodes: [], edges: [], clusters: {}, truncated: false, total_nodes: 0, total_edges: 0 },
    hotspots: [],
    release_gate: { status: 'BLOCKED', checks: [{ key: 'security', label: 'Security basics', state: 'block', detail: '1 blocker finding' }] },
    ...overrides,
  }
}

export const testComparison: ScanComparison = {
  current_scan_id: 'scan-1',
  previous_scan_id: null,
  health_score_delta: null,
  category_score_deltas: {},
  metric_deltas: {},
  added_findings: [],
  resolved_findings: [],
}

export const testScans: ScanSummary[] = [{
  id: 'scan-1',
  repository_id: 'gitea:64',
  scanned_at: '2026-09-12T20:00:00Z',
  branch: 'main',
  requested_revision: 'revision-1',
  actual_revision: 'revision-1',
  trigger: 'scheduled',
  health_score: 70,
  release_readiness: 'BLOCKED',
  findings: 1,
  duration_ms: 1200,
}]

export const testTrend: TrendPoint[] = []

export const testMeta: AppMeta = {
  name: 'RepoPulse',
  version: '1.5.0',
  stage: 'v1.5.0',
  scan_root_restricted: true,
  scan_root: '/scan',
  max_concurrent_scans: 1,
  repository_count: 2,
  repository_states: { current: 2 },
  current_repositories: 2,
  stale_repositories: 0,
  queue_depth: 0,
  active_jobs: 0,
  completed_jobs: 3,
  failed_jobs: 0,
  worker_heartbeat: '2026-09-12T20:00:00Z',
  gitea: { configured: true, url: 'http://gitea.test', last_sync: { synced_at: '2026-09-12T20:00:00Z' } },
}

export function testDetail(repository = testRepository()): RepositoryDetail {
  return { ...repository, latest_scan: testReport() }
}
