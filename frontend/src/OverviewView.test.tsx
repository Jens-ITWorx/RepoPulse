// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { OverviewView } from './components/OverviewView'
import { testComparison, testReport } from './test-fixtures'

afterEach(() => cleanup())

describe('OverviewView', () => {
  it('prioritizes readiness and surfaces context for a low-signal repository', () => {
    const report = testReport({
      metrics: {
        files: 0,
        source_files: 0,
        lines_of_code: 0,
        test_files: 0,
        todo: 0,
        fixme: 0,
        hack: 0,
        xxx: 0,
        dependency_manifests: 0,
        declared_dependencies: 0,
        large_files: 0,
        large_source_files: 0,
      },
      dependencies: {
        manifests: [],
        lockfiles: [],
        declared_dependencies: 0,
        unbounded_dependencies: 0,
        unpinned_dependencies: 0,
        duplicate_dependencies: [],
      },
      languages: {},
      findings: [],
      release_readiness: 'READY',
      release_gate: null,
      architecture: { nodes: [], edges: [], clusters: {}, truncated: false, total_nodes: 0, total_edges: 0 },
      hotspots: [],
    })

    const { container } = render(<OverviewView report={report} comparison={testComparison} />)

    expect(screen.getByRole('status').textContent).toContain('little or no analyzable source code')
    expect(screen.getAllByText('READY').length).toBeGreaterThan(0)
    expect(container.querySelector('.metric-grid.low-signal')).toBeTruthy()
  })
})
